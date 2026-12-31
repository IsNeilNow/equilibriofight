import * as THREE from 'three';
import { poseUrl } from '../../shared/lib/assets';
import { graphics } from '../../shared/lib/equipo';
import { HEROIC, POSE_METRICS } from '../animation/laminas';
import type { Tone } from '../characters/tintes';
import type { CharacterId } from '../characters/types';
import { dyedTexture } from './carrete';
import { withNoir } from './noir';
import { decal, fadeTo, swapMap } from './calca';
import { EnergyField, type View } from './campo';
import { bandTexture } from './pinceles';
import { forget, picture, settled } from './textures';
import { Shaded } from './sombreado';
import type { Distance } from './telon';

export type { View } from './campo';

const FREEZE_WHITE = 5;
const CUT_FRAMES = 40;

/** Congelado de súper al estilo de los arcade de fin de siglo: destello, pantalla azul y retrato a un lado. */
export class SuperScreen {
  readonly group = new THREE.Group();
  private readonly plate = new EnergyField('#04103c', '#1c5cff', 7, true);
  /** La energía congelada lo tapa todo: sin tarjeta gráfica se pinta aparte. */
  readonly distance: Distance | null = graphics().lite ? this.remote() : null;
  private readonly band = decal(null, 7.2);
  private readonly art = decal(null, 7.4);
  /** Lámina de cada lado, en su color. */
  private readonly arts: THREE.Texture[] = [];
  /** Franja de tinta de cada lado, en el color de su energía. */
  private readonly bands: readonly THREE.Texture[];
  /** Se cumple cuando los retratos llegaron. */
  readonly ready: Promise<unknown>;
  private age = 1e6;
  private freeze = 0;
  private hold = 0;
  private side = 1;
  private id: CharacterId = 'gato';
  private cut = true;
  private view: View = { x: 0, y: 0, height: 2, aspect: 16 / 9, lines: 720 };
  private center: readonly [number, number] = [0, 0];
  /** Un primer plano la tapa. */
  masked = false;
  /** Cuánto manda la pantalla ahora mismo (0..1). */
  strength = 0;
  /** Ya pasó el destello de color: puede entrar el blanco y negro. */
  get settled(): boolean { return this.age > 11; }
  /** Tapa por completo lo que hay detrás. */
  get filling(): boolean { return this.age >= 2 && this.strength >= 1; }

  private remote(): Distance {
    const screen = this;
    return {
      group: this.plate.group, height: 2, pinned: true,
      get visible() { return screen.filling && !screen.masked; },
      // El destello del principio se pinta cuadro por cuadro.
      get take() { return `${screen.id}${Math.min(FREEZE_WHITE + 1, Math.floor(screen.age))}`; },
      clock: { get value() { return screen.age; }, set value(_) { screen.kindle({ ...screen.view, x: 0, y: 0, height: 2 }); } },
      center: () => ({ x: 0, y: 0, seconds: 0 }),
    };
  }

  /** `colors` = la energía de cada lado. */
  constructor(players: readonly CharacterId[], tones: readonly Tone[], colors: readonly string[]) {
    this.ready = Promise.all(players.map((id, i) => {
      const tone = tones[i] ?? 0;
      if (tone === 0) { const texture = picture(poseUrl(id, HEROIC[id])); this.arts.push(texture); return settled(texture); }
      return new Promise<void>((resolve) => {
        this.arts.push(dyedTexture(`${id}/laminas/${HEROIC[id]}`, id, tone, resolve));
      });
    }));
    this.bands = colors.map((color) => bandTexture(color, '#0a2a9c'));
    this.group.add(this.plate.group, this.band, this.art);
  }
  /** Imágenes que conviene dejar subidas antes de empezar. */
  get textures(): readonly THREE.Texture[] { return [...this.arts, ...this.bands]; }

  /** `freeze` = frames congelados; `hold` = lo que dura el escenario oscurecido después. */
  fire(by: 0 | 1, id: CharacterId, side: 1 | -1, freeze: number, hold: number, color: string, cut = true): void {
    Object.assign(this, { age: 0, freeze, hold, side, id, cut });
    this.plate.mark(color);
    swapMap(this.band, this.bands[by]!);
    swapMap(this.art, this.arts[by]!);
  }
  /** Como si nadie hubiera soltado nada. */
  wipe(): void { this.age = 1e6; this.strength = 0; }
  stop(): void { this.hold = Math.min(this.hold, Math.max(0, this.age - this.freeze)); }

