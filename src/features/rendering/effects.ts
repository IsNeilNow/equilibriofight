import * as THREE from 'three';
import { graphics } from '../../shared/lib/equipo';
import { seeded } from '../../shared/lib/math';
import { wordUrl } from '../../shared/lib/assets';
import { withNoir } from './noir';
import type { View } from './energia';
import { stamp, stamps, type Ink, type Stamp } from './estampa';
import { inkBurst } from './pinceles';
import { bloodSheet, bloodSheets, cutouts, Pool } from './sangre';
import { paintTexture, picture, settled } from './textures';
import { dice, Strokes } from './trazos';
import { quad, Shaded } from './sombreado';

const HIDDEN = new THREE.Matrix4().makeScale(0, 0, 0);
/** Formas de lo que vuela: lágrima, gota que tiembla, hilo con cuentas, coágulo, hilo curvo y puñado. Cada gota conserva la suya. */
const DROP_SHAPES = 6;
const DROPS_PER_SHAPE = 86;
const MAX_DROPS = DROP_SHAPES * DROPS_PER_SHAPE;
/** Las que de verdad pesan: gota redonda y coágulo. */
const HEAVY = [1, 3, 0] as const;
/** Manchas del piso: las que cayeron de lleno y las que venían de lado, con sus dedos hacia donde iban. */
const FALLEN = [0, 2, 4, 5] as const;
const THROWN = [1, 3] as const;
/** De cada forma. Sin tarjeta gráfica bastan menos: las de abajo ya casi no se ven. */
const SPLATS = { lite: 14, full: 32 } as const;
/** Cuadros que tarda una mancha en abrirse. */
const OPENING = 5;
const MAX_LENS = 7;
const LENS_FRAMES = 150;
/** La salpicadura del golpe: dos distintas, cada una en siete instantes. */
const SPRAY_STEPS = 7;
const SPRAY_FRAMES = 19;
const MAX_PUFFS = 70;
const GRAVITY = 0.0085;
const FOCUS_LINES = 150;
const PAPER = [1, 1, 1] as const;
const DARK = [0.063, 0.078, 0.118] as const;

interface Drop { alive: boolean; x: number; y: number; z: number; vx: number; vy: number; vz: number; size: number; /** Lo que conserva de su prisa en cada cuadro: el aire frena a las chicas. */ drag: number }
/** Un puñado de sangre que sale hacia un lado. */
export interface Fling {
  readonly x: number;
  readonly y: number;
  /** Hacia dónde, en radianes, y cuánto se abre. */
  readonly angle: number;
  readonly spread: number;
  readonly count: number;
  readonly speed: number;
  readonly size: readonly [least: number, most: number];
  readonly drag?: number;
  readonly shapes?: readonly number[];
}
interface Splat { readonly mesh: THREE.InstancedMesh; readonly index: number; readonly x: number; readonly y: number; readonly size: number; readonly side: 1 | -1; age: number }
interface Puff { life: number; max: number; x: number; y: number; z: number; vx: number; vy: number; size: number }
interface Flash { frames: readonly THREE.Texture[]; sprite: Stamp; life: number; max: number; size: number; grow: number; dir: number; aspect: number }

/** Nube de polvo a pincel: lóbulos desiguales, sombra abajo y un par de rizos de tinta. */
const cloudTexture = (): THREE.CanvasTexture =>
  paintTexture('polvo', 256, 256, (ctx, _w, _h, rnd) => {
    const blobs = Array.from({ length: 9 }, (_, i) => {
      const a = i * 0.698 + rnd() * 0.3;
      return [128 + Math.cos(a) * (34 + rnd() * 26), 132 + Math.sin(a) * (20 + rnd() * 18), 20 + rnd() * 24] as const;
    });
    const lobes = (grow: number, dx: number, dy: number, color: string): void => {
      ctx.fillStyle = color;
      ctx.beginPath();
      for (const [x, y, r] of blobs) { ctx.moveTo(x + dx + r + grow, y + dy); ctx.arc(x + dx, y + dy, Math.max(1, r + grow), 0, 7); }
      ctx.ellipse(128 + dx, 132 + dy, 44 + grow, 30 + grow, 0, 0, 7);
      ctx.fill();
    };
    lobes(3.5, 0, 1.5, '#1c1018');
    lobes(0, 0, 0, '#9c92a0');
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    lobes(-3, -4, -7, '#d8d0da');
    lobes(-9, -8, -14, '#ffffff');
    ctx.strokeStyle = '#4a3c4c';
    ctx.lineCap = 'round';
    for (const [x, y, r] of blobs) {
      if (rnd() < 0.35) continue;
      const a = rnd() * 6.28;
      for (let k = 0; k < 9; k++) { ctx.lineWidth = 0.8 + Math.sin((k / 8) * Math.PI) * 2.4; ctx.beginPath(); ctx.arc(x, y, r * 0.62, a + k * 0.16, a + k * 0.16 + 0.18); ctx.stroke(); }
    }
    ctx.restore();
  });

