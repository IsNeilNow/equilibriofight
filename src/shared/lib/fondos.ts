import cobertura from '../../features/rendering/fondos/cobertura.json';
import { backdropUrl } from './assets';
import { unpack } from './arte';
import { decode } from './bytes';
import { Courier } from './encargos';

declare global {
  interface Window { __fondo?: (stage: string, sheets: Readonly<Record<string, string>>) => void }
}

/** Qué parte de cada lámina hay que pintar. Lo mide scripts/arte/cobertura.py. */
interface RawCover { readonly c: number; readonly v: string; readonly m?: string }
const covers = cobertura as Readonly<Record<string, RawCover>>;
/** Lado de cada cuadrito, en píxeles de la lámina. */
export const CELL = 24;
export interface Cover {
  /** Hay algo a la vista en este rectángulo de la lámina. */
  readonly seen: (x0: number, y0: number, x1: number, y1: number) => boolean;
  /** Ahí no se transparenta nada: se puede pintar sin mezclar. */
  readonly solid: (x0: number, y0: number, x1: number, y1: number) => boolean;
}

export const hasSheet = (name: string): boolean => name in covers;
export function coverOf(name: string): Cover | null {
  const raw = covers[name];
  if (!raw) return null;
  const seen = decode(raw.v);
  const solid = raw.m ? decode(raw.m) : null;
  const rows = Math.floor((seen.length * 8) / raw.c);
  const scan = (bits: Uint8Array, all: boolean) => (x0: number, y0: number, x1: number, y1: number): boolean => {
    const at = (v: number, most: number): number => Math.max(0, Math.min(most, v));
    const [c0, c1] = [at(Math.floor(x0 / CELL), raw.c - 1), at(Math.ceil(x1 / CELL) - 1, raw.c - 1)];
    const [r0, r1] = [at(Math.floor(y0 / CELL), rows - 1), at(Math.ceil(y1 / CELL) - 1, rows - 1)];
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
      const i = r * raw.c + c;
      const on = (bits[i >> 3]! & (1 << (i & 7))) !== 0;
      if (on !== all) return !all;
    }
    return all;
  };
  return { seen: scan(seen, false), solid: solid ? scan(solid, true) : () => false };
}

/* ───────────── Las imágenes: cada lugar viaja en su propio archivo ───────────── */

const SINGLE = import.meta.env.MODE === 'single';
type Sheets = Readonly<Record<string, string>>;
const packs = new Map<string, Promise<Sheets>>();
const courier = new Courier<Sheets>();
if (typeof window !== 'undefined') window.__fondo = courier.receive;
/** Lugares que se conservan por si se vuelve a ellos. */
const KEPT = 3;

function pack(stage: string): Promise<Sheets> {
  const known = packs.get(stage);
  if (known) { packs.delete(stage); packs.set(stage, known); return known; }
  // Si uno que venía en camino salió de la cuenta y se vuelve a pedir, sigue siendo el mismo viaje.
  const work = courier.fetch(stage, `./public/arte/fondos/${stage}.js`);
  work.catch(() => packs.delete(stage));
  packs.set(stage, work);
  if (packs.size > KEPT) packs.delete(packs.keys().next().value!);
  return work;
}
const stageOf = (name: string): string => name.split(/[~-]/)[0]!;

/** Una lámina del escenario, lista para descodificar. */
export async function sheetImage(name: string): Promise<Blob> {
  if (!SINGLE) return (await fetch(backdropUrl(name))).blob();
  const data = (await pack(stageOf(name)))[name];
  if (!data) throw new Error(`Falta el escenario ${name}`);
  return new Blob([await unpack(data)]);
}
/** Adelanta la descarga de un lugar. */
export const fetchStage = (stage: string): void => { if (SINGLE) void pack(stage).catch(() => undefined); };
