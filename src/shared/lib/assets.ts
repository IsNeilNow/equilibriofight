import type { PoseId } from '../../features/animation/laminas';
import type { CharacterId, CinemaPanel, DamageTierId } from '../../features/characters/types';
import { decode, free } from './bytes';

declare global {
  /** Las mismas imágenes de src/assets, juntas en public/arte/imagenes.js. Solo las usa JUGAR.html. */
  interface Window { __imagenes?: Readonly<Record<string, string>> }
}
const SINGLE = import.meta.env.MODE === 'single';
const files = SINGLE ? {} : import.meta.glob<string>('../../assets/**/*.webp', { eager: true, query: '?url', import: 'default' });
const urls = new Map(Object.entries(files).map(([path, url]) => [path.replace('../../assets/', '').replace('.webp', ''), url]));
/** En JUGAR.html las imágenes vienen como texto en un solo paquete; aquí quedan ya como archivo, y dónde empieza y termina cada una. */
let album: Blob | null = null;
const pages = new Map<string, readonly [start: number, end: number]>();
/** Cada una se saca la primera vez que alguien la pide, y ahí queda. */
const find = (key: string): string | undefined => {
  const known = urls.get(key);
  if (known !== undefined || !SINGLE) return known;
  const page = pages.get(key);
  const text = window.__imagenes?.[key];
  const file = page && album ? album.slice(...page, 'image/webp') : text !== undefined ? new Blob([decode(text)], { type: 'image/webp' }) : null;
  if (!file) return undefined;
  const url = URL.createObjectURL(file);
  urls.set(key, url);
  return url;
};
/** Lo que se descodifica de un jalón antes de dejar respirar a la página. */
const SLICE_MS = 12;
/** En la carga: pasa el paquete de texto a archivo. Suelta un centenar de megas y después abrir una imagen no cuesta nada. */
export async function unwrap(breathe: () => Promise<void>, report: (part: number) => void): Promise<void> {
  const pack = window.__imagenes;
  if (!pack) return;
  const names = Object.keys(pack);
  const parts: Blob[] = [];
  let batch: Uint8Array<ArrayBuffer>[] = [];
  const bind = (): void => { parts.push(new Blob(batch)); free(...batch); batch = []; };
  let at = 0;
  let until = performance.now() + SLICE_MS;
  for (const [i, name] of names.entries()) {
    const bytes = decode(pack[name]!);
    batch.push(bytes);
    pages.set(name, [at, (at += bytes.length)]);
    if (performance.now() < until) continue;
    bind();
    report((i + 1) / names.length);
    await breathe();
    until = performance.now() + SLICE_MS;
  }
  bind();
  album = new Blob(parts);
  window.__imagenes = {};
  document.querySelector('script[src$="imagenes.js"]')?.remove();
}

const need = (key: string, what: string): string => {
  const url = find(key);
  if (!url) throw new Error(`Falta ${what} ${key}`);
  return url;
};
/** Lámina grande de una postura, para menús, historia y presentación. */
export const poseUrl = (id: CharacterId, pose: PoseId): string => need(`${id}/laminas/${pose}`, 'la lámina');
export const gibUrl = (id: CharacterId | 'visceras', name: string): string => need(`${id}/pedazos/${name}`, 'el pedazo');
/** Onomatopeya rotulada: dos dibujos lado a lado. */
export function wordUrl(name: string): string {
  const url = find(`onoma/${name}`);
  if (!url) throw new Error(`Falta la onomatopeya ${name}`);
  return url;
}
/** El delantal bordado de la entrada de Neil. */
export const apronUrl = (): string | undefined => find('rana/delantal');
/** Figura a contraluz, y la misma postura a todo color. */
export const silhouetteUrl = (id: CharacterId, lit = false): string => need(`siluetas/${id}${lit ? '-color' : ''}`, 'la silueta');
/** Piezas de la portada: cielo y emblema. */
export const coverUrl = (name: string): string => need(`portada/${name}`, 'el plano de la portada');
/** Lo que llena la pantalla en los súper: manchas de sangre, luna, nubes y el círculo de brocha. */
export const cineUrl = (name: string): string => need(`cine/${name}`, 'el dibujo de cine');
/** La sangre fuera del cuerpo: en el aire, en el piso y en la lente. */
export const bloodUrl = (name: string): string => need(`sangre/${name}`, 'la sangre');
export const uiUrl = (name: string): string | undefined => find(`interfaz/${name}`);
/** Trazos del pincel ancho: brochazos, bloque de tinta y sello de cinabrio. */
export const brushUrl = (name: string): string => need(`pincel/${name}`, 'el trazo');
export const hasBackdrop = (name: string): boolean => find(`escenarios/${name}`) !== undefined;
export function backdropUrl(name: string): string {
  const url = find(`escenarios/${name}`);
  if (!url) throw new Error(`Falta el escenario ${name}`);
  return url;
}
/** Escenario completo y quieto como fondo CSS: todas sus capas juntas en una sola imagen. */
export const backdropLayers = (name: string): readonly string[] => [`url("${backdropUrl(`${name}-vista`)}")`];
export const portraitUrl = (id: CharacterId, tier: DamageTierId): string | undefined => find(`${id}/retrato-${tier}`);
export const selectIconUrl = (id: CharacterId): string | undefined => find(`${id}/icono`);
export const moveIconUrl = (id: CharacterId, clip: string): string | undefined => find(`${id}/iconos/${clip}`);

/** Lámina del mundo que escribió ese campeón al ganar el torneo. */
export const worldUrl = (id: CharacterId): string => need(`mundos/${id}`, 'el mundo');
/** El momento que marcó a cada quien (`origen`) y el que se lo quitó de encima (`verdad`). */
export const plateUrl = (id: CharacterId, moment: 'origen' | 'verdad'): string => need(`laminas/${id}-${moment}`, 'la lámina');

export const artUrl = poseUrl;
/** De qué color es cada punto de una imagen y la luz de lo oscuro: con eso se repinta sin tener otra copia. */
export const toneMaps = (key: string): { readonly image: string; readonly tones: string | undefined; readonly light: string | undefined } => ({ image: need(key, 'la imagen'), tones: find(`${key}~t`), light: find(`${key}~l`) });
/** Primer plano para las escenas de los súper. */
export const closeUpUrl = (id: CharacterId, name: CinemaPanel): string => need(`${id}/primeros/${name}`, 'el primer plano');

/** El mismo primer plano en tinta y trama; sin él, la viñeta usa el de color. */
export const inkCloseUpUrl = (id: CharacterId, name: CinemaPanel): string => find(`${id}/primeros/${name}-tinta`) ?? closeUpUrl(id, name);

export const effectUrl = (name: string): string => need(`efectos/${name}`, 'el objeto');
/** Objeto pintado que se muestra en grande durante la historia. */
export function propUrl(name: string): string {
  const url = find(`objetos/${name}`);
  if (!url) throw new Error(`Falta el objeto ${name}`);
  return url;
}
