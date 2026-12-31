import * as THREE from 'three';
import type { StageInfo } from './stages';
import { DEEP_GLSL, uDeep } from './hondura';
import { quad, Shaded } from './sombreado';

/** Capa de three.js donde viven las siluetas: la cámara del juego no las ve. */
export const CAST_LAYER = 1;
/** Trozo del escenario que cubre el mapa de siluetas, en unidades. */
const SPAN = { width: 10.4, height: 5.2, bottom: -0.35 } as const;
const PIXELS = { width: 1024, height: 512 } as const;
/** Altura en la que tocan los pies. */
export const FOOT = -0.05;

/** Cuánto tapan los cuerpos alrededor de un punto. Mientras más grande el radio, más pequeña (y más suave) es la copia que se consulta. */
export const CAST_GLSL = /* glsl */ `
uniform sampler2D uCast;
uniform vec4 uCastBox;
const vec2 CAST_TEXEL = vec2(1. / ${PIXELS.width}., 1. / ${PIXELS.height}.);
vec3 covered(vec2 at, float radius){
  float lod = max(0., log2(radius * ${(PIXELS.width / SPAN.width).toFixed(1)}));
  vec2 p = (at - uCastBox.xy) * uCastBox.zw, o = CAST_TEXEL * exp2(lod) * .62;
  vec3 c = textureLod(uCast, p, lod).rgb * .28;
  c += (textureLod(uCast, p + o, lod).rgb + textureLod(uCast, p - o, lod).rgb + textureLod(uCast, p + vec2(o.x, -o.y), lod).rgb + textureLod(uCast, p + vec2(-o.x, o.y), lod).rgb) * .18;
  return c;
}`;

/**
 * Siluetas de todos los que hacen sombra, vistas de frente y con sus copias cada vez más borrosas. De aquí salen
 * la sombra suave del piso, el contacto de los pies y lo que un cuerpo le tapa a otro.
 */