export type WordId =
  | 'paf' | 'tac' | 'pum' | 'crack' | 'bam' | 'pom' | 'tras' | 'zas' | 'slam' | 'fuaa' | 'pumba' | 'cataplum' | 'toc' | 'tonk' | 'crash' | 'splash' | 'raj' | 'chof'
  | 'contra' | 'perfecto' | 'parry' | 'guardia' | 'breaker' | 'max' | 'miau' | 'craa' | 'grumf' | 'hiin' | 'auu' | 'glub' | 'groar' | 'uhah' | 'graa' | 'plop' | 'croac';
const WORD_ASPECT = 330 / 640;
const WORD_FRAMES = 40;
const wordCache = new Map<WordId, THREE.Texture>();
function wordTexture(id: WordId): THREE.Texture {
  let texture = wordCache.get(id);
  if (!texture) {
    texture = picture(wordUrl(id));
    texture.repeat.set(0.5, 1);
    wordCache.set(id, texture);
  }
  return texture;
}
/** Deja listas las palabras más usadas para que la primera no llegue en blanco. */
export const warmWords = (ids: readonly WordId[]): Promise<unknown> => Promise.all(ids.map((id) => settled(wordTexture(id))));
export const wordTextures = (ids: readonly WordId[]): readonly THREE.Texture[] => ids.map(wordTexture);

const RING_VERTEX = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
/** Onda de choque a pincel: aro irregular con tinta por fuera, color y filo blanco. */
const RING_FRAGMENT = /* glsl */ `
uniform float uLife, uSeed;
uniform vec3 uColor;
varying vec2 vUv;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y); }
void main(){
  vec2 p = (vUv - .5) * 2.4; float r = length(p), a = atan(p.y, p.x);
  float n = noise(vec2(cos(a) * 3. + uSeed, sin(a) * 3.)) * .7 + noise(vec2(cos(a) * 11., sin(a) * 11. + uSeed)) * .3;
  float w = (.03 + .13 * n) * uLife, d = abs(r - .92 - (n - .5) * .10);
  float gap = smoothstep(.16, .30, n + uLife * .35);
  float ink = step(d, w + .022) * gap, paint = step(d, w) * gap, core = step(d, w * .36) * gap;
  vec3 c = mix(mix(vec3(.03, .02, .06), uColor, paint), vec3(1.), core);
  float alpha = ink * smoothstep(0., .35, uLife);
  if (alpha < .02) discard;
  gl_FragColor = vec4(c, alpha);
}`;
/** Capa justo detrás de los luchadores y delante del escenario. */
const BEHIND = 9.6;
const burstOf = {
  golpe: (stage?: number) => inkBurst(3, '#fffbd0', '#ffe22e', '#f0243c', false, stage), fuerte: (stage?: number) => inkBurst(11, '#fff2a8', '#ff3046', '#8a0a3c', true, stage),
  bloqueo: (stage?: number) => inkBurst(29, '#d6f4ff', '#3a9cff', '#1230a8', false, stage), parry: (stage?: number) => inkBurst(41, '#eaffc0', '#5ae03a', '#0c6a3a', true, stage), energia: (stage?: number) => inkBurst(53, '#ffffff', '#6ad0ff', '#2036d8', true, stage),
} as const;
/** Todo lo que se pinta con pincel la primera vez, en pedacitos: la carga los hace uno por uno sin detenerse. */
export const PAINTS: readonly (() => unknown)[] = [
  ...Object.values(burstOf).flatMap((burst) => [0, 1, 2].map((stage) => () => burst(stage))),
  bloodSheets, cloudTexture,
];
export type BurstKind = 'golpe' | 'fuerte' | 'bloqueo' | 'parry' | 'energia';

