import type { Tone } from '../characters/tintes';
import type { CharacterId } from '../characters/types';
import { ROSTER } from '../characters';
import { DEFAULT_RULES, type MatchRules } from '../combat/state';
import type { FightConfig } from '../fight/FightSession';
import type { StageId } from '../rendering/stages';

/** Los once círculos: cada uno castiga una cosa que alguien hizo de más. */
export interface Circle {
  readonly name: string;
  readonly rival: CharacterId;
  readonly stage: StageId;
  readonly rule: string;
  readonly rules: Partial<MatchRules>;
  readonly seconds?: number;
  readonly scale?: number;
}
/** Vida que se recupera entre un círculo y el siguiente. */
export const REST = 0.4;
const RIVAL_LIFE = 1.3;

const CIRCLES: readonly Circle[] = [
  { name: 'Los que callaron', rival: 'tigre', stage: 'arrozal', rule: 'Tu rival llega con dos barras cargadas.', rules: { meter: [0, 200] } },
  { name: 'Los que corrieron', rival: 'caballo', stage: 'estepa', rule: 'El viento sopla en tu contra.', rules: { wind: -0.02 } },
  { name: 'Los que presumieron', rival: 'mono', stage: 'roda', rule: 'Tienes 45 segundos. Si se acaban, pierdes.', rules: { timeWinner: 1 }, seconds: 45 },
  { name: 'Los que cerraron la puerta', rival: 'panda', stage: 'templo', rule: 'Aguanta mucho más de lo que crees.', rules: { vitality: [1, 1.6] } },
  { name: 'Los que cobraron', rival: 'oso', stage: 'palestra', rule: 'Es enorme.', rules: { vitality: [1, 1.5] }, scale: 1.18 },
  { name: 'Los que apostaron', rival: 'perro', stage: 'gimnasio', rule: 'Los dos empiezan con media vida.', rules: { start: [0.5, 0.5] } },
  { name: 'Los que fingieron no sentir', rival: 'ajolote', stage: 'arena', rule: 'Llega con el poder al tope.', rules: { meter: [0, 300] } },
  { name: 'Los que no preguntaron', rival: 'rana', stage: 'pantano', rule: 'Es enorme y el viento lo empuja hacia ti.', rules: { wind: -0.02, vitality: [1, 1.45] }, scale: 1.16 },
  { name: 'Los que no perdonaron', rival: 'cuervo', stage: 'bangkok', rule: 'Llega con el poder al tope y aguanta más.', rules: { meter: [0, 300], vitality: [1, 1.45] } },
  { name: 'Los que se guardaron todo', rival: 'pulpo', stage: 'boveda', rule: 'Ya se sabe tus trucos: poder al tope y vida de sobra.', rules: { meter: [0, 300], vitality: [1, 1.6] } },
  { name: 'Tú', rival: 'gato', stage: 'abismo', rule: 'Tu sombra. Tiene todo lo que tienes, y más hambre.', rules: { meter: [0, 300], vitality: [1, 1.7] }, scale: 1.1 },
];

/** Si quien baja es el dueño de un círculo, ahí lo espera Lucy, que siempre se culpa de lo de todos. El último siempre eres tú. */
export function circlesOf(hero: CharacterId): readonly Circle[] {
  const spare: CharacterId = hero === 'gato' ? ROSTER.find((c) => c.id !== hero)!.id : 'gato';
  return CIRCLES.map((circle, i) => (i === CIRCLES.length - 1 ? { ...circle, rival: hero } : circle.rival === hero ? { ...circle, rival: spare } : circle));
}
export const CIRCLE_COUNT = CIRCLES.length;

export function circleConfig(hero: CharacterId, tone: Tone, index: number, life: number): FightConfig {
  const { rival, stage, rules, seconds, scale } = circlesOf(hero)[index]!;
  const vitality = rules.vitality?.[1] ?? RIVAL_LIFE;
  return {
    mode: 'historia', players: [hero, rival], stage, mood: 'guerra', weather: 'brasas', opponent: 'cpu', difficulty: 'infierno', roundSeconds: seconds ?? 99,
    rules: { ...DEFAULT_RULES, ...rules, rounds: 1, vitality: [1, vitality], start: [Math.min(life, rules.start?.[0] ?? 1), rules.start?.[1] ?? 1] },
    looks: [{ tone }, { ink: true, scale: scale ?? 1 }], oneTake: true, label: `Círculo ${index + 1} de ${CIRCLES.length}`,
  };
}
export const lifeAfter = (life: number): number => Math.min(1, life + REST);
