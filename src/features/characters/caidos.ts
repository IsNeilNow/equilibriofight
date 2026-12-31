import type { Tone } from '../story/emociones';
import data from './caidos.json';
import type { CharacterId } from './types';

/**
 * Lo que dice quien pierde y no recibe sentencia: cayó, pero no se rindió. Habla el vencido, no el que gana.
 * Las grabaciones se llaman igual: `<luchador>-cae-1.mp3` hasta `-12` en el paquete `v-pelea`.
 */
export interface FallenLine { readonly text: string; readonly tone: Tone; readonly clip: string }
interface Entry { readonly cae: readonly { readonly dice: string; readonly tono: string }[]; readonly mano?: { readonly dice: string; readonly tono: string } }
const LINES = data as unknown as Readonly<Record<CharacterId, Entry>>;

/** Cuántas frases distintas tiene cada quien. */
export const FALLEN_TAKES = 12;
export function fallenLine(id: CharacterId, take: number): FallenLine {
  const n = ((take % FALLEN_TAKES) + FALLEN_TAKES) % FALLEN_TAKES;
  const { dice, tono } = LINES[id].cae[n]!;
  return { text: dice, tone: tono as Tone, clip: `cae-${n + 1}` };
}
/** El único que habla al ganar es el maestro: le tiende la mano a quien acaba de vencer. */
export function helpingHand(id: CharacterId): FallenLine | null {
  const { mano } = LINES[id];
  return mano ? { text: mano.dice, tone: mano.tono as Tone, clip: 'mano' } : null;
}
/** Las que le faltan por decir a cada quien, ya revueltas. Se guardan: tampoco se repiten de una visita a la otra. */
const BAG = 'equilibriofight-frases';
let bags: Partial<Record<CharacterId, number[]>> | null = null;
function openBags(): Partial<Record<CharacterId, number[]>> {
  try { return (JSON.parse(localStorage.getItem(BAG) ?? '{}') as Partial<Record<CharacterId, number[]>> | null) ?? {}; } catch { return {}; }
}
const shuffled = (last: number | undefined): number[] => {
  const takes = Array.from({ length: FALLEN_TAKES }, (_, i) => i);
  for (let i = takes.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [takes[i], takes[j]] = [takes[j]!, takes[i]!]; }
  // Al volver a empezar, la primera no puede ser la que acaba de decir. Se sacan por el final.
  if (takes.at(-1) === last) takes.unshift(takes.pop()!);
  return takes;
};
/**
 * Cuál de sus frases dice. Las dice todas antes de repetir alguna. En línea la elige la pelea (`seed`), para que las dos
 * pantallas digan la misma.
 */
export function pickTake(id: CharacterId, seed?: number): number {
  if (seed !== undefined) return ((seed * 7 + 3) % 1009) % FALLEN_TAKES;
  bags ??= openBags();
  // El primero de la lista es el último que dijo; los demás, los que faltan.
  const [last, ...left] = (bags[id] ?? []).filter((n) => Number.isInteger(n) && n >= 0 && n < FALLEN_TAKES);
  const bag = left.length > 0 ? left : shuffled(last);
  const take = bag.pop()!;
  bags[id] = [take, ...bag];
  try { localStorage.setItem(BAG, JSON.stringify(bags)); } catch { /* sin permiso para guardar: solo se recuerda en esta visita */ }
  return take;
}
