import type { Difficulty } from '../combat/ai';
import { DEFAULT_RULES, type MatchRules } from '../combat/state';
import type { FightConfig, FightResult } from '../fight/FightSession';
import type { RuleId, StoryFight } from './cronicas/tipos';

export const RULE_TEXT: Readonly<Record<RuleId, { readonly name: string; readonly detail: string }>> = {
  herido: { name: 'Herido', detail: 'Empiezas cada combate con menos vida.' },
  contrarreloj: { name: 'Contrarreloj', detail: 'Tienes 45 segundos por combate. Si se acaban, pierdes.' },
  resiste: { name: 'Resiste', detail: 'No hace falta tumbarlo: aguanta 40 segundos de pie.' },
  unico: { name: 'Un solo combate', detail: 'Se gana o se pierde a la primera.' },
  furia: { name: 'Furia', detail: 'Tu rival empieza con dos barras de poder cargadas.' },
  gigante: { name: 'Gigante', detail: 'Tu rival es enorme y aguanta mucho más.' },
  viento: { name: 'Ventarrón', detail: 'Las ráfagas empujan. Más si saltas.' },
};
export const RELAY_TEXT = { name: 'Relevos', detail: 'Son varios, uno tras otro, y tu vida no se llena del todo entre ellos.' };

const LADDER: readonly Difficulty[] = ['facil', 'normal', 'dificil', 'experto', 'leyenda'];
/** Vida que se recupera entre un rival y el siguiente. */
const RELAY_REST = 0.35;
const HURT_START = 0.7;
/** Vida extra por cada derrota seguida en la misma pelea. */
const SECOND_WIND = 0.15;
const MAX_WIND = 3;
export const secondWind = (losses: number): number => Math.min(losses, MAX_WIND) * SECOND_WIND;
const GIANT = { vitality: 1.16, scale: 1.16 };

/** La historia va de menos a más: los primeros capítulos ayudan y los últimos exigen. El jefe (`boss`) ya es más fuerte por sí mismo. */
export function storyDifficulty(base: Difficulty, chapter: number, total: number, harder: number, boss = false): Difficulty {
  const ramp = chapter < 2 ? -1 : chapter >= total - 1 && !boss ? 1 : 0;
  return LADDER[Math.max(0, Math.min(LADDER.length - 1, LADDER.indexOf(base) + ramp + Math.min(harder, 1 - Math.max(0, ramp))))]!;
}

/** Traduce la pelea del guion a una configuración del motor. `life` = vida con la que llega quien juega. */
export function storyConfig(fight: StoryFight, relay: number, difficulty: Difficulty, life = 1, losses = 0): FightConfig {
  const rival = fight.rivals[relay]!;
  const has = (rule: RuleId): boolean => fight.rules.includes(rule);
  const relays = fight.rivals.length > 1;
  const start = Math.min(life, has('herido') ? HURT_START : 1);
  const rules: MatchRules = {
    ...DEFAULT_RULES, merciful: true, rounds: relays || has('unico') || has('resiste') ? 1 : 2, start: [start, 1], vitality: [1 + secondWind(losses), has('resiste') ? 1.6 : relays ? 0.8 : has('gigante') ? GIANT.vitality : 1],
    meter: [0, has('furia') ? 200 : 0], timeWinner: has('resiste') ? 0 : has('contrarreloj') ? 1 : null, wind: has('viento') ? 0.016 : 0,
  };
  return {
    mode: 'historia', players: [fight.hero, rival.id], stage: fight.stage, opponent: 'cpu', difficulty, roundSeconds: has('resiste') ? 40 : has('contrarreloj') ? 45 : 99, rules, mood: fight.mood,
    ...(fight.weather && { weather: fight.weather }),
    looks: [{}, { ink: rival.ink, scale: has('gigante') ? GIANT.scale : 1 }],
    ...(relays && { label: `Rival ${relay + 1} de ${fight.rivals.length}` }),
  };
}

export const relayLife = (life: number): number => Math.min(1, life + RELAY_REST);

/** Una estrella por ganar, otra sin perder ni un combate (`losses` = veces que cayó y se levantó) y la tercera por terminar con vida de sobra o con un especial definitivo. */
export function starsFor(fight: StoryFight, result: FightResult, losses = 0): number {
  const goal = fight.rules.includes('herido') || fight.rivals.length > 1 ? 0.3 : 0.5;
  return 1 + (result.roundsLost === 0 && losses === 0 ? 1 : 0) + (result.life >= goal || result.bySuper ? 1 : 0);
}
