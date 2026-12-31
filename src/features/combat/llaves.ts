import { CENTER, drawnCount, drawnDuration, hasDrawnClip, lowest, partCenter } from '../animation/dibujos';
import type { PartId } from '../animation/piezas';
import { poseAt } from '../characters';
import type { CharacterId } from '../characters/types';

/** Con qué lo sujeta quien agarra… */
type Hand = 'manos' | 'mano-a' | 'mano-b' | 'pies' | 'pie-a' | 'piernas' | 'cabeza' | 'torso';
/** …y de dónde. */
type Hold = 'cuello' | 'pecho' | 'cintura' | 'brazo' | 'pierna' | 'rodilla' | 'muslo';
/** Cómo va el cuerpo de quien lo sufre: los `v-` están dibujados para esto; los `r-` y `hit-` son golpes a media llave. */
type Body = 'v-nuca' | 'v-codo' | 'v-cuello' | 'v-vilo' | 'v-alto' | 'v-bajo' | 'v-recto' | 'v-brazo' | 'v-pie' | 'v-abrazo' | 'v-ahogo' | 'v-rodillas' | 'r-arriba' | 'r-abajo' | 'r-lado' | 'r-tambalea' | 'hit-high' | 'hit-mid' | 'hit-belly';

/** Un momento de la llave. Entre uno y otro el cuerpo viaja sin cortes. */
interface Grip {
  /** 0 = lo acaba de agarrar; 1 = se acaba la fase de sujetarlo. */
  readonly at: number;
  readonly body: Body;
  /** Qué parte de quien agarra sostiene qué parte del otro. */
  readonly grip?: readonly [Hand, Hold];
  /** Si va suelto: dónde queda el centro de su cuerpo, hacia el frente de quien agarra y desde el piso. */
  readonly spot?: readonly [x: number, y: number];
  /** Giro del cuerpo: negativo, da la vuelta hacia adelante; positivo, se va de espaldas. */
  readonly rot?: number;
  /** Vueltas alrededor de quien lo carga. */
  readonly spin?: number;
}
export interface Technique {
  readonly grips: readonly Grip[];
  /** Momento del azotón o del último golpe. */
  readonly slam: number;
  /** Queda en el piso donde cayó, o sale por el aire con esta velocidad. */
  readonly exit: 'piso' | readonly [vx: number, vy: number];
  /** Golpes a media llave: cada uno se lleva una parte del daño. */
  readonly beats?: readonly number[];
}

const NECK = ['manos', 'cuello'] as const;
const WAIST = ['manos', 'cintura'] as const;
const ARM = ['manos', 'brazo'] as const;
const FOOT = ['pie-a', 'cintura'] as const;
/** Parado, frente a quien lo tiene. */
const near = (at: number, body: Body, x = 1): Grip => ({ at, body, spot: [x, 0.98] });
const FLOOR = 0.24;
const START: Grip = { at: 0, body: 'v-nuca', grip: NECK };

