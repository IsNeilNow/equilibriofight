import * as THREE from 'three';
import { graphics } from '../../../shared/lib/equipo';
import { coverOf } from '../../../shared/lib/fondos';
import { CAUSTICS_GLSL } from '../causticas';
import { grainTexture } from '../luzCuerpo';
import { withNoir } from '../noir';
import { LAMPS } from '../sombras';
import { AIR_GLSL, NOISE_GLSL, SHEET, toY, type Air } from './aire';
import type { Rack } from './archivo';
import { hem, TRAIT, weave, type Fabric, type Patch } from './tejido';
import { quad, Shaded } from '../sombreado';

/** Solo se traduce lo que la lámina usa: VAIVEN lo que se mece, BRILLO las luces, AGUA los reflejos, CAUSTICAS la luz del fondo y GENTE el público. */
const VERTEX = /* glsl */ `
attribute float aNear;
#ifdef VAIVEN
attribute vec4 aSway;
#endif
#ifdef BRILLO
attribute vec3 aGlow;
varying float vGlow;
#endif
#ifdef AGUA
attribute vec3 aWater;
varying vec3 vWater;
varying vec2 vPlace;
#endif
varying vec2 vUv;
#ifndef CORTO
varying vec2 vWhere;
#endif
${AIR_GLSL}
#ifdef BRILLO
/** Cómo late cada luz: farol, neón que falla, focos que corren, alarma, pulso, tubo descompuesto y ojos que parpadean. */
float beat(float amount, float seed, float style, float x){
  float t = uTime + seed;
  if (style < .5) return amount * (.62 + .24 * sin(t * 1.9 + seed) + .14 * sin(t * 6.1 + seed * 3.));
  if (style < 1.5) { float cut = hash1(floor(t * 13.) + seed); float mood = hash1(floor(t * .45) + seed * 7.); return amount * (cut < (mood > .72 ? .45 : .015) ? -.45 : .86 + .14 * sin(t * 57.)); }
  if (style < 2.5) return amount * (fract(x * 1.35 - uTime * 1.1) < .5 ? 1. : -.28);
  if (style < 3.5) return amount * pow(max(0., sin(t * 2.6)), 2.);
  if (style < 4.5) return amount * (.5 + .5 * sin(t * 1.5));
  if (style < 5.5) { float bad = step(.80, hash1(floor(uTime * .7))); return amount * -bad * step(.5, hash1(floor(uTime * 17.))); }
  return amount * -step(.955, fract(t * .21));
}
#endif
#ifdef GENTE
uniform float uRow;
/** Cada persona brinca a su ritmo: el hombro entre dos vecinos se mezcla para que nadie se parta. */
float leap(float who){ return abs(sin(uTime * (2.1 + hash1(who + uRow) * 1.9) * (.75 + uCheer * .7) + hash1(who * 1.7 + uRow) * 6.283)); }
#endif
void main(){
  vUv = uv;
  vec2 p = position.xy;
#ifdef VAIVEN
  if (aSway.w != 0.) {
    float t = uTime * abs(aSway.w) + aSway.z;
    float swing = sin(t) * .62 + sin(t * 2.17 + aSway.z * 1.7) * .26 + sin(t * .43 + aSway.z * 2.9) * .30;
    // Lo que cuelga y lo que crece siente además la ráfaga de cada golpe fuerte; una soga, solo eso.
    p += aSway.xy * (aSway.w < 0. ? sin(t) * uGust : swing * (1. + uGust * 1.5) + uWind * .55);
  }
#endif
#ifdef GENTE
  float seat = position.x * 1.5 + uRow * .43, who = floor(seat), blend = smoothstep(.22, .78, fract(seat));
  p.y += mix(leap(who), leap(who + 1.), blend) * (.035 + uCheer * .13);
  p.x += (mix(hash1(who), hash1(who + 1.), blend) - .5) * sin(uTime * 1.3 + who) * .03;
#endif
#ifdef BRILLO
  vGlow = aGlow.x == 0. ? 0. : beat(aGlow.x, aGlow.y, aGlow.z, p.x);
#endif
#ifdef AGUA
  vWater = aWater;
  vPlace = p;
#endif
#ifndef CORTO
  vWhere = recede(p, aNear);
#endif
  vec3 at = place(p, aNear);
  // Con volumen, el piso sigue derecho hasta pasar por debajo de la cámara.
  if (uDeep.x > 0. && aNear > 1.02 && position.y < ${(toY(SHEET.height) + 0.01).toFixed(3)}) at.z = mix(at.z, uDeep.z * (1. - .25 / aNear), uDeep.x);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(at, 1.);
}`;

