import * as THREE from 'three';
import { graphics } from '../../../shared/lib/equipo';
import { sheetImage } from '../../../shared/lib/fondos';
import { SHEET } from './aire';

/** Memoria de video para láminas que ya nadie enseña, en megas: alcanza para volver al mismo lugar. */
const RESTING = { lite: 90, fine: 150 } as const;
/** Cuatro bytes por punto, más sus copias pequeñas. */
const megas = (texture: THREE.Texture): number => { const { width = 0, height = 0 } = (texture.image ?? {}) as { width?: number; height?: number }; return (width * height * 4 * 1.34) / 1e6; };

/** La lámina pintada, descodificada fuera del hilo principal y ya al tamaño que pide la calidad. `width` = lo que mide en la lámina entera. */
function open(name: string, width: number): THREE.Texture {
  const { sheet, lite } = graphics();
  const texture = new THREE.Texture();
  // Se pinta tal cual, en color de pantalla: igual que los luchadores.
  texture.colorSpace = THREE.NoColorSpace;
  texture.flipY = false;
  texture.minFilter = lite ? THREE.LinearMipmapNearestFilter : THREE.LinearMipmapLinearFilter;
  let gone = false;
  texture.addEventListener('dispose', () => { gone = true; });
  const work = sheetImage(name)
    .then((blob) => createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none', ...(sheet > 0 && { resizeWidth: Math.max(8, Math.round(width * sheet)), resizeQuality: 'medium' as const }) }))
    .then((bitmap) => {
      if (gone) { bitmap.close(); return; }
      texture.image = bitmap as unknown as HTMLImageElement;
      texture.userData.megas = megas(texture);
      texture.onUpdate = () => { bitmap.close(); texture.onUpdate = null; };
      texture.needsUpdate = true;
    })
    .catch(() => { texture.userData.failed = true; })
    // Llegó, o no va a llegar: en los dos casos ya no hay que esperarla.
    .finally(() => { texture.userData.settled = true; });
  texture.userData.ready = work;
  return texture;
}

interface Held {
  texture: THREE.Texture;
  /** Como venía, mientras alguien la siga enseñando. */
  raw: THREE.Texture | null;
  users: number;
}
const drop = ({ texture, raw }: Held): void => { texture.dispose(); raw?.dispose(); };
/**
 * Las láminas que ya están en una tarjeta. La pelea, la victoria y la revancha suceden en el mismo lugar: sin esto,
 * cada cambio de pantalla volvía a descodificar el escenario entero justo cuando empezaba la celebración.
 */
export class Rack {
  /** De la que lleva más tiempo sin usarse a la más reciente. */
  private readonly held = new Map<string, Held>();
  constructor(readonly renderer: THREE.WebGLRenderer) {}

  take(name: string, width: number = SHEET.width): THREE.Texture {
    const key = `${name}/${graphics().sheet}/${graphics().lite}/${width}`;
    let found = this.held.get(key);
    if (found?.texture.userData.failed) { this.held.delete(key); found = undefined; }
    found ??= { texture: open(name, width), raw: null, users: 0 };
    found.users++;
    this.held.delete(key);
    this.held.set(key, found);
    return found.texture;
  }
  /** Ya no se enseña: se queda un rato por si alguien vuelve. */
  give(texture: THREE.Texture): void {
    for (const held of this.held.values()) if (held.texture === texture || held.raw === texture) held.users--;
    let spare = -(graphics().lite ? RESTING.lite : RESTING.fine);
    for (const { users, texture: t } of this.held.values()) if (users <= 0) spare += (t.userData.megas as number | undefined) ?? 0;
    for (const [key, held] of this.held) {
      if (spare <= 0) return;
      if (held.users > 0) continue;
      spare -= (held.texture.userData.megas as number | undefined) ?? 0;
      drop(held);
      this.held.delete(key);
    }
  }
  /** Cambia una lámina por su versión revelada, para esta pantalla y las que sigan. Devuelve la que hay que usar. */
  replace(raw: THREE.Texture, fine: THREE.Texture): THREE.Texture {
    for (const held of this.held.values()) {
      // Alguien se adelantó y ya la tenía lista.
      if (held.raw === raw) { fine.dispose(); return held.texture; }
      if (held.texture !== raw) continue;
      held.texture = fine;
      if (held.users <= 1) raw.dispose(); else held.raw = raw;
      return fine;
    }
    return fine;
  }
}
const racks = new WeakMap<THREE.WebGLRenderer, Rack>();
/** Cada lienzo tiene las suyas: lo que se sube a uno no se ve desde otro. */
export function rackOf(renderer: THREE.WebGLRenderer): Rack {
  let rack = racks.get(renderer);
  if (!rack) racks.set(renderer, (rack = new Rack(renderer)));
  return rack;
}
