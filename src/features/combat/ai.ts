import { nextRandom } from '../../shared/lib/math';
import { getCharacter, getMove } from '../characters';
import type { Move, Shortcut } from '../characters/types';
import { DISCIPLINES, type Discipline } from './disciplines';
import { HIDDEN_COST, HIDDEN_HEALTH, MAX_COST, SUPER_COST, ULTIMATE_COST } from './constants';
import { backBit, BIT, forwardBit, type InputMask } from './input';
import { LEAPS } from './saltos';
import type { FighterState, MatchState, Side } from './state';

/** `infierno` no se elige en las opciones: solo existe allá abajo. */
export type Difficulty = 'facil' | 'normal' | 'dificil' | 'experto' | 'leyenda' | 'infierno';

interface AiProfile {
  readonly label: string;
  /** Frames entre decisiones. */
  readonly reaction: number;
  readonly blockChance: number;
  readonly aggression: number;
  readonly comboChance: number;
  readonly specialChance: number;
}

export const DIFFICULTIES: Readonly<Record<Difficulty, AiProfile>> = {
  facil: { label: 'Fácil', reaction: 34, blockChance: 0.12, aggression: 0.35, comboChance: 0.15, specialChance: 0.06 },
  normal: { label: 'Normal', reaction: 22, blockChance: 0.34, aggression: 0.55, comboChance: 0.45, specialChance: 0.14 },
  dificil: { label: 'Difícil', reaction: 14, blockChance: 0.55, aggression: 0.68, comboChance: 0.7, specialChance: 0.2 },
  experto: { label: 'Experto', reaction: 9, blockChance: 0.72, aggression: 0.76, comboChance: 0.88, specialChance: 0.24 },
  leyenda: { label: 'Leyenda', reaction: 5, blockChance: 0.86, aggression: 0.84, comboChance: 0.97, specialChance: 0.28 },
  infierno: { label: 'Infierno', reaction: 3, blockChance: 0.93, aggression: 0.93, comboChance: 1, specialChance: 0.34 },
};
/** Las que se pueden elegir. */
export const CHOICES: readonly Difficulty[] = ['facil', 'normal', 'dificil', 'experto', 'leyenda'];

/** Cómo pelea la computadora según el arte marcial: un luchador busca el agarre, una pateadora guarda la distancia. */
interface Style {
  /** Distancia a la que empieza a pegar. */
  readonly range: number;
  /** Ganas de agarrar de cerca. */
  readonly grab: number;
  readonly guard: number;
  readonly pressure: number;
  /** Entra corriendo en vez de caminar. */
  readonly rush: number;
  readonly jump: number;
  readonly pokes: readonly ('puño' | 'patada' | 'abajo')[];
}
const STYLES: Readonly<Record<Discipline['role'], Style>> = {
  Pateadora: { range: 1.6, grab: 0.05, guard: 0, pressure: 0, rush: 0.3, jump: 0.14, pokes: ['patada', 'patada', 'patada', 'puño', 'abajo'] },
  Rompehuesos: { range: 1.3, grab: 0.18, guard: 0.04, pressure: 0.1, rush: 0.25, jump: 0.05, pokes: ['puño', 'patada', 'patada', 'abajo'] },
  Contragolpe: { range: 1.3, grab: 0.14, guard: 0.24, pressure: -0.24, rush: 0.05, jump: 0.02, pokes: ['puño', 'puño', 'abajo'] },
  Carga: { range: 1.45, grab: 0.06, guard: -0.04, pressure: 0.12, rush: 0.75, jump: 0.12, pokes: ['puño', 'patada', 'patada'] },
  Puños: { range: 1.2, grab: 0.05, guard: 0.05, pressure: 0.14, rush: 0.45, jump: 0.03, pokes: ['puño', 'puño', 'puño', 'abajo'] },
  Agarre: { range: 1.3, grab: 0.4, guard: 0.08, pressure: 0.16, rush: 0.4, jump: 0.08, pokes: ['puño', 'puño', 'patada', 'abajo'] },
  Evasión: { range: 1.55, grab: 0.03, guard: -0.1, pressure: 0, rush: 0.3, jump: 0.26, pokes: ['patada', 'patada', 'abajo'] },
  Acecho: { range: 1.4, grab: 0.16, guard: 0, pressure: 0.05, rush: 0.5, jump: 0.1, pokes: ['abajo', 'abajo', 'puño', 'patada'] },
};