  update(realDelta: number, view: View, at: { readonly x: number; readonly y: number }): void {
    this.age += realDelta;
    const { age, freeze, hold } = this;
    const out = Math.max(0, age - freeze - hold) / 16;
    this.strength = age > 1e5 || out >= 1 ? 0 : age < freeze ? 1 : (1 - out) * 0.86;
    const active = this.strength > 0;
    this.view = view;
    this.center = [((at.x - view.x) / view.height) * 2, ((at.y - view.y) / view.height) * 2];
    if (!this.distance || !this.filling) {
      if (this.plate.group.parent !== this.group) this.group.add(this.plate.group);
      this.kindle(view);
    }
    if (!active) { this.band.visible = this.art.visible = false; return; }
    const width = view.height * view.aspect;
    this.placeCut(view, width);
  }

  private kindle(view: View): void {
    const { age, freeze } = this;
    this.plate.update({
      time: age, fade: Math.min(1, age / 2) * this.strength,
      white: Math.max(0, 1 - age / FREEZE_WHITE) + (age > freeze ? Math.max(0, 1 - (age - freeze) / 7) * 0.7 : 0),
      pull: age < freeze ? Math.min(1, age / 8) : Math.max(0.25, 1 - (age - freeze) / 20),
      burst: age < freeze ? 0 : Math.min(1, (age - freeze) / 26),
      center: this.center,
    }, view);
  }

  /** El retrato entra de golpe por detrás de quien ataca, respira y sale disparado. */
  private placeCut(view: View, width: number): void {
    const { age, side } = this;
    const show = this.cut && age < CUT_FRAMES + 8;
    this.band.visible = this.art.visible = show;
    if (!show) return;
    const enter = 1 - (1 - Math.min(1, Math.max(0, age - 3) / 7)) ** 3;
    const leave = Math.max(0, (age - CUT_FRAMES + 6) / 12) ** 2;
    const slide = (1 - enter) * -1.2 + leave * 1.4 + age * 0.0011;
    const x = view.x - side * width * (0.27 - slide * 0.9);
    this.band.position.set(view.x + side * width * slide * 0.4, view.y + view.height * 0.02, 0);
    this.band.scale.set(width * 1.5, view.height * 0.74 * Math.min(1, enter * 1.4) * (1 - Math.min(1, leave)), 1);
    this.band.rotation.z = 0.13 * side;
    const m = POSE_METRICS[this.id][HEROIC[this.id]];
    const tall = view.height * 1.62;
    const unit = tall / 1050;
    this.art.scale.set(m.w * unit * side, m.h * unit, 1);
    // La cabeza queda en el tercio alto de la franja.
    this.art.position.set(x - ((m.head[0] - m.w / 2) * unit) * side, view.y + view.height * 0.04 - (m.h / 2 - m.head[1]) * unit, 0);
    fadeTo(this.art, Math.min(1, enter * 1.5) * (1 - Math.min(1, leave)));
  }
  dispose(): void {
    this.arts.forEach(forget);
    this.plate.dispose();
    for (const mesh of [this.band, this.art]) mesh.material.dispose();
  }
}

const SWEEPS = 6;
const SWEEP_STEPS = 34;
const SWEEP_FRAMES = 11;
/** Largo máximo del trazo: más allá deja de leerse como un golpe. */
const SWEEP_REACH = 2.1;
type Point = readonly [number, number];

const RIBBON = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
/** Pincelada en media luna: cabeza cargada, cola que se deshace en cerdas, filo blanco y orilla de tinta. */
const BRUSH = /* glsl */ `
uniform float uLife, uSeed;
uniform vec3 uColor;
varying vec2 vUv;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y); }
void main(){
  float t = vUv.x, y = vUv.y * 2. - 1.;
  float hair = noise(vec2(vUv.y * 30. + uSeed, t * 2.2 + uSeed)) * .65 + noise(vec2(vUv.y * 74., t * 5. + uSeed)) * .35;
  // La cola se seca primero; con el tiempo se come todo el trazo.
  float load = t * 1.25 - (1. - uLife) * 1.15;
  float shape = (1. - y * y) * smoothstep(1., .84, t + y * y * .16);
  float wet = min(load * 1.5, shape * 2.2) - hair * .62;
  float ink = smoothstep(-.10, -.04, wet), paint = smoothstep(.05, .11, wet), core = smoothstep(.34, .46, wet + y * .55);
  vec3 c = mix(vec3(.03, .02, .05), uColor * (.72 + .5 * hair), paint);
  c = mix(c, vec3(1.), core * .92);
  float a = ink * smoothstep(0., .25, uLife) * mix(.72, .94, paint);
  if (a < .02) discard;
  gl_FragColor = vec4(c, a);
}`;
interface Sweep { readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>; life: number }

