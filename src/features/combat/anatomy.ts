import { partCenter } from '../animation/dibujos';
import { PART_IDS, type PartId } from '../animation/piezas';
import type { CharacterId, HitBox } from '../characters/types';

/** Las zonas golpeables: las piezas dibujadas más cuello y abdomen, que se calculan entre ellas. */
export type ZoneId = Exclude<PartId, 'cola'> | 'cuello' | 'abdomen';
export const ZONE_IDS: readonly ZoneId[] = [...PART_IDS.filter((p): p is Exclude<PartId, 'cola'> => p !== 'cola'), 'cuello', 'abdomen'];
export type ZoneState = 'sano' | 'herido' | 'roto' | 'perdido';
export type ZoneDamage = Partial<Record<ZoneId, number>>;

/** Daño acumulado (fracción de la vida máxima) a partir del cual una zona cambia de estado. */
const HURT_AT = 0.07;
const BROKEN_AT = 0.17;

/** Al cortar una articulación se va todo lo que cuelga de ella. */
const HANGING: Readonly<Partial<Record<PartId, readonly PartId[]>>> = {
  'brazo-a': ['antebrazo-a', 'mano-a'], 'antebrazo-a': ['mano-a'], 'brazo-b': ['antebrazo-b', 'mano-b'], 'antebrazo-b': ['mano-b'],
  'muslo-a': ['pierna-a', 'pie-a'], 'pierna-a': ['pie-a'], 'muslo-b': ['pierna-b', 'pie-b'], 'pierna-b': ['pie-b'],
};
export const expandCut = (cut: readonly (PartId | 'todo')[]): PartId[] =>
  cut.includes('todo') ? [...PART_IDS] : [...new Set((cut as readonly PartId[]).flatMap((part) => [part, ...(HANGING[part] ?? [])]))];

export type LimbId = 'brazo-a' | 'brazo-b' | 'pierna-a' | 'pierna-b';
const LIMB_PARTS: Readonly<Record<LimbId, readonly ZoneId[]>> = {
  'brazo-a': ['brazo-a', 'antebrazo-a', 'mano-a'], 'brazo-b': ['brazo-b', 'antebrazo-b', 'mano-b'],
  'pierna-a': ['muslo-a', 'pierna-a', 'pie-a'], 'pierna-b': ['muslo-b', 'pierna-b', 'pie-b'],
};
/** A qué miembro pertenece una zona; el tronco y la cabeza no tienen. */
export const limbOf = (zone: ZoneId): LimbId | null => (Object.keys(LIMB_PARTS) as LimbId[]).find((limb) => LIMB_PARTS[limb].includes(zone)) ?? null;
/** Por dónde se corta un miembro en plena pelea: codo o rodilla. El resto queda para los remates. */
export const cutPoint = (limb: LimbId): PartId => (limb.startsWith('brazo') ? (`antebrazo-${limb.slice(-1)}` as PartId) : (limb as PartId));

export interface Body { readonly zones: ZoneDamage; readonly lost: readonly PartId[] }
export const limbDamage = (body: Body, limb: LimbId): number => LIMB_PARTS[limb].reduce((sum, zone) => sum + (body.zones[zone] ?? 0), 0);
export const isMissing = (body: Body, limb: LimbId): boolean => body.lost.includes(cutPoint(limb));

export function zoneState(body: Body, zone: ZoneId): ZoneState {
  if ((body.lost as readonly string[]).includes(zone)) return 'perdido';
  const damage = body.zones[zone] ?? 0;
  return damage >= BROKEN_AT ? 'roto' : damage >= HURT_AT ? 'herido' : 'sano';
}

