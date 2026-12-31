import type { CharacterId } from '../characters/types';

/** El arco de un salto. */
interface Arc {
  /** Cuadros que se agacha antes de despegar. */
  readonly squat: number;
  /** Hasta dónde llegan sus pies, en unidades. */
  readonly height: number;
  /** Cuadros que sube y cuadros que baja: el cuervo planea, el oso se desploma. */
  readonly up: number;
  readonly down: number;
  /** Cuánto avanza por cuadro si salta hacia un lado. */
  readonly across: number;
}
/** Cómo salta cada quien. */
interface Build extends Arc {
  /** Cuadros que dura su caída, y en cuántos de ellos todavía no puede hacer nada. */
  readonly land: number;
  readonly stuck: number;
  /** Cuadros que tarda en levantarse del piso: el ligero, de un resorte; el pesado, por partes. */
  readonly standUp: number;
  /** Peso: 1 es un cuerpo medio. Hace temblar el piso y decide qué tan lejos lo avienta un golpe. */
  readonly weight: number;
}

/**
 * Peso, animal y arte marcial de cada uno. Las primeras seis cifras son las mismas de FASES en
 * scripts/arte/luchadores/saltos.py, y `standUp` las de CUADROS en tumbos.py: con ellas se dibujó cada cuadro.
 */
const BUILDS: Readonly<Record<CharacterId, Build>> = {
  gato: { squat: 4, height: 1.95, up: 19, down: 19, across: 0.066, land: 11, stuck: 2, standUp: 22, weight: 0.82 },
  cuervo: { squat: 5, height: 1.75, up: 18, down: 27, across: 0.052, land: 13, stuck: 2, standUp: 28, weight: 0.9 },
  panda: { squat: 6, height: 1.1, up: 16, down: 13, across: 0.046, land: 19, stuck: 5, standUp: 34, weight: 1.35 },
  caballo: { squat: 4, height: 1.9, up: 20, down: 17, across: 0.076, land: 12, stuck: 3, standUp: 27, weight: 0.95 },
  perro: { squat: 3, height: 1.3, up: 16, down: 15, across: 0.058, land: 9, stuck: 2, standUp: 28, weight: 1.08 },
  oso: { squat: 6, height: 1.25, up: 18, down: 14, across: 0.052, land: 20, stuck: 5, standUp: 33, weight: 1.5 },
  mono: { squat: 4, height: 2, up: 21, down: 19, across: 0.066, land: 13, stuck: 2, standUp: 25, weight: 0.92 },
  tigre: { squat: 5, height: 1.7, up: 17, down: 19, across: 0.084, land: 14, stuck: 3, standUp: 23, weight: 1.12 },
  ajolote: { squat: 4, height: 2.05, up: 21, down: 21, across: 0.062, land: 14, stuck: 3, standUp: 26, weight: 0.86 },
  rana: { squat: 5, height: 1.65, up: 20, down: 15, across: 0.07, land: 18, stuck: 5, standUp: 25, weight: 1.45 },
  pulpo: { squat: 6, height: 1.6, up: 20, down: 30, across: 0.046, land: 15, stuck: 2, standUp: 34, weight: 1 },
};

export type WeightClass = 'light' | 'medium' | 'heavy';
/**
 * Cómo se repliega: `step_back` = paso atrás sin bajar la guardia, `heavy_hop` = brinco corto que cae a plomo, `crescent` = arco con el pecho al
 * cielo que no llega a dar la vuelta, `flip` = una sola voltereta limpia.
 */