const FRAGMENT = withNoir(/* glsl */ `
uniform sampler2D uMap;
uniform vec3 uTint;
uniform float uTime, uSoft;
varying vec2 vUv;
#ifdef BRILLO
varying float vGlow;
#endif
#ifdef AGUA
uniform vec4 uFloor;
uniform sampler2D uGrain;
varying vec2 vPlace;
varying vec3 vWater;
${NOISE_GLSL}
#endif
#ifdef CAUSTICAS
${CAUSTICS_GLSL}
#endif
#ifndef CORTO
/** Fuego y energía encendidos cerca, y el tamaño de un punto de la pintura. */
uniform vec4 uLamps[${LAMPS}];
uniform vec3 uLampTint[${LAMPS}];
uniform vec2 uGrano;
varying vec2 vWhere;
float peak(vec2 p){ return dot(textureLod(uMap, p, 1.2).rgb, vec3(.30, .59, .11)); }
/** El relieve de la pintura, encendido por lo que arde: cada tabla y cada ladrillo le da la cara o se queda en sombra. */
vec3 kindled(vec3 c, vec2 p){
  vec2 o = uGrano * 1.8;
  vec3 n = normalize(vec3((peak(p - vec2(o.x, 0.)) - peak(p + vec2(o.x, 0.))) * 1.6, (peak(p + vec2(0., o.y)) - peak(p - vec2(0., o.y))) * 1.6, .55)), sum = vec3(0.);
  for (int i = 0; i < ${LAMPS}; i++) {
    vec4 lamp = uLamps[i];
    if (lamp.w <= 0.) continue;
    vec3 l = vec3(lamp.xy - vWhere, .60);
    float r = length(l), fall = max(0., 1. - r / (lamp.z * 1.4)); l /= r;
    float shine = pow(max(0., dot(n, normalize(l + vec3(0., 0., 1.)))), 28.);
    sum += uLampTint[i] * lamp.w * fall * fall * ((c * .92 + .015) * max(0., dot(n, l)) + shine * .07);
  }
  return c + sum;
}
#endif
void main(){
  vec2 p = vUv;
#ifdef AGUA
  if (vWater.x > .01) p += vWater.x * vec2(sin(vPlace.y * 34. - uTime * 2.1 + sin(vPlace.x * 3.) * 1.4) * .0011 + sin(vPlace.y * 71. + uTime * 3.3) * .0005, sin(vPlace.x * 9. + uTime * 1.4) * .0011);
#endif
#ifdef SUAVE
  vec4 c = texture2D(uMap, p, uSoft);
#else
  vec4 c = texture2D(uMap, p);
#endif
#ifndef MACIZA
  if (c.a < .004) discard;
#endif
  c.rgb *= uTint;
#ifdef BRILLO
  // La luz propia solo enciende lo claro: el vidrio, el tubo, el papel. La tinta sigue siendo tinta.
  if (vGlow != 0.) c.rgb *= 1. + vGlow * smoothstep(.34, .80, max(c.r, max(c.g, c.b)));
#endif
#ifdef AGUA
  if (vWater.x > .01) {
#ifdef CORTO
    // Las hebras del ruido, acostadas: vetas de luz que se estiran con la superficie.
    float glint = smoothstep(.60, .84, texture2D(uGrain, vec2(vPlace.y * 1.15 - uTime * .036, vPlace.x * .13 + uTime * .017)).g);
#else
    float glint = smoothstep(.42, .60, noise(vec2(vPlace.x * 5. + uTime * .5, vPlace.y * 42. - uTime * 1.3)) * noise(vec2(vPlace.x * 13. - uTime * .9, vPlace.y * 27.)));
#endif
    c.rgb += uTint * glint * vWater.x * .55;
  }
#endif
#ifndef CORTO
  if (uLamps[0].w > 0.) c.rgb = kindled(c.rgb, p);
#endif
#ifdef CAUSTICAS
  if (vWater.y > .01) {
    // Sobre el piso el dibujo de luz huye hacia el fondo; en una pared se ve de frente y más estirado.
    float deep = 1. / max(.08, (uFloor.x - vPlace.y) * uFloor.y);
    vec2 at = mix(vPlace * vec2(.30, .42) + vec2(0., uTime * .015), vec2(vPlace.x * deep * .30, deep * 1.7), vWater.z);
    c.rgb *= 1. + caustic(at) * vWater.y * uFloor.z;
  }
#endif
  gl_FragColor = c;
}`);

