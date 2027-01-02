import type { CharacterId } from '../../features/characters/types';

/**
 * El juego se reparte en tres .zip que caben en cualquier envío. El segundo lleva los dibujos de los cinco que se desbloquean y los otros
 * colores de todos (`<luchador>-tintes.js`); el tercero, las viñetas y las voces de la historia, las torres, el Infierno y los encuentros. Cada uno trae su
 * marca (parte-2.js, parte-3.js). Lo normal es descomprimir los tres en el mismo sitio; si cada uno quedó en su carpeta, JUGAR.html
 * también los encuentra. Sin la segunda no hay con qué pintar a cinco peleadores; sin la tercera se puede jugar, pero la historia va sin voces ni viñetas.
 */
export type Part = 2 | 3;
export const PART_TWO: readonly CharacterId[] = ['mono', 'tigre', 'ajolote', 'rana', 'pulpo'];
/** Todas las voces menos las de la pelea, que hacen falta desde el principio. */
export const isPartThreeSound = (pack: string): boolean => pack.startsWith('v-') && pack !== 'v-pelea';
/** Las tres partes tienen que ser de la misma entrega: es la versión de package.json. */
export const RELEASE = '3.1.0';
/** Aviso de que uno de los otros .zip no está por ningún lado; `detail` dice cuál. */
export const MISSING_PART = 'equilibrio:falta-una-parte';

declare global {
  /** Lo escriben parte-2.js y parte-3.js: de qué entrega son. */
  interface Window { __parte2?: string; __parte3?: string }
}

const SINGLE = import.meta.env.MODE === 'single';
const HOME = SINGLE ? './public/arte/' : `${import.meta.env.BASE_URL}arte/`;
/** Carpetas que crea cada sistema cuando los .zip se abren por separado, vistas desde JUGAR.html. */
export const nearby = (part: Part): readonly string[] => [
  `../../EquilibrioFight-${part}/equilibriofight/`,
  ...[2, 3].flatMap((n) => [`../equilibriofight ${n}/`, `../equilibriofight-${n}/`]),
  ...[1, 2].map((n) => `../equilibriofight (${n})/`),
  `../EquilibrioFight-${part}/equilibriofight/`,
  `../../EquilibrioFight-${part} (1)/equilibriofight/`,
];
const stampOf = (part: Part): string | undefined => (part === 2 ? window.__parte2 : window.__parte3);

/** Un script se puede leer también sin servidor. Vale solo si es esa parte de esta misma entrega. */
function matches(part: Part, url: string): Promise<boolean> {
  return new Promise((resolve) => {
    const script = document.createElement('script');
    const finish = (found: boolean) => (): void => { script.remove(); resolve(found && stampOf(part) === RELEASE); };
    script.onload = finish(true);
    script.onerror = finish(false);
    script.src = url;
    document.head.append(script);
  });
}

const places = new Map<Part, Promise<string | null>>();
/** Carpeta `arte/` donde está esa parte; null si no aparece. */
export function findPart(part: Part): Promise<string | null> {
  let place = places.get(part);
  if (!place) {
    place = (async () => {
      const folders = SINGLE ? [HOME, ...nearby(part).map((folder) => `${folder}public/arte/`)] : [HOME];
      for (const folder of folders) if (await matches(part, `${folder}parte-${part}.js`)) return folder;
      window.dispatchEvent(new CustomEvent<Part>(MISSING_PART, { detail: part }));
      return null;
    })();
    places.set(part, place);
  }
  return place;
}

/** Falso si JUGAR.html se abrió suelto: ni siquiera tiene al lado la primera parte. */
export const hasFirstPart = (): boolean => !SINGLE || '__imagenes' in window;
/** Esa parte está, pero venía con otra entrega: no casa con este juego. */
export const isOldPart = (part: Part): boolean => stampOf(part) !== undefined && stampOf(part) !== RELEASE;

/** De dónde se leen los dibujos de ese luchador. */
export const artFolder = async (id: CharacterId): Promise<string> => (PART_TWO.includes(id) ? dyeFolder() : HOME);
/** De dónde se lee ese paquete de sonido; null = donde siempre. */
export async function soundFolder(pack: string): Promise<string | null> {
  if (!SINGLE || !isPartThreeSound(pack)) return null;
  const folder = await findPart(3);
  return folder && folder.replace(/arte\/$/, 'sonido/');
}
/** De dónde se leen los datos de los otros colores: los de todos van en la segunda parte. */
export const dyeFolder = async (): Promise<string> => (await findPart(2)) ?? HOME;
