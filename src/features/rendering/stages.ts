import type { CharacterId } from '../characters/types';
import type { Haze } from './bruma';
import type { Sun } from './sombras';

export type StageId = 'dojang' | 'bangkok' | 'templo' | 'gimnasio' | 'estepa' | 'palestra' | 'roda' | 'arrozal' | 'arena' | 'tatami' | 'muelle' | 'bosque' | 'abismo'
  | 'pantano' | 'barco' | 'calle' | 'escalera' | 'pasillo' | 'compuerta' | 'boveda' | 'club';

export type Weather = 'lluvia' | 'petalos' | 'chispas' | 'polvo' | 'nieve' | 'brasas' | 'burbujas' | 'ninguno';

export interface StageInfo {
  readonly id: StageId;
  readonly name: string;
  readonly weather: Weather;
  /** Color de la luz sobre los personajes. */
  readonly light: string;
  /** El dibujo ya es nocturno. */
  readonly night?: boolean;
  readonly dust: string;
  /** Luces de color a izquierda y derecha: bañan el filo de los luchadores. */
  readonly neon: readonly [string, string];
  /** Cuánto se nota esa luz: 1 en la noche de neón, cerca de la mitad a pleno día. */
  readonly glow: number;
  /** Cuánto refleja el piso (0 a 1) y qué tan áspero es: pulido o mojado cerca de 0, mate cerca de 1. Sin él, no refleja nada. */
  readonly floor?: { readonly gloss: number; readonly rough: number };
  /** Bruma que flota en el lugar. */
  readonly haze?: Haze;
  /** Viento del lugar (+ hacia la derecha): mece la ropa, el pelo y las colas. */
  readonly wind?: number;
  /** De dónde viene la luz: adónde cae la sombra, qué tan suave y qué tan densa. */
  readonly sun: Sun;
  /** Lámina alternativa cuando se rompe la pared. */
  readonly broken?: string;
}

