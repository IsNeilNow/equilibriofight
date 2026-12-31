import * as THREE from 'three';
import { CUBE, matterOf } from '../characters/materia';
import type { CharacterId } from '../characters/types';
import { GRAIN, grain, spots, SPOTS_SIDE } from '../../shared/lib/ruido';
import type { StageInfo } from './stages';

/**
 * Cómo le pega la luz a un cuerpo dibujado. El dibujo no cambia: encima se le suma lo que haría un material de verdad según hacia dónde
 * mira cada punto y de qué está hecho. Las mismas cuentas las hace revelador.worker.ts para las computadoras sin tarjeta gráfica,
 * una sola vez por dibujo; si se ajusta algo aquí, va también allá.
 */
let speck: THREE.DataTexture | null = null;
/** El ruido, como textura que comparten todos. */
export function grainTexture(): THREE.DataTexture {
  if (speck) return speck;
  speck = new THREE.DataTexture(grain(), GRAIN, GRAIN, THREE.RGBAFormat);
  speck.wrapS = speck.wrapT = THREE.RepeatWrapping;
  speck.magFilter = THREE.LinearFilter;
  speck.minFilter = THREE.LinearMipmapLinearFilter;
  speck.generateMipmaps = true;
  speck.needsUpdate = true;
  return speck;
}
let spotted: THREE.DataTexture | null = null;
/** El ruido de las manchas, ya calculado: sin tarjeta gráfica, leerlo cuesta la cuarta parte que hacer la cuenta en cada punto. */
export function spotsTexture(fine: boolean): THREE.DataTexture {
  if (spotted) return spotted;
  const side = SPOTS_SIDE * (fine ? 2 : 1);
  spotted = new THREE.DataTexture(spots(side), side, side, THREE.RGBAFormat);
  spotted.wrapS = spotted.wrapT = THREE.RepeatWrapping;
  spotted.magFilter = spotted.minFilter = THREE.LinearFilter;
  spotted.needsUpdate = true;
  return spotted;
}
const stuffs = new Map<string, THREE.Data3DTexture>();
/** El cubo que dice de qué material es cada color. `rough` = sin mezclar entre cubitos: sin tarjeta gráfica cuesta la octava parte. */
export function stuffTexture(id: CharacterId, rough = false): THREE.Data3DTexture {
  const key = `${id}${rough ? '-' : ''}`;
  let texture = stuffs.get(key);
  if (!texture) {
    texture = new THREE.Data3DTexture(matterOf(id), CUBE, CUBE, CUBE);
    texture.format = THREE.RGBAFormat;
    texture.minFilter = texture.magFilter = rough ? THREE.NearestFilter : THREE.LinearFilter;
    texture.needsUpdate = true;
    stuffs.set(key, texture);
  }
  return texture;
}

/** De dónde viene la luz principal de un lugar y de qué color es. */
export interface KeyLight { readonly from: THREE.Vector3; readonly tint: THREE.Vector3 }
export function keyOf({ sun, light, night, neon }: Pick<StageInfo, 'sun' | 'light' | 'night' | 'neon'>): KeyLight {
  const tint = new THREE.Color(light).convertLinearToSRGB();
  // De noche manda el neón más cercano; de día, el sol.
  if (night) tint.lerp(new THREE.Color(neon[sun.side > 0 ? 0 : 1]).convertLinearToSRGB(), 0.35);
  return { from: new THREE.Vector3(-sun.side * 1.1 || -0.3, 0.62, 0.66).normalize(), tint: new THREE.Vector3(tint.r, tint.g, tint.b) };
}

/** De qué está hecho un color. Necesita `uStuff`. */
export const STUFF_GLSL = /* glsl */ `vec4 stuffOf(vec3 c){ return texture(uStuff, clamp(c, 0., 1.) * ${((CUBE - 1) / CUBE).toFixed(5)} + ${(0.5 / CUBE).toFixed(5)}); }`;

export const RELIGHT_GLSL = /* glsl */ `
/** Rugosidad, brillo, translucidez y pelusa de cada color. */
uniform highp sampler3D uStuff;
/** Nubes, hebras, poros y grano. */
uniform sampler2D uGrain;
/** Hacia dónde está la luz, y su color. */
uniform vec3 uKey, uKeyTint;
${STUFF_GLSL}
/** Brillo de microfacetas: una mancha chica y fuerte en lo pulido, amplia y tenue en lo áspero. */
float gleam(vec3 n, vec3 l, float rough, float shine){
  float a = rough * rough; a *= a;
  float nh = max(0., dot(n, normalize(l + vec3(0., 0., 1.)))), d = nh * nh * (a - 1.) + 1., s = a / (d * d) * .25 * shine;
  return s / (1. + s);
}
/** \`c\`: color del dibujo; \`stuff\`: su material; \`open\`: luz ambiente que le llega; \`line\`: 1 donde es línea de tinta; \`thin\`: qué tan delgado es ahí. */
vec3 relight(vec3 c, vec4 stuff, vec3 n, vec3 grit, float open, float line, float thin, vec3 sky){
  float ndl = dot(n, uKey), soft = 1. - n.z, dry = 1. - line;
  vec3 o = c * (.89 + .23 * smoothstep(-.25, .85, ndl));
  // Oclusión con color: lo tapado se enfría en lugar de ensuciarse.
  o *= mix(vec3(.38, .28, .45), vec3(1.), open);
  // Dispersión bajo la piel: la luz entra, se tiñe por dentro y sale cerca de la sombra o por donde el cuerpo es delgado.
  vec3 within = c * sqrt(max(c, 0.)) * vec3(1.38, .92, .86);
  o += within * stuff.b * dry * ((1. - smoothstep(0., .60, abs(ndl - .05))) * .22 + thin * (.35 + .65 * max(0., .5 - .5 * ndl)) * .66) * mix(vec3(1.), uKeyTint, .5);
  o += uKeyTint * gleam(n, uKey, clamp(stuff.r + (grit.z - .5) * .22, .06, 1.), stuff.g) * open * dry * .56;
  // Fresnel: lo que se mira de canto recoge el cielo; la pelusa, además, su propio color.
  float rim = soft * soft * soft * (.45 + .55 * max(-.4, n.y)) * open * (1. - line * .75);
  o += mix(sky, c * 1.7, stuff.a * .6) * rim * (.34 + .40 * stuff.a);
  return o + c * stuff.a * soft * sqrt(soft) * .36 * dry * open;
}`;
