import { describe, expect, it, vi } from 'vitest';
import type { HitForce } from '../../combat/damage';
import type { GameEvent } from '../../combat/state';
import type { Effects } from '../effects';
import { AIM, heading, HitEffects, SPLASH } from '../HitEffects';

const FORCES: readonly HitForce[] = ['light', 'medium', 'heavy', 'brutal'];
const view = { x: 0, y: 1.4, height: 4.2, aspect: 16 / 9, lines: 720 };
function stage() {
  const flung: { count: number; angle: number }[] = [];
  const effects = { burst: vi.fn(), fan: vi.fn(), fling: vi.fn((fling: { count: number; angle: number }) => { flung.push(fling); }) };
  const impacts = new HitEffects(effects as unknown as Effects);
  /** Cuadros hasta que ya no queda nada pintado. */
  const settle = (): number => { let n = 0; do { impacts.update(1, view); n++; } while (impacts.mesh.visible && n < 500); return n; };
  return { effects, flung, impacts, settle };
}
const hit = (force: HitForce, dir: 1 | -1 = 1): Extract<GameEvent, { type: 'hit' }> => ({
  type: 'hit', x: 0, y: 1.2, dir, from: 'recto', damage: 50, force, heavy: force === 'heavy' || force === 'brutal', blood: 6, victim: 1, moveId: 'hp', counter: false, zone: 'torso', sore: 0, weak: 0, weakZone: 'torso',
});

describe('impactos', () => {
  it('entre más fuerte el golpe, más sangre, más cerrada y más empujón', () => {
    const spilled = FORCES.map((force) => { const { impacts, flung } = stage(); impacts.hit(hit(force), 0.3); return flung.reduce((sum, { count }) => sum + count, 0); });
    for (let i = 1; i < FORCES.length; i++) {
      const [weak, strong] = [SPLASH[FORCES[i - 1]!], SPLASH[FORCES[i]!]];
      expect(spilled[i]!).toBeGreaterThan(spilled[i - 1]!);
      expect(strong.spread).toBeLessThan(weak.spread);
      expect([strong.kick, strong.shake, strong.tremble, strong.flash].every((v, k) => v > [weak.kick, weak.shake, weak.tremble, weak.flash][k]!)).toBe(true);
    }
  });
  it('la sangre sale hacia donde iba el golpe, a los dos lados', () => {
    for (const from of Object.keys(AIM) as (keyof typeof AIM)[]) {
      expect(Math.cos(heading(1, from))).toBeGreaterThan(0);
      expect(Math.cos(heading(-1, from))).toBeLessThan(0);
      expect(Math.sin(heading(1, from))).toBeCloseTo(Math.sin(heading(-1, from)));
    }
    expect(Math.sin(heading(1, 'arriba'))).toBeGreaterThan(0.8);
    expect(Math.sin(heading(1, 'abajo'))).toBeLessThan(0);
  });
  it('un bloqueo echa chispas, nunca sangre', () => {
    for (const force of FORCES) for (const perfect of [true, false]) {
      const { impacts, effects } = stage();
      impacts.block({ type: 'block', x: 0, y: 1.2, dir: 1, force, victim: 1, perfect });
      expect(effects.fling).not.toHaveBeenCalled();
      expect(effects.fan).not.toHaveBeenCalled();
      impacts.update(1, view);
      expect(impacts.mesh.visible).toBe(true);
    }
  });
  it('todo se limpia solo en menos de un segundo', () => {
    const { impacts, settle } = stage();
    for (const force of FORCES) { impacts.hit(hit(force), 0.8); impacts.block({ type: 'block', x: 0, y: 1.2, dir: -1, force, victim: 0, perfect: false }); }
    expect(settle()).toBeLessThan(60);
  });
});