/** Partículas y destellos en pools de tamaño fijo: no se crean objetos durante el combate. */
export class Effects {
  readonly group = new THREE.Group();
  /** Las manchas del piso: donde no hay piso, no se ven. */
  readonly floor = new THREE.Group();
  /** Lo que va sobre la lente y no en el lugar: viaja con la cámara. */
  readonly glass = new THREE.Group();
  /** Cuánto volumen tiene el cuadro: con él, la sangre también vuela hacia la cámara. */
  deep = 0;
  private readonly drops: Drop[] = Array.from({ length: MAX_DROPS }, () => ({ alive: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, size: 0, drag: 1 }));
  private readonly puffs: Puff[] = Array.from({ length: MAX_PUFFS }, () => ({ life: 0, max: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, size: 0 }));
  private readonly flashes: Flash[] = [];
  private readonly words: Flash[] = [];
  private quiet = false;
  private readonly dropMeshes: readonly THREE.InstancedMesh[];
  private readonly splatMeshes: readonly THREE.InstancedMesh[];
  private readonly splatTurns: number[];
  private readonly splatRoom = graphics().lite ? SPLATS.lite : SPLATS.full;
  /** Manchas que todavía se están abriendo. */
  private readonly opening: Splat[] = [];
  private readonly sprayCuts = cutouts('aire', 1, 440 / 560, -0.465, 0.05);
  private readonly sprays: readonly { mesh: Stamp; life: number; take: number; frames: number }[];
  private sprayTurn = 0;
  private readonly spurts: { x: number; y: number; dir: number; left: number; force: number }[] = [];
  /** La luz del lugar, que también tiñe la sangre. */
  private readonly tint = new THREE.Vector3(1, 1, 1);
  private readonly pools: readonly Pool[];
  private readonly lens: readonly { mesh: Stamp; life: number; u: number; v: number; size: number; slide: number }[];
  /** Líneas de concentración: cuñas de tinta en las orillas; el centro queda libre. */
  private readonly focus = new Strokes(FOCUS_LINES, 38);
  private focusing = 0;
  private lensCursor = 0;
  private readonly puffMesh: THREE.InstancedMesh;
  private readonly bursts: Record<BurstKind, readonly THREE.Texture[]>;
  private wordTilt = 0;
  private readonly rings: { mesh: THREE.Mesh; life: number }[] = [];
  private readonly rnd = seeded(99);
  private readonly dummy = new THREE.Object3D();
  private dropTurn = 0;
  private readonly dropTurns: number[] = Array.from({ length: DROP_SHAPES }, () => 0);
  private puffCursor = 0;

  /** `puff`: tamaño del polvo; en piso mojado apenas salpica. */
  constructor(dust: string, private readonly gore: { readonly blood: number; readonly intensity: number } = { blood: 1, intensity: 1 }, private readonly puff = 1) {
    const spilled = (name: 'gotas' | 'piso', wide: number, tall: number, count: number): readonly THREE.InstancedMesh[] => cutouts(name, wide, tall).map((geometry) => {
      const mesh = stamps(1, { picture: bloodSheet(name), vivid: true, floor: name === 'piso' }, count);
      mesh.geometry = geometry;
      return mesh;
    });
    this.dropMeshes = spilled('gotas', 4.4, 2.2, DROPS_PER_SHAPE);
    this.splatMeshes = spilled('piso', 1.25, (1.25 * 155) / 512, this.splatRoom);
    this.splatTurns = this.splatMeshes.map(() => 0);
    this.group.add(this.floor);
    const cut = (picture: THREE.Texture, geometry: THREE.BufferGeometry, order: number, home: THREE.Group): Stamp => {
      const mesh = stamp(1, 1, { picture, vivid: true }, order);
      mesh.geometry = geometry;
      mesh.visible = false;
      home.add(mesh);
      return mesh;
    };
    this.sprays = Array.from({ length: 6 }, () => ({ mesh: cut(bloodSheet('aire'), this.sprayCuts[0]!, BEHIND + 0.2, this.group), life: 0, take: 0, frames: SPRAY_FRAMES }));
    this.pools = ([0, 1] as const).map((row) => new Pool(row, this.tint));
    this.floor.add(...this.pools.map(({ mesh }) => mesh));
    const drips = cutouts('lente', 0.75, 1.4, 0, 0.17);
    this.lens = Array.from({ length: MAX_LENS }, (_, i) => ({ mesh: cut(bloodSheet('lente'), drips[i % drips.length]!, 40, this.glass), life: 0, u: 0, v: 0, size: 1, slide: 0 }));
    this.glass.add(this.focus.mesh);
    this.puffMesh = stamps(3, { picture: cloudTexture(), color: dust }, MAX_PUFFS);
    for (const mesh of [...this.dropMeshes, ...this.splatMeshes, this.puffMesh]) {
      mesh.frustumCulled = false;
      for (let i = 0; i < mesh.count; i++) mesh.setMatrixAt(i, HIDDEN);
      this.group.add(mesh);
    }
    this.splatMeshes.forEach((mesh) => { mesh.renderOrder = 4; this.floor.add(mesh); });
    this.puffMesh.renderOrder = BEHIND - 0.3;      // el polvo sale por detrás de las piernas
    this.dropMeshes.forEach((mesh) => { mesh.renderOrder = 26; });
    this.bursts = { golpe: burstOf.golpe(), fuerte: burstOf.fuerte(), bloqueo: burstOf.bloqueo(), parry: burstOf.parry(), energia: burstOf.energia() };
    for (let i = 0; i < 22; i++) this.flashes.push(this.createSprite());
    for (let i = 0; i < 5; i++) this.words.push(this.createSprite());
    for (let i = 0; i < 6; i++) {
      const mesh = new THREE.Mesh(quad(2.4, 2.4), new Shaded({ vertexShader: RING_VERTEX, fragmentShader: withNoir(RING_FRAGMENT), uniforms: { uLife: { value: 1 }, uSeed: { value: i * 5.3 }, uColor: { value: new THREE.Color() } }, transparent: true, depthTest: false, depthWrite: false }));
      mesh.renderOrder = BEHIND - 0.1;
      mesh.visible = false;
      this.group.add(mesh);
      this.rings.push({ mesh, life: 0 });
    }
  }