/** Suaviza el recorrido: los dibujos van a saltos, el brazo no. */
function soften(path: readonly Point[], rounds: number): Point[] {
  let now = [...path];
  for (let r = 0; r < rounds; r++) {
    const next: Point[] = [now[0]!];
    for (let i = 0; i < now.length - 1; i++) {
      const [a, b] = [now[i]!, now[i + 1]!];
      next.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
    }
    next.push(now[now.length - 1]!);
    now = next;
  }
  return now;
}
/** Puntos a la misma distancia, contando desde la cabeza y sin pasar del largo máximo. */
function resample(path: readonly Point[], count: number): { points: Point[]; length: number } {
  const back = [...path].reverse();
  const at = [0];
  for (let i = 1; i < back.length; i++) at.push(at[i - 1]! + Math.hypot(back[i]![0] - back[i - 1]![0], back[i]![1] - back[i - 1]![1]));
  const length = Math.min(SWEEP_REACH, at[at.length - 1]!);
  const points: Point[] = [];
  let i = 0;
  for (let n = 0; n <= count; n++) {
    const d = (length * n) / count;
    while (i < at.length - 2 && at[i + 1]! < d) i++;
    const k = Math.min(1, Math.max(0, (d - at[i]!) / (at[i + 1]! - at[i]! || 1)));
    points.push([back[i]![0] + (back[i + 1]![0] - back[i]![0]) * k, back[i]![1] + (back[i + 1]![1] - back[i]![1]) * k]);
  }
  return { points: points.reverse(), length };
}

/** Barridos de pincel que siguen el recorrido real del puño o del pie. */
export class Sweeps {
  readonly group = new THREE.Group();
  private readonly pool: readonly Sweep[];
  private cursor = 0;

  constructor() {
    this.pool = Array.from({ length: SWEEPS }, () => {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array((SWEEP_STEPS + 1) * 6), 3));
      geometry.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((SWEEP_STEPS + 1) * 4), 2));
      const index: number[] = [];
      for (let i = 0; i < SWEEP_STEPS; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
      geometry.setIndex(index);
      const uniforms = { uLife: { value: 0 }, uSeed: { value: 0 }, uColor: { value: new THREE.Color() } };
      const mesh = new THREE.Mesh(geometry, new Shaded({ vertexShader: RIBBON, fragmentShader: withNoir(BRUSH), uniforms, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide }));
      mesh.visible = false;
      mesh.frustumCulled = false;
      this.group.add(mesh);
      return { mesh, life: 0 };
    });
  }

  /** `path` = puntos del escenario por los que pasó el miembro, del más viejo al más nuevo. */
  paint(path: readonly Point[], color: string, width: number, order: number): void {
    if (path.length < 2) return;
    const { points, length } = resample(soften(path, 3), SWEEP_STEPS);
    // Un gesto muy corto no deja trazo: saldría como un parche.
    if (length < 0.55) return;
    const sweep = this.pool[this.cursor++ % SWEEPS]!;
    sweep.life = 1;
    sweep.mesh.visible = true;
    // Por detrás de quien golpea: el trazo asoma por los lados y nunca le tapa el cuerpo.
    sweep.mesh.renderOrder = order;
    const { uniforms: u } = sweep.mesh.material;
    (u.uColor!.value as THREE.Color).set(color).convertLinearToSRGB();
    u.uSeed!.value = this.cursor * 3.7;
    // La orilla brillante va por fuera de la curva.
    const [a, m, z] = [points[0]!, points[SWEEP_STEPS >> 1]!, points[SWEEP_STEPS]!];
    const outward = (z[0] - a[0]) * (m[1] - a[1]) - (z[1] - a[1]) * (m[0] - a[0]) >= 0 ? 1 : -1;
    const wide = Math.min(width, length * 0.26);
    const position = sweep.mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
    const uv = sweep.mesh.geometry.getAttribute('uv') as THREE.BufferAttribute;
    for (let i = 0; i <= SWEEP_STEPS; i++) {
      const t = i / SWEEP_STEPS;
      const [x, y] = points[i]!;
      const [x1, y1] = points[Math.min(SWEEP_STEPS, i + 2)]!;
      const [x0, y0] = points[Math.max(0, i - 2)]!;
      const len = Math.hypot(x1 - x0, y1 - y0) || 1;
      const half = wide * (0.12 + 0.88 * Math.sin(Math.min(1, t * 1.1) * Math.PI * 0.5) ** 1.3) * 0.5 * outward;
      const [nx, ny] = [(-(y1 - y0) / len) * half, ((x1 - x0) / len) * half];
      position.setXYZ(i * 2, x + nx, y + ny, 0);
      position.setXYZ(i * 2 + 1, x - nx, y - ny, 0);
      uv.setXY(i * 2, t, 1);
      uv.setXY(i * 2 + 1, t, 0);
    }
    position.needsUpdate = uv.needsUpdate = true;
  }
  wipe(): void { for (const sweep of this.pool) { sweep.life = 0; sweep.mesh.visible = false; } }
  update(delta: number): void {
    for (const sweep of this.pool) {
      if (sweep.life <= 0) continue;
      sweep.life -= delta / SWEEP_FRAMES;
      sweep.mesh.visible = sweep.life > 0;
      sweep.mesh.material.uniforms.uLife!.value = Math.max(0, sweep.life);
    }
  }
}
