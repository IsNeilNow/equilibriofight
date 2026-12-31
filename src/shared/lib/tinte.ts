import { useEffect, useRef, useState } from 'react';
import { darkTones, RAMP, rampOf, type Tone } from '../../features/characters/tintes';
import type { CharacterId } from '../../features/characters/types';
import { toneMaps } from './assets';
import { free } from './bytes';

/** Repinta las imágenes sueltas (retratos, láminas, primeros planos, pedazos) con la misma cuenta que usa la pelea. */
const paints = new Map<string, Promise<HTMLCanvasElement>>();
const urls = new Map<string, string>();
const waiting = new Map<string, Promise<string>>();

function read(image: CanvasImageSource, width: number, height: number): ImageData {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(image, 0, 0);
  return ctx.getImageData(0, 0, width, height);
}
async function pixels(url: string): Promise<ImageData> {
  const image = new Image();
  image.src = url;
  await image.decode();
  return read(image, image.naturalWidth, image.naturalHeight);
}
/** `size` = tamaño al que se va a ver: repintar menos puntos es repintar más rápido. */
async function blobPixels(blob: Blob, size: readonly [number, number] | null, exact = false): Promise<ImageData> {
  const image = await createImageBitmap(blob, { colorSpaceConversion: 'none', ...(size && { resizeWidth: size[0], resizeHeight: size[1], resizeQuality: exact ? 'pixelated' : 'medium' }) });
  const data = read(image, image.width, image.height);
  image.close();
  return data;
}

/** `tones` trae en rojo el número del color (de 16 en 16); `light`, la luz de los colores oscuros. */
export function repaint(art: Uint8ClampedArray, tones: Uint8ClampedArray, light: Uint8ClampedArray | null, ramp: Uint8Array, dark: number): void {
  const last = RAMP.width - 1;
  for (let i = 0; i < art.length; i += 4) {
    const role = tones[i]! >> 4;
    if (role === 0 || art[i + 3] === 0) continue;
    const own = light !== null && (dark & (1 << role)) !== 0;
    const row = (role + (own ? 16 : 0)) * RAMP.width * 4;
    if (ramp[row + 3] === 0) continue;
    const at = (own ? light[i]! / 255 : (art[i]! * 0.299 + art[i + 1]! * 0.587 + art[i + 2]! * 0.114) / 255) * last;
    const a = Math.floor(at);
    const b = Math.min(last, a + 1);
    const t = at - a;
    for (let c = 0; c < 3; c++) art[i + c] = ramp[row + a * 4 + c]! * (1 - t) + ramp[row + b * 4 + c]! * t;
  }
}

/** Un cuadro de la animación en otro color. */
export async function dyedFrame(art: Blob, tones: Blob, light: Blob | null, id: CharacterId, tone: Tone, size: readonly [number, number] | null = null): Promise<ImageBitmap> {
  const picture = await blobPixels(art, size);
  // El mapa de luz viaja más chico que el dibujo: los tres se leen al mismo tamaño.
  const same = [picture.width, picture.height] as const;
  const [map, glow] = await Promise.all([blobPixels(tones, same, true), light && light.size > 0 ? blobPixels(light, same) : null]);
  repaint(picture.data, map.data, glow?.data ?? null, rampOf(id, tone), darkTones(id));
  const bitmap = await createImageBitmap(picture);
  free(picture.data, map.data, glow?.data);
  return bitmap;
}

/** Una imagen del luchador (`gato/laminas/guardia`) en otro color, lista en un lienzo. */
export function dyedCanvas(key: string, id: CharacterId, tone: Tone): Promise<HTMLCanvasElement> {
  const name = `${key}#${tone}`;
  const known = paints.get(name);
  if (known) return known;
  const work = (async () => {
    const maps = toneMaps(key);
    const [art, tones, light] = await Promise.all([pixels(maps.image), maps.tones ? pixels(maps.tones) : null, maps.light ? pixels(maps.light) : null]);
    if (tones && tone !== 0) repaint(art.data, tones.data, light?.data ?? null, rampOf(id, tone), darkTones(id));
    const canvas = document.createElement('canvas');
    canvas.width = art.width;
    canvas.height = art.height;
    canvas.getContext('2d')!.putImageData(art, 0, 0);
    free(art.data, tones?.data, light?.data);
    return canvas;
  })();
  paints.set(name, work);
  // Quien la pidió se la queda; aquí solo se recuerda mientras se pinta, para no hacerla dos veces.
  void work.then(() => { window.setTimeout(() => paints.delete(name), 2000); }, () => paints.delete(name));
  return work;
}

/** La misma imagen como dirección para <img>. */
export function dyedUrl(key: string, id: CharacterId, tone: Tone): Promise<string> {
  const name = `${key}#${tone}`;
  let url = waiting.get(name);
  if (!url) {
    url = dyedCanvas(key, id, tone)
      .then((canvas) => new Promise<Blob | null>((resolve) => { canvas.toBlob(resolve, 'image/webp', 0.92); }))
      .then((blob) => { const made = blob ? URL.createObjectURL(blob) : toneMaps(key).image; urls.set(name, made); paints.delete(name); return made; });
    waiting.set(name, url);
    void url.catch(() => waiting.delete(name));
  }
  return url;
}

/** Dirección de la imagen con ese color. Mientras se repinta sigue la anterior del mismo luchador y color; si no la hay, ninguna, para que nunca asome el color equivocado. */
export function useDyed(key: string, id: CharacterId, tone: Tone): string | undefined {
  const name = `${key}#${tone}`;
  const [, refresh] = useState(0);
  const shown = useRef<{ who: string; url: string } | null>(null);
  const who = `${id}#${tone}`;
  useEffect(() => {
    if (tone === 0 || urls.has(name)) return;
    let alive = true;
    dyedUrl(key, id, tone).then(() => { if (alive) refresh((n) => n + 1); }).catch(() => undefined);
    return () => { alive = false; };
  }, [key, id, tone, name]);
  const url = tone === 0 ? toneMaps(key).image : urls.get(name);
  useEffect(() => { if (url) shown.current = { who, url }; }, [who, url]);
  return url ?? (shown.current?.who === who ? shown.current.url : undefined);
}
