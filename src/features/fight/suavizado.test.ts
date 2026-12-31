import { describe, expect, it } from 'vitest';
import { createMatch } from '../combat/engine';
import { Smoother } from './suavizado';

const STEP = 1000 / 60;
/** Lo que se ve de alguien que camina parejo, en una pantalla de `hz`. */
function walk(hz: number, speed = 1): number[] {
  const state = createMatch({ players: ['gato', 'perro'], mode: 'versus' });
  const [me] = state.fighters;
  const smooth = new Smoother();
  const seen: number[] = [];
  let left = 0;
  for (let i = 0; i < hz * 2; i++) {
    left += smooth.beat(1000 / hz + (i % 2 ? 0.3 : -0.3), STEP) * speed;
    while (left >= STEP) { smooth.remember(state); me.x += 0.03; left -= STEP; }
    smooth.between(state, smooth.helps(speed) ? left / STEP : 1, () => seen.push(me.x));
  }
  return seen.slice(hz).map((x, i, all) => (i ? x - all[i - 1]! : 0)).slice(1);
}
const spread = (list: number[]): number => Math.max(...list) - Math.min(...list);

describe('movimiento parejo', () => {
  it.each([75, 120, 144, 165, 240])('a %i cuadros por segundo nadie avanza a saltos', (hz) => {
    const steps = walk(hz);
    expect(Math.min(...steps)).toBeGreaterThan(0);
    expect(spread(steps)).toBeLessThan((0.03 * 60) / hz * 0.35);
  });
  it('a sesenta, un paso por cuadro', () => { expect(spread(walk(60))).toBeLessThan(1e-9); });
  it('la cámara lenta tampoco va a saltos', () => { expect(Math.min(...walk(60, 0.28))).toBeGreaterThan(0); });
  it('no toca la pelea y no desliza a quien aparece en otro lado', () => {
    const state = createMatch({ players: ['gato', 'perro'], mode: 'versus' });
    const [a, b] = state.fighters;
    const smooth = new Smoother();
    a.x = 0; b.x = 0;
    smooth.remember(state);
    a.x = 0.1; b.x = 3;
    smooth.between(state, 0.5, () => { expect([a.x, b.x]).toEqual([0.05, 3]); });
    expect([a.x, b.x]).toEqual([0.1, 3]);
  });
});
