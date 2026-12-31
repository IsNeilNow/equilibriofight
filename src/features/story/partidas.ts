import { useSyncExternalStore } from 'react';
import { canSave, openVault, save } from '../../shared/lib/guardado';
import type { Difficulty } from '../combat/ai';
import { CHRONICLES, getChronicle, isCampaign, ranksOf, type Campaign } from './cronicas';
import type { ChronicleId, Rank } from './cronicas/tipos';

/** Momento del capítulo en el que se quedó la partida. */
export type Beat = 'antes' | 'pelea' | 'despues';
export interface ChronicleProgress {
  /** Capítulo en curso; igual al total = solo falta (o ya se vio) el final. */
  readonly chapter: number;
  readonly beat: Beat;
  /** Estrellas ganadas por capítulo, 0 a 3. */
  readonly stars: readonly number[];
  /** Esta vuelta ya llegó a su final. */
  readonly finished: boolean;
  /** La dificultad más baja que se usó en esta vuelta: es la que decide el final. null = todavía no gana ninguna pelea. */
  readonly floor: Difficulty | null;
  /** Finales vistos en esta partida. */
  readonly endings: readonly Rank[];
}
export interface SaveSlot {
  readonly created: number;
  readonly updated: number;
  /** Segundos jugados. */
  readonly seconds: number;
  readonly difficulty: Difficulty;
  readonly last: ChronicleId | null;
  readonly progress: Readonly<Partial<Record<ChronicleId, ChronicleProgress>>>;
}
export type SlotIndex = 0 | 1 | 2;
type Slots = readonly [SaveSlot | null, SaveSlot | null, SaveSlot | null];

const KEY = 'equilibriofight-partidas';
const VERSION = 2;
export const SLOT_INDEXES: readonly SlotIndex[] = [0, 1, 2];
export const FRESH: ChronicleProgress = { chapter: 0, beat: 'antes', stars: [], finished: false, floor: null, endings: [] };
/** Crónicas terminadas que hacen falta para que se crucen los caminos. */
export const ALLIANCE_NEEDS = 2;
const DIFFICULTIES: readonly Difficulty[] = ['facil', 'normal', 'dificil', 'experto', 'leyenda'];
const BEATS: readonly Beat[] = ['antes', 'pelea', 'despues'];

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const count = (value: unknown, max = Number.MAX_SAFE_INTEGER): number => (typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.min(max, Math.floor(value))) : 0);

function readProgress(id: ChronicleId, value: unknown): ChronicleProgress | null {
  if (!isRecord(value)) return null;
  const total = getChronicle(id).chapters.length;
  const stars = Array.isArray(value.stars) ? value.stars.slice(0, total).map((s) => count(s, 3)) : [];
  const finished = value.finished === true;
  const seen = Array.isArray(value.endings) ? ranksOf(id).filter((rank) => (value.endings as unknown[]).includes(rank)) : [];
  // Antes había un solo final por crónica: es el que hoy se llama «El regreso».
  const endings = finished && seen.length === 0 ? [isCampaign(id) ? 0 : 1] as const : seen;
  return { chapter: count(value.chapter, total), beat: BEATS.find((b) => b === value.beat) ?? 'antes', stars, finished, floor: DIFFICULTIES.find((d) => d === value.floor) ?? null, endings };
}

/** Convierte datos de fuera (memoria del navegador o un archivo) en una partida válida, o null si no lo son. */
export function parseSlot(value: unknown): SaveSlot | null {
  if (!isRecord(value) || !isRecord(value.progress)) return null;
  const progress: Partial<Record<ChronicleId, ChronicleProgress>> = {};
  for (const id of CHRONICLES) {
    const read = readProgress(id, value.progress[id]);
    if (read) progress[id] = read;
  }
  return {
    created: count(value.created), updated: count(value.updated), seconds: count(value.seconds), progress,
    difficulty: DIFFICULTIES.find((d) => d === value.difficulty) ?? 'normal', last: CHRONICLES.find((c) => c === value.last) ?? null,
  };
}

