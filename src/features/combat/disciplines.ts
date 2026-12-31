import type { CharacterId, Move } from '../characters/types';
import type { ZoneId } from './anatomy';

/** Lo que cada arte marcial cambia en la forma de pelear, además de sus golpes. */
export interface Discipline {
  readonly art: string;
  /** Cómo se juega: golpear, agarrar, contestar o entrar y salir. */
  readonly role: 'Pateadora' | 'Rompehuesos' | 'Contragolpe' | 'Carga' | 'Puños' | 'Agarre' | 'Evasión' | 'Acecho';
  /** Regla de juego, contada para quien juega. */
  readonly trait: string;
  readonly damage?: (move: Move) => number;
  /** Multiplica el castigo que recibe cada zona del rival. */
  readonly limbWear?: number;
  /** Alcance extra de un golpe, en unidades del escenario. */
  readonly reach?: (move: Move) => number;
  readonly perfectBlock?: number;
  /** El bloqueo perfecto deja al rival vencido hacia delante. */
  readonly deflects?: boolean;
  readonly dash?: number;
  /** Multiplica el daño del golpe que sale de una carrera. */
  readonly momentum?: number;
  /** Frames menos de recuperación al fallar. */
  readonly recovery?: (move: Move) => number;
  /** Golpes que se hacen con el cuerpo pegado al suelo: pasan por debajo de los ataques altos. */
  readonly low?: readonly string[];
  /** Golpes que se encadenan libremente cuando el anterior entra. */
  readonly chains?: (from: Move, to: Move) => boolean;
  /** Puede agarrar al rival en pleno combo y entra corriendo a sujetar. */
  readonly grappler?: boolean;
  /** Golpes que aguanta sin soltar la técnica. */
  readonly armor?: (move: Move) => number;
  /** Zonas que castigan sus agarres, por turnos. */
  readonly grip?: readonly ZoneId[];
  /** Multiplica cuánto empuja. */
  readonly shove?: number;
}

export const isKick = ({ id }: Move): boolean => id.includes('lk') || id.includes('hk') || id === 'ak';
export const isPunch = ({ id }: Move): boolean => id.includes('lp') || id.includes('hp');
export const isHold = (move: Move): boolean => move.kind === 'agarre' || (move.kind === 'especial' && move.effect.kind === 'agarre');
const isAir = ({ kind }: Move): boolean => kind === 'aereo';
const when = (test: (move: Move) => boolean, yes: number, no: number) => (move: Move): number => (test(move) ? yes : no);
const only = (test: (move: Move) => boolean) => (from: Move, to: Move): boolean => from.kind === 'normal' && to.kind === 'normal' && test(from) && test(to);

export const DISCIPLINES: Readonly<Record<CharacterId, Discipline>> = {
  gato: { art: 'Taekwondo', role: 'Pateadora', trait: 'Sus piernas llegan más lejos y encadena una patada con otra mientras entren.', reach: when(isKick, 0.1, 0), chains: only(isKick) },
  cuervo: { art: 'Muay Thai', role: 'Rompehuesos', trait: 'Codos, rodillas y tibias desgastan: rompe brazos y piernas mucho antes.', limbWear: 1.5, grip: ['torso', 'abdomen'] },
  panda: { art: 'Tai Chi', role: 'Contragolpe', trait: 'Ceder para vencer: tiene más tiempo para el bloqueo perfecto y ese bloqueo desequilibra al rival.', perfectBlock: 4, deflects: true },
  caballo: { art: 'Changquan', role: 'Carga', trait: 'Puño largo del norte: corre más lejos y el golpe que sale de la carrera pega 25 % más.', dash: 1.18, momentum: 1.25 },
  perro: { art: 'Boxeo', role: 'Puños', trait: 'Manos que vuelven a la guardia: se recupera antes y encadena puños mientras entren.', recovery: when(isPunch, 2, 0), chains: only(isPunch) },
  oso: { art: 'Lucha grecorromana', role: 'Agarre', trait: 'Todo pasa de la cintura para arriba: agarra desde más lejos, en pleno combo y sin soltarse por un golpe.', reach: when(isHold, 0.24, 0), damage: when(isHold, 1.14, 0.97), grappler: true, armor: when(isHold, 1, 0), grip: ['torso', 'abdomen'] },
  mono: { art: 'Capoeira', role: 'Evasión', trait: 'Con las manos en el suelo no hay a quién pegarle: sus patadas invertidas esquivan golpes altos.', low: ['bhk', 'fhk', 'dhp', 'sp2', 'sp3', 'sp5'] },
  tigre: { art: 'Silat Harimau', role: 'Acecho', trait: 'El tigre pelea desde abajo: agachado pega más fuerte y su carrera a cuatro patas pasa bajo los proyectiles.', damage: when(({ id }) => id.startsWith('d'), 1.14, 1), low: ['sp5', 'lp', 'lk'], grip: ['cuello', 'brazo-b'] },
  ajolote: { art: 'Lucha libre', role: 'Agarre', trait: 'Vive en el aire y en las llaves: pega más fuerte volando y agarra en pleno combo.', damage: when(isAir, 1.2, 1), reach: when(isHold, 0.12, 0), grappler: true, grip: ['cuello', 'torso'] },
  rana: { art: 'Sumo', role: 'Agarre', trait: 'El que retrocede, pierde: empuja más, aguanta un golpe al embestir y agarra en pleno combo.', reach: when(isHold, 0.16, 0), damage: when(isHold, 1.08, 1), grappler: true, shove: 1.45, armor: when((move) => isHold(move) || move.id === 'sp2' || move.id === 'fhp' || move.id === 'end3', 1, 0), grip: ['torso', 'muslo-b'] },
  pulpo: { art: 'Jiu-Jitsu', role: 'Agarre', trait: 'Memoriza: desvía el tercer uso del mismo golpe. Sus llaves van directo a los brazos.', reach: when(isHold, 0.14, 0), grappler: true, limbWear: 1.2, grip: ['brazo-b', 'antebrazo-b', 'brazo-a', 'antebrazo-a'] },
};
