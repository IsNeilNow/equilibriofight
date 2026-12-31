import * as THREE from 'three';
import type { Cover } from '../../../shared/lib/fondos';
import { SHEET, toX, toY } from './aire';
import type { Zone } from './zonas';

/** Qué hace un trozo de lámina además de estar pintado. */
export const TRAIT = { sway: 1, glow: 2, water: 4, caustic: 8, crowd: 16 } as const;

export interface Fabric {
  /** Cercanía de cada punto (o de toda la capa). */
  readonly near: number | ((x: number, y: number) => number);
  readonly zones?: readonly Zone[];
  /** Agrandada para que sobre orilla cuando se desplaza. */
  readonly scale?: number;
  /** Rectángulo de la hoja que ocupa, si viene recortada. */
  readonly box?: readonly [number, number, number, number];
  readonly grid?: readonly [number, number];
  /** Cada persona se mueve por su cuenta: nada se puede juntar. */
  readonly crowd?: boolean;
  /** Se ven cáusticas; si no, esos puntos no hacen nada especial. */
  readonly caustics?: boolean;
}

/** Un pedazo de lámina que se pinta de una sola vez, con el sombreado que le alcanza. */
export interface Patch {
  /** Nada se transparenta: se pinta sin mezclar y tapa lo que tiene detrás. */
  readonly whole: boolean;
  readonly traits: number;
  readonly geometry: THREE.BufferGeometry;
}

/** Lo que cada nudo de la malla sabe de sí mismo. */
interface Knots { readonly near: Float32Array; readonly sway: Float32Array; readonly glow: Float32Array; readonly water: Float32Array; readonly traits: Uint8Array }
/** Rectángulo de cuadritos: columnas y filas, la última sin incluir. */
interface Rect { readonly c0: number; readonly r0: number; readonly c1: number; r1: number }

const SAME = 1e-5;
const several = (traits: number): boolean => (traits & (traits - 1)) !== 0;

/** Le pregunta a cada zona qué le toca a los nudos que abarca. */
function dressKnots({ near, zones = [], scale = 1, caustics = false }: Fabric, cols: number, rows: number, px: (col: number) => number, py: (row: number) => number): Knots {
  const count = (cols + 1) * (rows + 1);
  const knots: Knots = { near: new Float32Array(count), sway: new Float32Array(count * 4), glow: new Float32Array(count * 3), water: new Float32Array(count * 3), traits: new Uint8Array(count) };
  const reach = new Float32Array(count);
  for (let row = 0; row <= rows; row++) for (let col = 0; col <= cols; col++) knots.near[row * (cols + 1) + col] = typeof near === 'number' ? near : near(px(col), py(row));
  const stepX = px(1) - px(0);
  const stepY = py(1) - py(0);
  for (const zone of zones) {
    const [x0, y0, x1, y1] = zone.box;
    const [first, last] = [Math.max(0, Math.ceil((x0 - px(0)) / stepX)), Math.min(cols, Math.floor((x1 - px(0)) / stepX))];
    const [top, bottom] = [Math.max(0, Math.ceil((y0 - py(0)) / stepY)), Math.min(rows, Math.floor((y1 - py(0)) / stepY))];
    for (let row = top; row <= bottom; row++) for (let col = first; col <= last; col++) {
      const i = row * (cols + 1) + col;
      const x = px(col);
      const y = py(row);
      if (zone.near) knots.near[i] = zone.near(x, y, knots.near[i]!);
      if (zone.sway) {
        const [dx, dy, phase, speed] = zone.sway(x, y);
        const size = Math.hypot(dx, dy);
        if (size > reach[i]!) { reach[i] = size; knots.traits[i]! |= TRAIT.sway; knots.sway.set([(dx / SHEET.scale) * scale, (dy / SHEET.scale) * scale, phase, speed], i * 4); }
      }
      if (zone.glow) {
        const [amount, phase, style] = zone.glow(x, y);
        if (amount > knots.glow[i * 3]!) { knots.traits[i]! |= TRAIT.glow; knots.glow.set([amount, phase, style], i * 3); }
      }
      if (zone.water) {
        const [ripple, caustic, floor] = zone.water(x, y);
        if (ripple > knots.water[i * 3]!) { knots.traits[i]! |= TRAIT.water; knots.water[i * 3] = ripple; }
        if (caustics && caustic > knots.water[i * 3 + 1]!) { knots.traits[i]! |= TRAIT.caustic; knots.water[i * 3 + 1] = caustic; knots.water[i * 3 + 2] = floor; }
      }
    }
  }
  return knots;
}

