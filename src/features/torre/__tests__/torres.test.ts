import { describe, expect, it } from 'vitest';
import { ROSTER } from '../../characters';
import { createAi, thinkAi } from '../../combat/ai';
import { createMatch, stepMatch } from '../../combat/engine';
import type { FightConfig } from '../../fight/FightSession';
import { TOWER_SIZES } from '../../story/cronicas/tipos';
import { CIRCLE_COUNT, circleConfig, circlesOf } from '../circulos';
import { floorConfig, floorsOf, TOWERS } from '../pisos';

/** Dos computadoras se pelean con esas reglas hasta que alguien gane. */
function fight({ players, roundSeconds, rules, difficulty }: FightConfig, seed: number): void {
  const state = createMatch({ players, mode: 'historia', seed, roundSeconds, rules: rules! });
  const minds = [createAi(seed + 3), createAi(seed + 17)] as const;
  let frame = 0;
  while (state.phase.kind !== 'matchEnd' && frame++ < 60 * 420) {
    stepMatch(state, [thinkAi(minds[0], state, 0, 'leyenda'), thinkAi(minds[1], state, 1, difficulty)]);
    for (const f of state.fighters) if (![f.x, f.y, f.hp, f.meter].every(Number.isFinite)) throw new Error(`${players.join(' contra ')}: valores rotos en el cuadro ${frame}`);
  }
  expect(state.phase.kind, players.join(' contra ')).toBe('matchEnd');
}

describe('las torres', () => {
  it('tienen todos sus pisos, sin repetir rival, y la de once acaba contra uno mismo', () => {
    for (const { id } of ROSTER) for (const size of TOWER_SIZES) {
      const floors = floorsOf(id, size);
      expect(floors).toHaveLength(size);
      expect(new Set(floors.map((f) => f.rival)).size).toBe(size);
      expect(floors.at(-1)!.ink).toBe(size === 11);
      expect(floors.slice(0, -1).some((f) => f.rival === id)).toBe(false);
    }
  });
  it('donde se cuentan las caídas no se puede reiniciar la pelea', () => {
    for (const size of TOWER_SIZES) expect(floorConfig('gato', 0, size, 0, 'normal', 99).oneTake).toBe(TOWERS[size].wakes !== null);
    expect(circleConfig('gato', 0, 0, 1).oneTake).toBe(true);
  });
  it.each(ROSTER.map((c, i) => [c.id, i] as const))('todas las peleas de «%s» terminan, abajo y arriba', (id, i) => {
    for (const size of TOWER_SIZES) for (let floor = i % 2; floor < size; floor += 2) fight(floorConfig(id, 0, size, floor, 'leyenda', 99), 1 + floor * 7 + size);
    for (let circle = 0; circle < CIRCLE_COUNT; circle++) fight(circleConfig(id, 0, circle, 1), 5 + circle * 11);
  }, 30_000);
});

describe('el Infierno', () => {
  it('el viento empuja hacia donde dice cada círculo', () => {
    const winds = circlesOf('gato').filter((c) => /viento/.test(c.rule));
    // El jugador empieza a la izquierda: en contra, o traer al rival encima, es soplar hacia allá.
    expect(winds).toHaveLength(2);
    expect(winds.every((c) => c.rules.wind! < 0)).toBe(true);
  });
  it('nadie se encuentra consigo mismo antes del último círculo', () => {
    for (const { id } of ROSTER) { const rivals = circlesOf(id).map((c) => c.rival); expect(rivals.at(-1)).toBe(id); expect(rivals.slice(0, -1)).not.toContain(id); }
  });
});