interface PlannedInput {
  readonly mask: InputMask;
  readonly frames: number;
}

export interface AiMemory {
  seed: number;
  plan: PlannedInput[];
  cooldown: number;
}

export const createAi = (seed: number): AiMemory => ({ seed, plan: [], cooldown: 30 });

/** Contexto de solo lectura que recibe cada nodo del árbol. */
interface Context {
  readonly me: FighterState;
  readonly foe: FighterState;
  readonly state: MatchState;
  readonly profile: AiProfile;
  readonly style: Style;
  readonly distance: number;
  readonly roll: () => number;
  readonly fwd: number;
  readonly back: number;
}

type Node = (ctx: Context) => PlannedInput[] | null;

/** Selector: devuelve el primer hijo que acepta. */
const selector = (...nodes: Node[]): Node => (ctx) => {
  for (const node of nodes) {
    const plan = node(ctx);
    if (plan) return plan;
  }
  return null;
};
/** Guarda: ejecuta el nodo solo si se cumple la condición. */
const when = (condition: (ctx: Context) => boolean, node: Node): Node => (ctx) => (condition(ctx) ? node(ctx) : null);

const press = (mask: InputMask, frames = 3): PlannedInput[] => [{ mask, frames }, { mask: 0, frames: 2 }];
const tokenMask = (ctx: Context, token: string): InputMask => {
  if (token === 'F') return ctx.fwd;
  if (token === 'B') return ctx.back;
  if (token === 'D') return BIT.DOWN;
  if (token === 'U') return BIT.UP;
  return BIT[token as keyof typeof BIT];
};

const isThreatening = ({ foe, distance }: Context): boolean => foe.action.kind === 'attack' && distance < 1.9;

const blockAttack: Node = ({ foe }) => {
  if (foe.action.kind !== 'attack') return null;
  const low = getMove(foe.id, foe.action.moveId).level === 'bajo';
  return [{ mask: BIT.BL | (low ? BIT.DOWN : 0), frames: 22 }];
};

const evadeProjectile: Node = ({ fwd, roll }) => (roll() < 0.5 ? press(BIT.UP | fwd, 4) : [{ mask: BIT.BL, frames: 26 }]);

const breakCombo: Node = ({ fwd }) => [{ mask: BIT.BL | fwd, frames: 6 }];

/** El jefe castiga la repetición: si ve dos veces el mismo golpe en cinco, prepara el parry o la llave. */
const punishHabit: Node = ({ foe, back, fwd, distance, roll }) => {
  const last = foe.recentMoves[foe.recentMoves.length - 1];
  if (!last || foe.recentMoves.filter((id) => id === last).length < 2) return null;
  if (distance < 1.4 && roll() < 0.4) return press(fwd | BIT.SP);
  return press(back | BIT.SP);
};

const throwFoe: Node = ({ roll, back }) => press(BIT.TH | (roll() < 0.4 ? back : 0));

const runCombo: Node = (ctx) => {
  const { combos } = getCharacter(ctx.me.id);
  const combo = combos[Math.floor(ctx.roll() * combos.length)]!;
  const plan: PlannedInput[] = [];
  combo.inputs.forEach((command, i) => {
    const mask = command[0]!.reduce((sum, token) => sum | tokenMask(ctx, token), 0);
    const { frames } = getMove(ctx.me.id, combo.moveIds[i]!);
    // El hitstop retrasa el combate, así que se repite el botón un poco después del impacto.
    plan.push({ mask, frames: 3 }, { mask: 0, frames: frames.startup + 5 });
  });
  return plan;
};

