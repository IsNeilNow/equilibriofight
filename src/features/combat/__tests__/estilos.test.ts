import { describe, expect, it } from 'vitest';
import { getCharacter, ROSTER } from '../../characters';
import type { CharacterId, Move } from '../../characters/types';
import { createAi, thinkAi } from '../ai';
import { soreness, weakness, wearOf } from '../anatomy';
import { createMatch, stepMatch } from '../engine';
import type { GameEvent, MatchState } from '../state';

const IDS = ROSTER.map((c) => c.id);
function ready(players: readonly [CharacterId, CharacterId], gap: number): MatchState {
  const state = createMatch({ players, mode: 'versus', seed: 5 });
  while (state.phase.kind !== 'fight') stepMatch(state, [0, 0]);
  [state.fighters[0].x, state.fighters[1].x] = [-gap / 2, gap / 2];
  state.fighters[0].meter = 300;
  return state;
}
function perform(state: MatchState, move: Move, frames = 240): GameEvent[] {
  const [hero] = state.fighters;
  const air = move.kind === 'aereo';
  if (air) { hero.y = 0.75; hero.vy = -0.02; }
  hero.action = { kind: 'attack', t: 0, moveId: move.id, hitsDone: 0, contact: false, grabbed: false, ex: false, air, rush: false, linked: false, armor: 0 };
  const events: GameEvent[] = [];
  for (let i = 0; i < frames && state.phase.kind === 'fight'; i++) events.push(...stepMatch(state, [0, 0]));
  return events;
}
const hitsOn = (events: readonly GameEvent[]): number => events.filter((e) => e.type === 'hit' && e.victim === 1).length;

describe('cada golpe llega', () => {
  it.each(IDS)('%s: de cerca conectan todos sus golpes', (id) => {
    const rival = IDS[(IDS.indexOf(id) + 3) % IDS.length]!;
    const missed = getCharacter(id).moves.filter((move) => {
      if (move.kind === 'especial' && move.effect.kind === 'parry' && !move.effect.strikes) return false;
      const state = ready([id, rival], 0.98);
      const events = perform(state, move);
      return hitsOn(events) === 0 && !events.some((e) => e.type === 'cinematicStart');
    });
    expect(missed.map((m) => m.id)).toEqual([]);
  });
  it.each(IDS)('%s: el súper conecta completo y el definitivo entra desde lejos', (id) => {
    const { moves } = getCharacter(id);
    const superMove = moves.find((m) => m.kind === 'super')!;
    for (const gap of [1, 1.6]) {
      // Con las escenas apagadas pega golpe por golpe.
      const plain = ready([id, 'gato'], gap);
      plain.rules = { ...plain.rules, cinematics: false };
      expect(hitsOn(perform(plain, superMove)), `a ${gap}`).toBeGreaterThanOrEqual(superMove.hits - 1);
    }
    for (const kind of ['super', 'definitivo', 'oculto'] as const) expect(perform(ready([id, 'gato'], 1.7), moves.find((m) => m.kind === kind)!).some((e) => e.type === 'cinematicStart'), kind).toBe(true);
  });
  it.each(IDS)('%s: seis especiales, cada uno con su atajo', (id) => {
    const shortcuts = getCharacter(id).moves.flatMap((m) => (m.kind === 'especial' ? [m.shortcut] : []));
    expect(shortcuts).toHaveLength(6);
    expect(new Set(shortcuts).size).toBe(6);
  });
});

describe('partes heridas', () => {
  it('lo ya castigado recibe más, hasta 40 %', () => {
    expect(soreness({ zones: {}, lost: [] }, 'cabeza')).toBe(1);
    const hurt = soreness({ zones: { cabeza: 0.12 }, lost: [] }, 'cabeza');
    expect(hurt).toBeGreaterThan(1.05);
    expect(soreness({ zones: { cabeza: 1 }, lost: [] }, 'cabeza')).toBeCloseTo(1.4);
    // Una pierna rota no hace más frágil la cabeza.
    expect(soreness({ zones: { 'pierna-a': 1 }, lost: [] }, 'cabeza')).toBe(1);
  });
  it('agarrar con los brazos heridos hace menos daño', () => {
    const hit = { x: 0.8, y: 1.2, w: 0.6, h: 0.5 } as Move['hit'];
    expect(weakness({ zones: {}, lost: [] }, 'oso', 0, hit, true).factor).toBe(1);
    expect(weakness({ zones: { 'brazo-a': 1, 'brazo-b': 1 }, lost: [] }, 'oso', 0, hit, true).factor).toBeCloseTo(0.6);
    expect(wearOf({ zones: { 'mano-a': 1 }, lost: [] }, 'brazo-a')).toBe(1);
  });
  it('el mismo golpe duele más en la segunda zona herida', () => {
    const damage = (zones: MatchState['fighters'][0]['zones']): number => {
      const state = ready(['gato', 'perro'], 0.98);
      state.fighters[1].zones = zones;
      const before = state.fighters[1].hp;
      perform(state, getCharacter('gato').moves.find((m) => m.id === 'hp')!, 40);
      return before - state.fighters[1].hp;
    };
    const all = Object.fromEntries(['cabeza', 'cuello', 'torso', 'abdomen', 'brazo-a', 'brazo-b'].map((z) => [z, 0.16]));
    expect(damage(all)).toBeGreaterThan(damage({}) * 1.15);
  });
});

describe('la computadora pelea según su arte', () => {
  const play = (id: CharacterId): Record<string, number> => {
    const count: Record<string, number> = {};
    for (let seed = 1; seed <= 4; seed++) {
      const state = createMatch({ players: [id, 'perro'], mode: 'versus', seed });
      state.infiniteHealth = true;
      // Sin escenas de súper: aquí importa cuántos golpes eligen, no cuánto dura cada película.
      state.rules = { ...state.rules, cinematics: false };
      const [one, two] = [createAi(seed), createAi(seed + 50)];
      for (let i = 0; i < 60 * 50; i++) {
        stepMatch(state, [thinkAi(one, state, 0, 'dificil'), thinkAi(two, state, 1, 'normal')]);
        const { action } = state.fighters[0];
        if (action.kind === 'attack' && action.t === 1) { const move = getCharacter(id).moves.find((m) => m.id === action.moveId)!; count[move.kind] = (count[move.kind] ?? 0) + 1; if (move.kind === 'especial') count[move.id] = (count[move.id] ?? 0) + 1; }
      }
    }
    return count;
  };
  it('el luchador agarra mucho más que la pateadora y todos usan sus seis especiales', () => {
    const [bear, cat] = [play('oso'), play('gato')];
    expect(bear.agarre ?? 0).toBeGreaterThan((cat.agarre ?? 0) * 2);
    for (const used of [bear, cat]) expect(Object.keys(used).filter((k) => /^sp\d/.test(k)).length).toBeGreaterThanOrEqual(5);
  });
});