/**
 * Teje la malla de una lámina, solo donde hay dibujo a la vista. Lo que no se mueve se junta en rectángulos grandes
 * —miles de triángulos chiquitos cuestan más que la propia pintura— y cada comportamiento va aparte, para que
 * el agua no le cueste al cielo ni el vaivén a la pared.
 */
export function weave(cover: Cover | null, fabric: Fabric, knot: number): Patch[] {
  const { box = [0, 0, SHEET.width, SHEET.height], grid, scale = 1, crowd = false } = fabric;
  const [left, top, right, bottom] = box;
  const [cols, rows] = grid ?? [Math.ceil((right - left) / knot), Math.ceil((bottom - top) / knot)];
  const cell = { w: (right - left) / cols, h: (bottom - top) / rows };
  const knots = dressKnots(fabric, cols, rows, (col) => left + col * cell.w, (row) => top + row * cell.h);
  const { near } = knots;
  const at = (col: number, row: number): number => row * (cols + 1) + col;

  /** Cuadritos con vida propia, y rectángulos quietos; de cada uno, macizos aparte de los que tienen orilla. */
  const lively = new Map<string, { whole: boolean; traits: number; rects: Rect[] }>();
  const still: Record<'true' | 'false', Rect[]> = { true: [], false: [] };
  const put = (whole: boolean, traits: number, rect: Rect): void => {
    const key = `${traits}/${whole}`;
    let group = lively.get(key);
    if (!group) lively.set(key, (group = { whole, traits, rects: [] }));
    group.rects.push(rect);
  };
  /** Rectángulos que todavía pueden crecer hacia abajo. */
  let growing = new Map<string, Rect>();
  for (let row = 0; row < rows; row++) {
    const next = new Map<string, Rect>();
    for (let col = 0; col < cols; col++) {
      const x = col * cell.w;
      const y = row * cell.h;
      if (cover && !cover.seen(x, y, x + cell.w, y + cell.h)) continue;
      const isWhole = (c: number): boolean => !cover || cover.solid(c * cell.w, y, (c + 1) * cell.w, y + cell.h);
      const traitsOf = (c: number): number => (crowd ? TRAIT.crowd : 0) | knots.traits[at(c, row)]! | knots.traits[at(c + 1, row)]! | knots.traits[at(c, row + 1)]! | knots.traits[at(c + 1, row + 1)]!;
      const whole = isWhole(col);
      const traits = traitsOf(col);
      if (traits !== 0) { put(whole, traits, { c0: col, r0: row, c1: col + 1, r1: row + 1 }); continue; }
      // Quieto: se estira hacia la derecha mientras siga igual y a la misma distancia.
      const [high, low] = [near[at(col, row)]!, near[at(col, row + 1)]!];
      const level = (c: number): boolean => Math.abs(near[at(c + 1, row)]! - high) < SAME && Math.abs(near[at(c + 1, row + 1)]! - low) < SAME;
      let end = col + 1;
      if (level(col)) {
        while (end < cols && level(end) && traitsOf(end) === 0 && isWhole(end) === whole && (!cover || cover.seen(end * cell.w, y, (end + 1) * cell.w, y + cell.h))) end++;
      }
      const flat = Math.abs(high - low) < SAME && level(col);
      const key = `${col}/${end}/${whole}/${high.toFixed(5)}`;
      const above = flat ? growing.get(key) : undefined;
      if (above) { above.r1 = row + 1; next.set(key, above); } else {
        const rect: Rect = { c0: col, r0: row, c1: end, r1: row + 1 };
        still[`${whole}`].push(rect);
        if (flat) next.set(key, rect);
      }
      col = end - 1;
    }
    growing = next;
  }

  // Los pocos que hacen varias cosas a la vez comparten un solo sombreado: menos cambios entre uno y otro.
  const groups: { whole: boolean; traits: number; rects: Rect[] }[] = [];
  let all = 0;
  for (const { traits } of lively.values()) if (several(traits)) all |= traits;
  for (const whole of [true, false]) {
    if (still[`${whole}`].length > 0) groups.push({ whole, traits: 0, rects: still[`${whole}`] });
    const mixed: Rect[] = [];
    for (const group of lively.values()) {
      if (group.whole !== whole) continue;
      if (several(group.traits)) mixed.push(...group.rects); else groups.push(group);
    }
    if (mixed.length > 0) groups.push({ whole, traits: all, rects: mixed });
  }

  const middle = toY(SHEET.height / 2);
  return groups.map(({ whole, traits, rects }) => {
    const names = new Map<number, number>();
    const used: number[] = [];
    const nameOf = (col: number, row: number): number => {
      const i = at(col, row);
      let name = names.get(i);
      if (name === undefined) { name = names.size; names.set(i, name); used.push(col, row); }
      return name;
    };
    const index = rects.flatMap(({ c0, r0, c1, r1 }) => { const [a, b, c, d] = [nameOf(c0, r0), nameOf(c1, r0), nameOf(c0, r1), nameOf(c1, r1)]; return [a, c, b, b, c, d]; });
    const count = names.size;
    const geometry = new THREE.BufferGeometry();
    const add = (name: string, size: number, fill: (out: Float32Array, k: number, i: number, col: number, row: number) => void): void => {
      const data = new Float32Array(count * size);
      for (let k = 0; k < count; k++) { const col = used[k * 2]!; const row = used[k * 2 + 1]!; fill(data, k * size, at(col, row), col, row); }
      geometry.setAttribute(name, new THREE.BufferAttribute(data, size));
    };
    const copy = (from: Float32Array, size: number) => (out: Float32Array, k: number, i: number): void => { for (let j = 0; j < size; j++) out[k + j] = from[i * size + j]!; };
    add('position', 3, (out, k, _, col, row) => { out[k] = toX(left + col * cell.w) * scale; out[k + 1] = middle + (toY(top + row * cell.h) - middle) * scale; });
    add('uv', 2, (out, k, _, col, row) => { out[k] = col / cols; out[k + 1] = row / rows; });
    add('aNear', 1, (out, k, i) => { out[k] = near[i]!; });
    if (traits & TRAIT.sway) add('aSway', 4, copy(knots.sway, 4));
    if (traits & TRAIT.glow) add('aGlow', 3, copy(knots.glow, 3));
    if (traits & (TRAIT.water | TRAIT.caustic)) add('aWater', 3, copy(knots.water, 3));
    geometry.setIndex(index);
    return { whole, traits, geometry };
  });
}