/** Cada llave con la técnica de su arte: quién va dónde, y cuándo se estrella. Los tiempos son los de los dibujos de quien agarra. */
const HOLDS: Readonly<Partial<Record<CharacterId, Readonly<Record<string, Technique>>>>> = {
  gato: {
    // Lo jala del cuello, patada a la barbilla y hachazo.
    'throw-f': { slam: 0.85, exit: [0.05, 0.07], beats: [0.6], grips: [START, { at: 0.38, body: 'v-nuca', grip: NECK }, near(0.52, 'r-tambalea', 0.98), near(0.6, 'r-arriba', 1.02), near(0.82, 'r-arriba', 1.04), near(0.85, 'r-abajo', 1)] },
    // Tomoe nage: se sienta, le pone el pie en la panza y lo manda por encima.
    'throw-b': { slam: 0.95, exit: 'piso', grips: [START, { at: 0.3, body: 'v-recto', grip: FOOT, rot: -24 }, { at: 0.6, body: 'v-recto', grip: FOOT, rot: -98 }, { at: 0.78, body: 'v-recto', spot: [-0.75, 1.75], rot: -186 }, { at: 0.95, body: 'v-recto', spot: [-1.6, FLOOR], rot: -268 }] },
    sp6: { slam: 1, exit: [0.13, 0.1], beats: [0.4, 0.7], grips: [{ at: 0, body: 'v-nuca', grip: ['mano-b', 'cuello'] }, { at: 0.32, body: 'v-nuca', grip: ['mano-b', 'cuello'] }, near(0.4, 'hit-high', 0.98), near(0.62, 'r-tambalea', 0.98), near(0.7, 'r-lado', 1), near(0.9, 'r-tambalea', 1.02), near(1, 'hit-belly', 1.05)] },
  },
  cuervo: {
    'throw-f': { slam: 1, exit: [0.09, 0.08], beats: [0.3, 0.8], grips: [START, { at: 0.94, body: 'v-nuca', grip: NECK }, near(1, 'r-lado', 0.98)] },
    'throw-b': { slam: 0.85, exit: [0.04, 0.05], grips: [START, { at: 0.3, body: 'v-nuca', grip: NECK, rot: -8 }, { at: 0.6, body: 'v-recto', spot: [0, 1.04], rot: -24, spin: -90 }, { at: 0.78, body: 'v-rodillas', spot: [-0.82, 0.98], spin: -180 }, { at: 0.85, body: 'r-abajo', spot: [-0.94, 0.98], spin: -180 }] },
    sp4: { slam: 0.95, exit: [0.08, 0.14], beats: [0.12, 0.34, 0.56, 0.78], grips: [START, { at: 0.86, body: 'v-nuca', grip: NECK }, near(0.95, 'r-arriba', 0.92)] },
  },
  panda: {
    'throw-f': { slam: 0.85, exit: [0.17, 0.09], grips: [{ at: 0, body: 'v-nuca', grip: ['manos', 'pecho'] }, { at: 0.32, body: 'r-tambalea', spot: [0.84, 0.98] }, near(0.6, 'r-tambalea', 0.92), near(0.85, 'hit-mid', 1.12)] },
    // Ruedan juntos hacia atrás como un tronco.
    'throw-b': { slam: 0.97, exit: 'piso', grips: [START, { at: 0.3, body: 'v-recto', grip: FOOT, rot: -22 }, { at: 0.55, body: 'v-bajo', spot: [0.12, 1.2], rot: -82 }, { at: 0.8, body: 'v-recto', spot: [-0.8, 1.35], rot: -190 }, { at: 0.97, body: 'v-recto', spot: [-1.75, FLOOR], rot: -268 }] },
    // Cede al empujón, lo deja pasar de largo y se lo devuelve entero.
    sp5: { slam: 0.9, exit: [0.19, 0.1], grips: [{ at: 0, body: 'v-codo', grip: ARM }, { at: 0.25, body: 'v-codo', grip: ['mano-b', 'brazo'] }, near(0.5, 'v-brazo', 0.62), near(0.7, 'r-tambalea', 0.86), near(0.9, 'hit-mid', 1.15)] },
  },
  caballo: {
    'throw-f': { slam: 0.95, exit: 'piso', grips: [START, { at: 0.25, body: 'v-alto', grip: WAIST, spin: -120 }, { at: 0.5, body: 'v-alto', grip: WAIST, spin: -300 }, { at: 0.74, body: 'v-alto', grip: WAIST, spin: -360 }, { at: 0.95, body: 'v-alto', spot: [1.1, FLOOR], spin: -360 }] },
    'throw-b': { slam: 0.85, exit: [0.17, 0.12], grips: [START, { at: 0.3, body: 'v-codo', grip: ARM }, near(0.62, 'r-tambalea', 0.98), near(0.85, 'hit-belly', 1.16)] },
  },
  perro: {
    'throw-f': { slam: 1, exit: [0.06, 0.17], beats: [0.4, 0.7], grips: [START, { at: 0.22, body: 'v-nuca', grip: ['mano-b', 'cuello'] }, near(0.4, 'hit-belly', 0.9), near(0.58, 'r-tambalea', 0.92), near(0.7, 'hit-belly', 0.92), near(0.9, 'r-tambalea', 0.92), near(1, 'r-arriba', 0.94)] },
    // Se lo echa al hombro como costal y lo azota del otro lado.
    'throw-b': { slam: 0.8, exit: 'piso', grips: [START, { at: 0.28, body: 'v-bajo', spot: [0.42, 1.12], rot: 14 }, { at: 0.4, body: 'v-bajo', spot: [0.2, 1.62] }, { at: 0.55, body: 'v-bajo', spot: [0.05, 1.72], rot: -20 }, { at: 0.68, body: 'v-recto', spot: [-0.45, 1.7], rot: -165 }, { at: 0.8, body: 'v-recto', spot: [-1.36, FLOOR], rot: -268 }] },
    sp4: { slam: 1, exit: [0.1, 0.1], beats: [0.25, 0.7], grips: [START, { at: 0.25, body: 'v-nuca', grip: NECK }, { at: 0.5, body: 'v-nuca', grip: NECK }, { at: 0.7, body: 'v-nuca', grip: NECK }, { at: 0.94, body: 'v-nuca', grip: NECK }, near(1, 'r-lado', 1)] },
  },
  oso: {
    'throw-f': { slam: 0.95, exit: 'piso', grips: [{ at: 0, body: 'v-abrazo', grip: WAIST, rot: 10 }, { at: 0.25, body: 'v-abrazo', grip: WAIST, rot: 14 }, { at: 0.34, body: 'v-alto', grip: WAIST, rot: -62, spin: -24 }, { at: 0.5, body: 'v-alto', grip: WAIST, spin: -90 }, { at: 0.75, body: 'v-alto', grip: WAIST, spin: -220 }, { at: 0.95, body: 'v-alto', spot: [1.15, FLOOR], spin: -360 }] },
    // Suplé: lo abraza, se arquea y lo clava de cabeza detrás de él.
    'throw-b': { slam: 0.8, exit: 'piso', grips: [{ at: 0, body: 'v-abrazo', grip: WAIST, rot: 4 }, { at: 0.25, body: 'v-abrazo', grip: WAIST, rot: 10 }, { at: 0.5, body: 'v-recto', grip: WAIST, rot: -42 }, { at: 0.62, body: 'v-recto', spot: [-0.42, 1.62], rot: -104 }, { at: 0.8, body: 'v-recto', spot: [-1.24, 0.82], rot: -200 }] },
    sp2: { slam: 0.85, exit: 'piso', beats: [0.4, 0.7], grips: [{ at: 0, body: 'v-abrazo', grip: WAIST, rot: 4 }, { at: 0.2, body: 'v-abrazo', grip: WAIST, rot: 9 }, { at: 0.4, body: 'v-abrazo', grip: WAIST, rot: 17 }, { at: 0.55, body: 'v-abrazo', grip: WAIST, rot: 11 }, { at: 0.7, body: 'v-abrazo', grip: WAIST, rot: 20 }, { at: 0.85, body: 'v-alto', spot: [1.12, FLOOR] }] },
    // Tres suplés sin soltarlo.
    sp4: {
      slam: 1.08, exit: 'piso', beats: [0.3, 0.7],
      grips: [
        { at: 0, body: 'v-abrazo', grip: WAIST }, { at: 0.12, body: 'v-recto', grip: WAIST, rot: -36 }, { at: 0.2, body: 'v-recto', spot: [-0.42, 1.62], rot: -104 }, { at: 0.3, body: 'v-recto', spot: [-1.2, 0.82], rot: -200 },
        { at: 0.42, body: 'v-abrazo', grip: WAIST, rot: -360 }, { at: 0.52, body: 'v-recto', grip: WAIST, rot: -396 }, { at: 0.6, body: 'v-recto', spot: [-0.42, 1.62], rot: -464 }, { at: 0.7, body: 'v-recto', spot: [-1.2, 0.82], rot: -560 },
        { at: 0.82, body: 'v-abrazo', grip: WAIST, rot: -720 }, { at: 0.9, body: 'v-recto', grip: WAIST, rot: -756 }, { at: 0.98, body: 'v-recto', spot: [-0.42, 1.62], rot: -824 }, { at: 1.08, body: 'v-recto', spot: [-1.24, 0.82], rot: -920 },
      ],
    },
    // Entra a las piernas, se lo carga en los hombros, da dos vueltas y lo deja caer.
    sp5: { slam: 1.05, exit: 'piso', grips: [{ at: 0, body: 'v-pie', grip: ['manos', 'muslo'] }, { at: 0.3, body: 'v-bajo', grip: ['torso', 'cintura'] }, { at: 0.55, body: 'v-bajo', grip: ['cabeza', 'cintura'], rot: 14 }, { at: 0.7, body: 'v-bajo', grip: ['cabeza', 'cintura'], rot: 14, spin: -200 }, { at: 0.86, body: 'v-bajo', grip: ['cabeza', 'cintura'], rot: 14, spin: -450 }, { at: 1.05, body: 'v-alto', spot: [1.15, FLOOR], spin: -720 }] },
  },
  mono: {
    // Tesoura: desde el piso, una pierna por delante de la cadera y la otra detrás de las corvas; gira y lo sienta.
    'throw-f': { slam: 0.98, exit: 'piso', grips: [{ at: 0, body: 'r-tambalea', grip: ['pies', 'muslo'] }, { at: 0.4, body: 'r-tambalea', grip: ['pies', 'muslo'], rot: 8 }, { at: 0.72, body: 'v-recto', spot: [1.02, 0.66], rot: 48 }, { at: 0.98, body: 'v-recto', spot: [1.22, FLOOR], rot: 90 }] },
    'throw-b': { slam: 1, exit: [0.12, 0.1], beats: [0.5], grips: [START, { at: 0.4, body: 'v-nuca', grip: NECK }, near(0.5, 'r-arriba', 0.92), near(0.74, 'r-tambalea', 0.96), near(1, 'r-arriba', 0.98)] },
  },
  tigre: {
    // Lo ahorca, gira con él arrastrándolo de la cabeza y lo suelta contra el piso.
    'throw-f': { slam: 1.05, exit: 'piso', beats: [0.25, 0.65], grips: [START, { at: 0.66, body: 'v-nuca', grip: NECK }, { at: 0.75, body: 'v-recto', grip: NECK, rot: -66, spin: -80 }, { at: 0.86, body: 'v-recto', grip: NECK, rot: -82, spin: -185 }, { at: 0.95, body: 'v-recto', spot: [0.3, 0.62], rot: -86, spin: -280 }, { at: 1.05, body: 'v-recto', spot: [1.12, FLOOR], rot: -90, spin: -360 }] },
    'throw-b': { slam: 0.82, exit: 'piso', grips: [{ at: 0, body: 'v-pie', grip: ['pies', 'rodilla'] }, { at: 0.36, body: 'v-pie', grip: ['pies', 'rodilla'], rot: 12 }, { at: 0.6, body: 'v-recto', spot: [1.1, 0.74], rot: 50 }, { at: 0.82, body: 'v-recto', spot: [1.3, FLOOR], rot: 90 }] },
    sp6: { slam: 1.02, exit: 'piso', beats: [0.55, 0.88], grips: [{ at: 0, body: 'v-codo', grip: ARM }, { at: 0.9, body: 'v-codo', grip: ARM }, { at: 1.02, body: 'v-recto', spot: [0.98, FLOOR], rot: -90 }] },
  },
  ajolote: {
    // Lo levanta, da la vuelta entera y le quiebra la espalda en la rodilla.
    'throw-f': { slam: 0.87, exit: 'piso', grips: [START, { at: 0.1, body: 'v-bajo', grip: WAIST, rot: 22 }, { at: 0.27, body: 'v-alto', grip: WAIST, spin: -20 }, { at: 0.45, body: 'v-alto', grip: WAIST, spin: -180 }, { at: 0.65, body: 'v-alto', grip: WAIST, spin: -360 }, { at: 0.87, body: 'v-alto', grip: WAIST, spin: -360 }] },
    'throw-b': { slam: 0.85, exit: 'piso', grips: [{ at: 0, body: 'v-ahogo', grip: ['piernas', 'cuello'] }, { at: 0.3, body: 'v-ahogo', grip: ['piernas', 'cuello'], rot: -26 }, { at: 0.6, body: 'v-recto', spot: [-0.45, 1.7], rot: -150 }, { at: 0.85, body: 'v-recto', spot: [-1.45, FLOOR], rot: -268 }] },
    sp4: { slam: 0.85, exit: 'piso', beats: [0.3], grips: [{ at: 0, body: 'v-ahogo', grip: ['piernas', 'cuello'] }, { at: 0.3, body: 'v-ahogo', grip: ['piernas', 'cuello'], rot: -26 }, { at: 0.6, body: 'v-recto', spot: [-0.45, 1.8], rot: -330 }, { at: 0.85, body: 'v-recto', spot: [-1.45, FLOOR], rot: -628 }] },
    // DDT: le encierra la cabeza y se deja caer con ella.
    sp6: { slam: 0.85, exit: 'piso', beats: [0.35], grips: [START, { at: 0.38, body: 'v-nuca', grip: NECK }, { at: 0.6, body: 'v-nuca', grip: NECK, rot: -34 }, { at: 0.85, body: 'v-recto', spot: [0.42, 0.8], rot: -150 }] },
  },
  rana: {
    // Uwatenage: del cinturón, y por encima de la cadera.
    'throw-f': { slam: 0.9, exit: 'piso', grips: [{ at: 0, body: 'v-cuello', grip: WAIST }, { at: 0.36, body: 'v-cuello', grip: WAIST }, { at: 0.46, body: 'v-recto', grip: WAIST, rot: -40 }, { at: 0.6, body: 'v-recto', grip: WAIST, rot: -72 }, { at: 0.75, body: 'v-recto', spot: [0.62, 1.2], rot: -160 }, { at: 0.9, body: 'v-recto', spot: [1.05, FLOOR], rot: -268 }] },
    'throw-b': { slam: 0.95, exit: 'piso', grips: [{ at: 0, body: 'v-abrazo', grip: WAIST }, { at: 0.35, body: 'v-abrazo', grip: WAIST }, { at: 0.65, body: 'v-recto', grip: WAIST, rot: -62 }, { at: 0.8, body: 'v-recto', spot: [-0.42, 1.45], rot: -165 }, { at: 0.95, body: 'v-recto', spot: [-1.2, FLOOR], rot: -268 }] },
    // La lengua lo atrapa del cuello, lo jala y lo recibe la palma.
    sp4: { slam: 1, exit: [0.16, 0.1], beats: [0.35], grips: [near(0, 'v-ahogo', 1.78), near(0.4, 'v-ahogo', 1.74), near(0.7, 'v-cuello', 1), near(1, 'hit-high', 1.1)] },
    sp6: { slam: 1.05, exit: 'piso', beats: [0.6], grips: [{ at: 0, body: 'v-cuello', grip: WAIST }, { at: 0.35, body: 'v-vilo', grip: WAIST }, { at: 0.6, body: 'v-vilo', grip: WAIST }, { at: 0.88, body: 'v-vilo', grip: WAIST, spin: -145 }, { at: 0.92, body: 'v-alto', grip: WAIST, spin: -235 }, { at: 1.05, body: 'v-alto', spot: [1.1, FLOOR], spin: -360 }] },
  },
  pulpo: {
    // Seoi nage: le gana el brazo, se voltea y lo pasa por el hombro.
    'throw-f': { slam: 0.6, exit: 'piso', grips: [{ at: 0, body: 'v-codo', grip: ARM }, { at: 0.28, body: 'v-bajo', spot: [0.3, 1.35], rot: -40 }, { at: 0.44, body: 'v-recto', spot: [-0.2, 1.85], rot: -160 }, { at: 0.6, body: 'v-recto', spot: [-1.15, FLOOR], rot: -268 }] },
    'throw-b': { slam: 0.98, exit: 'piso', grips: [START, { at: 0.3, body: 'v-recto', grip: FOOT, rot: -24 }, { at: 0.6, body: 'v-recto', grip: FOOT, rot: -98 }, { at: 0.8, body: 'v-recto', spot: [-0.8, 1.75], rot: -190 }, { at: 0.98, body: 'v-recto', spot: [-1.6, FLOOR], rot: -268 }] },
    // Los tentáculos lo levantan y lo exprimen.
    sp2: { slam: 1, exit: [0.1, 0.06], beats: [0.35, 0.7], grips: [near(0, 'v-ahogo', 1.35), { at: 0.3, body: 'v-abrazo', spot: [1.2, 1.3] }, { at: 0.86, body: 'v-abrazo', spot: [1.12, 1.36] }, near(1, 'v-ahogo', 1.2)] },
    // Llave de brazo volando: se le cuelga, lo tira y le estira el codo en el piso.
    sp5: { slam: 1, exit: 'piso', beats: [0.66, 0.84], grips: [{ at: 0, body: 'v-codo', grip: ARM }, { at: 0.5, body: 'v-codo', grip: ARM }, { at: 0.6, body: 'v-alto', grip: ['piernas', 'pecho'], spin: -180 }, { at: 1, body: 'v-alto', grip: ['piernas', 'pecho'], spin: -180 }] },
    // Triángulo: la cabeza y un brazo atrapados entre las piernas.
    sp6: { slam: 1.05, exit: [0.03, 0.04], beats: [0.55, 0.8], grips: [near(0, 'v-cuello', 1.3), { at: 0.3, body: 'v-nuca', grip: ['pies', 'cuello'] }, { at: 0.7, body: 'v-rodillas', grip: ['pies', 'cuello'] }, { at: 1.05, body: 'v-rodillas', grip: ['pies', 'cuello'] }] },
  },
};

