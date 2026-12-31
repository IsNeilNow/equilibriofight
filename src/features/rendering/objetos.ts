import type * as THREE from 'three';
import { effectUrl } from '../../shared/lib/assets';
import boxes from './objetos.json';
import { stamp, type Stamp } from './estampa';
import { picture } from './textures';

/** Objetos esculpidos y entintados por scripts/arte/luchadores/efectos.py: [x0, x1, y0, y1] en unidades. */
export type ObjectId = keyof typeof boxes;
export const objectTexture = (id: ObjectId): THREE.Texture => picture(effectUrl(id));
export type ObjectMesh = Stamp;
/** Lámina de un objeto a escala, con su origen donde lo tenía la escultura. */
export function objectSheet(id: ObjectId, order: number, size = 1): ObjectMesh {
  const [x0, x1, y0, y1] = boxes[id] as [number, number, number, number];
  const mesh = stamp((x1 - x0) * size, (y1 - y0) * size, { picture: objectTexture(id) }, order);
  mesh.geometry.translate(((x0 + x1) / 2) * size, ((y0 + y1) / 2) * size, 0);
  return mesh;
}
