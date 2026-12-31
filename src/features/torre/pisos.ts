import { ROSTER } from '../characters';
import type { Tone } from '../characters/tintes';
import type { CharacterId } from '../characters/types';
import type { Difficulty } from '../combat/ai';
import { DEFAULT_RULES, type MatchRules } from '../combat/state';
import type { FightConfig } from '../fight/FightSession';
import type { Mood } from '../rendering/mood';
import { HOME_STAGE, type StageId, type Weather } from '../rendering/stages';
import { towerTale } from '../story/cronicas';
import type { TowerSize } from '../story/cronicas/tipos';

/** Un piso: contra quién, dónde, con qué luz y con qué condición. */
export interface Floor {
  readonly rival: CharacterId;
  /** La sombra de quien sube: el último piso de la torre más alta. */
  readonly ink: boolean;
  readonly stage: StageId;
  readonly mood: Mood;
  readonly weather?: Weather;
  readonly twist: Twist | null;
}
/** Lo que cambia en algunos pisos: los sueños no respetan el reglamento. */
export const TWISTS = {
  reloj: { name: 'El reloj corre', detail: 'Tienes 50 segundos. Si se acaban, pierdes.' },
  viento: { name: 'Ventarrón', detail: 'Las ráfagas empujan. Más si saltas.' },
  furia: { name: 'Furia', detail: 'Tu rival llega con dos barras cargadas.' },
  herido: { name: 'Cansancio', detail: 'Empiezas con tres cuartos de vida.' },
  gigante: { name: 'Gigante', detail: 'Tu rival es enorme y aguanta más.' },
} as const;
export type Twist = keyof typeof TWISTS;

export const TOWERS: Readonly<Record<TowerSize, { readonly name: string; readonly note: string; readonly wakes: number | null }>> = {
  5: { name: 'La torre del alba', note: 'Cinco pisos. Si caes, vuelves a intentarlo en el mismo.', wakes: null },
  9: { name: 'La torre del mediodía', note: 'Nueve pisos, algunos con condiciones. Aguantas cinco caídas.', wakes: 5 },
  11: { name: 'La torre de la noche', note: 'Once pisos. Hasta arriba te esperas tú. Aguantas tres caídas.', wakes: 3 },
};

const LADDER: readonly Difficulty[] = ['facil', 'normal', 'dificil', 'experto', 'leyenda'];
/** Empieza un escalón abajo, se empareja a media torre y termina un escalón arriba. */
export function floorDifficulty(base: Difficulty, floor: number, size: TowerSize): Difficulty {
  const bonus = floor === size - 1 ? 1 : floor < size * 0.25 ? -1 : 0;
  return LADDER[Math.min(LADDER.length - 1, Math.max(0, LADDER.indexOf(base) + bonus))]!;
}
/** Difícil o más: la que cuenta para la cumbre. */
export const isSummit = (size: TowerSize, difficulty: Difficulty): boolean => size === 11 && LADDER.indexOf(difficulty) >= LADDER.indexOf('dificil');

/** La luz va pasando conforme se sube: cada torre es un día entero. */
const HOURS: readonly Mood[] = ['amanecer', 'dia', 'atardecer', 'noche'];
const TWIST_ORDER: readonly Twist[] = ['reloj', 'viento', 'furia', 'herido', 'gigante'];

export function floorsOf(hero: CharacterId, size: TowerSize): readonly Floor[] {
  const { top } = towerTale(hero, size);
  const others = ROSTER.map((c) => c.id).filter((id) => id !== hero && id !== top);
  // Cada quien, y cada torre, empieza la vuelta en otro punto: así ninguna se parece.
  const start = (ROSTER.findIndex((c) => c.id === hero) * 3 + size) % others.length;
  const line = [...others.slice(start), ...others.slice(0, start)];
  const ids = [...line.slice(0, size === 11 ? 9 : size - 1), top];
  const floors = ids.map((rival, i): Floor => ({
    rival, ink: false, stage: HOME_STAGE[rival], mood: HOURS[Math.min(3, Math.floor((i / size) * 4))]!,
    twist: size === 5 || i === 0 || i === ids.length - 1 ? null : i % 2 === 0 ? TWIST_ORDER[(i / 2 + start) % TWIST_ORDER.length]! : null,
  }));
  return size === 11 ? [...floors, { rival: hero, ink: true, stage: HOME_STAGE[hero], mood: 'tinta', twist: 'furia' }] : floors;
}

export function floorConfig(hero: CharacterId, tone: Tone, size: TowerSize, floor: number, difficulty: Difficulty, roundSeconds: number): FightConfig {
  const { rival, ink, stage, mood, weather, twist } = floorsOf(hero, size)[floor]!;
  const giant = twist === 'gigante';
  const rules: MatchRules = { ...DEFAULT_RULES, start: [twist === 'herido' ? 0.75 : 1, 1], vitality: [1, giant ? 1.2 : ink ? 1.15 : 1], meter: [0, twist === 'furia' ? 200 : 0], timeWinner: twist === 'reloj' ? 1 : null, wind: twist === 'viento' ? 0.016 : 0 };
  return {
    mode: 'historia', players: [hero, rival], stage, mood, ...(weather && { weather }), opponent: 'cpu', difficulty: floorDifficulty(difficulty, floor, size), roundSeconds: twist === 'reloj' ? 50 : roundSeconds, rules,
    looks: [{ tone }, { ink, scale: giant ? 1.15 : 1 }], label: `Piso ${floor + 1} de ${size}`, oneTake: TOWERS[size].wakes !== null,
  };
}
