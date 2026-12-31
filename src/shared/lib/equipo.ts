import { getSettings } from './settings';

/** Cuánto puede la computadora, de menos a más. */
export const TIERS = ['minima', 'baja', 'media', 'alta'] as const;
export type Tier = (typeof TIERS)[number];

/** Lo que se enciende en cada nivel. La nitidez no cambia de uno a otro: todos pintan al tamaño de la pantalla. */
export interface Graphics {
  readonly tier: Tier;
  /** Sombras suaves, oclusión, cáusticas y niebla con volumen. Sin ellas, la sombra es la silueta tendida y lo demás se deja pintado en la lámina. */
  readonly light: boolean;
  /** Luz de cuerpo entero en cada cuadro: volumen, brillo, piel que deja pasar la luz. Sin ella viene ya puesta en el dibujo. */
  readonly volume: boolean;
  /** Resplandor y mapeo de tono. */
  readonly finish: boolean;
  /** Sombreado corto: el mismo dibujo, sin lo que solo se nota de cerca. */
  readonly lite: boolean;
  /** Tope de píxeles por cuadro, en millones: solo lo alcanzan las pantallas más grandes. */
  readonly pixels: number;
  /** Lo más que se puede achicar el lienzo si la computadora no alcanza: parte del tamaño de la pantalla. */
  readonly least: number;
  /** Tamaño al que se descodifican los dibujos de los luchadores (1 = el original). */
  readonly art: number;
  /** Nitidez de los fondos: píxeles de imagen por cada píxel de la lámina (3072 × 960); 0 = la original. */
  readonly sheet: number;
  /** Dibujos por luchador que se quedan en la memoria de video. */
  readonly keep: number;
  /** Cuadros por segundo de las escenas de menú; la pelea siempre va a lo que dé la pantalla. */
  readonly sceneFps: number;
  /** Gotas, pétalos y chispas del clima. */
  readonly particles: number;
}

export const GRAPHICS: Readonly<Record<Tier, Graphics>> = {
  minima: { tier: 'minima', light: false, volume: false, finish: false, lite: true, pixels: 2.1, least: 0.72, art: 0.8, sheet: 0.85, keep: 190, sceneFps: 30, particles: 60 },
  baja: { tier: 'baja', light: false, volume: false, finish: false, lite: true, pixels: 2.1, least: 0.76, art: 0.9, sheet: 0, keep: 210, sceneFps: 60, particles: 90 },
  media: { tier: 'media', light: true, volume: true, finish: false, lite: false, pixels: 2.6, least: 0.82, art: 1, sheet: 0, keep: 230, sceneFps: 60, particles: 130 },
  alta: { tier: 'alta', light: true, volume: true, finish: true, lite: false, pixels: 3.8, least: 0.85, art: 1, sheet: 0, keep: 250, sceneFps: 60, particles: 160 },
};

/** Capas de pantalla completa que cuesta, más o menos, un cuadro de cada nivel. */
const LAYERS: Readonly<Record<Tier, number>> = { minima: 0, baja: 0, media: 18, alta: 33 };
/** Pintar a 60 cuadros por segundo y que sobre un poco. */
const PER_SECOND = 60 * 1.35;

export interface Machine {
  /** Nombre de la tarjeta, si el navegador lo dice. */
  readonly card: string;
  /** Millones de píxeles por segundo que pinta con una imagen encima. */
  readonly fill: number;
}
/** Sin tarjeta gráfica, el navegador pinta con el procesador. */
export const isSoftware = (card: string): boolean => /swiftshader|llvmpipe|softpipe|software|basic render|microsoft basic|warp/i.test(card);

/** El nombre que trae la caja: sin la ficha técnica que le agrega el navegador. */
export function cardName(card: string): string {
  const inside = /^ANGLE \((.*)\)$/.exec(card)?.[1] ?? card;
  const parts = inside.split(/, (?![^(]*\))/);
  const name = parts.length > 1 ? parts[1]! : inside;
  return name.replace(/^ANGLE Metal Renderer: /, '').replace(/ ?\(0x[0-9a-f]+\)/gi, '').replace(/ (Direct3D|OpenGL|Vulkan|vs_|ps_).*$/i, '').replace(/\((R|TM|C)\)/gi, '').replace(/\/(PCIe|SSE2).*$/i, '').replace(/\s+/g, ' ').trim();
}

/** El nivel más alto que esta computadora sostiene a pantalla completa. */
export function tierFor({ card, fill }: Machine, screen: number, memory = 8): Tier {
  if (isSoftware(card)) return 'minima';
  const sustains = (tier: Tier): boolean => fill / PER_SECOND >= LAYERS[tier] * Math.min(screen, GRAPHICS[tier].pixels);
  const best = [...TIERS].reverse().find(sustains) ?? 'baja';
  // Con poca memoria los mapas de luz no caben junto a todo lo demás.
  return best === 'alta' && memory < 4 ? 'media' : best;
}

/* ───────────── Lo que se midió en esta visita ───────────── */

/** Se mide cada vez que se abre el juego: la tarjeta, el cargador o el navegador pudieron cambiar. */
let reading: Machine | null = null;
/** Niveles que hubo que bajar porque ni achicando la imagen alcanzó. Se olvida al cerrar el juego. */
let lower = 0;
export const measured = (): Machine | null => reading;
export function learn(machine: Machine): void { reading = machine; }
try { localStorage.removeItem('equilibriofight-equipo'); } catch { /* Lo que guardaban las versiones anteriores ya no se usa. */ }

const screenPixels = (): number => (window.innerWidth * window.innerHeight * Math.min(2, window.devicePixelRatio) ** 2) / 1e6;
const memory = (): number => (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;

/** Nivel que se usa ahora mismo. */
export function currentTier(): Tier {
  const { quality } = getSettings();
  if (quality !== 'auto') return quality;
  if (!reading) return 'media';
  const best = tierFor(reading, screenPixels(), memory());
  return best === 'minima' ? best : TIERS[Math.max(1, TIERS.indexOf(best) - lower)]!;
}
/** El aspecto con que empezó la pelea en curso, y cuántas pantallas lo están usando. */
let held: { readonly look: Graphics; users: number } | null = null;
/**
 * Una pelea se pinta entera con la calidad con que empezó: si a la mitad se cambia en las opciones, o el juego baja un
 * nivel por su cuenta, lo que se cree después no combina con lo que ya está en pantalla. Devuelve cómo soltarlo.
 */
export function holdGraphics(): () => void {
  held ??= { look: graphics(), users: 0 };
  const mine = held;
  mine.users++;
  let done = false;
  return () => {
    if (done) return;
    done = true;
    if (--mine.users === 0 && held === mine) held = null;
  };
}

export function graphics(): Graphics {
  if (held) return held.look;
  const look = GRAPHICS[currentTier()];
  // Con poca memoria, dibujos un poco más chicos: que quepa todo sin que Windows tenga que usar el disco.
  if (memory() < 4) return { ...look, art: look.art * 0.72, sheet: 0.6 };
  return memory() < 8 ? { ...look, art: look.art * 0.86, sheet: look.sheet || 0.85, keep: Math.round(look.keep * 0.85) } : look;
}

/** Ni achicando la imagen alcanza: en automático, lo siguiente se abre un nivel más abajo. */
export function stepDown(): void { if (getSettings().quality === 'auto' && currentTier() !== 'minima') lower++; }
/** Al volver a elegir «automática» se olvida lo que se había bajado. */
export function forgive(): void { lower = 0; }