  /** La sangre recibe la misma luz que los luchadores. */
  illuminate({ r, g, b }: THREE.Color): void {
    this.tint.set(r, g, b);
    const color = new THREE.Color(r, g, b).convertSRGBToLinear();
    for (const { mesh } of this.sprays) mesh.material.color.copy(color);
    for (const { material } of [...this.dropMeshes, ...this.splatMeshes]) (material as Ink).color.copy(color);
  }
  /** Lo que hay que subir a la tarjeta antes de pelear. */
  get textures(): readonly THREE.Texture[] { return bloodSheets(); }

  private createSprite(): Flash {
    const sprite = stamp(1, 1, { picture: this.bursts.golpe[0]! }, 28);
    sprite.visible = false;
    this.group.add(sprite);
    return { frames: [], sprite, life: 0, max: 1, size: 1, grow: 1, dir: 1, aspect: 1 };
  }

  /** La siguiente gota libre con esa forma. */
  private take(shape = this.dropTurn++ % DROP_SHAPES): Drop { return this.drops[(this.dropTurns[shape]!++ % DROPS_PER_SHAPE) * DROP_SHAPES + shape]!; }

  blood(x: number, y: number, dir: number, amount: number, force = 1): void {
    amount *= this.gore.blood;
    for (let i = 0; i < amount; i++) {
      const size = 0.014 + this.rnd() ** 3 * 0.055;
      const d = this.take(size > 0.038 ? HEAVY[i % HEAVY.length] : undefined);
      const speed = (0.03 + this.rnd() * 0.11) * force;
      const angle = (this.rnd() - 0.25) * 2.1;
      Object.assign(d, {
        alive: true, x: x + (this.rnd() - 0.5) * 0.2, y: y + (this.rnd() - 0.5) * 0.25, z: 0.15 + (this.rnd() - 0.5) * 0.3,
        vx: Math.cos(angle) * speed * dir + (this.rnd() - 0.5) * 0.03, vy: Math.sin(angle) * speed + 0.035 * force, vz: (this.rnd() - 0.4) * 0.05,
        size, drag: 1,
      });
    }
  }

  /** Sangre con dirección: las gotas chicas salen disparadas y se frenan pronto; las gordas van detrás y caen más cerca. */
  fling({ x, y, angle, spread, count, speed, size: [least, most], drag = 1, shapes }: Fling): void {
    // Lo que sobra de un número entero también cuenta: media gota sale la mitad de las veces.
    const amount = Math.floor(count * this.gore.blood + this.rnd());
    for (let i = 0; i < amount; i++) {
      const bulk = this.rnd() ** 2.4;
      const size = least + bulk * (most - least);
      const pace = speed * (0.4 + this.rnd() * 0.8) * (1 - 0.42 * bulk);
      const a = angle + (this.rnd() + this.rnd() - 1) * spread;
      Object.assign(this.take(shapes?.[i % shapes.length] ?? (size > 0.038 ? HEAVY[i % HEAVY.length] : undefined)), {
        alive: true, x: x + (this.rnd() - 0.5) * 0.1, y: y + (this.rnd() - 0.5) * 0.12, z: 0.1 + (this.rnd() - 0.5) * 0.3,
        vx: Math.cos(a) * pace, vy: Math.sin(a) * pace + 0.012, vz: (this.rnd() - 0.4) * 0.05, size, drag: 1 - (1 - drag) * (1 - 0.6 * bulk),
      });
    }
  }