export class Shade {
  private readonly target = new THREE.WebGLRenderTarget(PIXELS.width, PIXELS.height, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
  private readonly camera = new THREE.OrthographicCamera(-SPAN.width / 2, SPAN.width / 2, SPAN.height, 0, -10, 10);
  readonly uniforms = { uCast: { value: this.target.texture }, uCastBox: { value: new THREE.Vector4(0, SPAN.bottom, 1 / SPAN.width, 1 / SPAN.height) } };
  private readonly tint = new THREE.Color();
  private taken = 0;

  constructor(private readonly renderer: THREE.WebGLRenderer) {
    this.camera.layers.set(CAST_LAYER);
    this.camera.position.y = SPAN.bottom;
  }

  /** Cada luchador se anota en un color distinto del mapa, para saber quién tapa a quién. */
  channel(): THREE.Vector3 { return new THREE.Vector3().setComponent(this.taken++ % 3, 1); }

  render(scene: THREE.Scene, x: number): void {
    const { renderer, camera } = this;
    camera.position.x = x;
    this.uniforms.uCastBox.value.x = x - SPAN.width / 2;
    const alpha = renderer.getClearAlpha();
    renderer.getClearColor(this.tint);
    renderer.setClearColor(0x000000, 0);
    renderer.setRenderTarget(this.target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.setClearColor(this.tint, alpha);
  }

  dispose(): void { this.target.dispose(); }
}

/** Luz que se mueve: energía, fuego, un destello. `reach` en unidades. */
export interface Lamp { readonly x: number; readonly y: number; readonly reach: number; readonly power: number; readonly color: THREE.Color }
export const LAMPS = 3;
export interface LampUniforms { readonly uLamps: { value: THREE.Vector4[] }; readonly uLampTint: { value: THREE.Vector3[] } }
export const lampUniforms = (): LampUniforms => ({ uLamps: { value: Array.from({ length: LAMPS }, () => new THREE.Vector4()) }, uLampTint: { value: Array.from({ length: LAMPS }, () => new THREE.Vector3()) } });
export function setLamps(uniforms: LampUniforms, lamps: readonly Lamp[]): void {
  uniforms.uLamps.value.forEach((slot, i) => {
    const lamp = lamps[i];
    slot.set(lamp?.x ?? 0, lamp?.y ?? 0, lamp?.reach ?? 1, lamp?.power ?? 0);
    if (lamp) uniforms.uLampTint.value[i]!.set(lamp.color.r, lamp.color.g, lamp.color.b);
  });
}

/** Se calcula en un lienzo chico: es una sombra suave, y así cuesta la dieciseisava parte. */
const PATCH = { width: 512, height: 72 } as const;
const PATCH_VERTEX = /* glsl */ `
/** Trozo de piso que cubre: centro y medio tamaño, en unidades. */
uniform vec4 uPatch;
varying vec2 vPlace;
void main(){ vPlace = uPatch.xy + position.xy * uPatch.zw; gl_Position = vec4(position.xy, 0., 1.); }`;
const GROUND_VERTEX = /* glsl */ `
varying vec2 vUv;
${DEEP_GLSL}
void main(){ vUv = uv; gl_Position = projectionMatrix * viewMatrix * vec4(laid((modelMatrix * vec4(position, 1.)).xy), 1.); }`;
const GROUND_MIX = /* glsl */ `
uniform sampler2D uMap;
varying vec2 vUv;
void main(){ gl_FragColor = vec4(texture2D(uMap, vUv).rgb, 1.); }`;

const GROUND_FRAGMENT = /* glsl */ `
${CAST_GLSL}
/** Hacia dónde cae la sombra por cada unidad de altura (x, y), cuánto se difumina y qué tan densa es. */
uniform vec4 uSun;
uniform vec3 uInk;
uniform vec4 uLamps[${LAMPS}];
uniform vec3 uLampTint[${LAMPS}];
uniform float uClouds, uTime, uFade;
uniform vec4 uPatch;
varying vec2 vPlace;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y); }
float whole(vec3 c){ return 1. - (1. - min(c.r, 1.)) * (1. - min(c.g, 1.)) * (1. - min(c.b, 1.)); }
void main(){
  float off = vPlace.y - (${FOOT.toFixed(3)}), d = abs(off);
  // Sombra arrojada: nítida en los pies, cada vez más suave hacia la cabeza.
  float high = off / uSun.y, dark = 0.;
  if (high > 0.) dark = whole(covered(vec2(vPlace.x - uSun.x * high, ${FOOT.toFixed(3)} + high), .014 + high * uSun.z)) * exp(-high * .20) * uSun.w;
  // Oclusión: el cielo que un cuerpo le quita al piso, muy densa junto a los pies y apenas un velo más allá.
  float near = whole(covered(vec2(vPlace.x, ${(FOOT + 0.05).toFixed(3)}), .045 + d * .8)) * exp(-d * 13.) * .62;
  near += whole(covered(vec2(vPlace.x, ${(FOOT + 0.34).toFixed(3)}), .20 + d)) * exp(-d * 6.5) * .34;
  near += whole(covered(vec2(vPlace.x, ${(FOOT + 1.15).toFixed(3)}), .55)) * exp(-d * 4.) * .30;
  // Quien salta deja una mancha tenue justo debajo: dice dónde va a caer.
  near += whole(covered(vec2(vPlace.x, ${(FOOT + 2.25).toFixed(3)}), .62)) * exp(-d * 5.) * .34;
  vec3 k = mix(vec3(1.), uInk, min(dark, 1.) * uFade) * mix(vec3(1.), vec3(.20, .15, .27), min(near, .9) * uFade);
  // Nubes que pasan sobre el lugar.
  if (uClouds > 0.) k *= 1. - uClouds * smoothstep(.46, .74, noise(vec2(vPlace.x * .22 + uTime * .035, off * .9)) * .7 + noise(vec2(vPlace.x * .5 + uTime * .05, off * 2.)) * .3);
  // El fuego y la energía alumbran el piso.
  float deep = -off / .34;
  for (int i = 0; i < ${LAMPS}; i++) {
    vec4 lamp = uLamps[i];
    if (lamp.w <= 0.) continue;
    float up = max(.18, lamp.y - (${FOOT.toFixed(3)}));
    vec3 l = vec3(lamp.x - vPlace.x, up, -deep);
    float r = length(l), fall = max(0., 1. - r / (lamp.z * 1.25));
    // Quien está entre el fuego y ese punto del piso le hace sombra: se mueve junto con la luz.
    float block = min(1., whole(covered(mix(vec2(vPlace.x, ${(FOOT + 0.22).toFixed(3)}), lamp.xy, .34), .13)));
    k += uLampTint[i] * lamp.w * fall * fall * (up / r) * 1.7 * (1. - block * .72 * smoothstep(.15, .9, abs(lamp.x - vPlace.x)));
  }
  // Hacia los lados se desvanece: con la cámara girando se alcanza a ver dónde termina.
  k = mix(vec3(1.), k, smoothstep(1., .84, abs(vPlace.x - uPatch.x) / uPatch.z));
  gl_FragColor = vec4(k, 1.);
}`;

/** Adónde manda las sombras la luz de cada lugar: hacia un lado por unidad de altura, hacia la cámara, qué tan difusa y qué tan densa. */
export interface Sun { readonly side: number; readonly toward: number; readonly soft: number; readonly dense: number; readonly ink: string; readonly clouds?: number }

/** Todo lo que la luz le hace al piso: sombra suave, oclusión, nubes que pasan y resplandores. Multiplica lo que ya está pintado debajo. */
export class Ground {
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private readonly lamps = lampUniforms();
  private readonly target = new THREE.WebGLRenderTarget(PATCH.width, PATCH.height, { type: THREE.HalfFloatType, depthBuffer: false });
  private readonly patch: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private readonly eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  constructor(shade: Shade, { sun }: Pick<StageInfo, 'sun'>) {
    this.patch = new THREE.Mesh(quad(2, 2), new Shaded({
      vertexShader: PATCH_VERTEX, fragmentShader: GROUND_FRAGMENT, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending,
      uniforms: { ...shade.uniforms, ...this.lamps, uPatch: { value: new THREE.Vector4() }, uSun: { value: new THREE.Vector4(sun.side, -sun.toward, sun.soft, sun.dense) }, uInk: { value: new THREE.Color(sun.ink).convertLinearToSRGB() }, uClouds: { value: sun.clouds ?? 0 }, uTime: { value: 0 }, uFade: { value: 1 } },
    }));
    this.patch.frustumCulled = false;
    const material = new Shaded({
      vertexShader: GROUND_VERTEX, fragmentShader: GROUND_MIX, transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
      blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      uniforms: { uMap: { value: this.target.texture }, uDeep },
    });
    // Varias filas: acostado, cada una queda a su distancia.
    this.mesh = new THREE.Mesh(quad(1, 1, 1, 14), material);
    this.mesh.renderOrder = 5;
    this.mesh.frustumCulled = false;
  }

  /** `width` = ancho visible. `fade` baja las sombras cuando el escenario se apaga. */
  update(seconds: number, x: number, width: number, lamps: readonly Lamp[] = [], fade = 1): void {
    this.mesh.position.set(x, -0.16, 0);
    const span = width * (uDeep.value.x > 0 ? 2.1 : 1.2);
    this.mesh.scale.set(span, 1.7, 1);
    const { uniforms } = this.patch.material;
    (uniforms.uPatch!.value as THREE.Vector4).set(x, -0.16, span / 2, 0.85);
    uniforms.uTime!.value = seconds;
    uniforms.uFade!.value = fade;
    setLamps(this.lamps, lamps);
  }
  /** Justo antes de pintar el cuadro, cuando las siluetas ya están al día. */
  paint(renderer: THREE.WebGLRenderer): void {
    renderer.setRenderTarget(this.target);
    renderer.render(this.patch, this.eye);
    renderer.setRenderTarget(null);
  }

  dispose(): void {
    this.target.dispose();
    for (const mesh of [this.mesh, this.patch]) { mesh.geometry.dispose(); mesh.material.dispose(); }
  }
}

/** Dónde está parado alguien: centro, medio ancho de su silueta y a cuánto está del piso. */
export interface Footing { readonly x: number; readonly half: number; readonly lift: number }
const SPOT_FRAGMENT = /* glsl */ `
uniform float uDense, uSoft, uTouch;
varying vec2 vUv;
void main(){
  vec2 p = vUv * 2. - 1.;
  float r = dot(p, p);
  if (r >= 1.) discard;
  // Un velo amplio, y una mancha más densa y más chica donde toca el piso.
  float a = 1. - r, a2 = a * a, veil = mix(a * sqrt(a), a2 * a, (uSoft - 1.5) * .667), touch = a2 * a2 * a2 * a * uTouch;
  gl_FragColor = vec4(.07, .02, .08, min(.86, (veil * .62 + touch * .5) * uDense));
}`;
/** Sombra barata, sin mapa de siluetas: suave en la orilla, densa donde pisa. En el aire se encoge y se aclara. */
export class SoftSpot {
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private half = 0.6;
  constructor(order = 5) {
    this.mesh = new THREE.Mesh(quad(2, 2, 1, 4), new Shaded({ vertexShader: GROUND_VERTEX, fragmentShader: SPOT_FRAGMENT, uniforms: { uDense: { value: 1 }, uSoft: { value: 1.6 }, uTouch: { value: 1 }, uDeep }, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));
    this.mesh.renderOrder = order;
    this.mesh.frustumCulled = false;
  }
  /** `y` = altura del piso; `size` agranda la mancha con el cuerpo. */
  place({ x, half, lift }: Footing, y: number, size = 1, density = 1): void {
    // El ancho cambia poco a poco: entre dibujo y dibujo no debe brincar.
    this.half += (Math.min(1.05, Math.max(0.42, half)) - this.half) * 0.3;
    const air = Math.min(1, Math.max(0, lift) / 1.9);
    const width = this.half * size * (1.08 - air * 0.42);
    this.mesh.position.set(x, y, 0);
    this.mesh.scale.set(width, width * 0.2, 1);
    const { uDense, uSoft, uTouch } = this.mesh.material.uniforms;
    uDense!.value = density * (1 - air * 0.5);
    uSoft!.value = 1.5 + air * 1.6;
    uTouch!.value = Math.max(0, 1 - air * 5);
  }
  dispose(): void { this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}