/** Lo que se sigue pintando más allá de la hoja, en unidades: a los lados y hacia arriba. */
const HEM = { side: 14, top: 8 } as const;
/**
 * Lo que solo hace falta cuando la cámara gira: la orilla de la hoja, estirada hacia afuera para que nunca se vea dónde termina, y (con
 * `hidden`) los cuadritos que de frente tapaba la pared.
 */
export function hem(cover: Cover | null, { near, grid, scale = 1 }: Fabric, knot: number, hidden: boolean): THREE.BufferGeometry {
  const [cols, rows] = grid ?? [Math.ceil(SHEET.width / knot), Math.ceil(SHEET.height / knot)];
  const cell = { w: SHEET.width / cols, h: SHEET.height / rows };
  const middle = toY(SHEET.height / 2);
  const [position, uv, close, index]: [number[], number[], number[], number[]] = [[], [], [], []];
  /** Un nudo de la hoja, corrido hacia afuera. */
  const knotAt = (col: number, row: number, dx = 0, dy = 0): number => {
    const [x, y] = [col * cell.w, row * cell.h];
    position.push(toX(x) * scale + dx, middle + (toY(y) - middle) * scale + dy, 0);
    uv.push(col / cols, row / rows);
    // Afuera las paredes siguen hacia la cámara y el piso sigue a su altura: es la misma perspectiva.
    return close.push(typeof near === 'number' ? near : near(x + dx * SHEET.scale, y - dy * SHEET.scale)) - 1;
  };
  const face = (a: number, b: number, c: number, d: number): void => { index.push(a, c, b, b, c, d); };
  const drawn = (col: number, row: number): boolean => !cover || cover.seen(col * cell.w, row * cell.h, (col + 1) * cell.w, (row + 1) * cell.h);
  const painted = (col: number, row: number): boolean => hidden || drawn(col, row);
  if (hidden) for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) if (!drawn(col, row)) face(knotAt(col, row), knotAt(col + 1, row), knotAt(col, row + 1), knotAt(col + 1, row + 1));
  for (const [edge, out] of [[0, -HEM.side], [cols, HEM.side]] as const) {
    const inside = edge === 0 ? 0 : cols - 1;
    for (let row = 0; row < rows; row++) if (painted(inside, row)) face(knotAt(edge, row, out), knotAt(edge, row), knotAt(edge, row + 1, out), knotAt(edge, row + 1));
    if (painted(inside, 0)) face(knotAt(edge, 0, out, HEM.top), knotAt(edge, 0, 0, HEM.top), knotAt(edge, 0, out), knotAt(edge, 0));
  }
  for (let col = 0; col < cols; col++) if (painted(col, 0)) face(knotAt(col, 0, 0, HEM.top), knotAt(col + 1, 0, 0, HEM.top), knotAt(col, 0), knotAt(col + 1, 0));
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setAttribute('aNear', new THREE.Float32BufferAttribute(close, 1));
  geometry.setIndex(index);
  return geometry;
}