function read(raw: unknown): Slots {
  const found = isRecord(raw) && Array.isArray(raw.slots) ? raw.slots : [];
  return [parseSlot(found[0]), parseSlot(found[1]), parseSlot(found[2])];
}

const listeners = new Set<() => void>();
let slots = read(openVault(KEY, (value) => { slots = read(value); listeners.forEach((notify) => notify()); }));

function commit(next: Slots): void {
  slots = next;
  save(KEY, { version: VERSION, slots });
  listeners.forEach((notify) => notify());
}
const put = (index: SlotIndex, slot: SaveSlot | null): void => commit(slots.map((old, i) => (i === index ? slot : old)) as unknown as Slots);

export const getSlot = (index: SlotIndex): SaveSlot | null => slots[index];
export const useSlots = (): Slots => useSyncExternalStore((listener) => { listeners.add(listener); return () => listeners.delete(listener); }, () => slots);
/** false = el navegador no deja guardar (modo privado, por ejemplo). */
export const canStore = canSave;

export function createSlot(index: SlotIndex, difficulty: Difficulty): void {
  const now = Date.now();
  put(index, { created: now, updated: now, seconds: 0, difficulty, last: null, progress: {} });
}
export const deleteSlot = (index: SlotIndex): void => put(index, null);
export function setDifficulty(index: SlotIndex, difficulty: Difficulty): void {
  const slot = slots[index];
  if (slot) put(index, { ...slot, difficulty });
}
export function addPlaytime(index: SlotIndex, seconds: number): void {
  const slot = slots[index];
  if (slot) put(index, { ...slot, seconds: slot.seconds + Math.round(seconds), updated: Date.now() });
}

export const progressOf = (slot: SaveSlot | null, id: ChronicleId): ChronicleProgress => slot?.progress[id] ?? FRESH;
function update(index: SlotIndex, id: ChronicleId, change: (progress: ChronicleProgress) => ChronicleProgress): void {
  const slot = slots[index];
  if (!slot) return;
  put(index, { ...slot, last: id, updated: Date.now(), progress: { ...slot.progress, [id]: change(progressOf(slot, id)) } });
}

/** En otra vuelta todos los capítulos están abiertos: jugar uno de más adelante no se salta los que faltan. */
const skipsAhead = (p: ChronicleProgress, chapter: number): boolean => isDone(p) && chapter > p.chapter && !(chapter === p.chapter + 1 && p.beat === 'despues');
/** Guarda por dónde va. Repetir un capítulo viejo no hace retroceder la partida. */
export function saveBeat(index: SlotIndex, id: ChronicleId, chapter: number, beat: Beat): void {
  update(index, id, (p) => (p.finished || skipsAhead(p, chapter) || chapter < p.chapter || (chapter === p.chapter && BEATS.indexOf(beat) < BEATS.indexOf(p.beat)) ? p : { ...p, chapter, beat }));
}
export function saveStars(index: SlotIndex, id: ChronicleId, chapter: number, stars: number): void {
  update(index, id, (p) => ({ ...p, stars: Array.from({ length: Math.max(p.stars.length, chapter + 1) }, (_, i) => Math.max(p.stars[i] ?? 0, i === chapter ? stars : 0)) }));
}
/** Se ganó una pelea con esta dificultad: la más baja de la vuelta es la que cuenta. */
export function saveFloor(index: SlotIndex, id: ChronicleId, difficulty: Difficulty): void {
  update(index, id, (p) => (p.finished || (p.floor !== null && DIFFICULTIES.indexOf(p.floor) <= DIFFICULTIES.indexOf(difficulty)) ? p : { ...p, floor: difficulty }));
}
export const rankFor = (difficulty: Difficulty): Rank => (difficulty === 'facil' || difficulty === 'normal' ? 0 : difficulty === 'dificil' ? 1 : 2);
/** A qué final va esta vuelta. Las campañas tienen uno solo. */
export function rankOf(slot: SaveSlot | null, id: ChronicleId): Rank {
  if (isCampaign(id)) return 0;
  const { floor, finished, endings } = progressOf(slot, id);
  const rank = rankFor(floor ?? slot?.difficulty ?? 'normal');
  // Una vuelta cerrada ya tuvo su final: cambiar la dificultad después no regala otro.
  return finished && !endings.includes(rank) ? endings.at(-1) ?? rank : rank;
}
/** Esta vuelta ya ganó todos los capítulos y solo le falta ver ese final. */
export const isDue = (slot: SaveSlot | null, id: ChronicleId, rank: Rank): boolean => { const { chapter, finished } = progressOf(slot, id); return !finished && chapter >= getChronicle(id).chapters.length && rankOf(slot, id) === rank; };
export function saveEnding(index: SlotIndex, id: ChronicleId, rank: Rank): void {
  update(index, id, (p) => ({ ...p, chapter: getChronicle(id).chapters.length, beat: 'antes', finished: true, endings: [...new Set([...p.endings, rank])].sort() }));
}
/** Otra vuelta desde el primer capítulo, para buscar otro final. Las estrellas y los finales vistos se quedan. */
export function restart(index: SlotIndex, id: ChronicleId, difficulty: Difficulty): void {
  setDifficulty(index, difficulty);
  update(index, id, (p) => ({ ...p, chapter: 0, beat: 'antes', finished: false, floor: null }));
}

