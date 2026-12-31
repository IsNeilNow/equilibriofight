import type { CharacterId } from '../characters/types';
import { hasClip } from '../characters';

/** Las dieciséis caras dibujadas de cada luchador. */
export const EMOTIONS = ['calma', 'alegre', 'risa', 'enojo', 'grito', 'triste', 'llora', 'sorpresa', 'miedo', 'picaro', 'duda', 'pena', 'amor', 'harto', 'orgullo', 'serio'] as const;
export type Emotion = (typeof EMOTIONS)[number];

/** Signos de historieta que saltan junto a la cabeza. */
export const SIGNS = ['gota', 'vena', 'corazon', 'duda', 'alerta', 'puntos', 'nota', 'foco', 'alma', 'brillo', 'nube', 'sueno'] as const;
export type SignId = (typeof SIGNS)[number];

/** Lo que el guion puede poner entre paréntesis después del nombre. */
export const TONES = ['normal', 'grita', 'rie', ...EMOTIONS] as const;
export type Tone = (typeof TONES)[number];
/** Cómo se ve el texto y qué hacen los demás. */
export type Volume = 'normal' | 'grita' | 'triste' | 'rie';

/** La cara que pone cada quien cuando nada le mueve el piso. */
const TEMPER: Readonly<Record<CharacterId, Emotion>> = {
  gato: 'serio', cuervo: 'serio', panda: 'calma', caballo: 'orgullo', perro: 'picaro', oso: 'calma', mono: 'picaro', tigre: 'serio', ajolote: 'orgullo', rana: 'calma', pulpo: 'calma',
};
/** Cómo suena un «¡…!» en su boca. */
const SPARK: Readonly<Record<CharacterId, Emotion>> = {
  gato: 'enojo', cuervo: 'enojo', panda: 'alegre', caballo: 'enojo', perro: 'grito', oso: 'alegre', mono: 'alegre', tigre: 'enojo', ajolote: 'alegre', rana: 'alegre', pulpo: 'enojo',
};
const CLUES: readonly (readonly [RegExp, Emotion])[] = [
  [/^¡?(ja[ ,!.]|ja, ja|je[ ,.])/i, 'risa'],
  [/\b(te quiero|mi amor|cariño|me gustas|guapa|hermosa|rosa m[ií]a)\b/i, 'amor'],
  [/\b(perd[oó]n|lo siento|disculpa|me equivoqu[eé]|fue mi culpa|me da pena)\b/i, 'pena'],
  [/\b(murió|muri[oó]|ya no est[aá]|nunca volvi[oó]|la extraño|lo extraño|enterr|tumba|se fue)\b/i, 'triste'],
  [/\b(gracias|bienvenid|qué bueno|me alegra|amig[oa]s?)\b/i, 'alegre'],
  [/^¿(qué|cómo|quién|dónde|cuándo) *\?$|^¿(qué|cómo)\?!|^¿eh\?|^¡¿/i, 'sorpresa'],
];

/** Qué cara lleva una línea: la que diga el guion o, si no dice nada, la que pide el texto. */
export function emotionOf(tone: Tone, text: string, id: CharacterId, hurt = false): Emotion {
  if (tone === 'grita') return 'grito';
  if (tone === 'rie') return 'risa';
  if (tone !== 'normal') return tone;
  for (const [clue, emotion] of CLUES) if (clue.test(text)) return emotion;
  if (/^¿.*\?$/.test(text) && !/[.!]/.test(text)) return 'duda';
  if (/!$/.test(text)) return SPARK[id];
  if (hurt || /^\.\.\./.test(text)) return 'triste';
  return TEMPER[id];
}

export const volumeOf = (emotion: Emotion): Volume => (emotion === 'grito' ? 'grita' : emotion === 'risa' ? 'rie' : emotion === 'triste' || emotion === 'llora' ? 'triste' : 'normal');

const TALK: Readonly<Record<Emotion, string>> = {
  calma: 'habla', serio: 'habla', alegre: 'habla-f', risa: 'rie', enojo: 'habla-e', grito: 'habla-e', triste: 'habla-t', llora: 'llora', sorpresa: 'sorpresa', miedo: 'amor', picaro: 'presume', duda: 'piensa', pena: 'pena', amor: 'amor', harto: 'harto', orgullo: 'presume',
};
/** El cuerpo de quien habla. */
export function talkClip(id: CharacterId, emotion: Emotion): string {
  const clip = TALK[emotion];
  return hasClip(id, clip) ? clip : emotion === 'risa' || emotion === 'grito' ? 'taunt' : 'idle';
}

/** Cómo recibe cada quien lo que oye: unos se contagian, otros se hartan. */
const DRY: ReadonlySet<CharacterId> = new Set(['gato', 'cuervo', 'tigre', 'caballo']);
export function reactionTo(emotion: Emotion, id: CharacterId): { readonly clip: string; readonly frames: number } | null {
  switch (emotion) {
    case 'grito': return { clip: 'sorpresa', frames: 60 };
    case 'risa': return DRY.has(id) ? { clip: 'harto', frames: 90 } : { clip: 'rie', frames: 100 };
    case 'llora': return { clip: 'pena', frames: 100 };
    case 'picaro': case 'orgullo': return DRY.has(id) ? null : { clip: 'harto', frames: 70 };
    default: return null;
  }
}

/** El signo que acompaña a una emoción marcada en el guion; las que se deducen no llevan, para no llenar la escena de adornos. */
export const SIGN_OF: Readonly<Partial<Record<Emotion, SignId>>> = { enojo: 'vena', grito: 'vena', sorpresa: 'alerta', miedo: 'gota', duda: 'duda', pena: 'gota', amor: 'corazon', harto: 'nube', orgullo: 'brillo', picaro: 'brillo', alegre: 'nota' };
