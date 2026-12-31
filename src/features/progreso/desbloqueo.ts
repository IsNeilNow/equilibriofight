import { useEffect, useSyncExternalStore } from 'react';
import { openVault, save } from '../../shared/lib/guardado';
import { ROSTER } from '../characters';
import type { CharacterId } from '../characters/types';

/** Lo que el juego recuerda de tus peleas para abrir personajes. */
export interface Record_ {
  readonly wins: number;
  /** Peleas ganadas sin perder un combate. */
  readonly clean: number;
  /** Peleas terminadas con una sentencia. */
  readonly fatalities: number;
  readonly chronicles: number;
  /** Torres completas. */
  readonly towers: number;
  /** Torres de once pisos superadas en Difícil o más. */
  readonly summits: number;
  /** Agarres que han entrado. */
  readonly throws: number;
  /** El combo más largo que has encadenado. */
  readonly combo: number;
  readonly unlocked: readonly CharacterId[];
  /** Recién abiertos: falta presentarlos. */
  readonly fresh: readonly CharacterId[];
  /** Con qué reglas se guardó: en la 1 Pam Pam y Adán venían abiertos. */
  readonly version: 1 | 2;
  /** Se pidió empezar de cero: ya no se abre a nadie por las partidas viejas. */
  readonly renewed: boolean;
}
type Counter = 'wins' | 'clean' | 'fatalities' | 'chronicles' | 'towers' | 'summits' | 'throws' | 'combo';
export interface Lock {
  readonly goal: string;
  /** La misma meta en pocas palabras, para el renglón angosto. */
  readonly brief: string;
  /** Lo mismo, ya conseguido: es lo que se lee cuando se rompe el candado. */
  readonly feat: string;
  readonly counter: Counter;
  readonly need: number;
  /** Camino largo para quien solo quiere pelear: con estas victorias también se abre. null = no hay atajo. */
  readonly wins: number | null;
}

/** Los cuatro que están desde el principio. */
export const STARTERS: readonly CharacterId[] = ['gato', 'cuervo', 'perro', 'caballo'];
/** Los demás, en el orden en que se van poniendo difíciles. Cada uno pide algo distinto. */
export const LOCKS: Readonly<Partial<Record<CharacterId, Lock>>> = {
  panda: { goal: 'Gana 3 peleas', brief: 'Gana 3 peleas', feat: '3 peleas ganadas', counter: 'wins', need: 3, wins: 3 },
  oso: { goal: 'Conecta 15 agarres', brief: 'Conecta 15 agarres', feat: '15 agarres conectados', counter: 'throws', need: 15, wins: 10 },
  mono: { goal: 'Encadena un combo de 9 golpes', brief: 'Haz un combo de 9', feat: 'Un combo de 9 golpes', counter: 'combo', need: 9, wins: 16 },
  tigre: { goal: 'Gana 5 peleas sin perder un combate', brief: 'Gana 5 peleas invicto', feat: '5 peleas sin perder un combate', counter: 'clean', need: 5, wins: 24 },
  ajolote: { goal: 'Termina 6 peleas con una sentencia', brief: 'Dicta 6 sentencias', feat: '6 sentencias dictadas', counter: 'fatalities', need: 6, wins: 32 },
  rana: { goal: 'Termina una crónica del modo historia', brief: 'Termina una crónica', feat: 'Una crónica terminada', counter: 'chronicles', need: 1, wins: 40 },
  pulpo: { goal: 'Sube la torre de 11 pisos en Difícil o más', brief: 'Torre de 11, en Difícil', feat: 'La torre más alta es tuya', counter: 'summits', need: 1, wins: null },
};
const ORDER = Object.keys(LOCKS) as CharacterId[];
/** Estas dos hazañas son un final en sí mismas: su premio no espera turno. */
const GRAND: ReadonlySet<Counter> = new Set<Counter>(['summits', 'chronicles']);
export const SECRET_CODE = 'viper';

const KEY = 'equilibriofight-progreso';
const EMPTY: Record_ = { wins: 0, clean: 0, fatalities: 0, chronicles: 0, towers: 0, summits: 0, throws: 0, combo: 0, unlocked: [], fresh: [], version: 1, renewed: false };
const isId = (value: unknown): value is CharacterId => ROSTER.some((c) => c.id === value);
const number = (value: unknown): number => (typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0);
const ids = (value: unknown): CharacterId[] => (Array.isArray(value) ? [...new Set(value.filter(isId))] : []);

/** Limpia lo que venga del navegador o de un archivo. */
export function parseRecord(value: unknown): Record_ {
  if (typeof value !== 'object' || value === null) return EMPTY;
  const raw = value as Record<string, unknown>;
  return {
    wins: number(raw.wins), clean: number(raw.clean), fatalities: number(raw.fatalities), chronicles: number(raw.chronicles), towers: number(raw.towers), summits: number(raw.summits), throws: number(raw.throws), combo: number(raw.combo),
    unlocked: ids(raw.unlocked), fresh: ids(raw.fresh), version: raw.version === 2 ? 2 : 1, renewed: raw.renewed === true,
  };
}

let current = parseRecord(openVault(KEY, (value) => { current = parseRecord(value); notify(); }));
const listeners = new Set<() => void>();
function notify(): void { listeners.forEach((listener) => listener()); }
const subscribe = (listener: () => void): (() => void) => { listeners.add(listener); return () => listeners.delete(listener); };
export const getRecord = (): Record_ => current;
export const useRecord = (): Record_ => useSyncExternalStore(subscribe, getRecord);

