// Pone la luz en un dibujo: oclusión, brillo según el material, luz que atraviesa la piel y filo de Fresnel. De cuatro en cuatro puntos.
// Son las mismas cuentas de src/features/rendering/luzCuerpo.ts. Se compila a WebAssembly con:  python3 scripts/luz/compila.py
#include <wasm_simd128.h>
typedef unsigned char u8;
typedef unsigned int u32;
typedef v128_t V;

#define N(x) wasm_f32x4_splat(x)
#define ADD wasm_f32x4_add
#define SUB wasm_f32x4_sub
#define MUL wasm_f32x4_mul
#define DIV wasm_f32x4_div
#define MIN wasm_f32x4_pmin
#define MAX wasm_f32x4_pmax
#define SQRT wasm_f32x4_sqrt
static inline V mad(V a, V b, V c) { return ADD(MUL(a, b), c); }
static inline V smooth(V t) { t = MIN(MAX(t, N(0.f)), N(1.f)); return MUL(MUL(t, t), SUB(N(3.f), ADD(t, t))); }
static inline V byteAt(V x, int shift) { return wasm_f32x4_convert_i32x4(wasm_v128_and(wasm_u32x4_shr(x, shift), wasm_i32x4_splat(255))); }
static inline float low(float a, float b) { return a < b ? a : b; }
static inline float high(float a, float b) { return a > b ? a : b; }

// La luz viene de arriba y de la espalda, como en los dibujos; H es el punto medio entre ella y quien mira.
static const float KX = -.420759f, KY = .621120f, KZ = .661192f, HX = -.230838f, HY = .340761f, HZ = .911371f;
// Radio con que se mira si el cuerpo es delgado ahí: dos cuadritos de seis puntos.
enum { STEP = 6, REACH = 2, GRAIN = 256 };

// Cuánto cuerpo hay alrededor de cada punto, en un mapa chico. `spare` es del mismo tamaño que `map`.
static void bulk(const u8 *px, int w, int h, int cols, int rows, float *map, float *spare) {
  for (int r = 0; r < rows; r++) for (int c = 0; c < cols; c++) {
    const int y = r * STEP < h ? r * STEP : h - 1, x = c * STEP < w ? c * STEP : w - 1;
    spare[r * cols + c] = px[(y * w + x) * 4 + 3] * (1.f / (255.f * 25.f));
  }
  for (int r = 0; r < rows; r++) for (int c = 0; c < cols; c++) {
    float sum = 0;
    for (int k = -REACH; k <= REACH; k++) if (c + k >= 0 && c + k < cols) sum += spare[r * cols + c + k];
    map[r * cols + c] = sum;
  }
  for (int i = 0; i < rows * cols; i++) spare[i] = map[i];
  for (int r = 0; r < rows; r++) for (int c = 0; c < cols; c++) {
    float sum = 0;
    for (int k = -REACH; k <= REACH; k++) if (r + k >= 0 && r + k < rows) sum += spare[(r + k) * cols + c];
    map[r * cols + c] = sum;
  }
}