export const holdOf = (id: CharacterId, moveId: string): Technique | null => HOLDS[id]?.[moveId] ?? null;

/** Con qué posturas empiezan sus llaves: son las que el rival puede necesitar en cualquier momento. */
export function firstHolds(id: CharacterId): readonly string[] {
  return [...new Set(Object.values(HOLDS[id] ?? {}).flatMap(({ grips }) => grips.filter((grip) => grip.at <= 0.2).map((grip) => grip.body)))];
}

/** Dónde y cómo se ve el cuerpo sujetado en este instante. */
export interface HeldView {
  readonly clip: string;
  readonly frame: number;
  readonly rot: number;
  readonly spin: number;
  /** Lo que el dibujo baja más allá del piso: acostado, el centro queda más bajo que los pies. */
  readonly dy: number;
  readonly cover: Cover;
}
/** Qué pasa por delante del cuerpo sujetado: quien lo tiene, entero; nada; o solo las piezas con que lo agarra. */
export type Cover = 'todo' | 'nada' | readonly PartId[];
interface Placement { readonly x: number; readonly y: number; readonly rot: number; readonly spin: number }

export { CENTER };
const PARTS: Readonly<Record<Hand, readonly PartId[]>> = { manos: ['mano-a', 'mano-b'], 'mano-a': ['mano-a'], 'mano-b': ['mano-b'], pies: ['pie-a', 'pie-b'], 'pie-a': ['pie-a'], piernas: ['pierna-a', 'pierna-b'], cabeza: ['cabeza'], torso: ['torso'] };
/** De qué pieza se toma, y cuánto más abajo de su centro. */
const HELD: Readonly<Record<Hold, readonly [PartId, number]>> = { cuello: ['cabeza', -0.2], pecho: ['torso', 0.12], cintura: ['torso', -0.1], brazo: ['mano-b', 0], pierna: ['pierna-b', 0], rodilla: ['pierna-a', 0.2], muslo: ['muslo-a', 0] };

