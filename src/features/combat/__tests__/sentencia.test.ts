import { describe, expect, it } from 'vitest';
import { ROSTER } from '../../characters';
import { scenesOf, staged } from '../../rendering/ensayo';
import { stepMatch } from '../engine';
import { advanceSentence, FLASH_GAP, isFelt, lastBlow, PHASE_FRAMES, RESTING, SentenceRun, type SentencePhase } from '../sentencia';

const start = advanceSentence(RESTING, { type: 'empieza', title: 'Prueba', attacker: 1 });
const hit = (at: number, last = false, strong = true) => ({ type: 'golpe', strong, last, at }) as const;

describe('fases de la sentencia', () => {
  it('va en orden: acercamiento, ataque, cámara lenta y letrero', () => {
    expect(start.phase).toBe('dramatic_zoom');
    const attack = advanceSentence(start, { type: 'tiempo' });
    expect(attack.phase).toBe('attack');
    expect(advanceSentence(attack, hit(10)).phase).toBe('attack');
    const slow = advanceSentence(attack, hit(90, true));
    expect(slow.phase).toBe('impact_slowmo');
    expect(advanceSentence(slow, { type: 'tiempo' }).phase).toBe('victory');
  });
  it('un aviso repetido o fuera de lugar no adelanta nada', () => {
    expect(advanceSentence(RESTING, hit(1, true))).toBe(RESTING);
    expect(advanceSentence(RESTING, { type: 'tiempo' })).toBe(RESTING);
    const over = advanceSentence(advanceSentence(advanceSentence(start, { type: 'tiempo' }), hit(1, true)), { type: 'tiempo' });
    expect(advanceSentence(over, { type: 'tiempo' })).toBe(over);
    expect(advanceSentence(over, hit(200, true)).phase).toBe('victory');
    expect(advanceSentence(over, { type: 'acaba' })).toBe(over);
  });
  it('si la escena termina sin golpe final, el letrero sale de todos modos', () => expect(advanceSentence(start, { type: 'acaba' }).phase).toBe('victory'));
  it('los destellos nunca van pegados', () => {
    const first = advanceSentence(start, hit(100));
    expect(first.blow).toEqual({ id: 1, strong: true, flash: true });
    expect(advanceSentence(first, hit(100 + FLASH_GAP - 1)).blow?.flash).toBe(false);
    expect(advanceSentence(first, hit(100 + FLASH_GAP)).blow?.flash).toBe(true);
    expect(advanceSentence(first, hit(400, false, false)).blow?.flash).toBe(false);
  });
});

describe('las veintidós sentencias', () => {
  const scenes = ROSTER.flatMap(({ id }, i) => { const rival = ROSTER[(i + 3) % ROSTER.length]!.id; return scenesOf(id).filter(({ type }) => type === 'fatality').map((scene) => ({ id, rival, scene })); });
  it('son dos por peleador', () => expect(scenes).toHaveLength(22));
  it.each(scenes)('$scene.title pasa por todas las fases y deja ver el final', ({ id, rival, scene }) => {
    const last = lastBlow(scene.steps);
    expect(last && isFelt(last)).toBe(true);
    const seen: [SentencePhase, number][] = [];
    let frame = 0;
    const run = new SentenceRun((phase) => seen.push([phase, frame]));
    const { state, events } = staged([id, rival], 0, scene);
    run.hear(events, state);
    let pending = 0;
    for (; frame < 60 * 40 && state.phase.kind === 'cinematic'; frame++) {
      pending += run.tempo;
      while (pending >= 1) { pending -= 1; run.hear(stepMatch(state, [0, 0]), state); }
      run.pass(1);
    }
    expect(seen.map(([phase]) => phase)).toEqual(['dramatic_zoom', 'attack', 'impact_slowmo', 'victory']);
    const [, , slow, sign] = seen;
    // Segundo y medio de pose antes del letrero; y luego la escena alcanza a verse sin alargarse de más.
    expect(sign![1] - slow![1]).toBeGreaterThanOrEqual(PHASE_FRAMES.impact_slowmo! - 1);
    expect(frame - sign![1]).toBeLessThan(60 * 7);
  });
});