/** Lo que más se nota: hasta 40 % más de daño donde ya está roto y 40 % menos al pegar con lo roto. */
export const SORE_BONUS = 0.4;
export const WEAK_PENALTY = 0.4;
const HEAD: readonly ZoneId[] = ['cabeza', 'cuello'];
const TRUNK: readonly ZoneId[] = ['torso', 'abdomen'];
/** Qué tan castigada está la región de una zona: 0 = entera, 1 = rota. */
export function wearOf(body: Body, zone: ZoneId): number {
  const limb = limbOf(zone);
  const region = limb ? LIMB_PARTS[limb] : HEAD.includes(zone) ? HEAD : TRUNK;
  const total = region.reduce((sum, z) => sum + (body.zones[z] ?? 0), 0);
  return Math.min(1, Math.max(0, total - HURT_AT * 0.5) / (BROKEN_AT * (limb ? 1.1 : 1.6)));
}
/** Multiplica el daño que entra en una zona ya lastimada. */
export const soreness = (body: Body, zone: ZoneId): number => 1 + SORE_BONUS * wearOf(body, zone);
/** Multiplica el daño que hace un golpe según cómo está la parte del cuerpo con que se da. */
export function weakness(body: Body, id: CharacterId, frame: number, hit: HitBox, hold: boolean): { factor: number; zone: ZoneId } {
  if (hold) {
    const [a, b] = [wearOf(body, 'brazo-a'), wearOf(body, 'brazo-b')];
    return { factor: 1 - WEAK_PENALTY * ((a + b) / 2), zone: a > b ? 'brazo-a' : 'brazo-b' };
  }
  const part = strikingPart(id, frame, hit, body.lost);
  const zone: ZoneId = part === null || part === 'cola' ? 'torso' : part;
  return { factor: 1 - WEAK_PENALTY * wearOf(body, zone), zone };
}

const TIPS = [['mano-a', 'brazo-a'], ['mano-b', 'brazo-b'], ['pie-a', 'pierna-a'], ['pie-b', 'pierna-b']] as const;
/** Miembro que llega más lejos en el dibujo del impacto. */
export function strikingLimb(id: CharacterId, frame: number): LimbId | null {
  let best: LimbId | null = null;
  let reach = -Infinity;
  for (const [tip, limb] of TIPS) {
    const x = partCenter(id, frame, tip)?.[0] ?? -Infinity;
    if (x > reach) [reach, best] = [x, limb];
  }
  return best;
}
const STRIKERS: readonly PartId[] = ['mano-a', 'mano-b', 'antebrazo-a', 'antebrazo-b', 'pie-a', 'pie-b', 'pierna-a', 'pierna-b', 'cabeza'];
/** Pieza que de verdad pega en ese dibujo: la que llega más lejos cerca de la caja del golpe. */
function strikingPart(id: CharacterId, frame: number, hit: HitBox, lost: readonly PartId[]): PartId | null {
  let best: PartId | null = null;
  let score = Infinity;
  for (const part of STRIKERS) {
    const at = lost.includes(part) ? null : partCenter(id, frame, part);
    if (!at) continue;
    const outside = Math.hypot(Math.max(0, Math.abs(at[0] - hit.x) - hit.w / 2), Math.max(0, Math.abs(at[1] - hit.y) - hit.h / 2));
    const value = outside - at[0] * 0.5;
    if (value < score) [score, best] = [value, part];
  }
  return best;
}
/** Dónde está esa pieza, relativo a los pies. */
export function strikePoint(id: CharacterId, frame: number, hit: HitBox, lost: readonly PartId[]): readonly [number, number] | null {
  const part = strikingPart(id, frame, hit, lost);
  return part && partCenter(id, frame, part);
}
/** Si el miembro con el que pega ya no está, el golpe llega corto y débil. */
export const strikesWithMissing = (body: Body, id: CharacterId, frame: number): boolean => {
  if (body.lost.length === 0) return false;
  const limb = strikingLimb(id, frame);
  return limb !== null && isMissing(body, limb);
};

/** Cuánto camina con las piernas que le quedan. */
export function mobility(body: Body): number {
  let speed = 1;
  for (const limb of ['pierna-a', 'pierna-b'] as const) {
    if (isMissing(body, limb)) speed *= 0.62;
    else if (limbDamage(body, limb) >= BROKEN_AT) speed *= 0.86;
  }
  return speed;
}
export const missingLeg = (body: Body): boolean => isMissing(body, 'pierna-a') || isMissing(body, 'pierna-b');
export const missingArm = (body: Body): boolean => isMissing(body, 'brazo-a') || isMissing(body, 'brazo-b');

