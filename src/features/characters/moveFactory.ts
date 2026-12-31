import type { Technique } from '../animation/techniques';
import type {
  Combo, Command, CommandStep, FatalityStep, FrameData, GuardLevel, Move, Shortcut, SpecialEffect,
} from './types';

interface Tuning {
  readonly damage?: number;
  readonly startup?: number;
  readonly active?: number;
  readonly recovery?: number;
  readonly push?: readonly [number, number];
  readonly drive?: readonly [number, number];
  readonly hits?: number;
  readonly level?: GuardLevel;
  readonly knockdown?: boolean;
}

export type NormalEntry = readonly [name: string, technique: Technique, tuning?: Tuning];

interface Template {
  readonly command: Command;
  readonly frames: FrameData;
  readonly damage: number;
  readonly hitstun: number;
  readonly blockstun: number;
  readonly guardDamage: number;
  readonly level: GuardLevel;
  readonly push: readonly [number, number];
  readonly knockdown?: boolean;
}

const f = (startup: number, active: number, recovery: number): FrameData => ({ startup, active, recovery });

const NORMAL_TEMPLATES = {
  lp: { command: [['LP']], frames: f(6, 3, 9), damage: 30, hitstun: 18, blockstun: 13, guardDamage: 6, level: 'alto', push: [0.035, 0] },
  hp: { command: [['HP']], frames: f(11, 4, 15), damage: 70, hitstun: 23, blockstun: 16, guardDamage: 13, level: 'medio', push: [0.06, 0] },
  lk: { command: [['LK']], frames: f(8, 3, 12), damage: 40, hitstun: 19, blockstun: 13, guardDamage: 8, level: 'medio', push: [0.045, 0] },
  hk: { command: [['HK']], frames: f(13, 4, 18), damage: 85, hitstun: 25, blockstun: 17, guardDamage: 15, level: 'alto', push: [0.08, 0] },
  fhp: { command: [['F', 'HP']], frames: f(17, 4, 19), damage: 90, hitstun: 27, blockstun: 19, guardDamage: 18, level: 'overhead', push: [0.05, 0] },
  bhp: { command: [['B', 'HP']], frames: f(13, 4, 17), damage: 78, hitstun: 24, blockstun: 16, guardDamage: 15, level: 'medio', push: [0.07, 0] },
  fhk: { command: [['F', 'HK']], frames: f(19, 5, 20), damage: 100, hitstun: 30, blockstun: 20, guardDamage: 20, level: 'medio', push: [0.09, 0.12], knockdown: true },
  bhk: { command: [['B', 'HK']], frames: f(14, 5, 20), damage: 95, hitstun: 26, blockstun: 18, guardDamage: 18, level: 'medio', push: [0.15, 0.08], knockdown: true },
  dlp: { command: [['D', 'LP']], frames: f(6, 3, 9), damage: 26, hitstun: 16, blockstun: 12, guardDamage: 5, level: 'medio', push: [0.035, 0] },
  dhp: { command: [['D', 'HP']], frames: f(9, 6, 27), damage: 105, hitstun: 34, blockstun: 18, guardDamage: 16, level: 'medio', push: [0.035, 0.235], knockdown: true },
  dlk: { command: [['D', 'LK']], frames: f(8, 3, 12), damage: 34, hitstun: 17, blockstun: 12, guardDamage: 7, level: 'bajo', push: [0.04, 0] },
  dhk: { command: [['D', 'HK']], frames: f(11, 5, 22), damage: 60, hitstun: 30, blockstun: 16, guardDamage: 11, level: 'bajo', push: [0.04, 0.1], knockdown: true },
} satisfies Record<string, Template>;

const AERIAL_TEMPLATES = {
  ap: { command: [['U'], ['HP']], frames: f(7, 9, 6), damage: 55, hitstun: 22, blockstun: 15, guardDamage: 10, level: 'overhead', push: [0.05, 0] },
  ak: { command: [['U'], ['HK']], frames: f(8, 11, 6), damage: 70, hitstun: 24, blockstun: 16, guardDamage: 12, level: 'overhead', push: [0.07, 0] },
} satisfies Record<string, Template>;