  /** Abanico pintado en el punto de impacto; `power` 0..1 y `lift`, hacia arriba o hacia abajo. */
  spray(x: number, y: number, dir: number, power: number, lift = 0): void { this.fan(x, y, dir, 1.05 + power * (0.6 + this.gore.blood * 0.4) * 1.3, lift, SPRAY_FRAMES); }
  /** El mismo abanico con su tamaño y lo que dura: el de un golpe ligero es chico y se va enseguida. */
  fan(x: number, y: number, dir: number, size: number, lift: number, frames: number): void {
    if (this.gore.blood === 0) return;
    const spray = this.sprays.reduce((oldest, item) => (item.life < oldest.life ? item : oldest));
    spray.life = 1;
    spray.frames = frames;
    spray.take = this.sprayTurn++ % 2;
    spray.mesh.geometry = this.sprayCuts[spray.take * SPRAY_STEPS]!;
    spray.mesh.visible = true;
    spray.mesh.position.set(x - dir * 0.05, y, 0);
    // Cuanto más fuerte, más lejos; la mitad de las veces, de cabeza: casi nunca se repite la misma.
    spray.mesh.scale.set(size * dir, size * (0.86 + this.rnd() * 0.3) * (this.rnd() < 0.35 ? -1 : 1), 1);
    spray.mesh.rotation.z = (lift + (this.rnd() - 0.35) * 0.7) * dir;
  }

  /** Chorro sostenido: sigue soltando gotas durante varios frames. */
  spurt(x: number, y: number, dir: number, frames: number, force: number): void {
    if (this.gore.blood > 0) this.spurts.push({ x, y, dir, left: frames * this.gore.blood, force });
  }

  /** Gota suelta que cae de una herida abierta. */
  drip(x: number, y: number): void {
    if (this.gore.blood === 0) return;
    Object.assign(this.take(this.rnd() < 0.7 ? 0 : 2), { alive: true, x, y, z: 0.1 + this.rnd() * 0.2, vx: (this.rnd() - 0.5) * 0.006, vy: 0, vz: 0, size: 0.012 + this.rnd() ** 2 * 0.018, drag: 1 });
  }

  /** Charco bajo un luchador caído: crece mientras siga en el suelo. */
  pool(index: 0 | 1, x: number, target: number): void {
    if (this.gore.blood === 0) return;
    target *= 0.5 + this.gore.blood * 0.5;
    this.pools[index]!.spill(x, target);
  }

  /** Salpicaduras sobre la «cámara», que resbalan y se desvanecen. */
  lensSplash(count: number): void {
    count = Math.round(count * this.gore.blood * this.gore.intensity);
    for (let i = 0; i < count; i++) {
      const item = this.lens[this.lensCursor++ % MAX_LENS]!;
      const side = this.rnd() < 0.5 ? -1 : 1;
      Object.assign(item, { life: 1, u: side * (0.37 + this.rnd() * 0.13), v: (this.rnd() - 0.4) * 0.85, size: 0.26 + this.rnd() * 0.24, slide: 0.0003 + this.rnd() * 0.0009 });
      item.mesh.rotation.z = (this.rnd() - 0.5) * 0.24;
    }
  }

  /** Líneas de concentración de manga alrededor de la acción. */
  focusLines(strength: number): void {
    strength *= Math.min(1, this.gore.intensity);
    this.focusing = Math.max(this.focusing, strength);
  }

  /** Limpia el escenario entre combates. */
  clearBlood(): void {
    for (const mesh of this.splatMeshes) {
      for (let i = 0; i < mesh.count; i++) mesh.setMatrixAt(i, HIDDEN);
      mesh.instanceMatrix.needsUpdate = true;
    }
    this.opening.length = 0;
    this.pools.forEach((pool) => pool.clear());
    this.lens.forEach((l) => { l.life = 0; l.mesh.visible = false; });
  }

  /** Como recién abierto: ni una gota en el aire. */
  wipe(): void {
    this.clearBlood();
    this.drops.forEach((d, i) => { d.alive = false; this.place(i, HIDDEN); });
    this.puffs.forEach((p, i) => { p.life = 0; this.puffMesh.setMatrixAt(i, HIDDEN); });
    this.puffMesh.instanceMatrix.needsUpdate = true;
    for (const flash of [...this.flashes, ...this.words]) { flash.life = 0; flash.sprite.visible = false; }
    for (const item of [...this.rings, ...this.sprays]) { item.life = 0; item.mesh.visible = false; }
    this.spurts.length = 0;
    this.focusing = 0;
    this.focus.clear();
    this.quiet = false;
  }

