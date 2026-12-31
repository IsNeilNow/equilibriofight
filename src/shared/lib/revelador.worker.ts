import { decode, free } from './bytes';
import { WASM } from './revelador.wasm';
import { grain } from './ruido';

/**
 * Revela los dibujos fuera del hilo principal, para las computadoras sin tarjeta gráfica: les pone de una vez la oclusión, el brillo, la luz
 * que atraviesa la piel y el filo de Fresnel. Son las mismas cuentas de rendering/luzCuerpo.ts; así, pintarlos después cuesta lo mismo que siempre.
 */
export interface Matter { readonly name: string; readonly side: number; readonly cube: Uint8Array }
export interface Job { readonly ticket: number; readonly name: string; readonly art: Blob; readonly volume: Blob; readonly width: number; readonly height: number }
export interface Developed { readonly ticket: number; readonly bitmap: ImageBitmap | null }

/** Las cuentas viven en scripts/luz/revelador.c, compiladas a WebAssembly: van de cuatro en cuatro puntos. */
interface Press {
  readonly memory: WebAssembly.Memory;
  readonly __heap_base: WebAssembly.Global<'i32'>;
  readonly revela: (px: number, volume: number, cube: number, grit: number, room: number, w: number, h: number, vw: number, vh: number, side: number) => void;
}
const press: Promise<Press> = WebAssembly.instantiate(decode(WASM)).then(({ instance }) => {
  const made = instance.exports as unknown as Press;
  spare = (made.__heap_base.value + 15) & ~15;
  place(made, grain());
  return made;
});
/** Dónde empieza lo que queda libre, y dónde quedó cada material. */
let spare = 0;
const PAGE = 65536;
/** Aparta sitio en la memoria del módulo; crece solo si no alcanza. */
function room(made: Press, from: number, bytes: number): number {
  const short = from + bytes - made.memory.buffer.byteLength;
  if (short > 0) made.memory.grow(Math.ceil(short / PAGE));
  return (from + bytes + 15) & ~15;
}
/** Deja algo guardado para siempre y devuelve dónde quedó. */
function place(made: Press, data: Uint8Array): number {
  const at = spare;
  spare = room(made, at, data.length);
  new Uint8Array(made.memory.buffer, at, data.length).set(data);
  return at;
}

const matters = new Map<string, { readonly side: number; readonly cube: Uint8Array; at: number | null }>();

/** Le pone la luz al dibujo, en la memoria del módulo: la imagen que devuelve vale hasta el siguiente. */
function develop(made: Press, picture: ImageData, shape: ImageData, name: string): ImageData {
  const matter = matters.get(name)!;
  matter.at ??= place(made, matter.cube);
  const { width: w, height: h } = picture;
  const { width: vw, height: vh } = shape;
  const grit = (made.__heap_base.value + 15) & ~15;
  const volume = spare;
  const px = room(made, volume, shape.data.length);
  const work = room(made, px, picture.data.length);
  // Lo que pide revelador.c: dos mapas chicos, lo que sabe cada punto del volumen y un renglón.
  const cells = (Math.ceil(w / 6) + 1) * (Math.ceil(h / 6) + 1);
  room(made, work, (cells * 2 + (vw * vh + vw + 2) * 8) * 4);
  new Uint8ClampedArray(made.memory.buffer, volume, shape.data.length).set(shape.data);
  const art = new Uint8ClampedArray(made.memory.buffer, px, picture.data.length);
  art.set(picture.data);
  made.revela(px, volume, matter.at, grit, work, w, h, vw, vh, matter.side);
  return new ImageData(art, w, h);
}

/** Un lienzo para cada cosa, siempre los mismos: solo crecen. */
const boards = [0, 1].map(() => new OffscreenCanvas(8, 8).getContext('2d', { willReadFrequently: true })!);
async function pixels(board: number, blob: Blob, size: readonly [number, number] | null): Promise<ImageData> {
  const bitmap = await createImageBitmap(blob, { colorSpaceConversion: 'none', ...(size && { resizeWidth: size[0], resizeHeight: size[1], resizeQuality: 'medium' as const }) });
  const { width: w, height: h } = bitmap;
  const ctx = boards[board]!;
  if (ctx.canvas.width < w || ctx.canvas.height < h) { ctx.canvas.width = Math.max(ctx.canvas.width, w); ctx.canvas.height = Math.max(ctx.canvas.height, h); }
  ctx.globalCompositeOperation = 'copy';
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();
  return ctx.getImageData(0, 0, w, h);
}

/** Uno por uno: comparten los lienzos. */
let queue: Promise<void> = Promise.resolve();
self.onmessage = ({ data }: MessageEvent<Matter | Job>): void => {
  if (!('ticket' in data)) { matters.set(data.name, { side: data.side, cube: data.cube, at: null }); return; }
  const { ticket, name, art, volume, width, height } = data;
  queue = queue.then(async () => {
    let bitmap: ImageBitmap | null = null;
    try {
      if (matters.has(name)) {
        const made = await press;
        const picture = await pixels(0, art, [width, height]);
        const shape = await pixels(1, volume, null);
        bitmap = await createImageBitmap(develop(made, picture, shape, name), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
        free(picture.data, shape.data);
      }
    } catch { /* Se pintará sin revelar. */ }
    const reply: Developed = { ticket, bitmap };
    (self as unknown as { postMessage: (message: Developed, transfer: Transferable[]) => void }).postMessage(reply, bitmap ? [bitmap] : []);
  });
};
