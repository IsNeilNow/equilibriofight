import * as THREE from 'three';
import type { StageInfo } from './stages';

/** Hora y ánimo de la escena. «recuerdo» se ve en sepia; «tinta» es el mundo del Pergamino. */
export const MOODS = [
  'dia', 'atardecer', 'noche', 'amanecer', 'recuerdo', 'tinta',
  // Los mundos que escribe cada campeón en la última hoja: ninguno tiene la luz de este.
  'perfecto', 'cena', 'guerra', 'oro', 'hielo', 'fiesta', 'niebla', 'hondo',
] as const;
export type Mood = (typeof MOODS)[number];

interface Wash { readonly layers: readonly [number, number, number]; readonly light: readonly [number, number, number] }
/** Multiplicadores sobre la lámina y sobre los personajes. */
const WASHES: Readonly<Record<Mood, Wash>> = {
  dia: { layers: [1, 1, 1], light: [1, 1, 1] },
  atardecer: { layers: [1.12, 0.9, 0.8], light: [1.05, 0.95, 0.86] },
  noche: { layers: [0.36, 0.45, 0.72], light: [0.66, 0.74, 0.98] },
  amanecer: { layers: [1.06, 0.98, 0.97], light: [1.05, 0.98, 0.96] },
  recuerdo: { layers: [1.3, 1.22, 1.08], light: [1.5, 1.42, 1.28] },
  tinta: { layers: [0.62, 0.46, 0.86], light: [0.98, 0.86, 1.18] },
  perfecto: { layers: [1.2, 1.2, 1.16], light: [1.2, 1.2, 1.16] },
  cena: { layers: [1.02, 0.72, 0.46], light: [1.12, 0.92, 0.7] },
  guerra: { layers: [0.98, 0.42, 0.34], light: [1.06, 0.78, 0.7] },
  oro: { layers: [1.12, 1, 0.82], light: [1.12, 1.04, 0.9] },
  hielo: { layers: [0.7, 0.88, 1.12], light: [0.8, 0.94, 1.14] },
  fiesta: { layers: [1.06, 0.6, 0.96], light: [1.14, 0.9, 1.04] },
  niebla: { layers: [0.82, 0.9, 0.86], light: [0.86, 0.94, 0.9] },
  hondo: { layers: [0.36, 0.72, 0.82], light: [0.62, 0.92, 1.02] },
};
/** Una lámina que ya es nocturna no se oscurece dos veces. */
/** Un lugar ya claro no necesita que el recuerdo lo aclare más. */
const DAY_MEMORY: Wash = { layers: [1.02, 0.97, 0.86], light: [1.08, 1.02, 0.92] };
const NIGHT_ON_NIGHT: Wash = { layers: [0.82, 0.86, 1], light: [1, 1, 1] };

export function skyOf(stage: StageInfo, mood: Mood): { layers: THREE.Color; light: THREE.Color } {
  const wash = mood === 'noche' && stage.night ? NIGHT_ON_NIGHT : mood === 'recuerdo' && !stage.night ? DAY_MEMORY : WASHES[mood];
  // Los tonos están pensados en pantalla (sRGB); la lámina se multiplica en lineal.
  const linear = (v: number): number => v ** 2.2;
  const base = new THREE.Color(stage.light).convertLinearToSRGB();
  const [r, g, b] = wash.light;
  return {
    layers: new THREE.Color(...(wash.layers.map(linear) as [number, number, number])),
    light: new THREE.Color().setRGB(base.r * r, base.g * g, base.b * b),
  };
}

/** Cuánto pesan las luces de color del lugar según la hora: de noche mandan; en un recuerdo apenas; en tinta, nada. */
export const NEON_BY_MOOD: Readonly<Record<Mood, number>> = { dia: 1, amanecer: 1, atardecer: 1.15, noche: 1.4, recuerdo: 0.35, tinta: 0, perfecto: 0.2, cena: 1.2, guerra: 0.6, oro: 1, hielo: 0.4, fiesta: 1.4, niebla: 0.2, hondo: 0.5 };
