import type { FatalityStep } from '../characters/types';

export interface CinematicFrame {
  readonly attackerClip: string;
  readonly attackerClipFrame: number;
  readonly attackerOffset: readonly [number, number];
  readonly victimClip: string;
  readonly victimClipFrame: number;
  /** null = todavía donde estaba al empezar. */
  readonly victimOffset: readonly [number, number];
  readonly victimHidden: boolean;
  readonly xray: boolean;
  /** La víctima va en las manos de quien ataca. */
  readonly hold: boolean;
  /** Quien ataca apareció por la espalda: pega mirando al revés. */
  readonly behind: boolean;
  readonly step: FatalityStep;
}

const MAX_TWEEN = 34;
const ease = (t: number): number => 1 - (1 - t) ** 3;

function trackAt(
  steps: readonly FatalityStep[], t: number, start: readonly [number, number],
  read: (step: FatalityStep) => readonly [number, number] | undefined, arc = 0,
): [number, number] {
  let from: readonly [number, number] = start;
  let current: [number, number] = [start[0], start[1]];
  for (let i = 0; i < steps.length; i++) {
    const step = steps[i]!;
    if (step.at > t) break;
    const target = read(step);
    if (!target) continue;
    from = current;
    const span = Math.min(MAX_TWEEN, (steps[i + 1]?.at ?? step.at + MAX_TWEEN) - step.at);
    const time = step.cut ? 1 : Math.min(1, (t - step.at) / Math.max(1, span));
    const p = ease(time);
    // Los trayectos largos describen un arco: nadie viaja en línea recta por el aire.
    const lift = Math.sin(time * Math.PI) * Math.min(0.5, Math.abs(target[0] - from[0])) * arc;
    current = [from[0] + (target[0] - from[0]) * p, from[1] + (target[1] - from[1]) * p + lift];
  }
  return current;
}

/** Función pura: dado el frame, dice dónde está y qué hace cada luchador. */
export function sampleCinematic(steps: readonly FatalityStep[], t: number, startGap: number, lift: readonly [attacker: number, victim: number] = [0, 0]): CinematicFrame {
  let attackerClip = 'idle';
  let attackerAt = 0;
  let victimClip = 'dizzy';
  let victimAt = 0;
  let hold = false;
  let behind = false;
  let step = steps[0]!;
  for (const candidate of steps) {
    if (candidate.at > t) break;
    step = candidate;
    if (candidate.attacker) [attackerClip, attackerAt] = [candidate.attacker, candidate.at - (candidate.skip ?? 0)];
    if (candidate.victim) [victimClip, victimAt] = [candidate.victim, candidate.at];
    if (candidate.hold !== undefined) hold = candidate.hold;
    else if (candidate.victimTo) hold = false;
    if (candidate.cut && candidate.victimTo) behind = candidate.victimTo[0] < 0;
  }
  return {
    attackerClip, attackerClipFrame: t - attackerAt,
    attackerOffset: trackAt(steps, t, [0, lift[0]], (s) => s.attackerTo, 0.35),
    victimClip, victimClipFrame: t - victimAt,
    victimOffset: trackAt(steps, t, [startGap, lift[1]], (s) => s.victimTo, 0.45),
    victimHidden: step.victimHidden ?? false, xray: step.xray ?? false, hold, behind, step,
  };
}

/** Velocidad de la escena en ese frame: 1 = normal, 0.4 = cámara lenta. */
export function cinematicSpeed(steps: readonly FatalityStep[], t: number): number {
  let speed = 1;
  for (const step of steps) {
    if (step.at > t) break;
    if (step.slow !== undefined) speed = step.slow;
  }
  return Math.min(1, Math.max(0.1, speed));
}
