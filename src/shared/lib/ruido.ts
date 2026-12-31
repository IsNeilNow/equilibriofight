/** Ruido procedural que se repite sin costura: de aquí salen los poros de la piel, las hebras del pelo, el grano de la pintura y los bancos de niebla. */
export const GRAIN = 256;

/** Ruido de valor sobre una rejilla de `cells` cuadros que da la vuelta en las orillas; la imagen mide `side` puntos por lado. */
function layer(cells: readonly [number, number], random: () => number, side = GRAIN): Float32Array {
  const [cols, rows] = cells;
  const knots = Float32Array.from({ length: cols * rows }, random);
  const out = new Float32Array(side * side);
  const ease = (t: number): number => t * t * (3 - 2 * t);
  for (let y = 0; y < side; y++) {
    const v = (y / side) * rows;
    const r0 = Math.floor(v);
    const fy = ease(v - r0);
    const [top, low] = [r0 * cols, ((r0 + 1) % rows) * cols];
    for (let x = 0; x < side; x++) {
      const u = (x / side) * cols;
      const c0 = Math.floor(u);
      const c1 = (c0 + 1) % cols;
      const fx = ease(u - c0);
      const a = knots[top + c0]! + (knots[top + c1]! - knots[top + c0]!) * fx;
      const b = knots[low + c0]! + (knots[low + c1]! - knots[low + c0]!) * fx;
      out[y * side + x] = a + (b - a) * fy;
    }
  }
  return out;
}
/** Suma de capas, cada una con la mitad de fuerza que la anterior, extendida de 0 a 1. */
function pile(cells: readonly (readonly [number, number])[], random: () => number): Float32Array {
  const sum = new Float32Array(GRAIN * GRAIN);
  cells.forEach((size, i) => layer(size, random).forEach((v, at) => { sum[at]! += v / 2 ** i; }));
  let [low, high] = [Infinity, -Infinity];
  for (const v of sum) { if (v < low) low = v; if (v > high) high = v; }
  return sum.map((v) => (v - low) / (high - low));
}
const seeded = (seed: number) => (): number => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

/** Imagen de las manchas: cuántas unidades de ruido abarca y cuántos puntos mide por lado (el doble donde hay tarjeta gráfica). */
export const SPOTS = 16;
export const SPOTS_SIDE = 512;
/** Carriles por unidad por donde escurre la sangre. */
const LANES = 6;
/**
 * Las cuentas largas de la sangre y los moretones, ya hechas: rojo, ruido suelto; verde, la mancha que se junta arriba y escurre por
 * carriles; azul, tres capas de ruido. Sin tarjeta gráfica, una lectura sustituye a una docena de cuentas por punto.
 */
export function spots(side = SPOTS_SIDE): Uint8Array<ArrayBuffer> {
  const random = seeded(1907);
  const unit = side / SPOTS;
  const at = (cells: number): Float32Array => layer([cells, cells], random, side);
  const [one, two, three, left, down] = [at(SPOTS), at(37), at(85), at(26), at(26)];
  const out = new Uint8Array(side * side * 4);
  const base = new Float32Array(side * side);
  const wrap = side - 1;
  for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) {
    const i = y * side + x;
    // Torcer un poco el ruido con otro ruido quita lo cuadrado de la rejilla.
    const u = (x + Math.round((left[i]! - 0.5) * unit * 0.9)) & wrap;
    const v = (y + Math.round((down[i]! - 0.5) * unit * 0.9)) & wrap;
    base[i] = one[v * side + u]! * 0.62 + two[v * side + u]! * 0.26 + three[i]! * 0.12;
    out[i * 4] = Math.round(one[i]! * 255);
    out[i * 4 + 2] = Math.round((one[i]! * 0.58 + two[i]! * 0.28 + three[i]! * 0.14) * 255);
    out[i * 4 + 3] = 255;
  }
  const lanes = Float32Array.from({ length: SPOTS * LANES }, random);
  for (let x = 0; x < side; x++) {
    const across = (x / unit) * LANES;
    const lane = lanes[Math.floor(across)]!;
    const thin = Math.max(0, 1 - Math.abs((across % 1) - 0.5) * 2.4);
    // Unos carriles escurren mucho, otros casi nada.
    const fade = (lane > 0.45 ? 0.05 + 0.5 * (1 - lane) : 1.4) / unit;
    let run = 0;
    // De arriba abajo, dos vueltas: la imagen se repite.
    for (let step = side * 2 - 1; step >= 0; step--) {
      const i = (step & wrap) * side + x;
      run = Math.max(base[i]!, run - fade);
      if (step < side) out[i * 4 + 1] = Math.round(Math.max(base[i]!, run - (1 - thin) * 0.12) * 255);
    }
  }
  return out;
}

let made: Uint8Array<ArrayBuffer> | null = null;
/** RGBA: nubes anchas, hebras a lo largo de y, poros finos y grano suelto. */
export function grain(): Uint8Array<ArrayBuffer> {
  if (made) return made;
  const random = seeded(4711);
  const clouds = pile([[4, 4], [8, 8], [16, 16], [32, 32]], random);
  const strands = pile([[64, 9], [128, 20], [128, 40]], random);
  const pores = pile([[48, 48], [96, 96]], random);
  made = new Uint8Array(GRAIN * GRAIN * 4);
  for (let i = 0; i < GRAIN * GRAIN; i++) {
    made[i * 4] = Math.round(clouds[i]! * 255);
    made[i * 4 + 1] = Math.round(strands[i]! * 255);
    made[i * 4 + 2] = Math.round(pores[i]! * 255);
    made[i * 4 + 3] = Math.floor(random() * 256);
  }
  return made;
}