export const isUnlocked = (id: CharacterId, record: Record_ = current): boolean => !LOCKS[id] || record.unlocked.includes(id);
/** Ya cumplió lo que se pedía. */
const earned = (id: CharacterId, record: Record_): boolean => { const lock = LOCKS[id]!; return record[lock.counter] >= lock.need || (lock.wins !== null && record.wins >= lock.wins); };
/** Con qué se lo ganó: con lo que se pedía o a fuerza de victorias. */
export const featOf = (id: CharacterId, record: Record_ = current): string => { const lock = LOCKS[id]; return !lock ? '' : record[lock.counter] >= lock.need ? lock.feat : `${lock.wins} peleas ganadas`; };
/** Avance hacia un candado, contado en lo mismo que pide su letrero: si se abrió a fuerza de victorias, sale lleno. */
export function lockProgress(id: CharacterId, record: Record_ = current): { readonly have: number; readonly need: number } {
  const lock = LOCKS[id];
  return lock ? { have: earned(id, record) ? lock.need : Math.min(record[lock.counter], lock.need), need: lock.need } : { have: 1, need: 1 };
}

export interface Goal {
  readonly id: CharacterId;
  readonly text: string;
  readonly brief: string;
  readonly have: number;
  readonly need: number;
  /** Ya está logrado: se abre al terminar la próxima pelea. */
  readonly ready: boolean;
}
/** Lo que falta, en orden: el primero es la meta que se enseña. */
export const goalsOf = (record: Record_ = current): readonly Goal[] =>
  ORDER.filter((id) => !isUnlocked(id, record)).map((id) => ({ id, text: LOCKS[id]!.goal, brief: LOCKS[id]!.brief, ...lockProgress(id, record), ready: earned(id, record) })).sort((a, b) => Number(b.ready) - Number(a.ready));

function store(next: Record_): void {
  current = next;
  save(KEY, current);
  notify();
}
/**
 * Se logró algo. De una sola vez se abre un peleador, nunca varios: si la pelea dio para más, los otros se quedan formados y salen en las
 * siguientes, para que a cada quien le toque su presentación.
 */
function achieve(next: Record_): void {
  const waiting = ORDER.filter((id) => !next.unlocked.includes(id) && earned(id, next));
  const opened = waiting.find((id) => { const { counter, need } = LOCKS[id]!; return GRAND.has(counter) && next[counter] >= need; }) ?? waiting[0];
  store(opened ? { ...next, unlocked: [...next.unlocked, opened], fresh: [...next.fresh, opened] } : next);
}

export interface Feats {
  readonly won: boolean;
  readonly clean: boolean;
  readonly fatality: boolean;
  readonly throws?: number;
  readonly combo?: number;
  /** Con esta pelea se completó una torre. */
  readonly tower?: boolean;
  /** Y era la más alta, en Difícil o más. */
  readonly summit?: boolean;
}
/** Una pelea terminada (las de práctica no cuentan). Los agarres y los combos valen aunque se pierda. */
export function recordFight({ won, clean, fatality, throws = 0, combo = 0, tower = false, summit = false }: Feats): void {
  achieve({
    ...current, wins: current.wins + (won ? 1 : 0), clean: current.clean + (won && clean ? 1 : 0), fatalities: current.fatalities + (won && fatality ? 1 : 0),
    throws: current.throws + throws, combo: Math.max(current.combo, combo), towers: current.towers + (won && tower ? 1 : 0), summits: current.summits + (won && summit ? 1 : 0),
  });
}
export const recordChronicle = (): void => achieve({ ...current, chronicles: current.chronicles + 1 });
/** Abre a la fuerza: el código secreto, o alguien que ya jugaba con ese luchador en una partida vieja. */
export function unlock(list: readonly CharacterId[], announce = true): void {
  const opened = list.filter((id) => !isUnlocked(id));
  if (opened.length > 0) store({ ...current, unlocked: [...current.unlocked, ...opened], fresh: announce ? [...current.fresh, ...opened] : current.fresh });
}
export const unlockAll = (): void => unlock(ROSTER.map((c) => c.id), false);
export const welcome = (id: CharacterId): void => store({ ...current, fresh: current.fresh.filter((other) => other !== id) });

/** Pone al día una partida de la versión anterior: quien ya jugaba conserva abiertos a los que traía desde el principio. */
export function settle(veteran: boolean): void {
  if (current.version === 2) return;
  const played = veteran || current.wins > 0 || current.unlocked.length > 0;
  store({ ...current, version: 2, unlocked: [...new Set<CharacterId>([...(played ? (['panda', 'oso'] as const) : []), ...current.unlocked])] });
}

/** Como el primer día: otra vez los cuatro del principio y la cuenta en cero. Las partidas de la historia no se tocan. */
export const startOver = (): void => store({ ...EMPTY, version: 2, renewed: true });

/* ───────────── Cuándo presentarlos ───────────── */

let performing = 0;
/** Mientras esta pantalla esté puesta (una pelea, una escena de la historia) nadie se presenta encima. */
export function useNoInterruptions(): void {
  useEffect(() => {
    performing++;
    notify();
    return () => { performing--; notify(); };
  }, []);
}
export const usePerforming = (): boolean => useSyncExternalStore(subscribe, () => performing > 0);
