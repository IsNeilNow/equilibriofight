import * as THREE from 'three';
import { DEEP_GLSL, uDeep } from './hondura';
import { spotsTexture } from './luzCuerpo';
import { keepColor, NOIR_END } from './noir';
import { graphics } from '../../shared/lib/equipo';
import { quad, Shaded } from './sombreado';

const VERTEX = /* glsl */ `
uniform vec4 uPart;
varying vec2 vUv;
varying vec3 vTone;
#ifdef PISO
${DEEP_GLSL}
#endif
void main(){
  vUv = uPart.xy + uv * uPart.zw;
  vec4 p = vec4(position, 1.);
#ifdef USE_INSTANCING
  p = instanceMatrix * p;
#endif
#ifdef USE_INSTANCING_COLOR
  vTone = instanceColor;
#else
  vTone = vec3(1.);
#endif
#ifdef PISO
  gl_Position = projectionMatrix * viewMatrix * vec4(laid((modelMatrix * p).xy), 1.);
#else
  gl_Position = projectionMatrix * modelViewMatrix * p;
#endif
}`;
const FRAGMENT = /* glsl */ `
uniform sampler2D uMap;
uniform vec4 uPaint;
varying vec2 vUv;
varying vec3 vTone;
#ifdef SANGRE
/** Las mismas manchas que llevan los cuerpos; uSoak dice a qué tamaño y desde dónde, y uBath, cuánto lo cubren. */
uniform sampler2D uSpots;
uniform vec4 uSoak;
uniform float uBath;
#endif
void main(){
#ifdef LISO
  gl_FragColor = vec4(uPaint.rgb * vTone, uPaint.a);
#else
  vec4 c = texture2D(uMap, vUv) * uPaint;
  if (c.a < .006) discard;
#ifdef SANGRE
  // La sangre se mete entre las hebras y las junta en mechones; donde se acumula, brilla.
  vec2 at = vUv * uSoak.xy + uSoak.zw;
  vec4 spot = texture2D(uSpots, at), around = textureLod(uMap, vUv, 2.4);
  float strand = dot(c.rgb - around.rgb / max(around.a, .35), vec3(.30, .59, .11)), amount = (spot.g - 1. + uBath) * 1.2 - strand * .30;
  float wet = smoothstep(-.03, .03, amount) * smoothstep(.02, .14, dot(c.rgb, vec3(.33))), deep = smoothstep(.0, .15, amount);
  vec3 bath = min(mix(c.rgb * vec3(.54, .062, .068) + vec3(.12, 0., .008), vec3(.34, .006, .014), deep * .66) * (.56 + .70 * clamp(.5 + strand * 5., 0., 1.1)), vec3(.60, .075, .085));
  bath += vec3(1., .78, .74) * (smoothstep(.040, .14, strand) * .16 + smoothstep(.72, .84, texture2D(uSpots, at * 2.7).r) * deep * .34);
  c.rgb = mix(c.rgb, bath, wet);
#endif
  gl_FragColor = vec4(c.rgb * vTone, c.a);
#endif
#ifdef SANGRE
  vec3 red = gl_FragColor.rgb;
#endif
${NOIR_END}
#ifdef SANGRE
  // En los súper solo la sangre conserva el color.
  gl_FragColor.rgb = mix(gl_FragColor.rgb, red, wet);
#endif
}`;

export interface InkOptions {
  readonly picture?: THREE.Texture | null;
  readonly color?: THREE.ColorRepresentation;
  readonly opacity?: number;
  /** Suma luz en lugar de tapar. */
  readonly glow?: boolean;
  /** Conserva su color aunque un súper lo ponga todo en blanco y negro. */
  readonly vivid?: boolean;
  /** Sin dibujo: un color liso. */
  readonly plain?: boolean;
  /** Va pintado sobre el piso: visto desde otro ángulo, se queda acostado. */
  readonly floor?: boolean;
  /** Bañado en sangre: cuánto lo cubre (0..1) y lo que mide el dibujo, para que las manchas salgan del mismo tamaño que en el cuerpo. */
  readonly bath?: { readonly cover: number; readonly w: number; readonly h: number; readonly seed: number };
}
/** Cuántas veces cabe la imagen de las manchas en una unidad del escenario. */
const STAINS_PER_UNIT = 5.2 / 16;
/**
 * Pega un dibujo tal como se pintó, teñido y translúcido si hace falta. El material de three.js pasa cada punto a luz lineal
 * y de regreso; aquí todo está ya en color de pantalla, así que sale idéntico y cuesta la mitad.
 */
