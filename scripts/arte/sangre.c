// Líquido de verdad en chico: la altura de un charco sale de la ecuación de su superficie (tensión en la orilla, peso en el centro)
// y el color, de cuánta luz atraviesa y cuánta rebota. gcc -O3 -march=native -ffast-math -shared -fPIC -o sangre.so sangre.c -lm
#include <math.h>
#include <stdint.h>

/** Altura del líquido sobre su huella: curva en la orilla y plana adentro; `k` = 1 / ancho de la orilla al cuadrado. */
void altura(float *h, const uint8_t *m, int w, int al, float k, int vueltas) {
  const float om = 1.86f, d = 1.f / (4.f + k);
  for (int v = 0; v < vueltas; v++) for (int c = 0; c < 2; c++)
    for (int y = 1; y < al - 1; y++) for (int x = 1 + ((y + c) & 1); x < w - 1; x += 2) {
      const long i = (long)y * w + x;
      if (!m[i]) continue;
      h[i] += om * ((h[i - 1] + h[i + 1] + h[i - w] + h[i + w] + 1.f) * d - h[i]);
    }
}
static inline float ss(float a, float b, float x) { float t = (x - a) / (b - a); t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3.f - 2.f * t); }
/** Lo que rodea a la sangre: una ventana grande arriba a la izquierda, una tira a la derecha y un cielo tenue. */
static inline float lugar(float x, float y, float z, float fuerza, float tumbado, float onda) {
  // En el piso la ventana queda detrás, a media altura; más abajo está la pared, que se refleja tenue.
  const float a = ss(.40f, .56f, .74f - fabsf(x + .42f - .30f * tumbado) * 1.15f) * ss(.34f, .50f, .80f - fabsf(y - .60f) * 1.35f) * (z > -.2f || tumbado > .5f);
  const float pared = tumbado * .85f * ss(.60f, .76f, onda) * ss(.10f, .30f, y) * (1.f - ss(.42f, .58f, y));
  const float b = ss(.0f, .06f, .10f - fabsf(x - .72f)) * ss(.0f, .2f, .55f - fabsf(y - .10f));
  return fuerza * (a + b * .30f) + pared + (.30f + .34f * y + .10f * z) * (1.f - .8f * tumbado);
}
/**
 * `n`: relieve ya derivado (dx, dy), `g`: grosor 0..1, `tumbado`: 0 visto de frente, 1 tendido en el piso y visto casi de canto.
 * Sale color y opacidad en 0..1; lo delgado deja pasar algo de lo que hay detrás.
 */
void tinta(float *o, const float *dx, const float *dy, const float *g, const float *orilla, const float *onda, long n, float tumbado, float fuerza, float claro) {
  #pragma omp parallel for
  for (long i = 0; i < n; i++) {
    const float gr = g[i];
    if (gr <= 0.f) { o[i * 4] = o[i * 4 + 1] = o[i * 4 + 2] = o[i * 4 + 3] = 0; continue; }
    float nx = -dx[i], ny = dy[i], nz = 1.f, l = 1.f / sqrtf(nx * nx + ny * ny + 1.f);
    nx *= l; ny *= l; nz *= l;
    // Hacia dónde mira quien ve: de frente, o inclinado sobre el piso.
    const float vy = -.94f * tumbado, vz = sqrtf(1.f - vy * vy), nv = fmaxf(.02f, ny * vy + nz * vz);
    const float rx = 2.f * nv * nx, ry = 2.f * nv * ny - vy, rz = 2.f * nv * nz - vz;
    // En el piso, arriba es la normal: se cambia de ejes para mirar el mismo lugar.
    const float ex = rx, ey = tumbado > .5f ? rz : ry, ez = tumbado > .5f ? -ry : rz;
    float f = 1.f - nv; f = f * f * f * f * f; f = .035f + .72f * f;
    const float lu = fmaxf(0.f, nx * -.46f + ny * .60f + nz * .66f), hondo = ss(.0f, .85f, gr), fino = 1.f - ss(.0f, .22f, gr);
    float r = (.78f - .33f * hondo) * claro, v = .030f - .020f * hondo, a = .040f - .018f * hondo;
    const float d = (.46f + .62f * lu) * (1.f + (onda[i] - .5f) * .34f * hondo);
    r *= d; v *= d; a *= d;
    // La luz que entra por el lado contrario sale por lo delgado.
    const float cruza = fmaxf(0.f, nx * .46f - ny * .60f) * (1.f - hondo * .7f);
    r += cruza * .34f; v += cruza * .012f; a += cruza * .010f;
    const float s = lugar(ex, ey, ez, fuerza, tumbado, onda[i]) * f;
    const float linea = ss(.0f, 1.f, orilla[i]);
    r = r * (.30f + .70f * linea) + s; v = v * (.25f + .75f * linea) + s * .90f; a = a * (.3f + .7f * linea) + s * .88f;
    o[i * 4 + 2] = r; o[i * 4 + 1] = v; o[i * 4] = a; o[i * 4 + 3] = fminf(1.f, (.80f + .20f * hondo) * (1.f - .10f * fino) + s);
  }
}