/** Contra quien está agachado no tira golpes altos: le pasan por encima. */
const poke: Node = ({ roll, fwd, back, style, foe }) => {
  const options = {
    puño: [BIT.LP, BIT.HP, fwd | BIT.HP, back | BIT.HP], patada: [BIT.LK, BIT.HK, fwd | BIT.HK, back | BIT.HK],
    abajo: [BIT.DOWN | BIT.LK, BIT.DOWN | BIT.HK, BIT.DOWN | BIT.HP, BIT.DOWN | BIT.LP],
  }[style.pokes[Math.floor(roll() * style.pokes.length)]!].filter((mask) => foe.action.kind !== 'crouch' || (mask !== BIT.LP && mask !== BIT.HK));
  return press(options[Math.floor(roll() * options.length)]!);
};
const isShot = (move: Move): boolean => move.kind === 'especial' && move.effect.kind === 'proyectil';
const isGrab = (move: Move): boolean => move.kind === 'especial' && move.effect.kind === 'agarre';
const isParry = (move: Move): boolean => move.kind === 'especial' && move.effect.kind === 'parry';
/** Escoge entre sus seis especiales el que sirve ahora: de lejos lanza, de cerca pega o sujeta, y contra un ataque desvía. */
const special: Node = ({ roll, fwd, back, me, foe, distance, style }) => {
  const all = getCharacter(me.id).moves.filter((m) => m.kind === 'especial');
  const fit = all.filter((m) => (distance > 2 ? isShot(m) || m.drive[0] > 0.08 : foe.action.kind === 'attack' ? isParry(m) || !isShot(m) : roll() < style.grab ? isGrab(m) : !isShot(m) && !isParry(m)));
  const useful = fit.length > 0 ? fit : all;
  // Si puede, no repite lo que acaba de hacer: así saca todo su repertorio.
  const fresh = useful.filter((m) => !me.recentMoves.includes(m.id));
  const pool = fresh.length > 0 ? fresh : useful;
  const move = pool[Math.floor(roll() * pool.length)]!;
  const masks: Readonly<Record<Shortcut, InputMask>> = { N: 0, F: fwd, B: back, D: BIT.DOWN, DF: BIT.DOWN | fwd, DB: BIT.DOWN | back };
  return press(BIT.SP | masks[move.shortcut] | (me.meter >= 100 && roll() < 0.4 ? BIT.BL : 0));
};
/** Teclea el gesto completo de un súper o del oculto. */
const motion = (kind: 'super' | 'oculto'): Node => (ctx) => {
  const move = getCharacter(ctx.me.id).moves.find((m) => m.kind === kind);
  return move ? move.command.flatMap((step) => [{ mask: tokenMask(ctx, step[0]!), frames: 3 }, { mask: 0, frames: 2 }]) : null;
};
const goMax: Node = () => press(BIT.BL | BIT.TH, 3);
const ultimate: Node = () => press(BIT.HP | BIT.HK, 4);
const approach: Node = ({ me, fwd, distance, roll, style }) => {
  if (distance > 2.2 && roll() < style.rush) return [{ mask: fwd, frames: 3 }, { mask: 0, frames: 3 }, { mask: fwd, frames: 14 }];
  if (roll() < style.jump) { const { squat, up } = LEAPS[me.id]; return [...press(BIT.UP | fwd, squat + 1), { mask: 0, frames: up - 3 }, { mask: BIT.HK, frames: 3 }]; }
  return [{ mask: fwd, frames: 12 }];
};
const retreat: Node = ({ back, roll }) => (roll() < 0.3 ? [{ mask: back, frames: 3 }, { mask: 0, frames: 3 }, { mask: back, frames: 4 }] : [{ mask: back, frames: 16 }]);
const wait: Node = ({ profile }) => [{ mask: 0, frames: profile.reaction }];
const chance = (read: (p: AiProfile) => number) => (ctx: Context): boolean => ctx.roll() < read(ctx.profile);

