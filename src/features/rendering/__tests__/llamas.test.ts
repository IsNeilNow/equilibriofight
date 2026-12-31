import { describe, expect, it } from 'vitest';
import { ROSTER } from '../../characters';
import { flameRamp, flameTones, FLAME_STEPS } from '../../characters/auras';
import { auraOf } from '../../characters/tintes';

/** Luz de un color de 0 a 255. */
const light = (r: number, g: number, b: number): number => r * 0.3 + g * 0.59 + b * 0.11;

describe('fuego de la energía', () => {
  it.each(ROSTER.map(({ id }) => id))('el de %s va de lo oscuro en la punta a casi blanco en la base, sin saltos', (id) => {
    const ramp = flameRamp(auraOf(id, 0));
    expect(ramp).toHaveLength(FLAME_STEPS * 4);
    const lights = Array.from({ length: FLAME_STEPS }, (_, i) => light(ramp[i * 4]!, ramp[i * 4 + 1]!, ramp[i * 4 + 2]!));
    expect(lights.at(-1)!).toBeGreaterThan(190);
    expect(lights.at(-1)!).toBeGreaterThan(lights[Math.floor(FLAME_STEPS / 4)]!);
    for (let i = 1; i < FLAME_STEPS; i++) expect(Math.abs(lights[i]! - lights[i - 1]!), `${id} ${i}`).toBeLessThan(40);
  });
  it('cada quien arde de su color', () => {
    const tones = ROSTER.map(({ id }) => JSON.stringify(flameTones(auraOf(id, 0))));
    expect(new Set(tones).size).toBeGreaterThan(ROSTER.length - 3);
  });
});
