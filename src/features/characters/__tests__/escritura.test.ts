import { describe, expect, it } from 'vitest';
import { ROSTER } from '..';
import { ART_SCRIPTS } from '../escritura';

const plates = Object.keys(import.meta.glob('../../../assets/pincel/arte-*.webp', { query: '?url' }));

describe('el arte de cada peleador en su escritura', () => {
  it.each(ROSTER.map((c) => c.id))('%s tiene su lámina pintada', (id) => {
    expect(plates.some((path) => path.endsWith(`/arte-${id}.webp`))).toBe(true);
  });

  it('usa la escritura del país de cada arte', () => {
    const range = { ko: /^\p{Script=Hangul}+$/u, th: /^\p{Script=Thai}+$/u, 'zh-Hant': /^\p{Script=Han}+$/u, ja: /^\p{Script=Han}+$/u, el: /^\p{Script=Greek}+$/u, 'ms-Arab': /^\p{Script=Arabic}+$/u } as Record<string, RegExp>;
    for (const { word, lang } of Object.values(ART_SCRIPTS)) expect(word).toMatch(range[lang] ?? /^[A-Z ]+$/);
  });
});
