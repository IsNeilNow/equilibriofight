import type { CharacterId } from '../characters/types';

/** Piezas del cuerpo, en el orden de los mapas de zonas. «a» = lado cercano a quien mira. */
export const PART_IDS = ['cabeza', 'torso', 'brazo-a', 'antebrazo-a', 'mano-a', 'brazo-b', 'antebrazo-b', 'mano-b', 'muslo-a', 'pierna-a', 'pie-a', 'muslo-b', 'pierna-b', 'pie-b', 'cola'] as const;
export type PartId = (typeof PART_IDS)[number];
/** Piezas que dejan muñón, en el orden de los cortes de cada dibujo. */
export const CUT_PARTS: readonly PartId[] = ['cabeza', 'brazo-a', 'brazo-b', 'antebrazo-a', 'antebrazo-b', 'muslo-a', 'muslo-b', 'pierna-a', 'pierna-b'];

/** Pedazo suelto: tamaño en unidades y centro respecto a los pies del luchador de pie. */
export interface Gib { readonly w: number; readonly h: number; readonly x: number; readonly y: number }
const files = import.meta.glob<Readonly<Record<string, Gib>>>('./dibujos/pedazos/*.json', { eager: true, import: 'default' });
export const gibsOf = (id: CharacterId | 'visceras'): Readonly<Record<string, Gib>> => files[`./dibujos/pedazos/${id}.json`] ?? {};
