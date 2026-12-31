import { describe, expect, it } from 'vitest';
import { ROSTER } from '../../characters';
import { FALLEN_TAKES, fallenLine, helpingHand, pickTake } from '../../characters/caidos';
import { endingOf, getChronicle, prologue, worldOf } from '../cronicas';
import { MOMENTS, PROPS } from '../cronicas/tipos';
import { TONES } from '../emociones';

const plates = Object.keys(import.meta.glob('../../../assets/mundos/*.webp')).map((p) => p.split('/').pop()!.replace('.webp', ''));
const ids = ROSTER.map((c) => c.id);
const moments = Object.keys(import.meta.glob('../../../assets/laminas/*.webp')).map((p) => p.split('/').pop()!.replace('.webp', ''));
const drawn = Object.keys(import.meta.glob('../../../assets/objetos/*.webp')).map((p) => p.split('/').pop()!.replace('.webp', ''));

describe('los momentos pintados', () => {
  it('cada quien tiene el suyo en el origen y en «La verdad», y su dibujo', () => {
    for (const id of ids) {
      for (const [moment, steps] of [['origen', getChronicle(id).origin!.steps], ['verdad', endingOf(id, 2).steps]] as const) expect(steps.filter((s) => s.do === 'lamina' && s.id === id && s.moment === moment), `${id} ${moment}`).toHaveLength(1);
      for (const moment of MOMENTS) expect(moments).toContain(`${id}-${moment}`);
    }
    expect(moments).toHaveLength(ids.length * MOMENTS.length);
  });
  it('el prólogo presenta a los once', () => {
    const shown = prologue().steps.flatMap((s) => (s.do === 'lamina' ? [s.id] : []));
    expect(new Set(shown)).toEqual(new Set(ids));
  });
  it('cada objeto está dibujado', () => { expect([...drawn].sort()).toEqual([...PROPS].sort()); });
});

describe('los once mundos', () => {
  it.each(ids)('el final de %s: escribe, amanece su mundo y tiene su lámina', (id) => {
    const { steps } = endingOf(id, 1);
    const all = [...getChronicle(id).chapters.flatMap((c) => [...c.before, ...c.after]), ...steps];
    expect(steps.filter((s) => s.do === 'mundo')).toHaveLength(1);
    const wrote = all.findIndex((s) => s.do === 'escribe' && s.id === id);
    expect(wrote).toBeGreaterThanOrEqual(0);
    // Primero se escribe y luego amanece. El maestro es al revés: su mundo es este, y lo que hace es borrarlo.
    expect(wrote).toBeLessThan(all.findIndex((s) => s.do === 'mundo' && s.id === id));
    expect(worldOf(id).length).toBeGreaterThan(5);
    expect(plates).toContain(id);
  });
  it('no hay dos mundos iguales', () => { expect(new Set(ids.map(worldOf)).size).toBe(ids.length); });
  it('al final escriben los once juntos', () => { expect(endingOf('marea', 0).steps.some((s) => s.do === 'escribe' && s.id === null)).toBe(true); });
});

describe('quien cae sin sentencia no se rinde', () => {
  it('tiene tres frases propias, cortas y con cara', () => {
    const lines = ids.flatMap((id) => Array.from({ length: FALLEN_TAKES }, (_, n) => fallenLine(id, n)));
    expect(new Set(lines.map((l) => l.text)).size).toBe(ids.length * FALLEN_TAKES);
    for (const { text, tone } of lines) { expect(text.length).toBeLessThan(90); expect(TONES).toContain(tone); }
  });
  it('al ganar solo habla el maestro', () => { expect(ids.filter((id) => helpingHand(id))).toEqual(['pulpo']); });
  it('nunca repite la frase anterior', () => { let last = pickTake('oso'); for (let i = 0; i < 40; i++) { const next = pickTake('oso'); expect(next).not.toBe(last); last = next; } });
});
