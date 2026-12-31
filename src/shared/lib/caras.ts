import type { CharacterId } from '../../features/characters/types';
import type { Emotion } from '../../features/story/emociones';
import { decode } from './bytes';
import { BINARY, downloadIndexed } from './descarga';
import { Courier } from './encargos';
import { artFolder } from './partes';

/** Bocas dibujadas por emoción: cerrada, entreabierta, abierta, muy abierta y parpadeo. */
export const MOUTHS = 5;
export const BLINK = 4;
type Spot = readonly [number, number];
export interface FaceMarks { readonly head: Spot; readonly mouth: Spot; readonly eyes: readonly Spot[] }
interface RawFace { readonly s: readonly number[]; readonly o: readonly Spot[]; readonly b: Spot; readonly h: Spot }
type Index = Readonly<Record<string, RawFace>>;
export interface Faces {
  /** Imagen de una emoción con esa boca. */
  url(emotion: Emotion, mouth: number): string;
  marks(emotion: Emotion): FaceMarks;
}
declare global {
  interface Window { __caras?: (id: CharacterId, index: Index, data: string) => void }
}

const cache = new Map<CharacterId, Promise<Faces | null>>();
const courier = new Courier<readonly [Index, string]>();
const receive: Window['__caras'] = (id, index, data) => courier.receive(id, [index, data]);
Object.assign(globalThis, { __caras: receive });

function open(index: Index, bytes: Uint8Array<ArrayBuffer>): Faces {
  const urls = new Map<string, string>();
  let at = 0;
  for (const [emotion, { s }] of Object.entries(index)) s.forEach((size, mouth) => {
    urls.set(`${emotion}/${mouth}`, URL.createObjectURL(new Blob([bytes.subarray(at, at + size)], { type: 'image/webp' })));
    at += size;
  });
  return {
    url: (emotion, mouth) => urls.get(`${emotion}/${mouth}`) ?? urls.values().next().value!,
    marks: (emotion) => { const face = index[emotion] ?? Object.values(index)[0]!; return { head: face.h, mouth: face.b, eyes: face.o }; },
  };
}

/** Van en public/arte/caras-<id>.js, como los fotogramas, y solo se piden al entrar a la historia. null si faltan: la escena usa entonces su lámina. */
export function loadFaces(id: CharacterId): Promise<Faces | null> {
  const known = cache.get(id);
  if (known) return known;
  // Sin página no hay retratos: las escenas corren igual.
  if (typeof document === 'undefined') return Promise.resolve(null);
  const faces = artFolder(id).then(async (folder) => {
    if (BINARY) return open(...await downloadIndexed<Index>(`${folder}caras-${id}.bin`));
    const [index, data] = await courier.fetch(id, `${folder}caras-${id}.js`);
    return open(index, decode(data));
  }).catch(() => { cache.delete(id); return null; });
  cache.set(id, faces);
  return faces;
}
