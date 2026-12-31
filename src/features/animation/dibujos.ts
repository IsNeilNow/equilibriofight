import { decode } from '../../shared/lib/bytes';
import type { CharacterId } from '../characters/types';
import contornos from './contornos.json';
import { NEUTRAL, type SpriteState } from './pose';
import { CUT_PARTS, PART_IDS, type PartId } from './piezas';

/** Dibujo: medidas [ancho, alto, x e y de los pies desde abajo a la izquierda, cabeza x, cabeza y] en píxeles; centros por pieza y cortes en centésimas de unidad. */
interface RawDrawing { readonly m: readonly [number, number, number, number, number, number]; readonly z: readonly number[]; readonly c: readonly number[] }
/** Animación: duración, si se repite, si es un golpe (tiempo 0..3) y sus dibujos [momento, dibujo, x, y, giro]. */
interface RawClip { readonly d: number; readonly l: 0 | 1; readonly m: 0 | 1; readonly f: readonly (readonly [number, number, number, number, number])[] }
/** `tonos` = de qué color es cada punto; `luz` = la luz de los colores oscuros. Solo hacen falta para repintar. */
export type SheetKind = 'cuadros' | 'zonas' | 'bajo' | 'huesos' | 'rotos' | 'tonos' | 'luz' | 'volumen';
type PackSizes = Readonly<Record<Exclude<SheetKind, 'volumen'>, readonly number[]>> & { readonly volumen?: readonly number[] };
interface Reel { readonly paquete: PackSizes; /** En qué tomo va cada dibujo: 0 lo de siempre, 1 golpes, 2 escenas. */ readonly tomos: readonly (0 | 1 | 2)[]; readonly imgs: readonly RawDrawing[]; /** Los que saben a qué distancia está cada punto. */ readonly hondos?: readonly number[]; readonly clips: Readonly<Record<string, RawClip>>; readonly huesos: readonly number[] }

/** Generado por scripts/arte/empaca.py a partir del motor de dibujo. */
const files = import.meta.glob<Reel>('./dibujos/*.json', { eager: true, import: 'default' });
const reel = (id: CharacterId): Reel => {
  const found = files[`./dibujos/${id}.json`];
  if (!found) throw new Error(`Faltan los dibujos de ${id}`);
  return found;
};

/** Píxeles de cada dibujo que equivalen a una unidad del escenario. */
export const PIXELS_PER_UNIT = 290;
const HIDDEN = 999;

export interface Drawing { readonly w: number; readonly h: number; readonly ax: number; readonly ay: number; readonly head: readonly [number, number] }
const drawings = new Map<string, Drawing>();
/** Medidas en unidades del escenario; la cabeza se mide desde los pies. */
export function drawing(id: CharacterId, frame: number): Drawing {
  const key = `${id}/${frame}`;
  const cached = drawings.get(key);
  if (cached) return cached;
  const [w, h, ax, ay, hx, hy] = (reel(id).imgs[frame] ?? reel(id).imgs[0]!).m;
  const u = PIXELS_PER_UNIT;
  const made: Drawing = { w: w / u, h: h / u, ax: ax / u, ay: ay / u, head: [(hx - ax) / u, (h - hy - ay) / u] };
  drawings.set(key, made);
  return made;
}
export const drawingCount = (id: CharacterId): number => reel(id).imgs.length;
const carved = new Map<CharacterId, ReadonlySet<number>>();
/** ¿Este dibujo trae la profundidad de su escultura? Con ella la cámara puede girar a su alrededor. */
export function hasDepth(id: CharacterId, frame: number): boolean {
  let known = carved.get(id);
  if (!known) carved.set(id, (known = new Set(reel(id).hondos ?? [])));
  return known.has(frame);
}
/** Bytes de cada imagen dentro del paquete del luchador, en orden. */
export const packSizes = (id: CharacterId): PackSizes => reel(id).paquete;
/** Tomo en el que viaja cada dibujo. */
export const drawingGroups = (id: CharacterId): readonly (0 | 1 | 2)[] => reel(id).tomos;
/** Tamaño en píxeles de un dibujo, tal como se guardó. */
export const pixelSize = (id: CharacterId, frame: number): readonly [number, number] => { const { m } = reel(id).imgs[frame] ?? reel(id).imgs[0]!; return [m[0], m[1]]; };
/** Franjas de arriba abajo en que se midió cada dibujo. Lo mide scripts/arte/contornos.py. */
export const BANDS = 14;
const outlines = new Map<CharacterId, Uint8Array>();
/** Hasta dónde llega la figura en cada franja: [izquierda, derecha] en 255 partes del ancho del dibujo. */
export function bandsOf(id: CharacterId, frame: number): Uint8Array {
  let bytes = outlines.get(id);
  if (!bytes) outlines.set(id, (bytes = decode((contornos as Readonly<Record<CharacterId, string>>)[id])));
  return bytes.subarray(frame * BANDS * 2, (frame + 1) * BANDS * 2);
}
export const boneFrames = (id: CharacterId): readonly number[] => reel(id).huesos;

