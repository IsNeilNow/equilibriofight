import { describe, expect, it } from 'vitest';
import { ROSTER } from '../../../features/characters';
import { CUBE, matterOf } from '../../../features/characters/materia';
import type { CharacterId } from '../../../features/characters/types';
import { bandsOf, BANDS, drawingCount } from '../../../features/animation/dibujos';
import { decode, free } from '../bytes';
import { GRAIN, grain } from '../ruido';

describe('ruido procedural', () => {
  const tile = grain();
  it('usa toda la escala en cada canal', () => {
    for (let k = 0; k < 4; k++) {
      let [low, high] = [255, 0];
      for (let i = k; i < tile.length; i += 4) { low = Math.min(low, tile[i]!); high = Math.max(high, tile[i]!); }
      expect(low).toBeLessThan(4);
      expect(high).toBeGreaterThan(251);
    }
  });
  it('se repite sin costura: la orilla no brinca más que el resto', () => {
    // El cuarto canal es grano suelto y brinca siempre.
    for (let k = 0; k < 3; k++) {
      const jump = (x: number): number => { let sum = 0; for (let y = 0; y < GRAIN; y++) sum += Math.abs(tile[(y * GRAIN + x) * 4 + k]! - tile[(y * GRAIN + ((x + 1) % GRAIN)) * 4 + k]!); return sum / GRAIN; };
      const inside = Array.from({ length: GRAIN - 1 }, (_, x) => jump(x));
      expect(jump(GRAIN - 1)).toBeLessThanOrEqual(Math.max(...inside));
    }
  });
});

describe('de qué está hecho cada luchador', () => {
  it.each(ROSTER.map(({ id }) => id))('«%s» tiene material para cualquier color', (id) => {
    const cube = matterOf(id);
    expect(cube).toHaveLength(CUBE ** 3 * 4);
    // Nada es un espejo perfecto: la luz siempre se reparte algo.
    let smoothest = 255;
    for (let i = 0; i < cube.length; i += 4) smoothest = Math.min(smoothest, cube[i]!);
    expect(smoothest).toBeGreaterThan(12);
  });
  /** Material de un color del dibujo. */
  const at = (id: CharacterId, [r, g, b]: readonly [number, number, number]): { rough: number; shine: number; through: number; fuzz: number } => {
    const cell = (v: number): number => Math.round((v / 255) * (CUBE - 1));
    const i = (cell(r) + CUBE * (cell(g) + CUBE * cell(b))) * 4;
    const [rough, shine, through, fuzz] = [...matterOf(id).subarray(i, i + 4)] as [number, number, number, number];
    return { rough, shine, through, fuzz };
  };
  it('el pelaje es áspero y lleva pelusa; la piel mojada brilla y deja pasar la luz', () => {
    const furry = [at('gato', [78, 78, 102]), at('oso', [162, 90, 54]), at('tigre', [246, 138, 18]), at('perro', [78, 78, 90]), at('mono', [138, 90, 66])];
    const wet = [at('rana', [255, 66, 30]), at('ajolote', [255, 150, 186])];
    for (const fur of furry) for (const skin of wet) {
      expect(fur.fuzz).toBeGreaterThan(skin.fuzz + 80);
      expect(fur.rough).toBeGreaterThan(skin.rough);
      expect(skin.shine).toBeGreaterThan(fur.shine);
      expect(skin.through).toBeGreaterThan(fur.through);
    }
  });
});

describe('hasta dónde llega cada figura', () => {
  it.each(ROSTER.map(({ id }) => id))('«%s» tiene medida cada franja de cada dibujo', (id) => {
    for (let frame = 0; frame < drawingCount(id); frame++) {
      const bands = bandsOf(id, frame);
      expect(bands).toHaveLength(BANDS * 2);
      let widest = 0;
      for (let i = 0; i < BANDS; i++) widest = Math.max(widest, bands[i * 2 + 1]! - bands[i * 2]!);
      expect(widest, `dibujo ${frame}`).toBeGreaterThan(60);
    }
  });
});

describe('bytes', () => {
  it('lo que se suelta deja de ocupar memoria', () => {
    const bytes = decode('AAECAwQ=');
    expect([...bytes]).toEqual([0, 1, 2, 3, 4]);
    free(bytes, null, undefined);
    expect(bytes.byteLength).toBe(0);
  });
});