const ARMS: Readonly<Record<'a' | 'b', readonly PartId[]>> = { a: ['brazo-a', 'antebrazo-a', 'mano-a'], b: ['brazo-b', 'antebrazo-b', 'mano-b'] };
const SHANKS: Readonly<Record<'a' | 'b', readonly PartId[]>> = { a: ['muslo-a', 'pierna-a', 'pie-a'], b: ['muslo-b', 'pierna-b', 'pie-b'] };
const CLINCH: readonly PartId[] = [...ARMS.a, 'cabeza'];
const radians = (degrees: number): number => (degrees * Math.PI) / 180;
/** Cuánto se ve de un cuerpo visto por la punta, respecto a su largo: tiene fondo, nunca queda como una raya. */
const DEPTH = 0.46;
/** Ancho aparente, con el signo de hacia dónde mira, de un cuerpo que gira alrededor de quien lo carga. */
export const foreshorten = (spin: number): number => (Math.cos(radians(spin)) < 0 ? -1 : 1) * Math.hypot(Math.cos(radians(spin)), DEPTH * Math.sin(radians(spin)));
/** El brazo (o la pierna) del lado de la cámara lo cruza por delante; el otro queda detrás. Así se ve que lo tiene agarrado. */
function coverOf({ grip, body }: Grip, spin: number): Cover {
  if (Math.sin(radians(spin)) < -0.5) return 'todo';
  if (!grip) return body.startsWith('v-') ? 'nada' : 'todo';
  const limbs = grip[0] === 'pies' || grip[0] === 'pie-a' || grip[0] === 'piernas' ? SHANKS : ARMS;
  // Cabeza con cabeza, manda la de quien tiene la nuca: se le ve la cara (y la mordida).
  if (limbs === ARMS && body === 'v-nuca') return CLINCH;
  return limbs[Math.cos(radians(spin)) < 0 ? 'b' : 'a'];
}