export interface ZoneBox { readonly zone: ZoneId; readonly x: number; readonly y: number; readonly w: number; readonly h: number }

/** Tamaño aproximado de cada pieza, en unidades. */
const SIZES: Readonly<Record<string, readonly [number, number]>> = { cabeza: [0.46, 0.46], torso: [0.56, 0.62], brazo: [0.24, 0.3], antebrazo: [0.24, 0.26], mano: [0.2, 0.2], muslo: [0.3, 0.42], pierna: [0.24, 0.4], pie: [0.3, 0.18] };
const boxCache = new Map<string, readonly ZoneBox[]>();
/** Cajas de cada zona en un dibujo, respecto a los pies y mirando a la derecha. */
function allBoxes(id: CharacterId, frame: number): readonly ZoneBox[] {
  const key = `${id}/${frame}`;
  const cached = boxCache.get(key);
  if (cached) return cached;
  const boxes: ZoneBox[] = [];
  for (const part of PART_IDS) {
    const center = partCenter(id, frame, part);
    if (part === 'cola' || !center) continue;
    const [x, y] = center;
    const [w, h] = SIZES[part.replace(/-[ab]$/, '')]!;
    if (part !== 'torso') boxes.push({ zone: part, x, y, w, h });
    else boxes.push({ zone: 'torso', x, y: y + h * 0.18, w, h: h * 0.64 }, { zone: 'abdomen', x, y: y - h * 0.32, w: w * 0.9, h: h * 0.36 });
  }
  const head = boxes.find((b) => b.zone === 'cabeza');
  const chest = boxes.find((b) => b.zone === 'torso');
  if (head && chest) boxes.push({ zone: 'cuello', x: (head.x + chest.x) / 2, y: (head.y + chest.y) / 2 + 0.04, w: 0.22, h: 0.16 });
  boxCache.set(key, boxes);
  return boxes;
}
export const zoneBoxes = (id: CharacterId, frame: number, lost: readonly PartId[]): readonly ZoneBox[] =>
  lost.length === 0 ? allBoxes(id, frame) : allBoxes(id, frame).filter(({ zone }) => !(lost as readonly string[]).includes(zone));

/** Zona alcanzada por un impacto en (x, y), relativo a los pies y mirando a la derecha. */
export function zoneAt(id: CharacterId, frame: number, lost: readonly PartId[], x: number, y: number): ZoneId {
  let best: ZoneId = 'torso';
  let score = Infinity;
  for (const box of zoneBoxes(id, frame, lost)) {
    const outside = Math.hypot(Math.max(0, Math.abs(x - box.x) - box.w / 2), Math.max(0, Math.abs(y - box.y) - box.h / 2));
    // Dentro de varias cajas gana la más pequeña y centrada.
    const value = outside * 4 + Math.hypot(x - box.x, y - box.y) * 0.5 + box.w * box.h * 0.1;
    if (value < score) [score, best] = [value, box.zone];
  }
  return best;
}

export const ZONE_LABELS: Readonly<Record<ZoneId, string>> = {
  cabeza: 'Cabeza', cuello: 'Cuello', torso: 'Torso', abdomen: 'Abdomen', 'brazo-a': 'Brazo derecho', 'antebrazo-a': 'Antebrazo derecho', 'mano-a': 'Mano derecha',
  'brazo-b': 'Brazo izquierdo', 'antebrazo-b': 'Antebrazo izquierdo', 'mano-b': 'Mano izquierda', 'muslo-a': 'Pierna derecha', 'pierna-a': 'Pantorrilla derecha', 'pie-a': 'Pie derecho',
  'muslo-b': 'Pierna izquierda', 'pierna-b': 'Pantorrilla izquierda', 'pie-b': 'Pie izquierdo',
};
