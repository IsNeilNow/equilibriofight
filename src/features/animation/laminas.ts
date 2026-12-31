import type { CharacterId } from '../characters/types';

/** Posturas dibujadas en grande para menús, historia y presentación. */
export const POSE_IDS = ['guardia', 'especial', 'victoria', 'herido', 'caido', 'aereo', 'patada-giro', 'bloqueo'] as const;
export type PoseId = (typeof POSE_IDS)[number];

/** Medidas de cada lámina: tamaño, línea de los pies y centro de la cabeza, en píxeles. */
export interface PoseMetrics { readonly w: number; readonly h: number; readonly ax: number; readonly head: readonly [number, number] }
const files = import.meta.glob<Readonly<Record<CharacterId, Readonly<Record<PoseId, PoseMetrics>>>>>('./dibujos/laminas/medidas.json', { eager: true, import: 'default' });
export const POSE_METRICS = files['./dibujos/laminas/medidas.json']!;
/** Píxeles de las láminas por unidad del escenario. */
export const SHEET_PIXELS_PER_UNIT = 520;

/** La postura que mejor enseña la cara y el estilo de cada uno, para el «VS» y la pantalla de súper. */
export const HEROIC: Readonly<Record<CharacterId, PoseId>> = {
  gato: 'victoria', cuervo: 'victoria', panda: 'especial', caballo: 'guardia', perro: 'guardia',
  oso: 'victoria', mono: 'patada-giro', tigre: 'guardia', ajolote: 'victoria', pulpo: 'guardia', rana: 'especial',
};
