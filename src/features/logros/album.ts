import { useSyncExternalStore } from 'react';
import { openVault, save } from '../../shared/lib/guardado';
import { ROSTER } from '../characters';
import type { CharacterId } from '../characters/types';
import type { FightConfig, FightResult } from '../fight/FightSession';
import type { ChronicleId, Rank, TowerSize } from '../story/cronicas/tipos';

/** Lo que se ha visto y logrado en todo el juego, sin importar en qué partida: es lo que enseña la vitrina. */
export interface Album {
  /** Finales vistos: «gato-0», «gato-1», «gato-2»… */
  readonly endings: readonly string[];
  readonly origins: readonly CharacterId[];
  /** Torres completas: «gato-5», «gato-9», «gato-11». */
  readonly towers: readonly string[];
  /** Con quién se ha salido del Infierno, y hasta qué círculo se ha bajado. */
  readonly inferno: readonly CharacterId[];
  readonly depth: number;
  /** Cosas que pasaron una vez: «sin-rasguño», «anfibio»… */
  readonly marks: readonly string[];
  readonly losses: number;
  /** Peleas ganadas seguidas. */
  readonly streak: number;
  /** Temas leídos en la sección de la Fundación. */
  readonly topics: readonly string[];
  /** Logros conseguidos, con su fecha. */
  readonly feats: Readonly<Record<string, number>>;
  /** Logros recién conseguidos: falta avisar. */
  readonly fresh: readonly string[];
}

const KEY = 'equilibriofight-album';
const EMPTY: Album = { endings: [], origins: [], towers: [], inferno: [], depth: 0, marks: [], losses: 0, streak: 0, topics: [], feats: {}, fresh: [] };
const isId = (value: unknown): value is CharacterId => ROSTER.some((c) => c.id === value);
const words = (value: unknown): string[] => (Array.isArray(value) ? [...new Set(value.filter((v): v is string => typeof v === 'string' && v.length < 40))] : []);
const count = (value: unknown): number => (typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0);
const ENDING = /^[a-z]+-[012]$/;
const TOWER = /^[a-z]+-(5|9|11)$/;

/** Limpia lo que venga del navegador. */
export function parseAlbum(value: unknown): Album {
  if (typeof value !== 'object' || value === null) return EMPTY;
  const raw = value as Record<string, unknown>;
  const feats = typeof raw.feats === 'object' && raw.feats !== null ? Object.fromEntries(Object.entries(raw.feats).filter(([, at]) => typeof at === 'number')) as Record<string, number> : {};
  return {
    endings: words(raw.endings).filter((e) => ENDING.test(e)), origins: words(raw.origins).filter(isId), towers: words(raw.towers).filter((t) => TOWER.test(t)), inferno: words(raw.inferno).filter(isId),
    depth: Math.min(11, count(raw.depth)), marks: words(raw.marks), losses: count(raw.losses), streak: count(raw.streak), topics: words(raw.topics), feats, fresh: words(raw.fresh),
  };
}

const listeners = new Set<() => void>();
const notify = (): void => listeners.forEach((listener) => listener());
let current = parseAlbum(openVault(KEY, (value) => { current = parseAlbum(value); notify(); }));
export const getAlbum = (): Album => current;
export const useAlbum = (): Album => useSyncExternalStore((listener) => { listeners.add(listener); return () => listeners.delete(listener); }, getAlbum);
function put(patch: Partial<Album>): void {
  current = { ...current, ...patch };
  save(KEY, current);
  notify();
}
const adding = <T extends string>(list: readonly T[], item: T): readonly T[] => (list.includes(item) ? list : [...list, item]);

/* ───────────── Lo visto ───────────── */

