import { closeUpUrl, coverUrl, silhouetteUrl, uiUrl, unwrap } from '../../shared/lib/assets';
import { listen } from '../../shared/lib/cadencia';
import { fetchArt } from '../../shared/lib/arte';
import { isSoftware, measured } from '../../shared/lib/equipo';
import { audio } from '../audio/audioEngine';
import { ROSTER } from '../characters';
import type { CharacterId } from '../characters/types';
import { PAINTS } from '../rendering/effects';
import { FightRenderer } from '../rendering/FightRenderer';
import { breathe, sizeUp } from '../rendering/lienzos';
import { PreviewRenderer } from '../rendering/PreviewRenderer';

/** Avance de 0 a 1 y qué se está haciendo. */
export type Report = (part: number, what: string) => void;
/** Con quiénes se hace el ensayo general: los que salen primero en la selección. */
const CAST: readonly [CharacterId, CharacterId] = ['gato', 'oso'];
const FONTS = ['400 40px "Pincel"', '400 40px "Pincel Seco"', '500 20px "Barlow Condensed"', '700 20px "Barlow Condensed"'];
/** Lienzos de sobra para las pantallas que enseñan a dos luchadores a la vez. */
const SPARE = 2;

/** Un rincón invisible, del tamaño de una estampilla, donde ensayar. */
function backstage(): HTMLDivElement {
  const box = document.createElement('div');
  box.setAttribute('aria-hidden', 'true');
  Object.assign(box.style, { position: 'fixed', left: '0', top: '0', width: '320px', height: '180px', opacity: '0', pointerEvents: 'none', zIndex: '-1', overflow: 'hidden' });
  document.body.append(box);
  return box;
}
/** Trae y descodifica imágenes de la página, para que ninguna aparezca a medias. */
async function pictures(urls: readonly (string | undefined)[], report: (part: number) => void): Promise<void> {
  const wanted = urls.filter((url) => url !== undefined);
  let done = 0;
  await Promise.all(wanted.map(async (url) => {
    const image = new Image();
    image.src = url;
    await image.decode().catch(() => undefined);
    report(++done / wanted.length);
  }));
}

interface Task { readonly what: string; readonly weight: number; readonly run: (report: (part: number) => void) => Promise<unknown> }
const TASKS: readonly Task[] = [
  { what: 'Sacando las láminas', weight: 6, run: (report) => unwrap(breathe, report) },
  { what: 'Afilando los pinceles', weight: 4, run: () => Promise.all(FONTS.map((font) => document.fonts.load(font, 'Aa강').catch(() => []))) },
  { what: 'Abriendo la portada', weight: 10, run: (report) => pictures([coverUrl('cielo'), coverUrl('emblema'), uiUrl('logo'), ...ROSTER.flatMap(({ id }) => [silhouetteUrl(id), silhouetteUrl(id, true)]), ...ROSTER.slice(0, 11).map(({ id }) => closeUpUrl(id, 'mirada'))], report) },
  { what: 'Buscando la tarjeta gráfica', weight: 6, run: () => sizeUp() },
  { what: 'Mezclando la tinta', weight: 12, run: async (report) => { for (const [i, paint] of PAINTS.entries()) { paint(); report((i + 1) / PAINTS.length); await breathe(); } } },
  { what: 'Afinando voces y golpes', weight: 12, run: (report) => audio.prepare(report) },
  { what: 'Ensayando todas las técnicas', weight: 48, run: rehearsal },
  { what: 'Despertando a los luchadores', weight: 8, run: () => fetchArt(CAST[0]).catch(() => undefined) },
];

/** Pasa por todos los efectos, escenas y remates una vez, sin luchadores ni sonido: la tarjeta gráfica traduce aquí todo lo que va a pintar. */
async function rehearsal(report: (part: number) => void): Promise<void> {
  const box = backstage();
  const extras: PreviewRenderer[] = [];
  let show: FightRenderer | null = null;
  try {
    show = new FightRenderer({ container: box, players: CAST, stage: 'muelle', dry: true, onProgress: (part) => report(part * 0.9) });
    await show.ready;
    for (let i = 0; i < SPARE; i++) {
      const extra = new PreviewRenderer(box);
      extras.push(extra);
      await extra.learn(CAST[0]);
      report(0.9 + (0.1 * (i + 1)) / SPARE);
    }
  } catch { /* Sin WebGL lo dirá la primera escena. */ } finally {
    // El lienzo que ya sabe pintarlo todo queda al frente de la fila.
    extras.forEach((extra) => extra.dispose());
    show?.dispose();
    box.remove();
  }
}

/** Deja el juego listo para no detenerse: se llama una vez, con la pantalla de carga a la vista. */
export async function prepareGame(report: Report): Promise<void> {
  const settle = listen();
  const total = TASKS.reduce((sum, { weight }) => sum + weight, 0);
  let before = 0;
  for (const { what, weight, run } of TASKS) {
    report(before / total, what);
    await breathe();
    try { await run((part) => report((before + weight * Math.min(1, part)) / total, what)); } catch (error) { console.warn(`No se pudo preparar: ${what}`, error); }
    before += weight;
  }
  settle();
  report(1, 'Listo');
}

/** El navegador está pintando con el procesador: hay que avisar cómo encender la tarjeta. */
export const paintsBySoftware = (): boolean => { const machine = measured(); return machine !== null && isSoftware(machine.card); };
