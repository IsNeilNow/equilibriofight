import { decode } from './bytes';
import { BINARY, downloadIndexed } from './descarga';
import { Courier } from './encargos';
import { soundFolder } from './partes';

declare global {
  interface Window { __son?: (pack: string, sounds: Readonly<Record<string, string>>) => void }
}

/**
 * Música y voces viajan en public/sonido/<paquete>.js, igual que los dibujos: un script se puede
 * leer también al abrir el juego con doble clic, sin servidor, y solo se trae lo que hace falta.
 */
const BASE = import.meta.env.MODE === 'single' ? './public/sonido/' : `${import.meta.env.BASE_URL}sonido/`;

/** Cada sonido, como texto base64 o, en la web, ya en bytes. */
export type SoundPack = Readonly<Record<string, string | Uint8Array<ArrayBuffer>>>;
const packs = new Map<string, Promise<SoundPack | null>>();
const courier = new Courier<SoundPack>();
if (typeof window !== 'undefined') window.__son = courier.receive;

async function fetchBinary(url: string): Promise<SoundPack> {
  const [sizes, data] = await downloadIndexed<Readonly<Record<string, number>>>(url);
  let at = 0;
  return Object.fromEntries(Object.entries(sizes).map(([key, size]) => [key, data.subarray(at, (at += size))]));
}

/** null = ese paquete no existe o no se pudo leer; el juego sigue sin ese sonido. */
export function soundPack(name: string): Promise<SoundPack | null> {
  const known = packs.get(name);
  if (known) return known;
  const pack = soundFolder(name).then((folder) => (BINARY ? fetchBinary(`${BASE}${name}.bin`) : courier.fetch(name, `${folder ?? BASE}${name}.js`))).catch(() => { console.warn(`No encuentro ${name}.js`); return null; });
  packs.set(name, pack);
  return pack;
}
/** Suelta un paquete grande que ya no se va a usar (voces de una crónica, por ejemplo). */
export const dropPack = (name: string): void => { packs.delete(name); };

/** Siempre una copia propia: el navegador se queda con ella al descodificar. */
export const toBytes = (sound: string | Uint8Array<ArrayBuffer>): ArrayBuffer => (typeof sound === 'string' ? decode(sound) : sound.slice()).buffer;
