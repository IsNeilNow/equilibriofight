import { getCharacter } from './index';
import data from './tintes.json';
import type { CharacterId } from './types';

/** Con qué colores pelea alguien: 0 los suyos de siempre, 1 a 4 sus variaciones. */
export type Tone = 0 | 1 | 2 | 3 | 4;
export const TONES: readonly Tone[] = [0, 1, 2, 3, 4];

/** `n` nombre, `e` energía, `m` los dos colores de su muestra, `r` rampas de la tinta a la luz. */
interface RawVariation { readonly n: string; readonly e: string; readonly m: readonly [string, string]; readonly r: string }
/** `osc` = qué colores son tan oscuros que su luz viaja aparte (un bit por color). */
interface RawTones { readonly osc: number; readonly m: readonly [string, string]; readonly v: readonly RawVariation[] }
/** Lo escribe scripts/arte/luchadores/tintes.py comparando dibujos hechos en los dos colores. */
const TABLE = data as unknown as Readonly<Record<CharacterId, RawTones>>;
const variation = (id: CharacterId, tone: Tone): RawVariation | undefined => (tone === 0 ? undefined : TABLE[id].v[tone - 1]);

export const toneName = (id: CharacterId, tone: Tone): string => variation(id, tone)?.n ?? 'Original';
/** Color con el que brilla: cambia con la ropa, para que el marcador también distinga a dos iguales. */
export const auraOf = (id: CharacterId, tone: Tone = 0): string => variation(id, tone)?.e ?? getCharacter(id).palette.aura;
/** Pelaje y ropa, para la muestra de la selección. */
export const swatchOf = (id: CharacterId, tone: Tone): readonly [string, string] => variation(id, tone)?.m ?? TABLE[id].m;
export const darkTones = (id: CharacterId): number => TABLE[id].osc;

/** Tonos por color y colores por tabla: 16 con la claridad del dibujo y 16 con su luz aparte. */
export const RAMP = { width: 64, height: 32 } as const;
const ramps = new Map<string, Uint8Array<ArrayBuffer>>();
/** Tabla RGBA de una variación; alfa 0 = ese color no cambia. */
export function rampOf(id: CharacterId, tone: Tone): Uint8Array<ArrayBuffer> {
  const key = `${id}/${tone}`;
  let ramp = ramps.get(key);
  if (!ramp) {
    ramp = new Uint8Array(RAMP.width * RAMP.height * 4);
    // Cada bloque: a qué fila va y sus tonos RGB de la tinta a la luz.
    const text = atob(variation(id, tone)?.r ?? '');
    for (let at = 0; at < text.length; at += 1 + RAMP.width * 3) {
      const row = text.charCodeAt(at) * RAMP.width;
      for (let i = 0; i < RAMP.width; i++) {
        for (let c = 0; c < 3; c++) ramp[(row + i) * 4 + c] = text.charCodeAt(at + 1 + i * 3 + c);
        ramp[(row + i) * 4 + 3] = 255;
      }
    }
    ramps.set(key, ramp);
  }
  return ramp;
}

/** Dos iguales nunca salen con el mismo color: el segundo toma el siguiente. */
export function apart(players: readonly [CharacterId, CharacterId], [mine, theirs]: readonly [Tone, Tone]): readonly [Tone, Tone] {
  const clash = players[0] === players[1] && mine === theirs;
  return [mine, clash ? nextTone(theirs) : theirs];
}
export const nextTone = (tone: Tone, step: 1 | -1 = 1): Tone => ((tone + step + TONES.length) % TONES.length) as Tone;
