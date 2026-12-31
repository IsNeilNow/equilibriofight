import { describe, expect, it } from 'vitest';
import { ROSTER } from '../../characters';
import { encounters } from '../../flow/encuentros';
import { CHRONICLES, getChronicle, infernoTale, prologue, towerTale } from '../../story/cronicas';
import { TOWER_SIZES, type Step } from '../../story/cronicas/tipos';
import { voiceKey, whoSays } from '../../story/voces';

/** Los paquetes tal como viajan: `__son("v-gato",{"clave":"…"});` */
const packs = import.meta.glob<string>('../../../../public/sonido/v-*.js', { query: '?raw', import: 'default' });
async function keysOf(name: string): Promise<ReadonlySet<string>> {
  const text = await packs[`../../../../public/sonido/${name}.js`]!();
  return new Set([...text.matchAll(/"([\w-]+)":"[A-Za-z0-9+/=]{40,}/g)].map((m) => m[1]!));
}

describe('voces', () => {
  const muteOf = (scenes: readonly (readonly Step[])[], keys: ReadonlySet<string>): string[] => scenes.flat()
    .flatMap((step) => (step.do === 'dice' || step.do === 'narra' ? [step] : []))
    // «...» y parecidos se quedan callados a propósito.
    .filter((step) => /\p{L}/u.test(step.text) && !keys.has(voiceKey(whoSays(step), step.text))).map((step) => step.text);
  it.each(CHRONICLES)('«%s» no tiene líneas mudas', async (id) => {
    const keys = await keysOf(`v-${id}`);
    const { chapters, origin, endings } = getChronicle(id);
    expect(muteOf([origin?.steps ?? [], ...chapters.flatMap((c) => [c.before, c.after]), ...endings.map((e) => e.steps)], keys)).toEqual([]);
    // El motivo de cada pelea lo lee el narrador.
    expect(chapters.flatMap(({ motive }) => [motive.hero, motive.rival]).filter((text) => !keys.has(voiceKey('narra', text)))).toEqual([]);
  });
  it.each(ROSTER.map((c) => c.id))('las torres de «%s» tampoco', async (id) => {
    const keys = await keysOf(`v-torre-${id}`);
    expect(muteOf(TOWER_SIZES.flatMap((size) => { const tale = towerTale(id, size); return [tale.intro, tale.summit, tale.end]; }), keys)).toEqual([]);
  });
  it('ni el prólogo', async () => { expect(muteOf([prologue().steps], await keysOf('v-prologo'))).toEqual([]); });
  it('ni el Infierno, baje quien baje', async () => {
    const keys = await keysOf('v-infierno');
    expect(muteOf(ROSTER.flatMap(({ id }) => { const tale = infernoTale(id); return [tale.intro, tale.summit, tale.end]; }), keys)).toEqual([]);
  });
  it('ni los encuentros antes de pelear', async () => {
    const keys = await keysOf('v-dichos');
    expect([...encounters().values()].flat(2).filter(({ text, key }) => /\p{L}/u.test(text) && !keys.has(key)).map(({ text }) => text)).toEqual([]);
  });
  it('cada cara que llena la pantalla tiene su grito, según por qué grita', async () => {
    const keys = await keysOf('v-pelea');
    const faces = ['grito-super', 'grito-ult', 'grito-oculto', 'grito-fatality', 'mirada-1', 'mirada-2', 'dolor-1', 'dolor-2', 'dolor-3'];
    expect(ROSTER.flatMap(({ id }) => faces.map((face) => `${id}-cara-${face}`)).filter((key) => !keys.has(key))).toEqual([]);
  });
  it('en la pelea todos gritan, se quejan, se burlan y nombran sus especiales', async () => {
    const keys = await keysOf('v-pelea');
    const wanted = ROSTER.flatMap(({ id, moves }) => [
      ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => `${id}-ataque-${i}`), ...[1, 2, 3, 4].map((i) => `${id}-dolor-${i}`), ...[1, 2].map((i) => `${id}-burla-${i}`),
      `${id}-ko`, `${id}-gana-1`, `${id}-gana-2`,
      ...moves.flatMap((m) => (['especial', 'super', 'definitivo', 'oculto'].includes(m.kind) ? [`${id}-m-${m.id}`] : [])),
    ]);
    expect(wanted.filter((key) => !keys.has(key))).toEqual([]);
  });
});
