import * as THREE from 'three';
import { bloodUrl } from '../../shared/lib/assets';
import { graphics } from '../../shared/lib/equipo';
import { Ink } from './estampa';
import { DEEP_GLSL, uDeep } from './hondura';
import { keepColor, withNoir } from './noir';
import recortes from './sangre.json';
import { quad, Shaded } from './sombreado';
import { picture } from './textures';

/**
 * La sangre que ya salió del cuerpo. Cada forma viene pintada como líquido: `scripts/arte/sangre.py` levanta su altura con la tensión
 * de la orilla y calcula cuánta luz la atraviesa y cuánta rebota. Aquí solo se recorta de su lámina y se pone en su sitio.
 */
type Lamina = keyof typeof recortes;
/** Sin tarjeta gráfica el lienzo es más chico: la salpicadura grande también, y ocupa la mitad de memoria. */
const SHRUNK = 0.7;

export const bloodSheet = (name: Lamina | 'charco' | 'corte'): THREE.Texture => picture(bloodUrl(name), name === 'aire' && graphics().lite ? Math.round(recortes.aire.ancho * SHRUNK) : undefined);
/** Todas, para traerlas antes de la primera pelea. */
export const bloodSheets = (): readonly THREE.Texture[] => (['aire', 'gotas', 'piso', 'lente', 'charco', 'hilos', 'corte'] as const).map(bloodSheet);

/**
 * Cada recorte de una lámina, listo para pegar: el dibujo completo mide `wide` × `tall`, y (`x`, `y`), contado desde su centro, es el
 * punto donde se apoya. La figura va ceñida al dibujo: el aire de alrededor no se pinta.
 */
export function cutouts(name: Lamina, wide: number, tall: number, x = 0, y = 0): readonly THREE.BufferGeometry[] {
  return recortes[name].cuadros.map(({ borde, hoja, sitio }) => {
    const [u, v, across, up] = hoja as [number, number, number, number];
    const [cx, cy, w, h] = sitio as [number, number, number, number];
    const corners = borde as [number, number][];
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(corners.flatMap(([a, b]) => [(cx - x + (a - 0.5) * w) * wide, (cy - y + (b - 0.5) * h) * tall, 0]), 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(corners.flatMap(([a, b]) => [u + a * across, v + b * up]), 2));
    geometry.setIndex(corners.slice(2).flatMap((_, i) => [0, i + 1, i + 2]));
    return geometry;
  });
}

const POOL_VERTEX = /* glsl */ `
uniform float uRow, uGrow;
varying vec2 vUv, vSpot;
${DEEP_GLSL}
void main(){
  // Solo se pinta hasta donde ha llegado.
  vSpot = position.xy * min(1., uGrow * 1.2);
  vUv = vec2(vSpot.x + .5, (vSpot.y + .5 + uRow) * .5);
  gl_Position = projectionMatrix * viewMatrix * vec4(laid((modelMatrix * vec4(vSpot, 0., 1.)).xy), 1.);
}`;
/** Película que avanza: la orilla se levanta redonda por la tensión y adentro queda plana y oscura, con el cielo reflejado a ratos. */
const POOL_FRAGMENT = withNoir(/* glsl */ `
uniform sampler2D uMap;
uniform float uGrow;
uniform vec3 uTint;
varying vec2 vUv, vSpot;
void main(){
  vec3 m = texture2D(uMap, vUv).rgb;
  float wet = uGrow * .80 - m.r;
  if (wet < 0.) discard;
  float rise = 1. - exp(-wet * 26.);
  vec2 lean = (m.gb * 2. - 1.) * (1. - rise);
  float light = dot(lean, vec2(-.30, .95));
  vec3 c = mix(vec3(.62, .016, .030), vec3(.27, .002, .012), rise);
  c *= 1. - .55 * smoothstep(.15, .75, -light) - .30 * (1. - smoothstep(.0, .014, wet));
  float calm = sin(vSpot.x * 21. + m.g * 5.) * .55 + sin(vSpot.y * 34. + vSpot.x * 9. + m.b * 4.) * .45;
  c += vec3(1., .74, .70) * (smoothstep(.42, .80, light) * smoothstep(.006, .020, wet) * .62 + smoothstep(.42, .88, calm) * rise * rise * .15);
  gl_FragColor = vec4(c * uTint, min(1., wet * 85.) * mix(.86, .97, rise));
}`);
/** Lo que mide el charco más grande, y cuánto avanza en cada cuadro. */
const POOL_SIZE = [3.1, 0.84] as const;
const POOL_FULL = 1.6;
const POOL_GROWTH = 0.0065;

