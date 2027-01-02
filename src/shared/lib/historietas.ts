import { decode } from './bytes';
import { Courier } from './encargos';
import { findPart } from './partes';

/**
 * Las viñetas de la historia. Cada crónica viaja en su propio archivo (public/arte/vinetas/<crónica>.js, en la tercera parte) y se trae cuando
 * empieza esa historia; `gente` lleva las caras de los personajes secundarios. Si no están, la historia se cuenta sin ellas.
 */
declare global {
  interface Window { __vinetas?: (pack: string, art: Readonly<Record<string, string>>) => void }
}
type Art = Readonly<Record<string, string>>;
const SINGLE = import.meta.env.MODE === 'single';
const files = SINGLE ? {} : import.meta.glob<string>('../../assets/vinetas/*/*.webp', { eager: true, query: '?url', import: 'default' });
const loose = new Map(Object.entries(files).map(([path, url]) => [path.replace('../../assets/vinetas/', '').replace('.webp', ''), url]));
const courier = new Courier<Art>();
if (typeof window !== 'undefined') window.__vinetas = courier.receive;

const packs = new Map<string, Promise<Art>>();
/** Crónicas que se conservan en memoria, además de la gente. */
const KEPT = 3;
function pack(name: string): Promise<Art> {
  const known = packs.get(name);
  if (known) { packs.delete(name); packs.set(name, known); return known; }
  const work = findPart(3).then((folder) => { if (!folder) throw new Error('Falta la tercera parte'); return courier.fetch(name, `${folder}vinetas/${name}.js`); });
  work.catch(() => packs.delete(name));
  packs.set(name, work);
  for (const old of packs.keys()) { if (packs.size <= KEPT + 1) break; if (old !== 'gente' && old !== name) packs.delete(old); }
  return work;
}
export const packOf = (panel: string): string => panel.split('/')[0]!;

const urls = new Map<string, string>();
/** Dirección de una viñeta (`gato/rincon`); null si no viene en esta copia. */
export async function panelUrl(panel: string): Promise<string | null> {
  if (!SINGLE) return loose.get(panel) ?? null;
  const known = urls.get(panel);
  if (known) return known;
  try {
    const data = (await pack(packOf(panel)))[panel.slice(packOf(panel).length + 1)];
    if (!data) return null;
    const url = URL.createObjectURL(new Blob([decode(data)], { type: 'image/webp' }));
    urls.set(panel, url);
    return url;
  } catch { return null; }
}
/** Adelanta las viñetas de una crónica. */
export const fetchPanels = (names: readonly string[]): void => { if (SINGLE) for (const name of names) void pack(name).catch(() => undefined); };

/** Espera a que el dibujo esté listo para mostrarse, sin quedarse colgado si tarda. */
export async function panelReady(url: string, limit = 5000): Promise<void> {
  if (typeof Image === 'undefined') return;
  const image = new Image();
  image.src = url;
  await Promise.race([image.decode().catch(() => undefined), new Promise<void>((resolve) => { window.setTimeout(resolve, limit); })]);
}