  /** Mancha en el piso. `push`: hacia dónde venía; con prisa, los dedos salen todos hacia ese lado. */
  splat(x: number, z: number, size: number, push = 0): void {
    if (this.gore.blood === 0) return;
    size *= 0.7 + this.gore.blood * 0.3;
    const kinds = Math.abs(push) > 0.03 ? THROWN : FALLEN;
    const kind = kinds[Math.floor(this.rnd() * kinds.length)]!;
    const mesh = this.splatMeshes[kind]!;
    const index = this.splatTurns[kind]!++ % this.splatRoom;
    // El suelo se ve en perspectiva: la mancha baja según su profundidad.
    const splat: Splat = { mesh, index, x, y: -0.04 - z * 0.3, size, side: (push !== 0 ? push < 0 : this.rnd() < 0.5) ? -1 : 1, age: 0 };
    this.opening.push(splat);
    this.spread(splat);
  }
  /** Se abre de golpe y termina despacio. */
  private spread({ mesh, index, x, y, size, side, age }: Splat): void {
    const open = size * (0.5 + 0.5 * Math.sqrt(Math.min(1, age / OPENING)));
    this.dummy.position.set(x, y, 0);
    this.dummy.rotation.set(0, 0, 0);
    this.dummy.scale.set(open * side, open, 1);
    this.dummy.updateMatrix();
    mesh.setMatrixAt(index, this.dummy.matrix);
    mesh.instanceMatrix.needsUpdate = true;
  }

  dust(x: number, amount: number, y = 0.05): void {
    for (let i = 0; i < amount; i++) {
      const p = this.puffs[this.puffCursor]!;
      this.puffCursor = (this.puffCursor + 1) % MAX_PUFFS;
      const a = this.rnd() * Math.PI * 2;
      Object.assign(p, { life: 1, max: 24 + this.rnd() * 22, x: x + Math.cos(a) * 0.3, y: y + this.rnd() * 0.1, z: Math.sin(a) * 0.4, vx: Math.cos(a) * 0.035, vy: 0.006 + this.rnd() * 0.02, size: (0.08 + this.rnd() * 0.15) * this.puff });
    }
  }
  clearDust(): void { for (const p of this.puffs) if (p.life > 0) p.life = 0.0001; }

  /** Estallido en dos planos: la estrella grande queda detrás de los cuerpos; delante, solo la chispa del contacto. */
  burst(kind: BurstKind, x: number, y: number, size: number, frames = 13): void {
    const free = (): Flash => this.flashes.find((f) => f.life <= 0) ?? this.flashes[0]!;
    const turn = this.rnd() * 6;
    const star = free();
    this.start(star, this.bursts[kind], x, y, size * 2.7, frames, 1.12);
    star.sprite.renderOrder = BEHIND;
    star.sprite.rotation.z = turn;
    const spark = free();
    this.start(spark, this.bursts[kind], x, y, size * 0.66, frames * 0.54, 1.3);
    spark.sprite.rotation.z = turn + 0.5;
  }

  /** Apaga letreros y destellos que sigan en pantalla. */
  clearFlashes(): void { for (const flash of [...this.flashes, ...this.words]) flash.life = Math.min(flash.life, 0.08); }

  /** Onomatopeya rotulada. `dir` la empuja hacia donde va el golpe. */
  /** Durante un cuadro manga las letras esperan su turno. */
  hush(quiet: boolean): void {
    this.quiet = quiet;
    if (quiet) for (const word of this.words) word.sprite.visible = false;
  }

  word(id: WordId, x: number, y: number, size = 2, dir = 0): void {
    const flash = this.words.find((f) => f.life <= 0) ?? this.words.reduce((a, b) => (a.life < b.life ? a : b));
    // Si ya hay otra encima, esta sube para que se lean las dos.
    const crowded = this.words.some((w) => w !== flash && w.life > 0.45 && Math.hypot(w.sprite.position.x - x, w.sprite.position.y - y) < 0.7);
    this.start(flash, [wordTexture(id)], x, y + (crowded ? 0.62 : 0), size, WORD_FRAMES, 1);
    // La letra también va detrás: nunca tapa una cara.
    flash.sprite.renderOrder = BEHIND + 0.1;
    flash.dir = dir;
    this.wordTilt = (this.wordTilt + 0.37) % 1;
    flash.aspect = (this.wordTilt - 0.5) * 0.22;
  }

  ring(x: number, y: number, color: string): void {
    const slot = this.rings.find((r) => r.life <= 0) ?? this.rings[0]!;
    slot.life = 1;
    slot.mesh.visible = true;
    slot.mesh.position.set(x, y, 0.3);
    ((slot.mesh.material as THREE.ShaderMaterial).uniforms.uColor!.value as THREE.Color).set(color).convertLinearToSRGB();
  }

