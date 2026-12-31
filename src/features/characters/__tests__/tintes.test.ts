import { describe, expect, it } from 'vitest';
import { repaint } from '../../../shared/lib/tinte';
import { ROSTER } from '..';
import { apart, auraOf, darkTones, nextTone, RAMP, rampOf, swatchOf, toneName, TONES } from '../tintes';

const HEX = /^#[0-9a-f]{6}$/;
const VARIATIONS = TONES.slice(1);
const rows = (ramp: Uint8Array): number[] => Array.from({ length: RAMP.height }, (_, row) => row).filter((row) => ramp[row * RAMP.width * 4 + 3] === 255);
const far = (a: string, b: string): number => Math.hypot(...[1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16)));

describe('colores de cada luchador', () => {
  it.each(ROSTER.map((c) => [c.id] as const))('%s: el original y cuatro variaciones que se distinguen', (id) => {
    expect(new Set(TONES.map((tone) => toneName(id, tone))).size).toBe(5);
    for (const tone of TONES) for (const color of [...swatchOf(id, tone), auraOf(id, tone)]) expect(color).toMatch(HEX);
    // Ninguna muestra se confunde con otra: pelaje y ropa juntos siempre cambian de verdad.
    for (const a of TONES) for (const b of TONES) if (a < b) expect(far(swatchOf(id, a)[0], swatchOf(id, b)[0]) + far(swatchOf(id, a)[1], swatchOf(id, b)[1]), `${toneName(id, a)} y ${toneName(id, b)}`).toBeGreaterThan(90);
  });
  it.each(ROSTER.map((c) => [c.id] as const))('%s: cada variación trae sus tonos, de la tinta a la luz', (id) => {
    for (const tone of VARIATIONS) {
      const ramp = rampOf(id, tone);
      const own = rows(ramp).filter((row) => row < 16);
      const lit = rows(ramp).filter((row) => row >= 16);
      expect(own.length).toBeGreaterThanOrEqual(4);
      expect(own).not.toContain(0);
      // Lo oscuro lleva además su fila de luz, y solo lo oscuro.
      for (const row of lit) { expect(own).toContain(row - 16); expect(darkTones(id) & (1 << (row - 16))).not.toBe(0); }
      for (const row of own) if (darkTones(id) & (1 << row)) expect(lit).toContain(row + 16);
      for (const row of own) {
        const sum = (i: number): number => [0, 1, 2].reduce((total, c) => total + ramp[(row * RAMP.width + i) * 4 + c]!, 0);
        expect(sum(RAMP.width - 1), `${toneName(id, tone)}, color ${row}`).toBeGreaterThan(sum(0));
      }
    }
  });
  it('dos iguales nunca salen con el mismo color', () => {
    for (const mine of TONES) for (const theirs of TONES) {
      const [a, b] = apart(['gato', 'gato'], [mine, theirs]);
      expect(a).toBe(mine);
      expect(b).not.toBe(a);
      expect(apart(['gato', 'oso'], [mine, theirs])).toEqual([mine, theirs]);
    }
  });
  it('los colores dan la vuelta en los dos sentidos', () => {
    expect(TONES.map((tone) => nextTone(tone))).toEqual([1, 2, 3, 4, 0]);
    expect(TONES.map((tone) => nextTone(tone, -1))).toEqual([4, 0, 1, 2, 3]);
  });
});

describe('repintado de una imagen', () => {
  const ramp = new Uint8Array(RAMP.width * RAMP.height * 4);
  /** Una rampa lisa de un solo color para reconocer de dónde salió. */
  const fill = (row: number, color: readonly [number, number, number]): void => { for (let i = 0; i < RAMP.width; i++) ramp.set([...color, 255], (row * RAMP.width + i) * 4); };
  fill(1, [200, 10, 20]);
  fill(2, [0, 0, 90]);
  fill(18, [40, 220, 60]);
  const paint = (tone: number, light: Uint8ClampedArray | null = null, alpha = 255): number[] => {
    const art = new Uint8ClampedArray([120, 110, 100, alpha]);
    repaint(art, new Uint8ClampedArray([tone * 16, 0, 0, 255]), light, ramp, 1 << 2);
    return [...art];
  };
  it('cambia solo los colores que tienen tonos nuevos', () => {
    expect(paint(1)).toEqual([200, 10, 20, 255]);
    expect(paint(0)).toEqual([120, 110, 100, 255]);
    expect(paint(3)).toEqual([120, 110, 100, 255]);
  });
  it('lo oscuro toma su luz aparte y conserva la transparencia', () => {
    expect(paint(2)).toEqual([0, 0, 90, 255]);
    expect(paint(2, new Uint8ClampedArray([180, 180, 180, 255]), 128)).toEqual([40, 220, 60, 128]);
  });
});
