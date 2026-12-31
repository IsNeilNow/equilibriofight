import * as THREE from 'three';
import { graphics } from '../../shared/lib/equipo';
import { seeded } from '../../shared/lib/math';

type Painter = (ctx: CanvasRenderingContext2D, width: number, height: number, random: () => number) => void;

/** Cuántos puntos de más se pintan: se ve en grande y tiene que salir nítido. */
const DETAIL = { lite: 1.25, full: 1.75 } as const;
const painted = new Map<string, THREE.CanvasTexture>();
/**
 * Lámina pintada por código. Cada una se pinta una sola vez en toda la visita y la comparten todas las pantallas:
 * `name` dice cuál es. La semilla fija mantiene el mismo dibujo en cada carga.
 */
export function paintTexture(name: string, width: number, height: number, paint: Painter, seed = 7): THREE.CanvasTexture {
  const known = painted.get(name);
  if (known) return known;
  const detail = graphics().lite ? DETAIL.lite : DETAIL.full;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * detail);
  canvas.height = Math.round(height * detail);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D no disponible');
  ctx.scale(detail, detail);
  paint(ctx, width, height, seeded(seed));
  const texture = new THREE.CanvasTexture(canvas);
  // Todo se pega en color de pantalla, tal como se pintó.
  texture.colorSpace = THREE.NoColorSpace;
  if (graphics().lite) texture.minFilter = THREE.LinearMipmapNearestFilter;
  painted.set(name, texture);
  return texture;
}

interface Picture { readonly texture: THREE.Texture; readonly done: Promise<void> }
const pictures = new Map<string, Picture>();
const waits = new WeakMap<THREE.Texture, Promise<void>>();

/** Descodifica fuera del hilo principal; si el navegador no puede, como una imagen de toda la vida. */
async function open(url: string, width?: number): Promise<ImageBitmap | HTMLImageElement> {
  try {
    const blob = await (await fetch(url)).blob();
    return await createImageBitmap(blob, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none', ...(width !== undefined && { resizeWidth: width, resizeQuality: 'high' }) });
  } catch {
    const image = new Image();
    image.src = url;
    await image.decode();
    return image;
  }
}
/** Una imagen suelta del juego como textura; se trae una sola vez y la comparten todas las pantallas. `width`: a qué ancho achicarla. */
export function picture(url: string, width?: number): THREE.Texture {
  const known = pictures.get(url);
  if (known) return known.texture;
  const texture = new THREE.Texture();
  if (graphics().lite) texture.minFilter = THREE.LinearMipmapNearestFilter;
  const done = open(url, width).then((image) => {
    if (pictures.get(url)?.texture !== texture) { if ('close' in image) image.close(); return; }
    // Las ya descodificadas vienen volteadas desde que se abrieron.
    texture.flipY = !('close' in image);
    texture.image = image as HTMLImageElement;
    texture.needsUpdate = true;
  }).catch(() => undefined);
  pictures.set(url, { texture, done });
  waits.set(texture, done);
  return texture;
}
/** Se cumple cuando esa imagen ya llegó (o no va a llegar). */
export const settled = (texture: THREE.Texture): Promise<void> => waits.get(texture) ?? Promise.resolve();
/** Todas las que se hayan pedido hasta ahora. */
export const allSettled = (): Promise<unknown> => Promise.all([...pictures.values()].map(({ done }) => done));
/** Las grandes no se guardan de una pelea a otra: pesan demasiado. */
export function forget(texture: THREE.Texture): void {
  for (const [key, known] of pictures) if (known.texture === texture) pictures.delete(key);
  const image = texture.image as ImageBitmap | HTMLImageElement | null;
  texture.dispose();
  if (image && 'close' in image) image.close();
}

/** Trazo de tinta con grosor de pincel sobre una forma ya definida. */
export function inkShape(ctx: CanvasRenderingContext2D, fill: string | CanvasGradient, width = 9): void {
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#10141e';
  ctx.lineWidth = width;
  ctx.stroke();
}