  private start(flash: Flash, frames: readonly THREE.Texture[], x: number, y: number, size: number, max: number, grow: number): void {
    Object.assign(flash, { frames, life: 1, max, size, grow, dir: 1, aspect: 1 });
    flash.sprite.material.picture = frames[0]!;
    flash.sprite.rotation.z = 0;
    flash.sprite.renderOrder = 28;
    flash.sprite.position.set(x, y, 0.6);
    flash.sprite.visible = true;
  }

  update(delta: number, view: View): void {
    this.updateBlood(delta, view);
    this.updateDrops(delta);
    this.updatePuffs(delta);
    for (const flash of this.flashes) this.fade(flash, delta, 1);
    if (!this.quiet) for (const word of this.words) this.animateWord(word, delta);
    for (const r of this.rings) {
      if (r.life <= 0) continue;
      r.life -= delta / 20;
      r.mesh.scale.setScalar(0.3 + (1 - r.life) * 2.6);
      (r.mesh.material as THREE.ShaderMaterial).uniforms.uLife!.value = Math.max(0, r.life);
      r.mesh.visible = r.life > 0;
    }
  }

  private updateBlood(delta: number, view: View): void {
    for (const spray of this.sprays) {
      if (spray.life <= 0) continue;
      spray.life -= delta / spray.frames;
      const step = Math.min(SPRAY_STEPS - 1, Math.floor((1 - Math.max(0, spray.life)) ** 0.85 * SPRAY_STEPS));
      spray.mesh.geometry = this.sprayCuts[spray.take * SPRAY_STEPS + step]!;
      spray.mesh.visible = spray.life > 0;
      spray.mesh.material.opacity = Math.min(1, spray.life * 5);
    }
    for (let i = this.opening.length - 1; i >= 0; i--) {
      const splat = this.opening[i]!;
      splat.age += delta;
      this.spread(splat);
      if (splat.age >= OPENING) this.opening.splice(i, 1);
    }
    for (let i = this.spurts.length - 1; i >= 0; i--) {
      const s = this.spurts[i]!;
      s.left -= delta;
      if (delta > 0) this.blood(s.x, s.y, s.dir, 2, s.force * (0.5 + (s.left % 7) / 9));
      if (s.left <= 0) this.spurts.splice(i, 1);
    }
    this.pools.forEach((pool) => pool.update(delta));
    const width = view.height * view.aspect;
    for (const item of this.lens) {
      if (item.life <= 0) continue;
      item.life -= delta / LENS_FRAMES;
      item.v -= item.slide * delta;
      item.mesh.visible = item.life > 0;
      item.mesh.position.set(view.x + item.u * width, view.y + item.v * view.height, 0);
      item.mesh.scale.set(item.size * view.height, item.size * view.height * (1 + (1 - item.life) * 0.35), 1);
      item.mesh.material.opacity = Math.min(0.9, item.life * 1.6);
    }
    this.drawFocus(delta, view, width);
  }

  private drawFocus(delta: number, view: View, width: number): void {
    const { focus } = this;
    if (this.focusing <= 0) { focus.clear(); return; }
    this.focusing -= 0.075 * Math.max(delta, 0.3);
    const alpha = Math.max(0, this.focusing);
    // Cambian de sitio cada par de cuadros: vibran en vez de quedarse pegadas.
    const beat = Math.floor(alpha * 9);
    focus.begin(view.height / view.lines);
    focus.mesh.position.set(view.x, view.y, 0);
    for (let i = 0; i < FOCUS_LINES; i++) {
      const a = dice(i, beat) * Math.PI * 2;
      const tip = 0.62 + dice(i, beat + 20) * 0.3;
      const [c, s] = [Math.cos(a) * width * 0.77, Math.sin(a) * view.height * 0.77];
      const far = Math.hypot(c, s) * 1.3;
      focus.line(c * tip, s * tip, c * 1.3, s * 1.3, 0, far * 2 * (0.004 + dice(i, beat + 40) ** 2 * 0.017), dice(i, beat + 60) < 0.7 ? DARK : PAPER, Math.min(1, alpha));
    }
    focus.end();
  }

  private fade(flash: Flash, delta: number, aspect: number): void {
    if (flash.life <= 0) return;
    flash.life -= delta / flash.max;
    const t = 1 - Math.max(0, flash.life);
    // Los tres dibujos del estallido: apretado, abierto y tinta suelta.
    const { frames, sprite } = flash;
    if (frames.length > 1) sprite.material.picture = frames[t < 0.2 ? 0 : t < 0.62 ? 1 : 2]!;
    const pop = Math.min(1, 0.55 + t * 4) * (1 + (flash.grow - 1) * t);
    flash.sprite.scale.set(flash.size * pop * flash.dir, flash.size * pop * aspect * flash.aspect, 1);
    flash.sprite.material.opacity = Math.min(1, flash.life * 3);
    flash.sprite.visible = flash.life > 0;
  }

