import { describe, expect, it } from 'vitest';
import { ROSTER } from '../../characters';
import type { CharacterId, Move } from '../../characters/types';
import { createMatch, stepMatch } from '../engine';
import { BIT } from '../input';

const NORMALS = ['lp', 'hp', 'lk', 'hk', 'fhp', 'bhp', 'fhk', 'bhk', 'dlk', 'dhk'];
/** ¿Le pega ese golpe, de cerca, a quien mantiene esas teclas? */
function connects(id: CharacterId, move: Move, foe: CharacterId, held: number): boolean {
  const state = createMatch({ players: [id, foe], mode: 'practica' });
  state.fighters[0].x = -0.45;
  state.fighters[1].x = 0.45;
  for (let i = 0; i < 6; i++) stepMatch(state, [0, held]);
  state.fighters[0].action = { kind: 'attack', t: 0, moveId: move.id, hitsDone: 0, contact: false, grabbed: false, ex: false, air: false, rush: false, linked: false, armor: 0 };
  const before = state.fighters[1].hp;
  for (let i = 0; i < 40; i++) { stepMatch(state, [0, held]); if (state.fighters[1].hp < before) return true; }
  return false;
}

describe('agacharse sirve', () => {
  it.each(ROSTER.map((c) => c.id))('los golpes altos de %s le pasan por encima a quien se agacha; los demás, no', (id) => {
    for (const { id: foe } of ROSTER) {
      const moves = ROSTER.find((c) => c.id === id)!.moves.filter((m) => NORMALS.includes(m.id));
      expect(moves.filter((m) => !connects(id, m, foe, 0)).map((m) => m.id)).toEqual([]);
      const missed = moves.filter((m) => !connects(id, m, foe, BIT.DOWN));
      expect(missed.map((m) => m.id)).toEqual(moves.filter((m) => m.level === 'alto').map((m) => m.id));
    }
  });
  it('todos tienen con qué alcanzar a quien se agacha: de pie, por abajo y por arriba', () => {
    for (const { moves } of ROSTER) {
      const own = moves.filter((m) => NORMALS.includes(m.id));
      expect(own.filter((m) => m.level === 'alto').length).toBeGreaterThan(0);
      expect(own.filter((m) => m.level !== 'alto').length).toBeGreaterThan(5);
    }
  });
});
