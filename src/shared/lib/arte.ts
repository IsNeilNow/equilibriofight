import { drawingGroups, packSizes, type SheetKind } from '../../features/animation/dibujos';
import type { CharacterId } from '../../features/characters/types';
import { decode, free, HAS_FAST_DECODE } from './bytes';
import { BINARY, download } from './descarga';
import { Courier } from './encargos';
import { artFolder, dyeFolder } from './partes';

declare global {
  interface Window { __arte?: (file: string, data: string) => void }
}

/**
 * Los dibujos de cada luchador viajan en public/arte/<id>-1.js, -2.js y -3.js: lo que usa siempre, sus golpes, y sus escenas
 * con los huesos. Lo que hace falta para verlo en otro color va aparte, en <id>-tintes.js. Son scripts y no imágenes porque
 * así también se leen al abrir el juego con doble clic, sin servidor. Solo se trae el tomo que hace falta.
 */

/** Aviso de que la carpeta de dibujos no está donde debería. */
export const MISSING_ART = 'equilibrio:faltan-dibujos';
/** Tomo de lo que se ve siempre, de los golpes y de las escenas. */
export const VOLUMES = 3;
type Volume = 0 | 1 | 2 | 'tintes';
const IN_BOOK: readonly SheetKind[] = ['cuadros', 'zonas', 'volumen', 'bajo'];
const BONES: readonly SheetKind[] = ['huesos', 'rotos'];
const DYES: readonly SheetKind[] = ['tonos', 'luz'];

type Place = readonly [start: number, end: number];
type Index = ReadonlyMap<string, Place>;
const slot = (kind: SheetKind, index: number): string => `${kind}${index}`;

/** Dónde empieza y termina cada imagen dentro de un tomo; mismo orden que scripts/arte/empaca.py. */
function indexOf(id: CharacterId, volume: Volume): Index {
  const sizes = packSizes(id);
  const groups = drawingGroups(id);
  const places = new Map<string, Place>();
  let at = 0;
  const add = (kind: SheetKind, take: (index: number) => boolean): void => {
    sizes[kind]?.forEach((size, index) => { if (take(index)) places.set(slot(kind, index), [at, (at += size)]); });
  };
  if (volume === 'tintes') { for (const kind of DYES) add(kind, () => true); return places; }
  for (const kind of IN_BOOK) add(kind, (index) => groups[index] === volume);
  if (volume === 2) for (const kind of BONES) add(kind, () => true);
  return places;
}

const courier = new Courier<string>(2);
if (typeof window !== 'undefined') window.__arte = courier.receive;

/** Trozos que se descodifican de una vez; múltiplo de cuatro letras. */
const CHUNK = 6 * 1024 * 1024;
/** De texto a bytes sin congelar la pantalla: con la función del navegador, o a trozos y fuera del hilo principal. */
export async function unpack(data: string): Promise<Uint8Array<ArrayBuffer>> {
  const padding = data.endsWith('==') ? 2 : data.endsWith('=') ? 1 : 0;
  const whole = new Uint8Array((data.length / 4) * 3 - padding);
  let end = 0;
  for (let at = 0; at < data.length; at += CHUNK) {
    const piece = data.slice(at, at + CHUNK);
    const bytes = HAS_FAST_DECODE ? decode(piece) : new Uint8Array(await (await fetch(`data:application/octet-stream;base64,${piece}`)).arrayBuffer());
    whole.set(bytes, end);
    end += bytes.length;
    free(bytes);
    await new Promise((resolve) => { setTimeout(resolve, 0); });
  }
  return whole;
}

type Book = { readonly whole: Uint8Array<ArrayBuffer>; readonly index: Index };
const books = new Map<string, Promise<Book>>();
/** Los que vienen en camino: no se sueltan aunque haya muchos, para no traerlos dos veces. */
const coming = new Set<string>();
/** Tomos que se conservan por si vuelven a pedirse. */
const KEPT = 9;

function fetchBook(id: CharacterId, volume: Volume): Promise<Book> {
  const name = `${id}-${volume === 'tintes' ? volume : volume + 1}`;
  const cached = books.get(name);
  if (cached) { books.delete(name); books.set(name, cached); return cached; }
  const book = (volume === 'tintes' ? dyeFolder() : artFolder(id))
    .then(async (folder) => (BINARY ? new Uint8Array(await download(`${folder}${name}.bin`)) : unpack(await courier.fetch(name, `${folder}${name}.js`))))
    .then((whole) => ({ whole, index: indexOf(id, volume) }));
  coming.add(name);
  book.then(() => { coming.delete(name); }, () => { coming.delete(name); books.delete(name); window.dispatchEvent(new Event(MISSING_ART)); });
  books.set(name, book);
  if (books.size > KEPT) { const oldest = [...books.keys()].find((key) => !coming.has(key)); if (oldest) books.delete(oldest); }
  return book;
}

/** Imágenes de un luchador. Pide solo el tomo donde está cada una y lo conserva mientras alguien lo use. */
export class ArtBook {
  private readonly open = new Map<Volume, Promise<Book>>();
  constructor(readonly id: CharacterId) {}
  private volume(volume: Volume): Promise<Book> {
    let found = this.open.get(volume);
    if (!found) { found = fetchBook(this.id, volume); found.catch(() => this.open.delete(volume)); this.open.set(volume, found); }
    return found;
  }
  /** Trae todos sus tomos sin descodificar nada: así ni el primer golpe ni el remate esperan a que lleguen. */
  study(): Promise<void> { return Promise.all([this.volume(1), this.volume(2)]).then(() => undefined, () => undefined); }
  /** Una imagen; vacía si ese dibujo no la tiene. */
  async image(kind: SheetKind, index: number): Promise<Blob> {
    const volume: Volume = DYES.includes(kind) ? 'tintes' : BONES.includes(kind) ? 2 : (drawingGroups(this.id)[index] ?? 0);
    const { whole, index: places } = await this.volume(volume);
    const place = places.get(slot(kind, index));
    return place && place[1] > place[0] ? new Blob([whole.subarray(place[0], place[1])], { type: 'image/webp' }) : new Blob();
  }
}

/** Adelanta la descarga de lo que un luchador usa siempre (y, si se dice, de sus golpes o sus otros colores). */
export function fetchArt(id: CharacterId, volumes: readonly Volume[] = [0]): Promise<unknown> { return Promise.all(volumes.map((volume) => fetchBook(id, volume))); }
