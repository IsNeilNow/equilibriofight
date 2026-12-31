/** Letras que no se confunden al dictarlas ni al leerlas: sin vocales, sin O y 0, sin I y 1, sin B y 8. */
const LETTERS = 'BCDFGHJKLMNPQRSTVWXZ2345679';
export const CODE_LENGTH = 5;

const anyLetter = (): number => crypto.getRandomValues(new Uint32Array(1))[0]! % LETTERS.length;

/** Un código nuevo para una sala: hay más de catorce millones. */
export const newCode = (letter: () => number = anyLetter): string => Array.from({ length: CODE_LENGTH }, () => LETTERS[letter()]).join('');

/** Lo que alguien tecleó o pegó, ya limpio: mayúsculas, sin espacios ni guiones, y nada que no sea de un código. */
export const cleanCode = (text: string): string => [...text.toUpperCase()].filter((letter) => LETTERS.includes(letter)).slice(0, CODE_LENGTH).join('');

export const isCode = (text: string): boolean => text.length === CODE_LENGTH && cleanCode(text) === text;

const NAME_LENGTH = 14;
/** Un nombre que cabe bajo la barra de vida. */
export const cleanName = (text: unknown, spare = 'Jugador'): string => (typeof text === 'string' ? text.replace(/\s+/g, ' ').trim().slice(0, NAME_LENGTH) : '') || spare;
