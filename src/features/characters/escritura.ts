import type { CharacterId } from './types';

/** El arte de cada peleador, escrito como se escribe en su tierra. Las láminas las pinta scripts/arte/escrituras.py. */
export interface ArtScript {
  readonly word: string;
  /** Idioma y escritura de la palabra (BCP 47), para que el lector de pantalla la pronuncie bien. */
  readonly lang: string;
  /** De arriba abajo, como en un rollo colgado, o de lado. */
  readonly upright: boolean;
  /** Cómo se lee y de qué escritura viene. */
  readonly note: string;
}

export const ART_SCRIPTS: Readonly<Record<CharacterId, ArtScript>> = {
  gato: { word: '태권도', lang: 'ko', upright: true, note: 'Taekwondo, en hangul coreano' },
  cuervo: { word: 'มวยไทย', lang: 'th', upright: false, note: 'Muay Thai, en escritura tailandesa' },
  panda: { word: '太極拳', lang: 'zh-Hant', upright: true, note: 'Tàijíquán, en caracteres chinos' },
  caballo: { word: '武術', lang: 'zh-Hant', upright: true, note: 'Wǔshù, en caracteres chinos' },
  perro: { word: 'BOXING', lang: 'en', upright: false, note: 'Boxing, en letra de cartel de pelea' },
  oso: { word: 'ΠΑΛΗ', lang: 'el', upright: false, note: 'Pále, «lucha», en griego' },
  mono: { word: 'CAPOEIRA', lang: 'pt-BR', upright: false, note: 'Capoeira, en grabado de cordel brasileño' },
  tigre: { word: 'سيلت', lang: 'ms-Arab', upright: false, note: 'Silat, en escritura jawi' },
  ajolote: { word: 'LUCHA LIBRE', lang: 'es-MX', upright: false, note: 'Lucha libre, en letra de cartel de arena' },
  rana: { word: '相撲', lang: 'ja', upright: true, note: 'Sumō, en kanji japonés' },
  pulpo: { word: '柔術', lang: 'ja', upright: true, note: 'Jūjutsu, en kanji japonés' },
};