/* ───────────── Resúmenes ───────────── */

/** Ya terminó al menos una vez, aunque ahora vaya en otra vuelta. */
export const isDone = (progress: ChronicleProgress): boolean => progress.finished || progress.endings.length > 0;
export const finishedCount = (slot: SaveSlot | null): number => CHRONICLES.filter((id) => !isCampaign(id) && isDone(progressOf(slot, id))).length;
export const endingCount = (slot: SaveSlot | null): number => CHRONICLES.reduce((sum, id) => sum + (isCampaign(id) ? 0 : progressOf(slot, id).endings.length), 0);
/** La alianza se abre con dos crónicas; la marea, cuando la alianza termina. Una partida vieja que ya iba en la marea la conserva abierta. */
export function isCampaignOpen(slot: SaveSlot | null, id: Campaign): boolean {
  if (id === 'alianza') return finishedCount(slot) >= ALLIANCE_NEEDS;
  return isDone(progressOf(slot, 'alianza')) || slot?.progress.marea !== undefined;
}
export const isOpen = (slot: SaveSlot | null, id: ChronicleId): boolean => !isCampaign(id) || isCampaignOpen(slot, id);
/** Qué falta para abrir una campaña. */
export function campaignHint(slot: SaveSlot | null, id: Campaign): string {
  if (id === 'marea') return 'Termina «Los que rompen, los que guardan»';
  const left = ALLIANCE_NEEDS - finishedCount(slot);
  return `Termina ${left} ${left === 1 ? 'crónica' : 'crónicas'} más`;
}
export const starsOf = (progress: ChronicleProgress): number => progress.stars.reduce((sum, s) => sum + s, 0);
/** Avance total, 0..1: los capítulos y todos los finales de cada crónica. */
export function completion(slot: SaveSlot | null): number {
  const done = CHRONICLES.reduce((sum, id) => { const p = progressOf(slot, id); return sum + (isDone(p) ? getChronicle(id).chapters.length : p.chapter) + p.endings.length; }, 0);
  return done / CHRONICLES.reduce((sum, id) => sum + getChronicle(id).chapters.length + ranksOf(id).length, 0);
}

/* ───────────── Copia en archivo ───────────── */

export function exportSlot(index: SlotIndex): string {
  return JSON.stringify({ game: 'EquilibrioFight', version: VERSION, slot: slots[index] }, null, 1);
}
/** Lee una copia. Devuelve false si el archivo no es una partida del juego. */
export function importSlot(index: SlotIndex, text: string): boolean {
  try {
    const raw: unknown = JSON.parse(text);
    const slot = isRecord(raw) && raw.game === 'EquilibrioFight' ? parseSlot(raw.slot) : null;
    if (!slot) return false;
    put(index, slot);
    return true;
  } catch {
    return false;
  }
}