export const STAGES: readonly StageInfo[] = [
  { id: 'dojang', name: 'Dojang de la nieve', light: '#f3f5ff', weather: 'polvo', dust: '#ffe0a8', broken: 'dojang-roto', neon: ['#ffb24a', '#6fb4ff'], glow: 0.6, floor: { gloss: 0.24, rough: 0.62 }, haze: { color: '#fff0d0', dense: 0.23, low: 1.1, rays: 0.55 }, sun: { side: 0.34, toward: 0.3, soft: 0.05, dense: 0.55, ink: '#2a2040' } },
  { id: 'bangkok', name: 'Ring de calle en Bangkok', light: '#dcd4f4', night: true, weather: 'lluvia', dust: '#dbe9f7', wind: -0.25, neon: ['#ff4f9a', '#46d2ff'], glow: 1, floor: { gloss: 0.62, rough: 0.3 }, haze: { color: '#c878d8', dense: 0.48, low: 1.5, rays: 0.3 }, sun: { side: -0.05, toward: 0.27, soft: 0.06, dense: 0.55, ink: '#1a0c3a' } },
  { id: 'templo', name: 'Patio del Tai Chi', light: '#eaf3ec', weather: 'petalos', dust: '#efe4c4', wind: 0.25, neon: ['#ffd070', '#7fd08a'], glow: 0.5, floor: { gloss: 0.16, rough: 0.72 }, haze: { color: '#e6f4e2', dense: 0.55, low: 1.4, rays: 0.5 }, sun: { side: 0.3, toward: 0.3, soft: 0.09, dense: 0.42, ink: '#16352c' } },
  { id: 'gimnasio', name: 'Gimnasio de la azotea', light: '#fdf0ee', night: true, weather: 'chispas', dust: '#d8bfa8', wind: -0.6, neon: ['#ffab47', '#3fd8e0'], glow: 0.85, floor: { gloss: 0.18, rough: 0.62 }, haze: { color: '#e0a890', dense: 0.33, low: 0.9, rays: 0.45 }, sun: { side: 0, toward: 0.28, soft: 0.07, dense: 0.5, ink: '#2a1430' } },
  { id: 'estepa', name: 'Estepa de los caballos', light: '#fffdf6', weather: 'polvo', dust: '#e2bd84', wind: 1, neon: ['#ffd27a', '#8fd0ff'], glow: 0.5, haze: { color: '#ffe8bc', dense: 0.3, low: 2.2, rays: 0.35 }, sun: { side: -0.7, toward: 0.2, soft: 0.045, dense: 0.5, ink: '#26284a', clouds: 0.26 } },
  { id: 'palestra', name: 'Palestra de Olimpia', light: '#fffbf2', weather: 'polvo', dust: '#e8cf9a', wind: 0.3, neon: ['#fff0cf', '#7fb6ff'], glow: 0.45, haze: { color: '#ffeccb', dense: 0.27, low: 1.9, rays: 0.45 }, sun: { side: -0.4, toward: 0.27, soft: 0.04, dense: 0.55, ink: '#3a2440', clouds: 0.16 } },
  { id: 'roda', name: 'Ladera de Bahía', light: '#fff6e6', weather: 'petalos', dust: '#f0c98a', wind: 0.3, neon: ['#ffe066', '#4fe0d8'], glow: 0.5, floor: { gloss: 0.26, rough: 0.46 }, haze: { color: '#fff0d2', dense: 0.19, low: 1.7, rays: 0.4 }, sun: { side: 0.3, toward: 0.25, soft: 0.045, dense: 0.55, ink: '#2a1c48', clouds: 0.16 } },
  { id: 'arrozal', name: 'Terrazas de arroz', light: '#ffe6ee', night: true, weather: 'petalos', dust: '#c9b98a', wind: 0.35, neon: ['#ff8fb4', '#7fd89a'], glow: 0.75, floor: { gloss: 0.1, rough: 0.7 }, haze: { color: '#ffc8cc', dense: 0.56, low: 1.7, rays: 0.35 }, sun: { side: 0.38, toward: 0.3, soft: 0.07, dense: 0.5, ink: '#2a1440' } },
  { id: 'arena', name: 'Arena Canal', light: '#f2dcf2', night: true, weather: 'chispas', dust: '#f2c9a0', neon: ['#ff4fd0', '#5a86ff'], glow: 0.95, floor: { gloss: 0.3, rough: 0.46 }, haze: { color: '#c89ae8', dense: 0.55, low: 0.8, rays: 0.6 }, sun: { side: 0, toward: 0.13, soft: 0.05, dense: 0.58, ink: '#2a0c38' } },
  { id: 'tatami', name: 'La casa de la marea', light: '#d2e2f4', night: true, weather: 'polvo', dust: '#cfe0dc', neon: ['#ffb45a', '#5a9cff'], glow: 0.85, floor: { gloss: 0.4, rough: 0.4 }, haze: { color: '#9cc4e4', dense: 0.34, low: 1.0, rays: 0.45 }, sun: { side: 0.24, toward: 0.31, soft: 0.06, dense: 0.5, ink: '#081430' } },
  { id: 'muelle', name: 'El muelle viejo', light: '#fbe6ec', weather: 'polvo', dust: '#cbb8a8', wind: -0.7, neon: ['#ff8fae', '#ffbe62'], glow: 0.6, floor: { gloss: 0.3, rough: 0.48 }, haze: { color: '#ffd2d8', dense: 0.43, low: 1.7, rays: 0.4 }, sun: { side: -0.1, toward: 0.3, soft: 0.07, dense: 0.45, ink: '#3a2040', clouds: 0.16 } },
  { id: 'bosque', name: 'El bosque sin caminos', light: '#c8dee6', night: true, weather: 'chispas', dust: '#8fa79a', wind: -0.2, neon: ['#4fd8d0', '#ffb04f'], glow: 0.85, haze: { color: '#86d2c4', dense: 0.62, low: 1.1, rays: 0.5 }, sun: { side: -0.08, toward: 0.31, soft: 0.06, dense: 0.5, ink: '#04121e' } },
  { id: 'abismo', name: 'El fondo del mar', light: '#b8d8f2', night: true, weather: 'burbujas', dust: '#6f8fb0', wind: 0.5, neon: ['#4f9cff', '#a86bff'], glow: 0.95, haze: { color: '#6ab4ec', dense: 0.58, low: 0.35, rays: 0.6 }, sun: { side: 0, toward: 0.14, soft: 0.12, dense: 0.4, ink: '#06183e' } },
  { id: 'pantano', name: 'Dohyo del pantano', light: '#effadf', weather: 'chispas', dust: '#e8cfa0', wind: 0.15, neon: ['#9be06a', '#ffc060'], glow: 0.55, floor: { gloss: 0.08, rough: 0.7 }, haze: { color: '#cdf4d2', dense: 0.56, low: 1.6, rays: 0.4 }, sun: { side: -0.28, toward: 0.28, soft: 0.07, dense: 0.46, ink: '#123028' } },
  { id: 'club', name: 'Club Equilibrio', light: '#fffaf0', weather: 'polvo', dust: '#e8dcc8', neon: ['#ffffff', '#7fb0ff'], glow: 0.45, floor: { gloss: 0.28, rough: 0.48 }, haze: { color: '#fff6e4', dense: 0.16, low: 0.9, rays: 0.45 }, sun: { side: 0, toward: 0.15, soft: 0.09, dense: 0.42, ink: '#2a1a3a' } },
  { id: 'barco', name: 'La cubierta del Errante', light: '#ffeedd', weather: 'polvo', dust: '#e0bd90', wind: 0.9, neon: ['#ffcf70', '#7fc0ff'], glow: 0.55, floor: { gloss: 0.24, rough: 0.5 }, haze: { color: '#ffe6d0', dense: 0.28, low: 1.8, rays: 0.4 }, sun: { side: 0, toward: 0.34, soft: 0.05, dense: 0.55, ink: '#3a1a30', clouds: 0.12 } },
  { id: 'calle', name: 'Avenida de los neones', light: '#e2d2f8', night: true, weather: 'lluvia', dust: '#b8a8e8', wind: 0.25, neon: ['#ff5fb0', '#4fdcff'], glow: 1, floor: { gloss: 0.66, rough: 0.26 }, haze: { color: '#b48af4', dense: 0.5, low: 1.6, rays: 0.25 }, sun: { side: 0.12, toward: 0.2, soft: 0.1, dense: 0.42, ink: '#140a34' } },
  { id: 'escalera', name: 'Los mil peldaños', light: '#f4f6ff', weather: 'nieve', dust: '#eaf2ff', wind: 0.85, neon: ['#ffffff', '#ff5a5a'], glow: 0.5, haze: { color: '#f2f7ff', dense: 0.62, low: 1.4, rays: 0.3 }, sun: { side: 0.1, toward: 0.2, soft: 0.11, dense: 0.38, ink: '#3a4878' } },
  { id: 'pasillo', name: 'Pasillo de servicio', light: '#cfe2f2', night: true, weather: 'polvo', dust: '#a8c4d4', neon: ['#6fb0ff', '#ffbe5a'], glow: 0.85, floor: { gloss: 0.5, rough: 0.34 }, haze: { color: '#9cc8ec', dense: 0.31, low: 0.9, rays: 0.35 }, sun: { side: 0, toward: 0.25, soft: 0.07, dense: 0.54, ink: '#060e22' } },
  { id: 'compuerta', name: 'La compuerta', light: '#d2e4ee', night: true, weather: 'burbujas', dust: '#a8d8e8', wind: -0.4, neon: ['#4fe0e8', '#ff5a50'], glow: 0.9, floor: { gloss: 0.5, rough: 0.3 }, haze: { color: '#a4e2f0', dense: 0.48, low: 1.3, rays: 0.35 }, sun: { side: 0, toward: 0.22, soft: 0.09, dense: 0.46, ink: '#0a1428' } },
  { id: 'boveda', name: 'La bóveda del sello', light: '#dccbfa', night: true, weather: 'brasas', dust: '#b48af0', neon: ['#b070ff', '#ffc95a'], glow: 1, floor: { gloss: 0.56, rough: 0.28 }, haze: { color: '#a274f6', dense: 0.58, low: 1.5, rays: 0.4 }, sun: { side: 0, toward: 0.34, soft: 0.05, dense: 0.6, ink: '#0a0320' } },
];

export const HOME_STAGE: Readonly<Record<CharacterId, StageId>> = {
  gato: 'dojang', cuervo: 'bangkok', panda: 'templo', caballo: 'estepa', perro: 'gimnasio', pulpo: 'tatami', oso: 'palestra', mono: 'roda', tigre: 'arrozal', ajolote: 'arena', rana: 'pantano',
};

export function getStage(id: StageId): StageInfo {
  const stage = STAGES.find((s) => s.id === id);
  if (!stage) throw new Error(`Escenario desconocido: ${id}`);
  return stage;
}
