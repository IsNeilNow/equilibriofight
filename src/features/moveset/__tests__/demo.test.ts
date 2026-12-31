import { describe, expect, it } from 'vitest';
import { hasDrawnClip } from '../../animation/dibujos';
import { getCharacter, ROSTER } from '../../characters';
import { demoOf, takeAt } from '../demo';
import { buildMoveset } from '../entries';

const IDS = ROSTER.map((c) => c.id);

describe('lista de movimientos: la jugada contra una sombra', () => {
  it.each(IDS)('%s: cada golpe, agarre y combo entra y la sombra reacciona', (id) => {
    const entries = buildMoveset(getCharacter(id), true);
    const mute: string[] = [];
    let shown = 0;
    for (const entry of entries) {
      const demo = demoOf(id, entry);
      if (entry.kind === 'combo' || (entry.kind === 'golpe' && ['normal', 'agarre', 'aereo'].includes(entry.move.kind))) {
        if (!demo?.takes.some((t) => t.foe?.struck)) mute.push(entry.id);
      }
      if (!demo) continue;
      shown++;
      expect(demo.takes.length, entry.id).toBeGreaterThan(20);
      expect(demo.takes.length, entry.id).toBeLessThanOrEqual(250);
      expect(demo.top).toBeLessThan(6);
      expect(takeAt(demo, demo.takes.length + 3.5).self.clip).toBe(demo.takes[3]!.self.clip);
      for (const clip of [...demo.clips.self, ...demo.clips.foe]) if (hasDrawnClip(id, 'v-cuello')) expect(hasDrawnClip(id, clip), `${entry.id} ${clip}`).toBe(true);
    }
    expect(mute).toEqual([]);
    expect(shown).toBeGreaterThan(25);
  });

  it('los saltos suben y vuelven al piso', () => {
    const jump = buildMoveset(getCharacter('gato'), false).find((e) => e.id === 'jump-f')!;
    const { takes } = demoOf('gato', jump)!;
    expect(takes.every((t) => t.foe === null)).toBe(true);
    expect(Math.max(...takes.map((t) => t.self.y))).toBeGreaterThan(1.8);
    expect(takes[takes.length - 1]!.self.y).toBe(0);
    expect(takes[takes.length - 1]!.self.x).toBeGreaterThan(1.5);
  });

  it('en un agarre la sombra va en las manos de quien la sujeta', () => {
    const hug = buildMoveset(getCharacter('oso'), false).find((e) => e.id === 'throw-f')!;
    const held = demoOf('oso', hug)!.takes.filter((t) => t.foe?.view);
    expect(held.length).toBeGreaterThan(30);
    expect(held.some((t) => Array.isArray(t.foe!.view!.cover))).toBe(true);
  });
});