const THROW_TEMPLATES = {
  'throw-f': { command: [['TH']], frames: f(7, 50, 20), damage: 120, hitstun: 0, blockstun: 0, guardDamage: 0, level: 'imbloqueable', push: [0.1, 0.17], knockdown: true },
  'throw-b': { command: [['B', 'TH']], frames: f(7, 50, 20), damage: 130, hitstun: 0, blockstun: 0, guardDamage: 0, level: 'imbloqueable', push: [-0.12, 0.17], knockdown: true },
} satisfies Record<string, Template>;

const ENDER_FRAMES = f(12, 8, 22);

export interface SpecialEntry {
  readonly name: string;
  readonly technique: Technique;
  readonly motion: readonly CommandStep[];
  readonly shortcut: Shortcut;
  readonly effect: SpecialEffect;
  readonly frames: readonly [number, number, number];
  readonly damage: number;
  readonly tuning?: Tuning;
}

export interface ComboEntry {
  readonly name: string;
  readonly inputs: readonly Command[];
  readonly moveIds: readonly string[];
}

export interface MoveKit {
  readonly normals: Readonly<Record<keyof typeof NORMAL_TEMPLATES, NormalEntry>>;
  readonly aerials: Readonly<Record<keyof typeof AERIAL_TEMPLATES, NormalEntry>>;
  readonly throws: Readonly<Record<keyof typeof THROW_TEMPLATES, NormalEntry>>;
  readonly enders: readonly [NormalEntry, NormalEntry, NormalEntry];
  readonly specials: readonly [SpecialEntry, SpecialEntry, SpecialEntry, SpecialEntry, SpecialEntry, SpecialEntry];
  /** Súper: se hace con el gesto doble indicado y cuesta una barra. */
  readonly super: { readonly name: string; readonly motion: readonly CommandStep[]; readonly technique: Technique; readonly hits: number; readonly tuning?: Tuning };
  readonly ultimate: { readonly name: string; readonly tagline: string; readonly technique: Technique; readonly hits: number };
  readonly hidden: {
    readonly name: string; readonly tagline: string; readonly hint: string; readonly motion: readonly CommandStep[]; readonly technique: Technique; readonly drive?: number;
    readonly steps: readonly FatalityStep[]; readonly duration: number;
  };
}

/** Los especiales se leen: cargan más, el golpe dura más y el agarre se ve completo. */
function weigh({ frames: [startup, active, recovery], effect }: SpecialEntry): FrameData {
  switch (effect.kind) {
    case 'golpe': return f(startup + 5, Math.round(active * 1.4), recovery + 2);
    case 'agarre': return f(startup + 1, Math.max(56, Math.round(active * 1.5)), recovery);
    case 'proyectil': return f(startup + 5, active + 4, recovery);
    case 'parry': return f(startup, active, recovery);
  }
}

function fromTemplate(id: string, template: Template, [name, technique, tuning = {}]: NormalEntry) {
  return {
    id, name, command: template.command,
    frames: f(tuning.startup ?? template.frames.startup, tuning.active ?? template.frames.active, tuning.recovery ?? template.frames.recovery),
    damage: tuning.damage ?? template.damage,
    hitstun: template.hitstun, blockstun: template.blockstun, guardDamage: template.guardDamage,
    level: tuning.level ?? template.level, hit: technique.hit, push: tuning.push ?? template.push,
    hits: tuning.hits ?? 1, knockdown: tuning.knockdown ?? template.knockdown ?? false,
    drive: tuning.drive ?? ([0, 0] as const),
  };
}

const entries = <K extends string, V>(record: Readonly<Record<K, V>>): [K, V][] => Object.entries(record) as [K, V][];