export interface SheetOptions extends Omit<Fabric, 'crowd' | 'caustics'> {
  readonly order: number;
  /** Desenfoque: lo muy lejano o muy cercano sale un poco de foco. */
  readonly soft?: number;
  /** Fila del público, para que cada quien brinque por su cuenta. */
  readonly row?: number;
}
/** Cáusticas del lugar y cómo caen en su piso: altura del horizonte, inclinación y fuerza. */
export interface Ripples { readonly uCaustic: { value: THREE.Texture | null }; readonly uFloor: { value: THREE.Vector4 } }

/** Un nudo cada tantos píxeles en las piezas recortadas; con el sombreado corto, la mitad de nudos. */
const KNOT = { fine: 15, lite: 26 } as const;

interface Finish { readonly whole: boolean; readonly traits: number; readonly lite: boolean; readonly soft: boolean; readonly crowd: boolean }
const definesOf = ({ whole, traits, lite, soft, crowd }: Finish): Record<string, string> => ({
  ...(whole && { MACIZA: '' }), ...(lite ? { CORTO: '' } : soft && { SUAVE: '' }), ...(crowd && { GENTE: '' }),
  ...(traits & TRAIT.sway && { VAIVEN: '' }), ...(traits & TRAIT.glow && { BRILLO: '' }), ...(traits & (TRAIT.water | TRAIT.caustic) && { AGUA: '' }), ...(traits & TRAIT.caustic && { CAUSTICAS: '' }),
});
/** Una muestra vacía de cada tipo de lámina que puede haber en cualquier lugar. */
export function everySheet(): THREE.Object3D[] {
  const { lite } = graphics();
  const samples: THREE.Object3D[] = [];
  const seen = new Set<string>();
  const moves = [0, TRAIT.sway, TRAIT.glow, TRAIT.sway | TRAIT.glow];
  const waters = [0, TRAIT.water, ...(lite ? [] : [TRAIT.water | TRAIT.caustic])];
  for (const whole of [true, false]) for (const soft of [false, true]) for (const crowd of [false, true]) for (const move of moves) for (const water of waters) {
    // El público no pisa el agua ni está nunca macizo.
    if (crowd && (whole || water || move)) continue;
    const defines = definesOf({ whole, soft, crowd, lite, traits: move | water });
    const key = Object.keys(defines).join();
    if (seen.has(key)) continue;
    seen.add(key);
    samples.push(new THREE.Mesh(quad(), new Shaded({ vertexShader: VERTEX, fragmentShader: FRAGMENT, defines, transparent: true, depthTest: false, depthWrite: false, blending: whole ? THREE.NoBlending : THREE.NormalBlending, uniforms: {} })));
  }
  return samples;
}

/** Lugares cuyo tejido se queda hecho: es siempre el mismo, y armarlo detenía el cambio de pantalla. */
const WOVEN = 60;
const woven = new Map<string, readonly Patch[]>();
function fabricOf(name: string, options: SheetOptions, caustics: boolean): readonly Patch[] {
  const { lite } = graphics();
  const key = `${name}/${lite}/${caustics}`;
  const known = woven.get(key);
  woven.delete(key);
  const grid = options.grid && lite ? [Math.ceil(options.grid[0] * 0.6), Math.ceil(options.grid[1] * 0.6)] as const : options.grid;
  const patches = known ?? weave(coverOf(name), { ...options, ...(grid && { grid }), crowd: options.row !== undefined, caustics }, lite ? KNOT.lite : KNOT.fine);
  woven.set(key, patches);
  if (woven.size > WOVEN) { const [oldest, old] = woven.entries().next().value!; woven.delete(oldest); old.forEach(({ geometry }) => geometry.dispose()); }
  return patches;
}