export class Ink extends Shaded {
  picture: THREE.Texture | null;
  readonly color: THREE.Color;

  constructor({ picture = null, color = '#ffffff', opacity = 1, glow = false, vivid = false, plain = false, floor = false, bath }: InkOptions = {}) {
    super({
      vertexShader: VERTEX, fragmentShader: FRAGMENT, defines: { ...(plain && { LISO: '' }), ...(bath && { SANGRE: '' }), ...(floor && { PISO: '' }) }, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
      blending: glow ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { uMap: { value: picture }, uPaint: { value: new THREE.Vector4(1, 1, 1, 1) }, uPart: { value: new THREE.Vector4(0, 0, 1, 1) }, ...(floor && { uDeep }), ...(bath && { uSpots: { value: spotsTexture(!graphics().lite) }, uBath: { value: bath.cover }, uSoak: { value: new THREE.Vector4(bath.w * STAINS_PER_UNIT, bath.h * STAINS_PER_UNIT, bath.seed * 0.37, bath.seed * 0.61) } }) },
    });
    this.picture = picture;
    this.color = new THREE.Color(color);
    this.opacity = opacity;
    if (vivid) keepColor(this);
  }

  /** Justo antes de pintarse pasa a la tarjeta lo que haya cambiado. */
  override onBeforeRender(): void {
    const { uMap, uPaint, uPart } = this.uniforms;
    const { picture, color, opacity } = this;
    uMap!.value = picture;
    const { r, g, b } = scratch.copyLinearToSRGB(color);
    (uPaint!.value as THREE.Vector4).set(r, g, b, opacity);
    if (picture) (uPart!.value as THREE.Vector4).set(picture.offset.x, picture.offset.y, picture.repeat.x, picture.repeat.y);
  }
}
const scratch = new THREE.Color();

/** Color de aparición: enciende el dibujo por encima de sus propios tonos. */
export const spectral = (color: string): THREE.Color => new THREE.Color(color).multiplyScalar(2);

export type Stamp = THREE.Mesh<THREE.BufferGeometry, Ink>;
/** Una estampa suelta: su cuadro y su tinta. */
export function stamp(width: number, height: number, options: InkOptions, order: number): Stamp {
  const mesh: Stamp = new THREE.Mesh(quad(width, height), new Ink(options));
  mesh.renderOrder = order;
  mesh.frustumCulled = false;
  return mesh;
}
/** Muchas iguales de una sola vez. */
export const stamps = (size: number, options: InkOptions, count: number): THREE.InstancedMesh<THREE.BufferGeometry, Ink> => new THREE.InstancedMesh(quad(size, size), new Ink(options), count);
/** Una muestra de cada variante, para aprenderlas antes de jugar. */
export const everyStamp = (): THREE.Object3D[] => {
  const tinted = stamps(1, {}, 1);
  tinted.setColorAt(0, new THREE.Color());
  const tintedPlain = stamps(1, { plain: true }, 1);
  tintedPlain.setColorAt(0, new THREE.Color());
  return [stamp(1, 1, {}, 0), stamp(1, 1, { vivid: true }, 0), stamp(1, 1, { plain: true }, 0), stamp(1, 1, { bath: { cover: 0, w: 1, h: 1, seed: 0 } }, 0), stamp(1, 1, { vivid: true, bath: { cover: 0, w: 1, h: 1, seed: 0 } }, 0), stamps(1, {}, 1), stamps(1, { vivid: true }, 1), stamps(1, { vivid: true, floor: true }, 1), tinted, tintedPlain];
};