  /** Entra de un golpe, tiembla, vibra entre sus dos dibujos y sale estirándose. */
  private animateWord(word: Flash, delta: number): void {
    if (word.life <= 0) return;
    word.life -= delta / word.max;
    const t = (1 - Math.max(0, word.life)) * WORD_FRAMES;
    const enter = Math.min(1, t / 6);
    const pop = enter < 1 ? 2.1 - 1.24 * enter ** 0.5 : 0.86 + 0.14 * Math.min(1, (t - 6) / 4);
    const leave = Math.max(0, (t - WORD_FRAMES + 8) / 8);
    const shake = Math.max(0, 1 - t / 16) * 0.05;
    const { sprite } = word;
    sprite.material.picture!.offset.x = Math.floor(t / 5) % 2 ? 0.5 : 0;
    sprite.position.x += (word.dir * 0.022 * Math.max(0, 1 - t / 14) + Math.sin(t * 2.7) * shake * 0.4) * delta;
    sprite.position.y += (0.004 + Math.cos(t * 3.1) * shake * 0.3) * delta;
    sprite.scale.set(word.size * pop * (1 + leave * 0.35), word.size * WORD_ASPECT * pop * (1 - leave * 0.6), 1);
    sprite.rotation.z = word.aspect + Math.sin(t * 1.9) * shake;
    sprite.material.opacity = Math.min(1, enter * 2) * (1 - leave ** 2);
    sprite.visible = word.life > 0;
  }

  private updateDrops(delta: number): void {
    this.drops.forEach((d, i) => {
      if (!d.alive) return;
      if (d.drag < 1) { const kept = d.drag ** delta; d.vx *= kept; d.vy *= kept; }
      d.vy -= GRAVITY * delta;
      d.x += d.vx * delta;
      d.y += d.vy * delta;
      d.z += d.vz * delta;
      if (d.y <= 0.01) {
        d.alive = false;
        if (d.size > 0.022) this.splat(d.x, d.z, d.size * (8 + this.rnd() * 9), d.vx);
        // Las gordas rebotan en gotitas.
        if (d.size > 0.05 && d.vy < -0.05) Object.assign(d, { alive: true, y: 0.02, vx: d.vx * 0.5 + (this.rnd() - 0.5) * 0.05, vy: 0.03 + this.rnd() * 0.04, size: 0.014 + this.rnd() * 0.007 });
        else this.place(i, HIDDEN);
        return;
      }
      // Las chicas se estiran con la prisa; las que pesan, menos.
      const stretch = 1 + Math.hypot(d.vx, d.vy) * (d.size > 0.038 ? 6 : 15);
      this.dummy.position.set(d.x, d.y - d.z * 0.25 * (1 - this.deep), d.z * 1.6 * this.deep);
      this.dummy.rotation.set(0, 0, Math.atan2(d.vy, d.vx));
      this.dummy.scale.set(d.size * stretch, d.size, 1);
      this.dummy.updateMatrix();
      this.place(i, this.dummy.matrix);
    });
  }
  /** Cada gota tiene su forma y su sitio fijos. */
  private place(drop: number, matrix: THREE.Matrix4): void {
    const mesh = this.dropMeshes[drop % DROP_SHAPES]!;
    mesh.setMatrixAt(Math.floor(drop / DROP_SHAPES), matrix);
    mesh.instanceMatrix.needsUpdate = true;
  }

  private updatePuffs(delta: number): void {
    let moved = false;
    this.puffs.forEach((p, i) => {
      if (p.life <= 0) return;
      moved = true;
      p.life -= delta / p.max;
      p.x += p.vx * delta;
      p.y += p.vy * delta;
      p.vx *= 0.94;
      this.dummy.position.set(p.x, p.y - p.z * 0.2 * (1 - this.deep), p.z * this.deep);
      this.dummy.rotation.set(0, 0, (i % 5 - 2) * 0.22 + p.life * 0.3);
      this.dummy.scale.setScalar(Math.max(0, p.size * Math.sin(Math.max(0, p.life) ** 0.6 * Math.PI) * 1.5));
      this.dummy.updateMatrix();
      this.puffMesh.setMatrixAt(i, this.dummy.matrix);
    });
    if (moved) this.puffMesh.instanceMatrix.needsUpdate = true;
  }
}
