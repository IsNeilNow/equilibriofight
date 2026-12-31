import data from './materia.json';
import type { CharacterId } from './types';

/**
 * De qué está hecho cada color de cada luchador: rugosidad, brillo, translucidez y pelusa, de 0 a 1. El color del dibujo ya dice si un
 * punto es pelo, cuero, satén o piel mojada, así que no hace falta un mapa por dibujo. Lo aprende scripts/arte/materia.py.
 */
interface RawMatter { /** Material de cada cubito de color, dos por byte. */ readonly c: string; /** Propiedades de cada material, de 0 a 100. */ readonly m: readonly (readonly number[])[] }
const TABLE = data as unknown as { readonly lado: number; readonly de: Readonly<Record<CharacterId, RawMatter>> };
/** Cubitos por lado: rojo, verde y azul. */
export const CUBE = TABLE.lado;

const cubes = new Map<CharacterId, Uint8Array<ArrayBuffer>>();
/** Cubo de colores en RGBA: rugosidad, brillo, translucidez y pelusa. */
export function matterOf(id: CharacterId): Uint8Array<ArrayBuffer> {
  let cube = cubes.get(id);
  if (!cube) {
    const { c, m } = TABLE.de[id];
    const text = atob(c);
    cube = new Uint8Array(CUBE ** 3 * 4);
    for (let i = 0; i < CUBE ** 3; i++) {
      const byte = text.charCodeAt(i >> 1);
      const kind = m[i & 1 ? byte >> 4 : byte & 15]!;
      for (let k = 0; k < 4; k++) cube[i * 4 + k] = Math.round(kind[k]! * 2.55);
    }
    cubes.set(id, cube);
  }
  return cube;
}
