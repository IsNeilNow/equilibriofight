import * as THREE from 'three';
import { keepColor, withNoir } from './noir';
import { Shaded } from './sombreado';

const VERTEX = /* glsl */ `
attribute vec4 aEdge;
attribute vec4 aInk;
varying vec4 vEdge;
varying vec4 vInk;
void main(){ vEdge = aEdge; vInk = aInk; gl_Position = projectionMatrix * modelViewMatrix * vec4(position.xy, 0., 1.); }`;
/** Cada orilla sabe a qué distancia está; con eso el último píxel se pinta a medias y ninguna línea sale en escalera. */
const FRAGMENT = withNoir(/* glsl */ `
uniform float uPixel;
varying vec4 vEdge;
varying vec4 vInk;
void main(){
  vec4 e = clamp(vEdge / uPixel + .5, 0., 1.);
  gl_FragColor = vec4(vInk.rgb, vInk.a * max(0., e.x + e.y - 1.) * e.z * e.w);
}`);

export type Ink = readonly [r: number, g: number, b: number];
/** Distancia que ya no es orilla. */
const FAR = 1e3;

/** Número al azar que siempre sale igual para los mismos enteros. */
export function dice(a: number, b: number): number {
  let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export const gray = (v: number): Ink => [v, v, v];

/**
 * Trazos rectos de tinta: líneas de velocidad, cuñas de concentración, rayos. Se rehacen en cada cuadro y solo cuestan
 * lo que tapan, así que una pantalla llena de líneas pesa menos que una imagen, y salen nítidas a cualquier tamaño.
 */
export class Strokes {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private readonly place: Float32Array;
  private readonly edge: Float32Array;
  private readonly ink: Float32Array;
  private readonly attributes: readonly THREE.BufferAttribute[];
  private count = 0;
  /** Lo que mide un píxel de la pantalla en las unidades de los trazos. */
  private pixel = 0.002;

  /** `vivid` = conserva su color aunque el súper lo ponga todo en blanco y negro. */
  constructor(private readonly most: number, order: number, vivid = false) {
    this.place = new Float32Array(most * 12);
    this.edge = new Float32Array(most * 16);
    this.ink = new Float32Array(most * 16);
    const index = new Uint16Array(most * 6);
    for (let i = 0; i < most; i++) index.set([0, 1, 2, 2, 1, 3].map((v) => v + i * 4), i * 6);
    const geometry = new THREE.BufferGeometry();
    this.attributes = [new THREE.BufferAttribute(this.place, 3), new THREE.BufferAttribute(this.edge, 4), new THREE.BufferAttribute(this.ink, 4)];
    this.attributes.forEach((attribute, i) => { attribute.setUsage(THREE.DynamicDrawUsage); geometry.setAttribute(['position', 'aEdge', 'aInk'][i]!, attribute); });
    geometry.setIndex(new THREE.BufferAttribute(index, 1));
    const material = new Shaded({ vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms: { uPixel: { value: 0.002 } }, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(geometry, vivid ? keepColor(material) : material);
    this.mesh.renderOrder = order;
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
  }

  /** Empieza el dibujo de este cuadro. */
  begin(pixel: number): void { this.count = 0; this.pixel = pixel; }

  /**
   * De A a B, con el ancho y la opacidad que lleva en cada punta. `open` = la punta sigue en otro trazo: no se suaviza.
   */
  line(ax: number, ay: number, bx: number, by: number, wa: number, wb: number, ink: Ink, alphaA = 1, alphaB = alphaA, open = false): void {
    const length = Math.hypot(bx - ax, by - ay);
    if (this.count >= this.most || length < 1e-6 || (alphaA <= 0 && alphaB <= 0)) return;
    const f = this.pixel;
    const [dx, dy] = [(bx - ax) / length, (by - ay) / length];
    const slope = (wb - wa) / (2 * length);
    const k = 1 / Math.sqrt(1 + slope * slope);
    const i = this.count++;
    for (let v = 0; v < 4; v++) {
      const end = v >> 1;
      const side = v & 1 ? -1 : 1;
      const u = end ? length + (open ? 0 : f) : open ? 0 : -f;
      const half = wa / 2 + slope * u;
      const across = side * (Math.max(0, half) + f * 1.5);
      const at = (i * 4 + v) * 3;
      this.place[at] = ax + dx * u - dy * across;
      this.place[at + 1] = ay + dy * u + dx * across;
      const to = (i * 4 + v) * 4;
      this.edge[to] = (half - across) * k;
      this.edge[to + 1] = (half + across) * k;
      this.edge[to + 2] = open ? FAR : u;
      this.edge[to + 3] = open ? FAR : length - u;
      this.ink[to] = ink[0];
      this.ink[to + 1] = ink[1];
      this.ink[to + 2] = ink[2];
      this.ink[to + 3] = end ? alphaB : alphaA;
    }
  }

  /** Cuatro esquinas de un solo color, sin suavizar: fondos y degradados. En orden: abajo izquierda, abajo derecha, arriba izquierda, arriba derecha. */
  fill(corners: readonly (readonly [x: number, y: number])[], ink: Ink | readonly Ink[], alphas: readonly [number, number, number, number] = [1, 1, 1, 1]): void {
    if (this.count >= this.most) return;
    const i = this.count++;
    for (let v = 0; v < 4; v++) {
      this.place.set(corners[v]!, (i * 4 + v) * 3);
      this.edge.fill(FAR, (i * 4 + v) * 4, (i * 4 + v) * 4 + 4);
      const color = (typeof ink[0] === 'number' ? ink : ink[v]) as Ink;
      this.ink.set([...color, alphas[v]!], (i * 4 + v) * 4);
    }
  }
  /** Figura cerrada alrededor de un centro, con la orilla suavizada. */
  fan(cx: number, cy: number, points: readonly (readonly [x: number, y: number])[], ink: Ink, alpha = 1): void {
    for (let n = 0; n < points.length && this.count < this.most; n++) {
      const [a, b] = [points[n]!, points[(n + 1) % points.length]!];
      const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const tall = Math.abs((b[0] - a[0]) * (cy - a[1]) - (b[1] - a[1]) * (cx - a[0])) / length || 1e-6;
      // Un poco más afuera, para que quepa la mitad del píxel que se difumina.
      const grow = 1 + this.pixel / tall;
      const i = this.count++;
      for (let v = 0; v < 4; v++) {
        const [x, y] = v === 0 ? [cx, cy] : v === 1 ? a : b;
        this.place.set([v === 0 ? cx : cx + (x - cx) * grow, v === 0 ? cy : cy + (y - cy) * grow], (i * 4 + v) * 3);
        this.edge.set([FAR, FAR, v === 0 ? tall : -this.pixel, FAR], (i * 4 + v) * 4);
        this.ink.set([...ink, alpha], (i * 4 + v) * 4);
      }
    }
  }
  /** Resplandor redondo: opaco al centro, nada en la orilla. */
  glow(cx: number, cy: number, radius: number, ink: Ink, alpha: number, sides = 24): void {
    for (let n = 0; n < sides; n++) {
      const at = (k: number): readonly [number, number] => [cx + Math.cos((k / sides) * Math.PI * 2) * radius, cy + Math.sin((k / sides) * Math.PI * 2) * radius];
      this.fill([[cx, cy], at(n), at(n + 1), at(n + 1)], ink, [alpha, 0, 0, 0]);
    }
  }
  /** Rectángulo de pantalla completa. */
  sheet(halfWidth: number, halfHeight: number, ink: Ink, alpha = 1): void {
    this.fill([[-halfWidth, -halfHeight], [halfWidth, -halfHeight], [-halfWidth, halfHeight], [halfWidth, halfHeight]], ink, [alpha, alpha, alpha, alpha]);
  }

  /** Termina: sube solo lo que se usó. */
  end(): void {
    const { mesh, count, attributes } = this;
    mesh.visible = count > 0;
    if (count === 0) return;
    mesh.geometry.setDrawRange(0, count * 6);
    mesh.material.uniforms.uPixel!.value = this.pixel;
    for (const attribute of attributes) {
      attribute.clearUpdateRanges();
      attribute.addUpdateRange(0, count * 4 * attribute.itemSize);
      attribute.needsUpdate = true;
    }
  }
  clear(): void { this.count = 0; this.mesh.visible = false; }
  dispose(): void { this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}

/** Cómo caen los carriles en la pantalla: a lo largo y a lo ancho → un punto. */
export type Lane = (along: number, lane: number) => readonly [x: number, y: number];
export interface Dashes {
  /** Carriles por unidad de ancho y de dónde a dónde. */
  readonly lanes: number;
  readonly across: readonly [from: number, to: number];
  readonly along: readonly [from: number, to: number];
  readonly speed: number;
  /** Parte de los carriles que llevan trazo. */
  readonly fill: number;
  readonly seed: number;
  readonly ink: Ink;
  /** Cuánto mide de ancho un carril en ese punto. */
  readonly width: (along: number) => number;
  /** Opacidad según el punto de la pantalla. */
  readonly shade?: (x: number, y: number) => number;
}
/** Brochazos que corren por carriles: afilados atrás, cargados adelante. */
export function dashes(to: Strokes, time: number, { lanes, across, along: [s0, s1], speed, fill, seed, ink, width, shade = () => 1 }: Dashes, place: Lane): void {
  for (let id = Math.floor(across[0] * lanes); id <= across[1] * lanes; id++) {
    if (dice(id, seed + 5) < 1 - fill) continue;
    const pace = dice(id, seed + 7);
    const often = 0.16 + 0.2 * pace;
    const length = 0.3 + 0.55 * dice(id, seed + 3);
    const phase = dice(id, seed + 1) - time * speed * (0.5 + pace);
    const lane = (id + 0.5 + (dice(id, seed + 21) - 0.5) * 0.5) / lanes;
    const thick = 0.25 + 0.7 * dice(id, seed + 11);
    for (let turn = Math.floor(s0 * often + phase); turn <= s1 * often + phase; turn++) {
      const tail = (turn - phase) / often;
      const head = tail + length / often;
      if (head < s0 || tail > s1) continue;
      // Lo que se sale de la pantalla se recorta, con el ancho que le tocaba ahí.
      const [from, till] = [Math.max(tail, s0), Math.min(head, s1)];
      const load = (s: number): number => Math.min(1, (s - tail) / (head - tail) / 0.9) * thick;
      const [a, b] = [place(from, lane), place(till, lane)];
      to.line(a[0], a[1], b[0], b[1], load(from) * width(from), load(till) * width(till), ink, shade(a[0], a[1]), shade(b[0], b[1]));
    }
  }
}

/** Cuñas de concentración hacia un punto; el centro queda limpio. Cambian de lugar cada cuatro cuadros, como en la animación a mano. */
export function wedges(to: Strokes, time: number, at: readonly [x: number, y: number], count: number, inner: number, outer: number, ink: Ink, alpha = 1, seed = 0): void {
  const beat = Math.floor(time / 4) + seed;
  for (let id = 0; id < count; id++) {
    if (dice(id, beat + 9) < 0.25) continue;
    const tip = inner + dice(id, beat) * 0.75;
    if (tip >= outer) continue;
    const angle = ((id + 0.5) / count) * Math.PI * 2;
    const [c, s] = [Math.cos(angle), Math.sin(angle)];
    const wide = ((outer * Math.PI * 2) / count) * Math.min(0.92, (outer - tip) * 1.5);
    to.line(at[0] + c * tip, at[1] + s * tip, at[0] + c * outer, at[1] + s * outer, 0, wide, ink, alpha);
  }
}