export type BackJumpStyle = 'step_back' | 'flip' | 'crescent' | 'heavy_hop';
export interface JumpProfile {
  readonly weightClass: WeightClass;
  readonly backJumpStyle: BackJumpStyle;
  /** Lo más que se inclina o gira al saltar hacia atrás, en grados. */
  readonly maxBackSpinDeg: number;
  /** ¿Su arte marcial da vueltas en el aire al ir hacia adelante? */
  readonly allowAirSpin: boolean;
}
/** El salto de cada quien según su peso y su arte marcial. Nadie gira más de lo que dice aquí: hay prueba. */
export const JUMP_PROFILES: Readonly<Record<CharacterId, JumpProfile>> = {
  gato: { weightClass: 'light', backJumpStyle: 'step_back', maxBackSpinDeg: 12, allowAirSpin: true },
  cuervo: { weightClass: 'light', backJumpStyle: 'step_back', maxBackSpinDeg: 0, allowAirSpin: false },
  panda: { weightClass: 'heavy', backJumpStyle: 'heavy_hop', maxBackSpinDeg: 0, allowAirSpin: false },
  caballo: { weightClass: 'medium', backJumpStyle: 'step_back', maxBackSpinDeg: 0, allowAirSpin: false },
  perro: { weightClass: 'medium', backJumpStyle: 'step_back', maxBackSpinDeg: 0, allowAirSpin: false },
  oso: { weightClass: 'heavy', backJumpStyle: 'heavy_hop', maxBackSpinDeg: 0, allowAirSpin: false },
  mono: { weightClass: 'light', backJumpStyle: 'flip', maxBackSpinDeg: 360, allowAirSpin: true },
  tigre: { weightClass: 'medium', backJumpStyle: 'step_back', maxBackSpinDeg: 0, allowAirSpin: false },
  ajolote: { weightClass: 'light', backJumpStyle: 'crescent', maxBackSpinDeg: 30, allowAirSpin: true },
  rana: { weightClass: 'heavy', backJumpStyle: 'heavy_hop', maxBackSpinDeg: 0, allowAirSpin: false },
  pulpo: { weightClass: 'medium', backJumpStyle: 'step_back', maxBackSpinDeg: 0, allowAirSpin: false },
};
/** Hacia atrás nadie salta igual que hacia arriba: es un repliegue, más bajo y más corto. Las mismas cifras de ATRAS en saltos.py. */
const BACKWARD: Readonly<Record<CharacterId, Arc & Partial<Pick<Build, 'land'>>>> = {
  gato: { squat: 4, height: 1.15, up: 14, down: 13, across: 0.082, land: 9 },
  cuervo: { squat: 5, height: 1.35, up: 16, down: 26, across: 0.058 },
  panda: { squat: 6, height: 0.78, up: 13, down: 10, across: 0.05 },
  caballo: { squat: 4, height: 1.35, up: 16, down: 14, across: 0.08 },
  perro: { squat: 3, height: 0.8, up: 12, down: 11, across: 0.07 },
  oso: { squat: 6, height: 0.8, up: 14, down: 10, across: 0.052 },
  mono: { squat: 4, height: 2, up: 21, down: 19, across: 0.066 },
  tigre: { squat: 5, height: 0.95, up: 13, down: 13, across: 0.1 },
  ajolote: { squat: 4, height: 1.6, up: 19, down: 18, across: 0.066 },
  rana: { squat: 5, height: 1, up: 15, down: 11, across: 0.064 },
  pulpo: { squat: 6, height: 1.15, up: 17, down: 26, across: 0.046 },
};

export interface Leap extends Build {
  /** Velocidad al despegar y lo que le quita el piso en cada cuadro, al subir y al bajar. */
  readonly push: number;
  readonly rise: number;
  readonly fall: number;
  /** Cuadros desde que se agacha hasta que toca el piso. */
  readonly frames: number;
}
const flight = (build: Build): Leap => {
  const { squat, height, up, down } = build;
  const rise = (2 * height) / (up * (up - 1));
  return { ...build, push: rise * up, rise, fall: (2 * height) / (down * (down + 1)), frames: squat + up + down };
};
const everyone = (arc: (id: CharacterId) => Build): Readonly<Record<CharacterId, Leap>> => Object.fromEntries((Object.keys(BUILDS) as CharacterId[]).map((id) => [id, flight(arc(id))])) as Record<CharacterId, Leap>;
export const LEAPS = everyone((id) => BUILDS[id]);
const RETREATS = everyone((id) => ({ ...BUILDS[id], ...BACKWARD[id] }));
/** El salto que le toca según hacia dónde va: -1 es hacia atrás. */
export const leapOf = (id: CharacterId, back = false): Leap => (back ? RETREATS : LEAPS)[id];
/** El mismo punto del vuelo, contado en el reloj del salto hacia arriba: quien pega en el aire sigue desde ahí, ya sin voltereta. */
export function asUpright(id: CharacterId, t: number): number {
  const [from, to] = [RETREATS[id], LEAPS[id]];
  const air = t - from.squat;
  if (air <= 0) return Math.min(t, to.squat);
  return to.squat + (air <= from.up ? (air / from.up) * to.up : to.up + ((air - from.up) / from.down) * to.down);
}

/** Altura de los pies `t` cuadros después de empezar a agacharse. */
export function leapHeight(id: CharacterId, t: number, back = false): number {
  const { squat, height, up, rise, fall, push } = leapOf(id, back);
  const air = t - squat;
  if (air <= 0) return 0;
  return Math.max(0, air <= up ? push * air - (rise * air * (air + 1)) / 2 : height - (fall * (air - up) * (air - up + 1)) / 2);
}
/** A un cuerpo pesado cuesta más aventarlo; a uno ligero, menos. */
export const tossOf = (id: CharacterId): number => 1 + (1 - LEAPS[id].weight) * 0.32;
