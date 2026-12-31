import * as THREE from 'three';
import { DEEP_GLSL, uDeep } from '../hondura';
import { lampUniforms, type LampUniforms } from '../sombras';

/** Lo más lejano sigue a la cámara en esta proporción; lo que está en el plano de pelea, nada; lo más cercano, al revés. */
const FOLLOW = { x: 0.42, y: 0.25 } as const;
/** Al abrirse el plano, el fondo se encoge menos que los luchadores: así se siente la distancia. */
const DOLLY = 0.22;
const REST = { y: 1.4, height: 4.2 } as const;
/** Medidas de la lámina: 3072 × 960 píxeles, 150 por unidad, con los pies en y = 825. */
export const SHEET = { width: 3072, height: 960, scale: 150, middle: 1536, ground: 825 } as const;
export const toX = (px: number): number => (px - SHEET.middle) / SHEET.scale;
export const toY = (py: number): number => (SHEET.ground - py) / SHEET.scale;

/** Lo que comparten todas las capas de un lugar: la hora, el viento, la ráfaga del último golpe, dónde está la cámara y qué fuego hay encendido. */
export interface Air extends LampUniforms {
  readonly uTime: { value: number };
  readonly uGust: { value: number };
  readonly uWind: { value: number };
  readonly uEye: { value: THREE.Vector2 };
  readonly uDolly: { value: number };
  readonly uCheer: { value: number };
  readonly uTint: { value: THREE.Color };
  /** Cuánto volumen tiene el cuadro: lo pone la vista. */
  readonly uDeep: typeof uDeep;
}
export const createAir = (wind: number): Air => ({ uTime: { value: 0 }, uGust: { value: 0 }, uWind: { value: wind }, uEye: { value: new THREE.Vector2(0, REST.y) }, uDolly: { value: 0 }, uCheer: { value: 0.15 }, uTint: { value: new THREE.Color(1, 1, 1) }, uDeep, ...lampUniforms() });
export function lookFrom(air: Air, x: number, y: number, height: number): void {
  air.uEye.value.set(x, y);
  air.uDolly.value = (height / REST.height - 1) * DOLLY;
}

/** Aire para lo lejano cuando se pinta aparte: con la cámara en reposo y su propio reloj. */
export const stillAir = (air: Air): Air => ({ ...air, uTime: { value: 0 }, uEye: { value: new THREE.Vector2(0, REST.y) }, uDolly: { value: 0 } });
/** Alto de la pantalla con la cámara en reposo. */
export const REST_HEIGHT = REST.height;
/** Punto del infinito que queda al centro de la pantalla: el que `recede` deja donde está la cámara. */
export function farthest({ uEye }: Air): { x: number; y: number } {
  const { x, y } = uEye.value;
  return { x: x - x * FOLLOW.x, y: y - (y - REST.y) * FOLLOW.y };
}

/** `near` = 1 en el plano de pelea, 0 en el infinito, más de 1 delante de los luchadores. */
export const AIR_GLSL = /* glsl */ `
uniform float uTime, uGust, uWind, uDolly, uCheer;
uniform vec2 uEye;
vec2 recede(vec2 p, float near){
  float far = 1. - near;
  p += vec2(uEye.x * ${FOLLOW.x}, (uEye.y - ${REST.y}) * ${FOLLOW.y}) * far;
  return uEye + (p - uEye) * (1. + far * uDolly);
}
${DEEP_GLSL}
/** Dónde va cada punto de una capa: corrido según la cámara o, en una sentencia, a su distancia de verdad. */
vec3 place(vec2 p, float near){
  vec3 flat_ = vec3(recede(p, near), 0.);
  return uDeep.x <= 0. ? flat_ : mix(flat_, solid(p, near), uDeep.x);
}
float hash1(float n){ return fract(sin(n * 91.345) * 47453.5453); }`;

export const NOISE_GLSL = /* glsl */ `
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y); }`;
