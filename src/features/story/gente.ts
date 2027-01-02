import type { Emotion } from './emociones';

/** Personajes que no pelean pero sí cuentan: con qué nombre aparecen en el guion y cuál es su dibujo (`vinetas/gente/<id>-<cara>-<boca>`). */
const files = import.meta.glob<Readonly<Record<string, string>>>('./gente.json', { eager: true, import: 'default' });
const PEOPLE = files['./gente.json'] ?? {};
export const FACES = ['calma', 'alegre', 'enojo', 'triste', 'susto'] as const;
export type PlainFace = (typeof FACES)[number];
export const personOf = (name: string | null): string | null => (name === null ? null : PEOPLE[name] ?? null);
export const people = (): readonly string[] => [...new Set(Object.values(PEOPLE))];

const FACE: Readonly<Record<Emotion, PlainFace>> = {
  calma: 'calma', serio: 'calma', duda: 'calma', orgullo: 'calma', alegre: 'alegre', risa: 'alegre', amor: 'alegre', picaro: 'alegre', enojo: 'enojo', grito: 'enojo', harto: 'enojo', triste: 'triste', llora: 'triste', pena: 'triste', miedo: 'susto', sorpresa: 'susto',
};
export const faceOf = (emotion: Emotion): PlainFace => FACE[emotion];