// px: el dibujo (w × h). vol: su volumen, más chico (vw × vh). cube: material de cada color. grit: ruido de 256 × 256. room: sitio para trabajar.
__attribute__((export_name("revela")))
void revela(u8 *px, const u8 *vol, const u32 *cube, const u32 *grit, float *room, int w, int h, int vw, int vh, int side) {
  const int cols = (w + STEP - 1) / STEP + 1, rows = (h + STEP - 1) / STEP + 1;
  float *map = room, *spare = map + cols * rows;
  // Lo que la luz hace en cada punto del volumen, de ocho en ocho: cara a la luz, alineación del brillo, orilla, hacia arriba; luz abierta y delgadez.
  float *facts = spare + cols * rows, *line = facts + vw * vh * 8;
  bulk(px, w, h, cols, rows, map, spare);
  const float sx = (float)w / vw, sy = (float)h / vh;
  for (int v = 0; v < vh; v++) {
    const float row = low((v + .5f) * sy / STEP, rows - 1.001f); const int r0 = (int)row; const float fr = row - r0;
    for (int u = 0; u < vw; u++) {
      const float col = low((u + .5f) * sx / STEP, cols - 1.001f); const int c0 = (int)col; const float fc = col - c0;
      const float *m = map + r0 * cols + c0;
      const float near = (m[0] * (1 - fc) + m[1] * fc) * (1 - fr) + (m[cols] * (1 - fc) + m[cols + 1] * fc) * fr;
      const u8 *q = vol + (v * vw + u) * 4; float *o = facts + (v * vw + u) * 8;
      float nx = q[0] * (1.f / 127.5f) - 1, ny = q[1] * (1.f / 127.5f) - 1, nz = .2f; const float flat = nx * nx + ny * ny;
      if (flat < .96f) nz = __builtin_sqrtf(1 - flat);
      else { const float size = 1 / __builtin_sqrtf(flat + .04f); nx *= size; ny *= size; nz *= size; }
      o[0] = nx * KX + ny * KY + nz * KZ; o[1] = nx * HX + ny * HY + nz * HZ; o[2] = 1 - nz; o[3] = .45f + .55f * high(-.4f, ny);
      o[4] = low(1, q[2] * (1.07f / 255.f)); o[5] = high(0, 1 - near); o[6] = o[7] = 0;
    }
  }
  int cell[256]; for (int i = 0; i < 256; i++) cell[i] = (int)(i * (side - 1) / 255.f + .5f);
  const float step = 1 / sx;
  for (int y = 0; y < h; y++) {
    u32 *p = (u32 *)px + y * w; int from = 0, to = w - 1;
    while (from < w && p[from] >> 24 < 6) from++;
    if (from == w) continue;
    while (p[to] >> 24 < 6) to--;
    // Entre dos renglones del mapa de volumen.
    const float v = high(0, low(vh - 1, (y + .5f) / sy - .5f)); const int v0 = (int)v; const V fv = N(v - v0);
    const float *a = facts + v0 * vw * 8, *b = facts + (v0 + 1 < vh ? v0 + 1 : vh - 1) * vw * 8;
    int u0 = (int)high(0, (from + .5f) * step - .5f), u1 = (int)((to + .5f) * step - .5f) + 1; if (u1 > vw - 1) u1 = vw - 1; if (u0 > u1) u0 = u1;
    for (int k = u0 * 2; k <= u1 * 2 + 1; k++) { const V s = wasm_v128_load(a + k * 4), t = wasm_v128_load(b + k * 4); wasm_v128_store(line + k * 4, mad(SUB(t, s), fv, s)); }
    for (int k = 0; k < 2; k++) wasm_v128_store(line + (u1 + 1) * 8 + k * 4, wasm_v128_load(line + u1 * 8 + k * 4));
    const u32 *grain = grit + (y & (GRAIN - 1)) * GRAIN;
    for (int x = from; x <= to; x += 4) {
      // El último grupo se recorre hacia atrás para no salirse del renglón; lo ya revelado no se toca.
      u32 four[4], mat[4], dust[4]; V f0[4], f1[4]; int any = 0;
      for (int k = 0; k < 4; k++) {
        const int at = x + k; const u32 c = at <= to ? p[at] : 0; four[k] = c;
        if (c >> 24 < 6) { mat[k] = dust[k] = 0; f0[k] = f1[k] = N(0.f); continue; }
        any = 1;
        mat[k] = cube[cell[c & 255] + side * (cell[c >> 8 & 255] + side * cell[c >> 16 & 255])]; dust[k] = grain[at & (GRAIN - 1)];
        const float u = high(0, low(vw - 1, (at + .5f) * step - .5f)); const int i = (int)u; const V fu = N(u - i); const float *q = line + i * 8;
        const V l0 = wasm_v128_load(q), l1 = wasm_v128_load(q + 4); f0[k] = mad(SUB(wasm_v128_load(q + 8), l0), fu, l0); f1[k] = mad(SUB(wasm_v128_load(q + 12), l1), fu, l1);
      }
      if (!any) continue;
      const V c = wasm_v128_load(four), m = wasm_v128_load(mat), g = wasm_v128_load(dust), inv = N(1.f / 255.f);
      const V t0 = wasm_i32x4_shuffle(f0[0], f0[1], 0, 4, 1, 5), t1 = wasm_i32x4_shuffle(f0[2], f0[3], 0, 4, 1, 5), t2 = wasm_i32x4_shuffle(f0[0], f0[1], 2, 6, 3, 7), t3 = wasm_i32x4_shuffle(f0[2], f0[3], 2, 6, 3, 7);
      const V s0 = wasm_i32x4_shuffle(f1[0], f1[1], 0, 4, 1, 5), s1 = wasm_i32x4_shuffle(f1[2], f1[3], 0, 4, 1, 5);
      const V soft = wasm_i64x2_shuffle(t2, t3, 0, 2), up = wasm_i64x2_shuffle(t2, t3, 1, 3), open = wasm_i64x2_shuffle(s0, s1, 0, 2), thin = wasm_i64x2_shuffle(s0, s1, 1, 3);
      const V r = MUL(byteAt(c, 0), inv), gr = MUL(byteAt(c, 8), inv), bl = MUL(byteAt(c, 16), inv);
      const V shine = MUL(byteAt(m, 8), inv), through = MUL(byteAt(m, 16), inv), fuzz = MUL(byteAt(m, 24), inv);
      const V pore = mad(byteAt(g, 16), inv, N(-.5f)), strand = mad(byteAt(g, 8), inv, N(-.5f)), cloud = mad(byteAt(g, 0), inv, N(-.5f));
      // Sus poros o sus hebras inclinan un poco cada punto.
      const V dx = mad(MUL(pore, N(.14f)), SUB(N(1.f), fuzz), MUL(MUL(strand, N(.42f)), fuzz)), dy = MUL(cloud, N(.12f));
      const V lit = ADD(wasm_i64x2_shuffle(t0, t1, 0, 2), mad(dx, N(KX), MUL(dy, N(KY))));
      const V nh = MAX(N(0.f), ADD(wasm_i64x2_shuffle(t0, t1, 1, 3), mad(dx, N(HX), MUL(dy, N(HY)))));
      const V dry = smooth(MUL(SUB(MUL(ADD(ADD(r, gr), bl), N(1.f / 3.f)), N(.1f)), N(10.f)));
      const V form = mad(smooth(MUL(ADD(lit, N(.25f)), N(1.f / 1.1f))), N(.23f), N(.89f));
      // Lo que dispersa por dentro: cerca de la sombra y donde el cuerpo es delgado.
      const V back = mad(MAX(N(0.f), mad(lit, N(-.5f), N(.5f))), N(.65f), N(.35f));
      const V inner = MUL(MUL(through, dry), mad(SUB(N(1.f), smooth(MUL(wasm_f32x4_abs(SUB(lit, N(.05f))), N(1.f / .6f)))), N(.22f), MUL(MUL(thin, back), N(.66f))));
      V a4 = MIN(N(1.f), MAX(N(.06f), mad(byteAt(m, 0), inv, MUL(pore, N(.22f))))); a4 = MUL(a4, a4); a4 = MUL(a4, a4);
      const V d = mad(MUL(nh, nh), SUB(a4, N(1.f)), N(1.f)), spec = MUL(DIV(MUL(a4, N(.25f)), MUL(d, d)), shine);
      const V gleam = MUL(MUL(DIV(spec, ADD(spec, N(1.f))), MUL(open, dry)), N(.56f));
      const V rim = MUL(MUL(MUL(MUL(soft, soft), soft), MUL(up, open)), MUL(mad(dry, N(.75f), N(.25f)), mad(fuzz, N(.4f), N(.34f))));
      const V own = MUL(fuzz, N(.6f)), sky = MUL(rim, SUB(N(1.f), own));
      const V same = mad(MUL(MUL(fuzz, MUL(soft, SQRT(soft))), MUL(dry, open)), N(.36f), MUL(MUL(own, rim), N(1.7f)));
      #define TONE(c, base, clear, deep, sun, air) wasm_i32x4_trunc_sat_f32x4(MIN(N(255.f), mad(ADD(ADD(mad(c, mad(form, mad(open, N(clear), N(base)), same), MUL(MUL(MUL(c, SQRT(c)), N(deep)), inner)), MUL(gleam, N(sun))), MUL(sky, N(air))), N(255.f), N(.5f))))
      const V R = TONE(r, .38f, .62f, 1.38f, 1.f, .62f), G = TONE(gr, .28f, .72f, .92f, .97f, .74f), B = TONE(bl, .45f, .55f, .86f, .9f, 1.f);
      const V out = wasm_v128_or(wasm_v128_or(R, wasm_i32x4_shl(G, 8)), wasm_v128_or(wasm_i32x4_shl(B, 16), wasm_v128_and(c, wasm_i32x4_splat((int)0xff000000))));
      u32 done[4]; wasm_v128_store(done, wasm_v128_bitselect(out, c, wasm_u32x4_ge(wasm_u32x4_shr(c, 24), wasm_i32x4_splat(6))));
      for (int k = 0; k < 4 && x + k <= to; k++) p[x + k] = done[k];
    }
  }
}
