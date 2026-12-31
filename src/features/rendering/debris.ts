import * as THREE from 'three';
import { seeded } from '../../shared/lib/math';
import { swatchOf, type Tone } from '../characters/tintes';
import type { CharacterId } from '../characters/types';
import { stamps, type Ink } from './estampa';
import { inkShape, paintTexture } from './textures';

const POOL = 36;
const HIDDEN = new THREE.Matrix4().makeScale(0, 0, 0);

interface Material {
  readonly paint: (ctx: CanvasRenderingContext2D) => void;
  readonly size: number;
  /** Caída por frame y freno del aire: una pluma flota, el sudor cae. */
  readonly gravity: number;
  readonly drag: number;
  readonly sway: number;
  readonly count: number;
}

/** Mechón arrancado: pelos sueltos que se abren en la punta, primero su tinta y encima el color. */
const tuft = (fill: string, light: string) => (ctx: CanvasRenderingContext2D): void => {
  const rnd = seeded(fill.length + light.charCodeAt(1));
  const hairs = Array.from({ length: 17 }, (_, i) => {
    const spread = i / 16 - 0.5;
    return { y: 64 + spread * 22, tipX: 88 + rnd() * 34, tipY: 64 + spread * 92 + (rnd() - 0.5) * 12, bend: 58 + spread * 30 + (rnd() - 0.5) * 18, tone: rnd() < 0.4 ? light : fill };
  });
  const draw = (width: number, color: (tone: string) => string): void => hairs.forEach(({ y, tipX, tipY, bend, tone }) => {
    ctx.beginPath();
    ctx.moveTo(10, y - width / 2);
    ctx.quadraticCurveTo(52, bend - width / 2, tipX, tipY);
    ctx.quadraticCurveTo(52, bend + width / 2, 10, y + width / 2);
    ctx.closePath();
    ctx.fillStyle = color(tone);
    ctx.fill();
  });
  draw(11, () => '#120c14');
  draw(5.5, (tone) => tone);
};
const drop = (fill: string, light: string) => (ctx: CanvasRenderingContext2D): void => {
  ctx.beginPath();
  ctx.arc(80, 64, 24, -1.9, 1.9);
  ctx.quadraticCurveTo(48, 74, 12, 64);
  ctx.quadraticCurveTo(48, 54, 72, 41);
  inkShape(ctx, fill, 5);
  ctx.beginPath();
  ctx.ellipse(86, 55, 8, 5, 0.5, 0, 7);
  ctx.fillStyle = light;
  ctx.fill();
};
const feather = (fill: string) => (ctx: CanvasRenderingContext2D): void => {
  ctx.beginPath();
  ctx.moveTo(6, 70);
  ctx.quadraticCurveTo(50, 22, 122, 50);
  ctx.lineTo(98, 60);
  ctx.lineTo(110, 72);
  ctx.quadraticCurveTo(56, 96, 6, 70);
  inkShape(ctx, fill, 5);
  ctx.beginPath();
  ctx.moveTo(2, 74);
  ctx.quadraticCurveTo(54, 62, 100, 60);
  ctx.strokeStyle = '#0d1830';
  ctx.lineWidth = 4;
  ctx.stroke();
};

/** Lo que suelta cada especie cuando le pegan. */
const MATERIALS: Readonly<Record<CharacterId, Material>> = {
  gato: { paint: tuft('#56608a', '#8d98c4'), size: 0.17, gravity: 0.0016, drag: 0.93, sway: 0.006, count: 4 },
  cuervo: { paint: feather('#2f5cb0'), size: 0.3, gravity: 0.0011, drag: 0.93, sway: 0.016, count: 4 },
  panda: { paint: tuft('#f4f4f2', '#4a506c'), size: 0.23, gravity: 0.0018, drag: 0.94, sway: 0.005, count: 5 },
  caballo: { paint: tuft('#4c3c48', '#a45a42'), size: 0.24, gravity: 0.0022, drag: 0.95, sway: 0.004, count: 4 },
  oso: { paint: tuft('#8c5a44', '#c89478'), size: 0.26, gravity: 0.002, drag: 0.94, sway: 0.004, count: 5 },
  mono: { paint: tuft('#6c4c42', '#a98472'), size: 0.21, gravity: 0.0017, drag: 0.93, sway: 0.006, count: 4 },
  tigre: { paint: tuft('#f79c20', '#3a3340'), size: 0.21, gravity: 0.0018, drag: 0.94, sway: 0.005, count: 5 },
  ajolote: { paint: drop('#7fd8e6', '#ffffff'), size: 0.15, gravity: 0.0066, drag: 0.985, sway: 0, count: 8 },
  perro: { paint: drop('#cfe9f4', '#ffffff'), size: 0.11, gravity: 0.0075, drag: 0.99, sway: 0, count: 8 },
  rana: { paint: drop('#ff9258', '#fff0dc'), size: 0.14, gravity: 0.007, drag: 0.985, sway: 0, count: 7 },
  pulpo: { paint: drop('#0c3a30', '#6fe0b0'), size: 0.17, gravity: 0.0068, drag: 0.985, sway: 0, count: 7 },
};

