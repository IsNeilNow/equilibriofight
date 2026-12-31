import { ROSTER } from '../characters';
import type { CharacterId } from '../characters/types';
import { voiceKey } from '../story/voces';
import raw from '../story/guiones/dichos/encuentros.txt?raw';

/** Lo que se dicen dos que se topan: dos o tres frases, mientras carga la pelea. */
export interface Quip { readonly by: CharacterId; readonly text: string; readonly key: string }
export type Exchange = readonly Quip[];

const isId = (value: string | undefined): value is CharacterId => ROSTER.some((c) => c.id === value);
export const pairKey = (a: CharacterId, b: CharacterId): string => [a, b].sort().join('+');

/**
 * `== gato perro` abre una pareja; una línea vacía o `--` separa un intercambio del siguiente. `== oso oso` es para cuando se topa consigo mismo:
 * ahí `oso` es el de la izquierda y `otro`, el de la derecha.
 */
export function readEncounters(text: string): ReadonlyMap<string, readonly Exchange[]> {
  const book = new Map<string, Quip[][]>();
  let pages: Quip[][] | null = null;
  let twin: CharacterId | null = null;
  text.split(/\r?\n/).forEach((full, i) => {
    const line = full.trim();
    const fail = (why: string): never => { throw new Error(`encuentros.txt, línea ${i + 1}: ${why}`); };
    if (line.startsWith('#')) return;
    if (line.startsWith('==')) {
      const [a, b] = line.slice(2).trim().split(/\s+/);
      if (!isId(a) || !isId(b)) return fail(`pareja desconocida «${line}»`);
      twin = a === b ? a : null;
      pages = [];
      book.set(pairKey(a, b), pages);
      return;
    }
    if (line === '' || line === '--') { if (pages && pages.at(-1)?.length) pages.push([]); return; }
    const [, who = '', said = ''] = /^(\w+):\s*(.+)$/.exec(line) ?? fail(`no entiendo «${line}»`);
    const by = who === 'otro' ? twin : who;
    if (!pages || !isId(by ?? undefined)) return fail(`¿quién habla en «${line}»?`);
    if (pages.length === 0) pages.push([]);
    pages.at(-1)!.push({ by: who === 'otro' ? (`otro` as CharacterId) : (by as CharacterId), text: said, key: voiceKey(by as CharacterId, said) });
  });
  return new Map([...book].map(([key, list]) => [key, list.filter((page) => page.length > 0)]));
}
let book: ReadonlyMap<string, readonly Exchange[]> | null = null;
export const encounters = (): ReadonlyMap<string, readonly Exchange[]> => (book ??= readEncounters(raw));

const heard = new Map<string, number>();
/** Un intercambio de esa pareja, distinto del anterior. */
export function meet(a: CharacterId, b: CharacterId): Exchange {
  const key = pairKey(a, b);
  const list = encounters().get(key) ?? [];
  if (list.length === 0) return [];
  const last = heard.get(key);
  const next = last === undefined ? Math.floor(Math.random() * list.length) : (last + 1) % list.length;
  heard.set(key, next);
  return list[next]!;
}
/** De qué lado está quien habla. */
export const sideOf = (quip: Quip, [left]: readonly [CharacterId, CharacterId]): 0 | 1 => ((quip.by as string) === 'otro' ? 1 : quip.by === left ? 0 : 1);
