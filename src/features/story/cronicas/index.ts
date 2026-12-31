import { getCharacter, ROSTER } from '../../characters';
import type { CharacterId } from '../../characters/types';
import { readScript, readTowers } from './lector';
import type { Chronicle, ChronicleId, Film, Rank, TowerSize, TowerTale } from './tipos';

const named = (files: Record<string, string>, folder: string): Map<string, string> => new Map(Object.entries(files).map(([path, text]) => [path.replace(folder, '').replace('.txt', ''), text]));
const texts = named(import.meta.glob<string>('../guiones/*.txt', { eager: true, query: '?raw', import: 'default' }), '../guiones/');
const towers = named(import.meta.glob<string>('../guiones/torres/*.txt', { eager: true, query: '?raw', import: 'default' }), '../guiones/torres/');
const cache = new Map<ChronicleId, Chronicle>();
const tales = new Map<CharacterId, readonly TowerTale[]>();

export const CHRONICLES: readonly ChronicleId[] = [...ROSTER.map((c) => c.id), 'alianza', 'marea'];
/** Las que no son de un solo luchador. */
export type Campaign = 'alianza' | 'marea';
export const isCampaign = (id: ChronicleId): id is Campaign => id === 'alianza' || id === 'marea';

export function getChronicle(id: ChronicleId): Chronicle {
  const known = cache.get(id);
  if (known) return known;
  const text = texts.get(id);
  if (text === undefined) throw new Error(`Falta el guion ${id}.txt`);
  const chronicle = readScript(id, text);
  cache.set(id, chronicle);
  return chronicle;
}

let opening: Film | null = null;
/** La película que abre el modo historia: qué es el Pergamino, qué se gana y quiénes vienen. */
export const prologue = (): Film => (opening ??= readScript('marea', texts.get('prologo') ?? '').endings[0]!);

/** Los tres finales, del que se queda soñando al que cierra la herida. */
export const RANKS: readonly Rank[] = [0, 1, 2];
export const RANK_NAMES = ['El deseo', 'El regreso', 'La verdad'] as const;
/** Con qué dificultad se llega a cada uno. */
export const RANK_NEEDS = ['Fácil o Normal', 'Difícil', 'Experto o Leyenda'] as const;
export const ranksOf = (id: ChronicleId): readonly Rank[] => (isCampaign(id) ? [0] : RANKS);
export const endingOf = (id: ChronicleId, rank: Rank): Film => { const { endings } = getChronicle(id); return endings[rank] ?? endings[0]!; };

export function towerTale(id: CharacterId, size: TowerSize): TowerTale {
  let known = tales.get(id);
  if (!known) {
    known = readTowers(id, towers.get(id) ?? '');
    tales.set(id, known);
  }
  return known.find((tale) => tale.size === size) ?? (() => { throw new Error(`Falta la torre de ${size} de ${id}`); })();
}

const pits = new Map<CharacterId, TowerTale>();
/** La bajada al Infierno: la misma para todos, con quien baja puesto en escena. */
export function infernoTale(hero: CharacterId): TowerTale {
  let tale = pits.get(hero);
  if (!tale) {
    tale = readTowers(hero, (towers.get('infierno') ?? '').replaceAll('HEROE', hero))[0];
    if (!tale) throw new Error('Falta el guion del Infierno');
    pits.set(hero, tale);
  }
  return tale;
}

/** Cómo se llama el mundo que escribe ese campeón al ganar el torneo. */
export function worldOf(id: CharacterId): string {
  const step = endingOf(id, 1).steps.find((s) => s.do === 'mundo');
  return step?.do === 'mundo' ? step.text : '';
}
/** Quién da la cara en los menús. */
export const faceOf = (id: ChronicleId): CharacterId => (id === 'marea' ? 'gato' : id === 'alianza' ? 'cuervo' : id);
export const chronicleName = (id: ChronicleId): string => (id === 'marea' ? 'La Marea Negra' : id === 'alianza' ? 'Los que rompen, los que guardan' : getCharacter(id).name);
/** Con quiénes se pelea en una crónica. */
export const heroesOf = (id: ChronicleId): readonly CharacterId[] => [...new Set(getChronicle(id).chapters.map(({ fight }) => fight.hero))];