/** Centro de una pieza respecto a los pies, o null si ese dibujo la tapa. */
export function partCenter(id: CharacterId, frame: number, part: PartId): readonly [number, number] | null {
  const z = reel(id).imgs[frame]?.z;
  const i = PART_IDS.indexOf(part) * 2;
  return !z || z[i] === HIDDEN ? null : [z[i]! / 100, z[i + 1]! / 100];
}
/** Cortes [x, y, radio, ángulo] en el orden de CUT_PARTS. */
export function cutsOf(id: CharacterId, frame: number): readonly (readonly [number, number, number, number])[] {
  const c = reel(id).imgs[frame]?.c ?? [];
  return CUT_PARTS.map((_, i) => [(c[i * 4] ?? 0) / 100, (c[i * 4 + 1] ?? 0) / 100, (c[i * 4 + 2] ?? 0) / 100, c[i * 4 + 3] ?? 0]);
}

/** Gestos de la historia: ahí nadie pierde un miembro, así que no llevan el dibujo de debajo. */
export const STORY_CLIPS: ReadonlySet<string> = new Set(['habla', 'habla-e', 'habla-t', 'habla-f', 'rie', 'sorpresa', 'piensa', 'pena', 'amor', 'harto', 'llora', 'presume', 'zukon']);
export const clipIds = (id: CharacterId): readonly string[] => Object.keys(reel(id).clips);
export const hasDrawnClip = (id: CharacterId, clip: string): boolean => clip in reel(id).clips;
export const isLoop = (id: CharacterId, clip: string): boolean => reel(id).clips[clip]?.l === 1;
export const drawnDuration = (id: CharacterId, clip: string): number => reel(id).clips[clip]?.d ?? 40;
/** Cuántos dibujos tiene. */
export const drawnCount = (id: CharacterId, clip: string): number => reel(id).clips[clip]?.f.length ?? 0;
/** Dibujos que usa una animación, para tenerlos listos antes de que empiece. */
export const framesOf = (id: CharacterId, clip: string): readonly number[] => [...new Set((reel(id).clips[clip]?.f ?? []).map((f) => f[1]))];

const reaches = new Map<string, { readonly left: number; readonly right: number; readonly top: number }>();
/** Hasta dónde llega el cuerpo en toda la animación, en unidades desde los pies: a los lados y hacia arriba. */
export function reachOf(id: CharacterId, clip: string): { readonly left: number; readonly right: number; readonly top: number } {
  const key = `${id}/${clip}`;
  let reach = reaches.get(key);
  if (!reach) {
    const boxes = (reel(id).clips[clip]?.f ?? []).map(([, frame, x, y]) => { const { w, h, ax, ay } = drawing(id, frame); return { left: x - ax, right: x + w - ax, top: y + h - ay }; });
    reach = boxes.length === 0 ? { left: -0.5, right: 0.5, top: 2.2 } : { left: Math.min(...boxes.map((b) => b.left)), right: Math.max(...boxes.map((b) => b.right)), top: Math.max(...boxes.map((b) => b.top)) };
    reaches.set(key, reach);
  }
  return reach;
}

/** Momentos repartidos de una animación, de principio a fin. */
export function stripTimes(id: CharacterId, clip: string, count: number): readonly number[] {
  const data = reel(id).clips[clip];
  if (!data) return [];
  const end = data.f.some((f) => f[0] > 1) ? 3 : 1;
  return Array.from({ length: count }, (_, i) => (i / (data.l ? count : count - 1)) * end);
}

/** Grosor de cada pieza alrededor de su centro: con ellas se sabe dónde toca el piso un cuerpo girado. */
const GIRTH: Readonly<Partial<Record<PartId, number>>> = { cabeza: 0.17, torso: 0.16, 'mano-a': 0.05, 'mano-b': 0.05, 'pierna-a': 0.06, 'pierna-b': 0.06, 'pie-a': 0.05, 'pie-b': 0.05 };
/** Altura de la cadera: de ahí gira el dibujo. */
export const CENTER = 0.98;
/** Lo más bajo de un dibujo girado, contado desde su cadera. */
export function lowest(id: CharacterId, frame: number, rot: number): number {
  const [sin, cos] = [Math.sin((rot * Math.PI) / 180), Math.cos((rot * Math.PI) / 180)];
  let low = 0;
  for (const [part, girth] of Object.entries(GIRTH) as [PartId, number][]) {
    const at = partCenter(id, frame, part);
    if (at) low = Math.min(low, at[0] * sin + (at[1] - CENTER) * cos - girth);
  }
  return low;
}

/** `time`: 0..1 en animaciones normales y ciclos, 0..3 en golpes. */
export function sampleDrawn(id: CharacterId, clip: string, time: number): SpriteState {
  const data = reel(id).clips[clip];
  if (!data || data.f.length === 0) return NEUTRAL;
  const { f, l } = data;
  const t = l ? ((time % 1) + 1) % 1 : time;
  let at = 0;
  while (at + 1 < f.length && f[at + 1]![0] <= t + 1e-6) at++;
  const now = f[at]!;
  const next = f[at + 1] ?? (l ? f[0] : undefined);
  if (!next) return { ...NEUTRAL, frame: now[1], x: now[2], y: now[3], rot: now[4] };
  // La colocación (saltos, giros) sigue avanzando entre dibujo y dibujo; en un ciclo, el último sigue hacia el primero por el lado corto.
  const until = at + 1 < f.length ? next[0] : 1;
  const k = Math.max(0, Math.min(1, (t - now[0]) / (until - now[0] || 1)));
  const mix = (i: 2 | 3): number => now[i] + (next[i] - now[i]) * k;
  const turn = next[4] - now[4];
  return { ...NEUTRAL, frame: now[1], x: mix(2), y: mix(3), rot: now[4] + (l ? turn - 360 * Math.round(turn / 360) : turn) * k };
}