const tree: Node = selector(
  when((c) => c.me.comboTaken >= 3 && c.me.meter >= 200 && c.roll() < c.profile.blockChance * 0.5, breakCombo),
  when((c) => c.me.id === 'pulpo' && c.distance < 2.4 && c.roll() < c.profile.blockChance * 0.6, punishHabit),
  when((c) => c.state.projectiles.some((p) => p.owner !== c.me.side && Math.abs(p.x - c.me.x) < 2) && c.roll() < c.profile.blockChance, evadeProjectile),
  when((c) => isThreatening(c) && c.style.guard > 0.2 && c.roll() < c.profile.specialChance, special),
  when((c) => isThreatening(c) && c.roll() < c.profile.blockChance + c.style.guard, blockAttack),
  when((c) => c.me.max > 0 && c.me.meter >= HIDDEN_COST && c.me.hp <= c.me.maxHp * HIDDEN_HEALTH && c.distance < 1.7 && c.roll() < c.profile.comboChance, motion('oculto')),
  when((c) => c.me.max === 0 && c.me.meter >= MAX_COST + HIDDEN_COST && c.me.hp <= c.me.maxHp * HIDDEN_HEALTH && c.distance > 1.2 && c.roll() < c.profile.comboChance * 0.6, goMax),
  when((c) => c.distance < 1.7 && c.me.meter >= SUPER_COST && c.roll() < c.profile.specialChance * 0.5, motion('super')),
  when((c) => c.distance < 1.6 && c.me.meter >= ULTIMATE_COST && c.roll() < c.profile.aggression * 0.5, ultimate),
  when((c) => c.distance < c.style.range, selector(
    when((c) => c.distance < 1.4 && c.roll() < (c.foe.action.kind === 'block' ? 0.55 : 0.04) + c.style.grab * c.profile.aggression, throwFoe),
    when(({ foe }) => foe.action.kind !== 'crouch', when(chance((p) => p.aggression * p.comboChance), runCombo)),
    when(chance((p) => p.specialChance), special),
    when((c) => c.roll() < c.profile.aggression + c.style.pressure, poke),
    when(chance(() => 0.4), retreat),
    wait,
  )),
  when((c) => c.distance > 2.4 && c.roll() < c.profile.specialChance, special),
  when((c) => c.roll() < c.profile.aggression + 0.15 + c.style.pressure, approach),
  wait,
);

export function thinkAi(ai: AiMemory, state: MatchState, side: Side, difficulty: Difficulty): InputMask {
  const me = state.fighters[side];
  const foe = state.fighters[side === 0 ? 1 : 0];
  if (state.phase.kind === 'finish' && state.phase.winner === side) return executeFinisher(ai, state, me, foe);
  if (state.phase.kind !== 'fight') {
    ai.plan = [];
    return 0;
  }
  const profile = DIFFICULTIES[difficulty];
  const facing: 1 | -1 = foe.x >= me.x ? 1 : -1;
  const roll = (): number => {
    const [value, seed] = nextRandom(ai.seed);
    ai.seed = seed;
    return value;
  };
  const ctx: Context = { me, foe, state, profile, style: STYLES[DISCIPLINES[me.id].role], distance: Math.abs(foe.x - me.x), roll, fwd: forwardBit(facing), back: backBit(facing) };

  // Un ataque enemigo interrumpe planes pasivos cuando se cumple el tiempo de reacción.
  const reacting = isThreatening(ctx) && foe.action.t === profile.reaction && me.action.kind !== 'attack';
  if (reacting) ai.plan = [];
  // Bloqueó justo a tiempo: si sabe, contraataca.
  if (me.action.kind === 'blockstun' && me.action.perfect && me.action.t === 2 && roll() < profile.comboChance * 0.6) ai.plan = press(BIT.BL | BIT.HP);
  if (ai.plan.length === 0) ai.plan = tree(ctx) ?? [];
  return consumePlan(ai);
}

function consumePlan(ai: AiMemory): InputMask {
  const step = ai.plan[0];
  if (!step) return 0;
  if (step.frames <= 1) ai.plan.shift();
  else ai.plan[0] = { ...step, frames: step.frames - 1 };
  return step.mask;
}

/** En «¡Acábalo!» la CPU teclea una de sus dos fatalities. */
function executeFinisher(ai: AiMemory, state: MatchState, me: FighterState, foe: FighterState): InputMask {
  if (state.phase.t < 50) {
    ai.plan = [];
    return 0;
  }
  if (ai.plan.length === 0) {
    const fatality = getCharacter(me.id).fatalities[state.seed % 2 === 0 ? 0 : 1];
    const fwd = forwardBit(foe.x >= me.x ? 1 : -1);
    const back = backBit(foe.x >= me.x ? 1 : -1);
    const masks: Record<string, number> = { F: fwd, B: back, D: BIT.DOWN, U: BIT.UP };
    ai.plan = [{ mask: 0, frames: 18 }, ...fatality.command.flatMap((step) => {
      const token = step[0]!;
      return [{ mask: masks[token] ?? BIT[token as keyof typeof BIT], frames: 4 }, { mask: 0, frames: 4 }];
    }), { mask: 0, frames: 30 }];
  }
  return consumePlan(ai);
}