/** Charco bajo un luchador caído: avanza desde el centro con su propia orilla, sin estirarse como una calcomanía. */
export class Pool {
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, Shaded>;
  private size = 0;
  private target = 0;

  constructor(row: 0 | 1, tint: THREE.Vector3) {
    this.mesh = new THREE.Mesh(quad(1, 1, 1, 6), keepColor(new Shaded({ vertexShader: POOL_VERTEX, fragmentShader: POOL_FRAGMENT, uniforms: { uMap: { value: bloodSheet('charco') }, uRow: { value: row }, uGrow: { value: 0 }, uTint: { value: tint }, uDeep }, transparent: true, depthTest: false, depthWrite: false })));
    this.mesh.scale.set(...POOL_SIZE, 1);
    this.mesh.renderOrder = 4;
    this.mesh.frustumCulled = false;
    this.clear();
  }
  spill(x: number, target: number): void {
    if (this.size === 0) this.mesh.position.set(x, -0.07, 0);
    this.target = Math.max(this.target, Math.min(POOL_FULL, target));
  }
  update(delta: number): void {
    if (this.target <= 0) return;
    // Corre al principio y se va deteniendo.
    this.size += Math.min(this.target - this.size, POOL_GROWTH * delta * (0.35 + 1.5 * (1 - this.size / this.target)));
    this.mesh.visible = this.size > 0.02;
    this.mesh.material.uniforms.uGrow!.value = Math.sqrt(this.size / POOL_FULL);
  }
  clear(): void {
    this.size = this.target = 0;
    this.mesh.visible = false;
  }
}

/** Lo que mide de alto un hilo entero y de ancho su gota, en puntos de su lámina. */
const RUN_TALL = 640;
const RUN_WIDE = 72;
const RUN_BEAD = 30;
/** Hilos que bajan de las manchas grandes. Crecen porque se descubre más dibujo por arriba: la gota de abajo nunca se deforma. */
export class Runs {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, Ink>;
  private readonly place: THREE.BufferAttribute;
  private readonly part: THREE.BufferAttribute;
  private count = 0;

  constructor(private readonly most: number, order: number) {
    const geometry = new THREE.BufferGeometry();
    this.place = new THREE.BufferAttribute(new Float32Array(most * 12), 3).setUsage(THREE.DynamicDrawUsage);
    this.part = new THREE.BufferAttribute(new Float32Array(most * 8), 2).setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('position', this.place);
    geometry.setAttribute('uv', this.part);
    geometry.setIndex(Array.from({ length: most }, (_, i) => [0, 1, 2, 2, 1, 3].map((v) => v + i * 4)).flat());
    this.mesh = new THREE.Mesh(geometry, new Ink({ picture: bloodSheet('hilos'), vivid: true }));
    this.mesh.renderOrder = order;
    this.mesh.frustumCulled = false;
    this.clear();
  }
  begin(): void { this.count = 0; }
  /** Uno, desde (`x`, `y`) hacia abajo. `thick`: lo que mide su gota de ancho. */
  run(x: number, y: number, long: number, thick: number, kind: number): void {
    if (this.count >= this.most) return;
    const { cuadros } = recortes.hilos;
    const { hoja, sitio } = cuadros[kind % cuadros.length]!;
    const [u, v, across, up] = hoja as [number, number, number, number];
    const unit = thick / RUN_BEAD;
    const tall = sitio[3]! * RUN_TALL * unit;
    const shown = Math.min(1, long / tall);
    const half = (sitio[2]! * RUN_WIDE * unit) / 2;
    const i = this.count++ * 4;
    [[-1, 1], [1, 1], [-1, 0], [1, 0]].forEach(([side, top], k) => {
      this.place.setXYZ(i + k, x + side! * half, y - long + top! * shown * tall, 0);
      this.part.setXY(i + k, u + across * (side! * 0.5 + 0.5), v + up * shown * top!);
    });
  }
  end(opacity: number): void {
    this.mesh.geometry.setDrawRange(0, this.count * 6);
    this.mesh.material.opacity = opacity;
    this.mesh.visible = this.count > 0;
    this.place.needsUpdate = this.part.needsUpdate = true;
  }
  clear(): void { this.mesh.visible = false; }
  dispose(): void { this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}