/** Lo mismo, del color de su variación. El sudor, la tinta y la baba no cambian. */
const REPAINT: Readonly<Partial<Record<CharacterId, (fur: string) => Material['paint']>>> = {
  gato: (fur) => tuft(fur, lighter(fur)), panda: (fur) => tuft('#f4f1ea', fur), caballo: (fur) => tuft(fur, lighter(fur)), oso: (fur) => tuft(fur, lighter(fur)), mono: (fur) => tuft(fur, lighter(fur)), tigre: (fur) => tuft(fur, '#3a3340'),
  cuervo: (fur) => feather(fur), rana: (fur) => drop(lighter(fur), '#ffffff'),
};
const lighter = (hex: string): string => `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.62 + 255 * 0.38).toString(16).padStart(2, '0')).join('')}`;

interface Bit { life: number; x: number; y: number; vx: number; vy: number; spin: number; angle: number; size: number; phase: number }

/** Plumas, pelo, crin, sudor o tinta de un luchador. Pool fijo: no crea objetos durante el combate. */
export class Debris {
  readonly mesh: THREE.InstancedMesh<THREE.BufferGeometry, Ink>;
  private readonly material: Material;
  private readonly bits: Bit[] = Array.from({ length: POOL }, () => ({ life: 0, x: 0, y: 0, vx: 0, vy: 0, spin: 0, angle: 0, size: 0, phase: 0 }));
  private readonly rnd = seeded(41);
  private readonly dummy = new THREE.Object3D();
  private cursor = 0;

  constructor(id: CharacterId, tone: Tone = 0) {
    const paint = tone === 0 ? undefined : REPAINT[id]?.(swatchOf(id, tone)[0]);
    this.material = { ...MATERIALS[id], ...(paint && { paint }) };
    const map = paintTexture(`restos-${id}-${tone}`, 128, 128, this.material.paint);
    this.mesh = stamps(1, { picture: map }, POOL);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 25;
    for (let i = 0; i < POOL; i++) this.mesh.setMatrixAt(i, HIDDEN);
  }

  /** `power` 0..1 según la fuerza del golpe. */
  emit(x: number, y: number, dir: number, power: number): void {
    const { count, size } = this.material;
    for (let i = 0; i < Math.round(count * (0.5 + power * 1.5)); i++) {
      const angle = (this.rnd() - 0.2) * 2;
      const speed = (0.035 + this.rnd() * 0.07) * (0.7 + power * 0.6);
      Object.assign(this.bits[this.cursor]!, {
        life: 1, x, y: y + (this.rnd() - 0.5) * 0.3, vx: Math.cos(angle) * speed * dir, vy: Math.sin(angle) * speed + 0.03,
        spin: (this.rnd() - 0.5) * 0.16, angle: this.rnd() * 6.28, size: size * (0.65 + this.rnd() * 0.6), phase: this.rnd() * 6.28,
      });
      this.cursor = (this.cursor + 1) % POOL;
    }
  }

  update(delta: number): void {
    const { gravity, drag, sway } = this.material;
    let moved = false;
    this.bits.forEach((bit, i) => {
      if (bit.life <= 0) return;
      moved = true;
      const landed = bit.y <= 0.03;
      bit.life -= delta / (landed ? 40 : 130);
      if (bit.life <= 0 || (landed && sway === 0)) {
        bit.life = 0;
        this.mesh.setMatrixAt(i, HIDDEN);
        return;
      }
      if (!landed) {
        bit.phase += 0.09 * delta;
        bit.vx *= drag ** delta;
        bit.vy = bit.vy * drag ** delta - gravity * delta;
        bit.x += (bit.vx + Math.sin(bit.phase) * sway) * delta;
        bit.y += bit.vy * delta;
        // Lo que pesa apunta hacia donde cae; lo ligero gira.
        bit.angle = sway === 0 ? Math.atan2(bit.vy, bit.vx) : bit.angle + bit.spin * delta;
      }
      this.dummy.position.set(bit.x, Math.max(bit.y, 0.02), 0);
      this.dummy.rotation.set(0, 0, bit.angle);
      this.dummy.scale.setScalar(bit.size * Math.min(1, bit.life * 5));
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
    });
    if (moved) this.mesh.instanceMatrix.needsUpdate = true;
  }

  wipe(): void {
    this.bits.forEach((bit, i) => { bit.life = 0; this.mesh.setMatrixAt(i, HIDDEN); });
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.mesh.dispose();
  }
}