const turn = (x: number, y: number, degrees: number): readonly [number, number] => { const a = (degrees * Math.PI) / 180; return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]; };
/** Centro de esas piezas, ya con el giro y la colocación del dibujo. */
function spotOf(id: CharacterId, clip: string, frame: number, parts: readonly PartId[], drop = 0): readonly [number, number] {
  const pose = poseAt(id, clip, frame);
  const seen = parts.flatMap((part) => { const at = partCenter(id, pose.frame, part); return at ? [at] : []; });
  const [px, py] = seen.length === 0 ? [0.5, 1.15] : [seen.reduce((sum, p) => sum + p[0], 0) / seen.length, seen.reduce((sum, p) => sum + p[1], 0) / seen.length];
  const [x, y] = turn(px, py + drop - CENTER, pose.rot);
  return [pose.x + x, pose.y + CENTER + y];
}

/** Posturas con los pies en el piso: mientras no lo volteen, no flota aunque las manos le queden más arriba. */
const STANDING: ReadonlySet<Body> = new Set(['v-cuello', 'v-brazo', 'v-pie', 'v-rodillas', 'r-tambalea']);
/**
 * Estas no se animan: cada dibujo es una altura, de puntas a doblado. Se toma el que deja la nuca (o la muñeca) justo en
 * las manos que la sujetan, así que si lo bajan, se dobla; y si lo suben, se estira.
 */
