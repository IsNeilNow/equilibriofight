import { describe, expect, it } from 'vitest';
import { getCharacter, hasClip, ROSTER } from '../../characters';
import type { CharacterId, HiddenMove } from '../../characters/types';
import { sampleCinematic } from '../cinematic';
import { createMatch, stepMatch } from '../engine';
import type { MatchState } from '../state';
import { superScene, ultimateScene, withCinema, type Scene } from '../supers';

const IDS = ROSTER.map((c) => c.id);
const scenes = (id: CharacterId): Record<string, Scene> => {
  const character = getCharacter(id);
  return { super: superScene(character), definitivo: ultimateScene(character), oculto: withCinema(character.moves.find((m): m is HiddenMove => m.kind === 'oculto')!) };
};

describe('escenas de los súper', () => {
  it.each(IDS)('%s: todo lo que pide su escena existe y va en orden', (id) => {
    for (const [name, { steps, duration }] of Object.entries(scenes(id))) {
      const missing = steps.flatMap((s) => [s.attacker && !hasClip(id, s.attacker) ? s.attacker : null, s.victim && !hasClip('gato', s.victim) ? s.victim : null]).filter(Boolean);
      expect(missing, name).toEqual([]);
      for (let i = 1; i < steps.length; i++) expect(steps[i]!.at, `${name}, paso ${i}`).toBeGreaterThanOrEqual(steps[i - 1]!.at);
      expect(steps[steps.length - 1]!.at).toBeLessThan(duration);
      expect(duration, name).toBeLessThan(500);
      expect(steps.some((s) => s.panel === 'mirada'), `${name}: la mirada`).toBe(true);
      expect(steps.some((s) => s.splash), `${name}: la mancha`).toBe(true);
    }
  });
  it.each(IDS)('%s: el súper termina en el suelo y de vuelta en su lugar', (id) => {
    const { steps, duration } = superScene(getCharacter(id));
    expect([...steps].reverse().find((s) => s.world)?.world).toBe('lugar');
    const last = sampleCinematic(steps, duration, 1);
    expect(last.attackerOffset[1]).toBeLessThan(0.05);
    expect(last.victimOffset[1]).toBeLessThan(0.6);
  });
  it('cada súper es distinto', () => {
    const shape = IDS.map((id) => superScene(getCharacter(id)).steps.map((s) => `${s.attacker ?? ''}${s.world ?? ''}`).join('|'));
    expect(new Set(shape).size).toBe(IDS.length);
  });

  const start = (rival: { hp: number }): MatchState => {
    const state = createMatch({ players: ['gato', 'oso'], mode: 'versus', seed: 5 });
    while (state.phase.kind !== 'fight') stepMatch(state, [0, 0]);
    [state.fighters[0].x, state.fighters[1].x] = [-0.6, 0.5];
    state.fighters[1].hp = Math.min(state.fighters[1].hp, rival.hp);
    state.fighters[0].action = { kind: 'attack', t: 0, moveId: 'super', hitsDone: 0, contact: false, grabbed: false, ex: false, air: false, rush: false, linked: false, armor: 0 };
    for (let i = 0; i < 60 && (state.phase.kind as string) !== 'cinematic'; i++) stepMatch(state, [0, 0]);
    return state;
  };
  it('reparte el daño del golpe entre los impactos y devuelve el control', () => {
    const state = start({ hp: 9999 });
    const before = state.fighters[1].hp;
    for (let i = 0; i < 1500 && state.phase.kind === 'cinematic'; i++) stepMatch(state, [0, 0]);
    expect(state.phase.kind).toBe('fight');
    const dealt = before - state.fighters[1].hp;
    const { damage } = getCharacter('gato').moves.find((m) => m.id === 'super')!;
    expect(dealt).toBeGreaterThan(damage * 0.75);
    expect(dealt).toBeLessThan(damage * 1.25);
    expect(state.fighters[0].facing).toBe(1);
  });
  it('si acaba con la vida del rival, la ronda termina', () => {
    const state = start({ hp: 40 });
    for (let i = 0; i < 1500 && (state.phase.kind === 'cinematic' || state.phase.kind === 'fight'); i++) stepMatch(state, [0, 0]);
    expect(['roundEnd', 'finish']).toContain(state.phase.kind);
  });
});