/** Una capa pintada del lugar, viva: con perspectiva propia y con lo suyo moviéndose. */
export class Sheet {
  readonly group = new THREE.Group();
  private readonly map: { value: THREE.Texture };
  /** Su pintura de siempre, aunque ahora enseñe otra. */
  private own: THREE.Texture;
  private readonly parts: readonly THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>[];
  /** Lo que solo se ve con la cámara girando: se teje la primera vez que hace falta. */
  private hem: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> | null = null;
  private readonly makeHem: (hidden: boolean) => THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;

  constructor(name: string, air: Air, ripples: Ripples | null, options: SheetOptions, private readonly rack: Rack) {
    const { lite } = graphics();
    const { order, box, row, soft = 0 } = options;
    const patches = fabricOf(name, options, ripples !== null);
    this.own = rack.take(name, box ? box[2] - box[0] : SHEET.width);
    this.map = { value: this.own };
    const uniforms = { ...air, uMap: this.map, uSoft: { value: soft }, uGrain: { value: grainTexture() }, uGrano: { value: new THREE.Vector2(1 / (box ? box[2] - box[0] : SHEET.width), 1 / (box ? box[3] - box[1] : SHEET.height)) }, uRow: { value: row ?? 0 }, uFloor: { value: new THREE.Vector4() }, ...(ripples ?? {}) };
    this.parts = patches.map(({ whole, traits, geometry }) => {
      const material = new Shaded({
        vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms,
        transparent: true, depthTest: false, depthWrite: false, blending: whole ? THREE.NoBlending : THREE.NormalBlending,
        defines: definesOf({ whole, traits, lite, soft: soft > 0, crowd: row !== undefined }),
      });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.renderOrder = order;
      mesh.frustumCulled = false;
      return mesh;
    });
    if (this.parts.length > 0) this.group.add(...this.parts);
    this.makeHem = (hidden) => {
      const material = new Shaded({
        vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms, transparent: true, depthTest: false, depthWrite: false,
        blending: hidden ? THREE.NoBlending : THREE.NormalBlending, defines: definesOf({ whole: hidden, traits: 0, lite, soft: soft > 0, crowd: false }),
      });
      const mesh = new THREE.Mesh(hem(coverOf(name), options, lite ? KNOT.lite : KNOT.fine, hidden), material);
      mesh.renderOrder = order;
      mesh.frustumCulled = false;
      this.group.add(mesh);
      return mesh;
    };
  }

  /** Con la cámara girando se asoma lo que de frente no: la orilla y, en lo lejano (`hidden`), lo que tapaba la pared. */
  unfold(deep: boolean, hidden = false): void {
    if (deep) this.hem ??= this.makeHem(hidden);
    if (this.hem) this.hem.visible = deep;
  }

  /** Llegó la pintura, o ya se sabe que no va a llegar. */
  get settled(): boolean { return this.map.value.userData.settled === true; }
  get texture(): THREE.Texture { return this.map.value; }
  /** Cambia la pintura; la anterior se queda con quien la haya pedido. */
  swap(texture: THREE.Texture): void { this.map.value = texture; }
  /** Su pintura ya pasó por la luz: desde ahora, esa es la suya. */
  adopt(texture: THREE.Texture): void {
    if (this.map.value === this.own) this.map.value = texture;
    this.own = texture;
  }
  /** Vuelve a la suya. */
  restore(): void { this.map.value = this.own; }
  dispose(): void {
    this.rack.give(this.own);
    for (const { material } of this.parts) material.dispose();
    this.hem?.geometry.dispose();
    this.hem?.material.dispose();
  }
}
