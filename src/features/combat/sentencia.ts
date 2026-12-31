import type { FatalityStep } from '../characters/types';
import type { GameEvent, MatchState, Side } from './state';

/**
 * La sentencia, el remate del combate, contada por fases. El motor sigue siendo quien mueve a los luchadores: esto solo dice en qué parte va
 * lo que se ve, a qué ritmo corre y cuándo cambia. Son funciones puras; quien lleva el reloj es `useSentenceSequence`.
 */
export type SentencePhase = 'idle' | 'dramatic_zoom' | 'attack' | 'impact_slowmo' | 'victory';

/** Cuadros (a 60 por segundo) que dura cada fase; `null` = hasta que la escena avise. */
export const PHASE_FRAMES: Readonly<Record<SentencePhase, number | null>> = { idle: null, dramatic_zoom: 62, attack: null, impact_slowmo: 90, victory: null };
/** A qué velocidad corre la escena en cada una. */
export const PHASE_TEMPO: Readonly<Record<SentencePhase, number>> = { idle: 1, dramatic_zoom: 0.34, attack: 1, impact_slowmo: 0.2, victory: 1 };
/** Lo menos que se queda el letrero final, en cuadros. */
export const SIGN_FRAMES = 230;
/** Entre un destello y el siguiente pasa por lo menos esto: más seguido lastima la vista. */
export const FLASH_GAP = 26;

/** Un golpe de la sentencia que se tiene que sentir. */
export interface Blow {
  readonly id: number;
  /** Sacude más y enciende la pantalla. */
  readonly strong: boolean;
  readonly flash: boolean;
}
export interface Sentence {
  readonly phase: SentencePhase;
  readonly title: string;
  readonly attacker: Side;
  /** El último golpe que entró. */
  readonly blow: Blow | null;
  /** Cuadro del último destello. */
  readonly lit: number;
}
export const RESTING: Sentence = { phase: 'idle', title: '', attacker: 0, blow: null, lit: -Infinity };

export type SentenceCue =
  | { readonly type: 'empieza'; readonly title: string; readonly attacker: Side }
  /** `at` = cuadro en que entró. */
  | { readonly type: 'golpe'; readonly strong: boolean; readonly last: boolean; readonly at: number }
  /** Se cumplió el tiempo de la fase. */
  | { readonly type: 'tiempo' }
  /** La escena terminó: si algo faltaba, ya no se espera. */
  | { readonly type: 'acaba' }
  | { readonly type: 'corta' };

/** Qué sigue. Lo que no toca en la fase en curso se ignora: un aviso repetido nunca adelanta la escena. */
export function advanceSentence(now: Sentence, cue: SentenceCue): Sentence {
  switch (cue.type) {
    case 'empieza': return { ...RESTING, phase: 'dramatic_zoom', title: cue.title, attacker: cue.attacker };
    case 'corta': return now.phase === 'idle' ? now : RESTING;
    case 'tiempo': return now.phase === 'dramatic_zoom' ? { ...now, phase: 'attack' } : now.phase === 'impact_slowmo' ? { ...now, phase: 'victory' } : now;
    case 'acaba': return now.phase === 'dramatic_zoom' || now.phase === 'attack' ? { ...now, phase: 'victory' } : now;
    case 'golpe': {
      if (now.phase === 'idle') return now;
      const flash = cue.strong && cue.at - now.lit >= FLASH_GAP;
      const blow: Blow = { id: (now.blow?.id ?? 0) + 1, strong: cue.strong, flash };
      return { ...now, blow, lit: flash ? cue.at : now.lit, phase: cue.last && now.phase !== 'victory' ? 'impact_slowmo' : now.phase };
    }
  }
}

/** Desde cuánta sangre un golpe sacude la pantalla, y desde cuánta es de los que deciden. */
const FELT = 40;
const DECISIVE = 90;
export const isFelt = (step: FatalityStep): boolean => (step.blood ?? 0) >= FELT || step.sever !== undefined;
export const isStrong = (step: FatalityStep): boolean => (step.blood ?? 0) >= DECISIVE || step.sever !== undefined;
/** El golpe con el que se termina: el último que arranca algo o, si no lo hay, el último que saca sangre. */
export function lastBlow(steps: readonly FatalityStep[]): FatalityStep | null {
  const reversed = [...steps].reverse();
  return reversed.find((step) => step.sever) ?? reversed.find(isFelt) ?? null;
}

/** Lo que un suceso de la pelea le dice a la sentencia, si le dice algo. `at` = cuadro en que pasó. */
export function cueOf(event: GameEvent, { phase }: MatchState, at: number): SentenceCue | null {
  switch (event.type) {
    case 'cinematicStart': return event.cinematic === 'fatality' ? { type: 'empieza', title: event.title, attacker: event.attacker } : null;
    case 'cinematicStep': return phase.kind === 'cinematic' && phase.type === 'fatality' && isFelt(event.step) ? { type: 'golpe', strong: isStrong(event.step), last: event.step === lastBlow(phase.steps), at } : null;
    case 'matchEnd': return event.fatality ? { type: 'acaba' } : null;
    case 'round': return { type: 'corta' };
    default: return null;
  }
}

/** Una sentencia que se lleva contando cuadros, sin React: para la vista previa de los movimientos y las pruebas. */
export class SentenceRun {
  private now: Sentence = RESTING;
  private age = 0;
  private frame = 0;

  constructor(private readonly onPhase: (phase: SentencePhase) => void = () => undefined) {}

  get sentence(): Sentence { return this.now; }
  get tempo(): number { return PHASE_TEMPO[this.now.phase]; }
  take(cue: SentenceCue): void {
    const next = advanceSentence(this.now, cue);
    const turned = next.phase !== this.now.phase;
    this.now = next;
    if (turned) { this.age = 0; this.onPhase(next.phase); }
  }
  hear(events: readonly GameEvent[], state: MatchState): void {
    for (const event of events) { const cue = cueOf(event, state, this.frame); if (cue) this.take(cue); }
  }
  /** Pasaron estos cuadros de reloj. */
  pass(frames: number): void {
    this.frame += frames;
    this.age += frames;
    const length = PHASE_FRAMES[this.now.phase];
    if (length !== null && this.age >= length) this.take({ type: 'tiempo' });
  }
}