const FOLLOWS: ReadonlySet<Body> = new Set(['v-nuca', 'v-codo']);
/** Lo que falta entre un dibujo y el siguiente se disimula en las puntas de los pies. */
const TIPTOE = 0.1;
/** El dibujo de esa escala que deja lo sujetado más cerca de esta altura. */
function levelFor(victim: CharacterId, body: Body, [part, drop]: readonly [PartId, number], height: number): number {
  const levels = drawnCount(victim, body);
  const each = drawnDuration(victim, body) / Math.max(1, levels);
  let best = 0;
  let gap = Infinity;
  for (let k = 0; k < levels; k++) {
    const off = Math.abs(spotOf(victim, body, (k + 0.5) * each, [part], drop)[1] - height);
    if (off < gap) [best, gap] = [k, off];
  }
  return (best + 0.5) * each;
}

function place(grip: Grip, attacker: CharacterId, moveId: string, t: number, victim: CharacterId, frame: number): Placement {
  const rot = grip.rot ?? 0;
  const spin = grip.spin ?? 0;
  if (!grip.grip) return { x: grip.spot![0], y: grip.spot![1], rot, spin };
  const [hand, hold] = grip.grip;
  const [hx, hy] = spotOf(attacker, moveId, t, PARTS[hand]);
  const [part, drop] = HELD[hold];
  const [bx, by] = spotOf(victim, grip.body, frame, [part], drop);
  const [ox, oy] = turn(bx, by - CENTER, rot);
  // Mira hacia quien lo agarra: lo que él tiene al frente queda del lado contrario.
  const highest = STANDING.has(grip.body) || FOLLOWS.has(grip.body) ? CENTER + (FOLLOWS.has(grip.body) ? TIPTOE : 0) + Math.max(0, Math.abs(rot) - 12) * 0.012 : Infinity;
  return { x: hx + ox * foreshorten(spin), y: Math.min(hy - oy, highest), rot, spin };
}

