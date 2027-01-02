import { describe, expect, it } from 'vitest';
import { ROSTER } from '../../characters';
import { CHRONICLES, getChronicle, infernoTale, towerTale } from '../cronicas';
import { LAYOUTS, TOWER_SIZES, showsOnStage, type Step } from '../cronicas/tipos';
import { FACES, people, personOf } from '../gente';

const drawn = new Set(Object.keys(import.meta.glob('../../../assets/vinetas/*/*.webp')).map((path) => path.split('/').slice(-2).join('/').replace('.webp', '')));
const stories = CHRONICLES.map((id) => { const { chapters, origin, endings } = getChronicle(id); return { id: id as string, steps: [...(origin?.steps ?? []), ...chapters.flatMap((c) => [...c.before, ...c.after]), ...endings.flatMap((e) => e.steps)] }; });
const towers = ROSTER.map(({ id }) => ({ id: `torre de ${id}`, steps: [...TOWER_SIZES.map((size) => towerTale(id, size)), infernoTale(id)].flatMap((t) => [...t.intro, ...t.summit, ...t.end]) }));
type Page = Extract<Step, { do: 'pagina' }>;
const pages = (steps: readonly Step[]): readonly Page[] => steps.filter((s): s is Page => s.do === 'pagina');

describe('historietas', () => {
  it.each([...stories, ...towers])('«$id»: cada viñeta de sus páginas está dibujada', ({ steps }) => {
    const missing = pages(steps).flatMap((page) => page.panels).filter((panel) => !drawn.has(panel));
    expect([...new Set(missing)]).toEqual([]);
  });
  it.each(stories.filter((s) => ROSTER.some((c) => c.id === s.id)))('«$id» se ve, no solo se lee', ({ steps }) => {
    expect(new Set(pages(steps).flatMap((page) => page.panels)).size).toBeGreaterThan(35);
  });
  it('cada acomodo tiene entre una y cuatro viñetas', () => { for (const shape of Object.values(LAYOUTS)) { expect(shape.length).toBeGreaterThan(0); expect(shape.length).toBeLessThan(5); } });
  it('los secundarios tienen sus cinco caras, con la boca abierta y cerrada', () => {
    const missing = people().flatMap((id) => FACES.flatMap((face) => [0, 1].map((mouth) => `gente/${id}-${face}-${mouth}`))).filter((name) => !drawn.has(name));
    expect(missing).toEqual([]);
  });
  it('una viñeta nunca se queda sin contar: hay algo dicho por cada una', () => {
    const short: string[] = [];
    for (const { id, steps } of [...stories, ...towers]) steps.forEach((step, i) => {
      if (step.do !== 'pagina') return;
      let told = 0;
      for (const next of steps.slice(i + 1)) { if (next.do === 'dice' || next.do === 'narra') told++; else if (showsOnStage(next) || ['quita', 'pagina', 'lugar', 'negro', 'viaja', 'lamina', 'escribe', 'mundo'].includes(next.do)) break; }
      if (told < step.panels.length) short.push(`${id}: ${step.panels.join(' ')} (${told})`);
    });
    expect(short).toEqual([]);
  });
  it('quien habla desde fuera y tiene dibujo, lo usa', () => { expect(personOf('Maestra Soo')).toBe('soo'); expect(personOf('Nadie')).toBeNull(); });
});
