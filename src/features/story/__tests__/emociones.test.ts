import { describe, expect, it } from 'vitest';
import { emotionOf, EMOTIONS, SIGN_OF, SIGNS, volumeOf } from '../emociones';
import { SIGNS_SVG } from '../signos';

describe('emociones', () => {
  it('lo que marca el guion manda sobre el texto', () => {
    expect(emotionOf('grita', '¿Quién?', 'gato')).toBe('grito');
    expect(emotionOf('rie', 'Nada.', 'oso')).toBe('risa');
    expect(emotionOf('pena', '¡Ja!', 'mono')).toBe('pena');
  });
  it('sin marca, la cara sale del texto y del carácter', () => {
    expect(emotionOf('normal', '¿Cuántos quedan de tu clan?', 'gato')).toBe('duda');
    expect(emotionOf('normal', '¡Suena la campana!', 'perro')).toBe('grito');
    expect(emotionOf('normal', '¡Agua limpia!', 'ajolote')).toBe('alegre');
    expect(emotionOf('normal', 'Perdón. Sí.', 'panda')).toBe('pena');
    expect(emotionOf('normal', '...', 'cuervo')).toBe('triste');
    expect(emotionOf('normal', 'Un paso.', 'gato')).toBe('serio');
  });
  it('todos los signos están dibujados', () => {
    for (const id of SIGNS) expect(SIGNS_SVG[id]).toMatch(/^<svg/);
    for (const emotion of EMOTIONS) { volumeOf(emotion); const sign = SIGN_OF[emotion]; if (sign) expect(SIGNS).toContain(sign); }
  });
});