const smooth = (s: number): number => s * s * (3 - 2 * s);
const between = (a: number, b: number, s: number): number => a + (b - a) * s;

/** Altura mínima del centro para que ninguna pieza se hunda. */
function restingHeight(victim: CharacterId, clip: string, frame: number, rot: number): number {
  const pose = poseAt(victim, clip, frame);
  return -lowest(victim, pose.frame, rot + pose.rot) - pose.y;
}

const HEAD_FIRST: ReadonlySet<string> = new Set(['r-arriba', 'r-abajo', 'r-lado', 'hit-high']);
/** Dónde le entra un golpe a media llave, visto desde su lugar: el brazo que le están torciendo, la cara o el vientre del cuerpo que llevan cargando. */
export function soreSpot(victim: CharacterId, { clip, frame, rot, spin, dy }: HeldView): readonly [ahead: number, height: number] {
  const [px, py] = clip === 'v-codo' ? spotOf(victim, clip, frame, ['antebrazo-b']) : HEAD_FIRST.has(clip) ? spotOf(victim, clip, frame, ['cabeza']) : spotOf(victim, clip, frame, ['torso'], -0.12);
  const [x, y] = turn(px, py - CENTER, rot);
  return [x * foreshorten(spin), CENTER + dy + y];
}

/** Al soltarlo, ¿la cabeza le queda del lado de quien lo tiró? Acostado boca arriba siempre cae con ella hacia el otro lado. */
export const headFirst = ({ clip, rot, spin }: HeldView): boolean => (clip === 'v-recto' || clip === 'v-cuello' || clip === 'v-nuca') && Math.sin(radians(rot)) * Math.cos(radians(spin)) < -0.2;

