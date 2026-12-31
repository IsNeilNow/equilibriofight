import type { FatalityStep, Move } from './types';

/** Cuadro en que pega cada remate propio; los que no están, al 18. */
const FINISHERS: Readonly<Record<string, number>> = { 'gato/fat1': 20, 'rana/fat1': 20, 'rana/fat2': 24 };
const FINISHER = 18;
/** Desde cuánta sangre es un golpe y no una gota. */
const BLOW = 20;
/** Los golpes que merecen verse despacio, a qué velocidad y cuántos cuadros. */
const SAVOR = 60;
const SAVORED = { slow: 0.4, frames: 6 };
/** Tomas que son del impacto: no se adelantan al vuelo del golpe. */
const ON_IMPACT: readonly (string | undefined)[] = ['victima', 'impacto'];

const hits = (step: FatalityStep): boolean => (step.blood ?? 0) >= BLOW || step.sever !== undefined;

/**
 * Primero el golpe y luego el daño. En el guion cada paso dice en qué instante entra un golpe; quien pega tiene que haber
 * empezado antes, lo que tarda ese movimiento en llegar. Así se ve venir la patada, tocar, y entonces caer al otro.
 * Los golpes fuertes se quedan un instante en cámara lenta, para que se entienda qué fue.
 */
export function inTime(id: string, moves: readonly Move[], steps: readonly FatalityStep[]): FatalityStep[] {
  const heaviest = Math.max(...steps.map((step) => step.blood ?? 0));
  const impactOf = (clip: string): number => moves.find((move) => move.id === clip)?.frames.startup ?? (clip.startsWith('fat') ? FINISHERS[`${id}/${clip}`] ?? FINISHER : 0);
  const out: FatalityStep[] = [];
  steps.forEach((step, i) => {
    const { attacker, attackerTo, camera, skip = 0, ...rest } = step;
    const wait = attacker && hits(step) && !step.hold && !step.cut ? Math.max(0, impactOf(attacker) - skip) : 0;
    let blow: FatalityStep = step;
    if (attacker && wait > 0) {
      const room = i === 0 ? 0 : step.at - out.at(-1)!.at - 2;
      const lead = Math.max(0, Math.min(wait, room));
      const early = { attacker, skip: skip + wait - lead, ...(attackerTo && { attackerTo }), ...(camera && !ON_IMPACT.includes(camera) && { camera }) };
      const late = camera && ON_IMPACT.includes(camera) ? { camera } : {};
      if (lead > 0) out.push({ at: step.at - lead, ...early });
      blow = lead > 0 ? { ...rest, ...late } : { ...rest, ...early, ...late };
    }
    const next = steps[i + 1];
    const savor = hits(step) && (step.blood ?? 0) >= SAVOR && step.blood !== heaviest && step.slow === undefined && (!next || next.at - step.at > SAVORED.frames * 3);
    out.push(savor ? { ...blow, slow: SAVORED.slow } : blow);
    if (savor) out.push({ at: step.at + SAVORED.frames, slow: 1 });
  });
  return out;
}