export const endingKey = (id: ChronicleId, rank: Rank): string => `${id}-${rank}`;
export const hasEnding = (id: ChronicleId, rank: Rank, album: Album = current): boolean => album.endings.includes(endingKey(id, rank));
export const towerKey = (id: CharacterId, size: TowerSize): string => `${id}-${size}`;
export const hasTower = (id: CharacterId, size: TowerSize, album: Album = current): boolean => album.towers.includes(towerKey(id, size));
export function seeEnding(id: ChronicleId, rank: Rank): void { if (!hasEnding(id, rank)) put({ endings: [...current.endings, endingKey(id, rank)] }); }
export function seeOrigin(id: CharacterId): void { if (!current.origins.includes(id)) put({ origins: [...current.origins, id] }); }
export function clearTower(id: CharacterId, size: TowerSize): void { if (!hasTower(id, size)) put({ towers: [...current.towers, towerKey(id, size)] }); }
/** Círculos del Infierno superados en esta bajada. */
export function descend(circles: number): void { if (circles > current.depth) put({ depth: circles }); }
export function leaveInferno(id: CharacterId): void { put({ inferno: adding(current.inferno, id), depth: 11 }); }
/** Cuántos finales de peleador se han visto, de 33. */
export const seenEndings = (album: Album = current): number => album.endings.filter((key) => isId(key.split('-')[0])).length;
export const ALL_ENDINGS = ROSTER.length * 3;
/** El Infierno se abre cuando ya no queda un final por ver. */
export const isInfernoOpen = (album: Album = current): boolean => seenEndings(album) >= ALL_ENDINGS;

/* ───────────── Lo que pasa jugando ───────────── */

export function mark(name: string): void { if (!current.marks.includes(name)) put({ marks: [...current.marks, name] }); }
export function visitTopic(id: string, total: number): void {
  const topics = adding(current.topics, id);
  if (topics !== current.topics) put({ topics, marks: topics.length >= total ? adding(current.marks, 'fundacion') : current.marks });
}

/** Quiénes se conocen desde antes: ganarle a uno con el otro tiene su gracia. */
const PAIRS: Readonly<Record<string, string>> = { 'ajolote>rana': 'anfibio', 'perro>panda': 'cuarta-puerta', 'oso>panda': 'primo', 'panda>oso': 'primo', 'cuervo>pulpo': 'cinco-nombres', 'caballo>panda': 'nueve-ocho', 'mono>pulpo': 'tercer-golpe', 'tigre>cuervo': 'humo', 'gato>pulpo': 'un-paso' };

/** Anota lo curioso de una pelea terminada. `mine` = ganó quien está jugando. */
export function noteFight(config: FightConfig, result: FightResult, mine: boolean, now: Date = new Date()): void {
  const marks = new Set(current.marks);
  if (mine) {
    const side = config.online?.net.side ?? 0;
    const other = side === 0 ? 1 : 0;
    const [hero, rival] = [config.players[side], config.players[other]];
    if (config.opponent === 'cpu' || config.online) {
      if (result.life >= 0.999 && result.roundsLost === 0) marks.add('sin-rasguno');
      else if (result.life >= 0.975) marks.add('casi-perfecto');
      if (result.life <= 0.05) marks.add('ultimo-aliento');
      if (config.difficulty === 'leyenda' && !config.online) marks.add('leyenda');
      const pair = PAIRS[`${hero}>${rival}`];
      if (pair && !config.looks?.[other].ink) marks.add(pair);
      if (hero === rival) marks.add('espejo');
    }
    if (config.online) marks.add('en-linea');
    if (result.lost.length >= 3) marks.add('en-pedazos');
    if (now.getHours() >= 2 && now.getHours() < 5) marks.add('madrugada');
  }
  put({ marks: [...marks], streak: mine ? current.streak + 1 : 0, losses: current.losses + (mine ? 0 : 1) });
  if (current.streak >= 10) mark('racha');
}

/* ───────────── Logros ───────────── */

export function award(ids: readonly string[], now = Date.now()): void {
  const fresh = ids.filter((id) => !(id in current.feats));
  if (fresh.length > 0) put({ feats: { ...current.feats, ...Object.fromEntries(fresh.map((id) => [id, now])) }, fresh: [...current.fresh, ...fresh] });
}
export const greeted = (id: string): void => put({ fresh: current.fresh.filter((other) => other !== id) });
export const greetAll = (): void => put({ fresh: [] });
/** Pone al día a quien ya había visto finales antes de que hubiera tres. */
export function adoptEndings(ids: readonly ChronicleId[]): void {
  const old = ids.map((id) => endingKey(id, id === 'alianza' || id === 'marea' ? 0 : 1)).filter((key) => !current.endings.includes(key));
  if (old.length > 0) put({ endings: [...current.endings, ...old] });
}