/** Cada golpe a media llave levanta el cuerpo y lo sacude, sin que lo suelten. */
function jolt(beats: readonly number[] = [], progress: number): number {
  for (const beat of beats) {
    const since = (progress - beat) / 0.12;
    if (since >= 0 && since < 1) return Math.sin(Math.PI * Math.sqrt(since));
  }
  return 0;
}

/** Cómo va el cuerpo sujetado cuando la llave lleva `progress` (0–1) y quien agarra va en el cuadro `t` de su técnica. */
export function heldAt(attacker: CharacterId, moveId: string, t: number, progress: number, victim: CharacterId, elapsed: number): Placement & Pick<HeldView, 'clip' | 'frame' | 'cover'> {
  const { grips, slam, beats } = holdOf(attacker, moveId)!;
  let i = 0;
  while (i + 1 < grips.length && grips[i + 1]!.at <= progress + 1e-6) i++;
  const now = grips[i]!;
  const next = grips[i + 1];
  // Los golpes a media llave se ven desde su primer cuadro; lo demás patalea en bucle.
  const own = now.body.startsWith('v-') || now.body === 'r-tambalea';
  const raw = next ? Math.max(0, Math.min(1, (progress - now.at) / (next.at - now.at))) : 0;
  const hands = (grip: Grip): number => spotOf(attacker, moveId, t, PARTS[grip.grip![0]])[1];
  const follow = (grip: Grip, height: number): number => levelFor(victim, grip.body, HELD[grip.grip![1]], height);
  const clip = hasDrawnClip(victim, now.body) ? now.body : 'held';
  let frame = own ? elapsed : Math.max(0, (progress - now.at) * 44);
  if (FOLLOWS.has(now.body) && now.grip) frame = follow(now, next?.body === now.body && next.grip ? between(hands(now), hands(next), smooth(raw)) : hands(now));
  const from = place(now, attacker, moveId, t, victim, frame);
  const shake = now.grip ? jolt(beats, progress) : 0;
  const settle = ({ x, y, rot, spin }: Placement): ReturnType<typeof heldAt> => ({ x, y: Math.max(y, restingHeight(victim, clip, frame, rot)) + 0.09 * shake, rot: rot - 6 * shake, spin, clip, frame, cover: coverOf(now, spin) });
  if (!next) return settle(from);
  const to = place(next, attacker, moveId, t, victim, next.body === now.body ? frame : FOLLOWS.has(next.body) && next.grip ? follow(next, hands(next)) : elapsed);
  // El último tramo antes del azotón cae cada vez más rápido.
  const s = next.at >= slam - 1e-6 && next.spot && next.spot[1] < 0.9 ? raw * raw : smooth(raw);
  return settle({ x: between(from.x, to.x, s), y: between(from.y, to.y, s), rot: between(from.rot, to.rot, raw), spin: between(from.spin, to.spin, raw) });
}