export function buildMoves(kit: MoveKit): Move[] {
  const normals = entries(NORMAL_TEMPLATES).map(([id, t]): Move => ({ kind: 'normal', ...fromTemplate(id, t, kit.normals[id]) }));
  const aerials = entries(AERIAL_TEMPLATES).map(([id, t]): Move => ({ kind: 'aereo', ...fromTemplate(id, t, kit.aerials[id]) }));
  const throws = entries(THROW_TEMPLATES).map(([id, t]): Move => ({ kind: 'agarre', ...fromTemplate(id, t, kit.throws[id]) }));
  const enders = kit.enders.map((entry, i): Move => ({
    kind: 'remate',
    ...fromTemplate(`end${i + 1}`, { command: [], frames: ENDER_FRAMES, damage: 95, hitstun: 32, blockstun: 18, guardDamage: 18, level: 'medio', push: [0.11, 0.13], knockdown: true }, entry),
  }));
  const specials = kit.specials.map((s, i): Move => ({
    kind: 'especial', effect: s.effect, shortcut: s.shortcut,
    ...fromTemplate(`sp${i + 1}`, {
      command: s.motion, frames: weigh(s), damage: s.damage, hitstun: 30, blockstun: 18, guardDamage: 20,
      level: s.effect.kind === 'agarre' ? 'imbloqueable' : 'medio', push: [0.11, 0.12], knockdown: true,
    }, [s.name, s.technique, s.tuning]),
  }));
  const ultimate: Move = {
    kind: 'definitivo', tagline: kit.ultimate.tagline,
    ...fromTemplate('ult', {
      command: [['HP', 'HK']], frames: f(14, 8, 30), damage: 330, hitstun: 60, blockstun: 24, guardDamage: 40,
      level: 'medio', push: [0.2, 0.2], knockdown: true,
    }, [kit.ultimate.name, kit.ultimate.technique, { drive: [0.09, 0], hits: kit.ultimate.hits }]),
  };
  const superMove: Move = {
    kind: 'super',
    ...fromTemplate('super', {
      command: kit.super.motion, frames: f(9, 66, 30), damage: 215, hitstun: 40, blockstun: 22, guardDamage: 34, level: 'medio', push: [0.16, 0.2], knockdown: true,
    }, [kit.super.name, kit.super.technique, { drive: [0.08, 0], hits: kit.super.hits, ...kit.super.tuning }]),
  };
  const { hidden } = kit;
  const hiddenMove: Move = {
    kind: 'oculto', tagline: hidden.tagline, hint: hidden.hint, steps: hidden.steps, duration: hidden.duration,
    ...fromTemplate('oculto', {
      command: hidden.motion, frames: f(8, 12, 34), damage: 460, hitstun: 60, blockstun: 26, guardDamage: 60, level: 'medio', push: [0.22, 0.24], knockdown: true,
    }, [hidden.name, hidden.technique, { drive: [hidden.drive ?? 0.13, 0] }]),
  };
  return [...normals, ...aerials, ...throws, ...enders, ...specials, superMove, ultimate, hiddenMove];
}

export const buildCombos = (list: readonly ComboEntry[]): Combo[] =>
  list.map((combo, i) => ({ id: `combo${i + 1}`, ...combo }));

/** Atajos de lectura para declarar comandos en las fichas. */
export const LP: Command = [['LP']];
export const HP: Command = [['HP']];
export const LK: Command = [['LK']];
export const HK: Command = [['HK']];
export const fwd = (button: 'LP' | 'HP' | 'LK' | 'HK'): Command => [['F', button]];
export const back = (button: 'LP' | 'HP' | 'LK' | 'HK'): Command => [['B', button]];
export const down = (button: 'LP' | 'HP' | 'LK' | 'HK'): Command => [['D', button]];
/** Dos cuartos de luna seguidos, el gesto clásico de los súper. */
export const QCF2 = (button: 'LP' | 'HP' | 'LK' | 'HK'): CommandStep[] => [['D'], ['F'], ['D'], ['F'], [button]];
export const QCB2 = (button: 'LP' | 'HP' | 'LK' | 'HK'): CommandStep[] => [['D'], ['B'], ['D'], ['B'], [button]];
export const QCF = (button: 'LP' | 'HP' | 'LK' | 'HK'): CommandStep[] => [['D'], ['F'], [button]];
export const QCB = (button: 'LP' | 'HP' | 'LK' | 'HK'): CommandStep[] => [['D'], ['B'], [button]];
export const BF = (button: 'LP' | 'HP' | 'LK' | 'HK'): CommandStep[] => [['B'], ['F'], [button]];
export const FF = (button: 'LP' | 'HP' | 'LK' | 'HK'): CommandStep[] => [['F'], ['F'], [button]];
export const DD = (button: 'LP' | 'HP' | 'LK' | 'HK'): CommandStep[] => [['D'], ['D'], [button]];
