import * as THREE from 'three';

/** Con cuánta fuerza arde: con la energía llena, al soltar algo especial o en MAX, y al dictar sentencia. */
export type AuraIntensity = 'idle' | 'charged' | 'sentence';

/** Los tonos de una llama, de lo que se apaga a lo que quema. */
export interface FlameTones { readonly smoke: string; readonly deep: string; readonly main: string; readonly bright: string; readonly hot: string }

const hex = (h: number, s: number, l: number): string => `#${new THREE.Color().setHSL((h + 1) % 1, s, l, THREE.SRGBColorSpace).getHexString(THREE.SRGBColorSpace)}`;
/** Matices de fuego de leña: del rojo al amarillo. */
const isWarm = (h: number): boolean => h < 0.17 || h > 0.955;

/**
 * Los tonos de la llama a partir de `auraColor`. Una cálida es fuego de verdad: corazón casi blanco, amarillo, naranja y rojo que se vuelve
 * humo. Las demás —azul, jade, violeta, rosa— arden igual, pero hacia el tono frío que les toca.
 */
export function flameTones(auraColor: string): FlameTones {
  const { h, s } = new THREE.Color(auraColor).getHSL({ h: 0, s: 0, l: 0 }, THREE.SRGBColorSpace);
  if (isWarm(h)) {
    // El rojo puro se acerca al naranja y lo amarillo también: entre los dos está el fuego.
    const turn = h > 0.955 ? h - 1 : h;
    const main = turn * 0.72 + 0.022;
    return { smoke: hex(main - 0.03, 0.55, 0.09), deep: hex(main - 0.028, 0.95, 0.27), main: hex(main, 1, 0.5), bright: hex(Math.min(0.14, main + 0.065), 1, 0.6), hot: hex(0.135, 1, 0.86) };
  }
  const fall = h > 0.45 && h < 0.8 ? 0.045 : h >= 0.8 ? 0.05 : 0.035;
  const rise = h > 0.45 && h < 0.8 ? -0.05 : h >= 0.8 ? 0.02 : -0.045;
  return { smoke: hex(h + fall, 0.5, 0.09), deep: hex(h + fall, Math.max(0.8, s), 0.27), main: hex(h, Math.max(0.88, s), 0.54), bright: hex(h + rise, 0.95, 0.7), hot: hex(h + rise, 1, 0.87) };
}

const STEPS = 64;
/** De qué tono es la llama según lo caliente que está (0 a 1), cuánta luz da y cuánto tapa lo de atrás. */
const RAMP: readonly (readonly [heat: number, tone: keyof FlameTones, light: number, cover: number])[] = [
  [0, 'smoke', 0, 0], [0.04, 'smoke', 0.5, 0.16], [0.11, 'deep', 0.8, 0.62], [0.3, 'main', 0.9, 0.84], [0.62, 'bright', 0.96, 0.86], [0.92, 'hot', 1, 0.86], [1, 'hot', 1.06, 0.88],
];
/** La tabla RGBA que lee la tarjeta: luz ya multiplicada, y en la transparencia lo que tapa. */
export function flameRamp(auraColor: string): Uint8Array<ArrayBuffer> {
  const tones = flameTones(auraColor);
  const stops = RAMP.map(([heat, tone, light, cover]) => {
    const { r, g, b } = new THREE.Color(tones[tone]).convertLinearToSRGB();
    return { heat, rgba: [r * light, g * light, b * light, cover] as const };
  });
  const out = new Uint8Array(STEPS * 4);
  for (let i = 0; i < STEPS; i++) {
    const heat = i / (STEPS - 1);
    const k = Math.max(1, stops.findIndex((stop) => stop.heat >= heat));
    const [a, b] = [stops[k - 1]!, stops[k]!];
    const t = (heat - a.heat) / (b.heat - a.heat);
    for (let c = 0; c < 4; c++) out[i * 4 + c] = Math.round(Math.min(1, a.rgba[c]! + (b.rgba[c]! - a.rgba[c]!) * t) * 255);
  }
  return out;
}
export const FLAME_STEPS = STEPS;
