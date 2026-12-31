import { describe, expect, it } from 'vitest';
import { SFX_IDS } from '../../audio/combatAudio';
import { ROSTER } from '../../characters';
import { CHRONICLES, getChronicle, infernoTale, isCampaign, towerTale } from '../cronicas';
import { readScript } from '../cronicas/lector';
import { TOWER_SIZES, type ChronicleId, type Step } from '../cronicas/tipos';

const sounds = [...Object.keys(import.meta.glob('../../../assets/sonido/efectos/*.mp3')).map((p) => p.split('/').pop()!.replace('.mp3', '')), ...SFX_IDS];

const scenesOf = (id: ChronicleId): readonly (readonly Step[])[] => { const { chapters, origin, endings } = getChronicle(id); return [...(origin ? [origin.steps] : []), ...chapters.flatMap((c) => [c.before, c.after]), ...endings.map((e) => e.steps)]; };
/** Toda escena abre situando el lugar: si no, no habría nada que dibujar. La hoja y la lámina del mundo llenan la pantalla ellas solas. */
const opensOn = (scene: readonly Step[]): string | undefined => scene.find((s) => !['negro', 'titulo', 'silencio', 'musica', 'escribe', 'mundo'].includes(s.do))?.do;

describe('guiones', () => {
  it.each(CHRONICLES)('«%s» se lee completo', (id) => {
    const { chapters, origin, endings } = getChronicle(id);
    expect(chapters).toHaveLength(id === 'alianza' ? 9 : 8);
    // Cada peleador trae su origen y tres finales; las campañas, uno solo.
    expect(endings).toHaveLength(isCampaign(id) ? 1 : 3);
    if (!isCampaign(id)) expect(origin?.steps.length).toBeGreaterThan(25);
    for (const ending of endings) expect(ending.steps.length).toBeGreaterThan(15);
    for (const step of scenesOf(id).flat()) if (step.do === 'sonido') expect(sounds).toContain(step.name);
    for (const scene of scenesOf(id)) expect(opensOn(scene)).toBe('lugar');
  });
  it.each(CHRONICLES)('en «%s» nadie pelea sin motivo: los dos tienen el suyo, distinto y corto', (id) => {
    const motives = getChronicle(id).chapters.flatMap(({ motive }) => [motive.hero, motive.rival]);
    expect(new Set(motives).size).toBe(motives.length);
    for (const text of motives) { expect(text.length).toBeGreaterThan(30); expect(text.length).toBeLessThan(150); }
  });
  it.each(ROSTER.map((c) => c.id))('las tres torres de «%s»: pregunta, cumbre y despertar', (id) => {
    const tales = TOWER_SIZES.map((size) => towerTale(id, size));
    expect(new Set(tales.map((tale) => tale.title)).size).toBe(3);
    for (const tale of tales) {
      expect(tale.question).toMatch(/^¿.+\?$/);
      expect(tale.top).not.toBe(id);
      for (const scene of [tale.intro, tale.summit, tale.end]) { expect(scene.length).toBeGreaterThan(5); expect(opensOn(scene)).toBe('lugar'); }
    }
    // Se sueñan: nada de lo que pasa ahí toca al Pergamino, y así no chocan con la historia.
    expect(tales.flatMap((tale) => [...tale.intro, ...tale.summit, ...tale.end]).filter((step) => step.do === 'escribe' || step.do === 'mundo' || (step.do === 'objeto' && step.prop === 'pergamino'))).toEqual([]);
  });
  it('el Infierno se cuenta igual para todos, con quien baja puesto en escena', () => {
    for (const { id } of ROSTER) { const { intro, summit, end } = infernoTale(id); for (const scene of [intro, summit, end]) expect(opensOn(scene)).toBe('lugar'); expect(summit.some((step) => step.do === 'actor' && step.cast.ink && step.cast.id === id)).toBe(true); }
  });

  it.each(CHRONICLES)('«%s» trae caras marcadas y momentos de comedia', (id) => {
    const steps = scenesOf(id).flat();
    expect(steps.filter((s) => s.do === 'dice' && s.tone !== 'normal').length).toBeGreaterThan(15);
    expect(steps.filter((s) => s.do === 'gag' || s.do === 'zukon' || s.do === 'signo').length).toBeGreaterThan(5);
  });

  it('avisa del archivo y la línea cuando algo está mal escrito', () => {
    expect(() => readScript('gato', '=== A | b\n[lugar dojang]\nperro: hola\n--- perro dojang')).toThrow(/línea 3: «perro» no está en escena/);
    expect(() => readScript('gato', '=== A | b\n[lugar dojang]\n--- perro dojang\n=== FIN | c')).toThrow(/le falta el motivo/);
    expect(() => readScript('gato', '=== A | b\n--- perro marte')).toThrow(/escenario desconocido/);
  });
});
