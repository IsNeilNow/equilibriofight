import * as THREE from 'three';
import { graphics } from '../../../shared/lib/equipo';
import { seeded } from '../../../shared/lib/math';
import type { StageInfo, Weather } from '../stages';
import { stamps } from '../estampa';
import { apart, uDeep } from '../hondura';
import { paintTexture } from '../textures';

/** Uno de cada tantos pasa por delante de los luchadores; el resto, por detrás. */
const FRONT_SHARE = 0.36;
interface Particle { x: number; y: number; vx: number; vy: number; phase: number; size: number; near: number }

const bubbleTexture = (): THREE.Texture => paintTexture('burbuja', 48, 48, (ctx) => {
  ctx.beginPath();
  ctx.arc(24, 24, 17, 0, 7);
  ctx.fillStyle = 'rgba(255,255,255,.18)';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255,255,255,.85)';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(18, 17, 4, 0, 7);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
});
const flakeTexture = (): THREE.Texture => paintTexture('copo', 32, 32, (ctx) => {
  ctx.beginPath();
  ctx.arc(16, 16, 11, 0, 7);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
});
const petalTexture = (): THREE.Texture => paintTexture('petalo', 48, 48, (ctx) => {
  ctx.beginPath();
  ctx.ellipse(24, 24, 18, 9, 0.6, 0, 7);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#3a1428';
  ctx.stroke();
});
const PALETTE: Readonly<Record<Weather, readonly string[]>> = {
  lluvia: ['#a9d4ff'], petalos: ['#ff9ec0', '#ffd0df', '#8ac24a', '#ffe25a'], chispas: ['#ffe14a', '#ff3d5e'], polvo: ['#ffe9bd', '#ffd28a'], nieve: ['#ffffff', '#e6eefb', '#cfdcf2'], brasas: ['#ff3d5a', '#ffe04a', '#e0401c'], burbujas: ['#9fdcff', '#d6f4ff', '#6fb4e0'], ninguno: ['#ffffff'],
};

const specks = (map: THREE.Texture | null, count: number, opacity: number): THREE.InstancedMesh => stamps(1, { picture: map, plain: map === null, opacity }, count);
/** Lluvia, pétalos, nieve, brasas o burbujas en dos profundidades: chicos y lentos al fondo, grandes y rápidos al frente. */
export class Climate {
  readonly meshes: readonly THREE.InstancedMesh[];
  private readonly particles: readonly Particle[];
  private readonly split: number;
  private readonly dummy = new THREE.Object3D();

  constructor(private readonly weather: Weather, private readonly wind: number) {
    const rnd = seeded(12);
    const rain = weather === 'lluvia';
    const { particles: total } = graphics();
    this.split = Math.round(total * (1 - FRONT_SHARE));
    const palette = PALETTE[weather];
    this.particles = Array.from({ length: total }, (_, i) => {
      const near = i < this.split ? 0.55 + rnd() * 0.4 : 1.1 + rnd() * 0.45;
      return { x: rnd() * 20 - 10, y: rnd() * 6.4 - 0.9, vx: 0, vy: 0, phase: rnd() * 6.3, size: (0.05 + rnd() * 0.08) * near, near };
    });
    const map = rain ? null : weather === 'nieve' ? flakeTexture() : weather === 'burbujas' ? bubbleTexture() : petalTexture();
    this.meshes = [this.split, total - this.split].map((count, row) => {
      const mesh = specks(map, count, rain ? (row ? 0.42 : 0.26) : row ? 0.95 : 0.78);
      mesh.frustumCulled = false;
      mesh.renderOrder = row ? 18 : 3.6;
      for (let i = 0; i < count; i++) mesh.setColorAt(i, new THREE.Color(palette[i % palette.length]!).convertLinearToSRGB());
      return mesh;
    });
  }

  show(visible: boolean): void { this.meshes.forEach((mesh) => { mesh.visible = visible && this.weather !== 'ninguno'; }); }

  /** Viento del golpe: empuja las partículas cercanas. */
  gust(x: number, dir: number, force: number): void {
    for (const p of this.particles) {
      const near = Math.max(0, 1 - Math.abs(p.x - x) / 2.6) * Math.max(0, 1 - Math.abs(p.y - 1) / 2);
      p.vx += dir * near * force;
      p.vy += near * force * 0.6;
    }
  }

  update(time: number, delta: number, eye: number): void {
    this.particles.forEach((p, i) => {
      this.move(p, i, time, delta);
      const row = i < this.split ? 0 : 1;
      this.dummy.position.set(p.x + eye * 0.42 * (1 - p.near), p.y, 0);
      // Con la cámara girando, cada partícula se va a su distancia.
      if (uDeep.value.x > 0) this.dummy.scale.multiplyScalar(apart(this.dummy.position, p.near));
      this.dummy.updateMatrix();
      this.meshes[row]!.setMatrixAt(row ? i - this.split : i, this.dummy.matrix);
    });
    for (const mesh of this.meshes) mesh.instanceMatrix.needsUpdate = true;
  }

  private move(p: Particle, index: number, time: number, delta: number): void {
    const { dummy } = this;
    const pace = 0.6 + p.near * 0.4;
    p.vx *= 0.96 ** delta;
    p.vy *= 0.94 ** delta;
    switch (this.weather) {
      case 'lluvia':
        p.y -= (0.19 + p.size) * pace * delta;
        p.x += this.wind * 0.08 * delta;
        dummy.rotation.z = this.wind * 0.4;
        dummy.scale.set(0.014 * p.near, 0.42 * p.near, 1);
        break;
      case 'nieve':
        p.y += (p.vy - (0.012 + p.size * 0.1) * pace) * delta;
        p.x += (p.vx + this.wind * 0.012 - 0.004 + Math.sin(time * 0.018 + p.phase) * 0.009) * delta;
        dummy.rotation.z = 0;
        dummy.scale.setScalar(p.size * 0.75);
        break;
      case 'burbujas':
        p.y += (p.vy + 0.008 + p.size * 0.12) * delta;
        p.x += (p.vx + Math.sin(time * 0.03 + p.phase) * 0.006) * delta;
        dummy.rotation.z = 0;
        dummy.scale.setScalar(p.size * (index % 5 === 0 ? 2.4 : 1));
        break;
      case 'brasas':
        p.y += (p.vy + 0.018 + p.size * 0.1) * pace * delta;
        p.x += (p.vx + Math.sin(time * 0.04 + p.phase) * 0.012) * delta;
        dummy.rotation.z = p.phase + time * 0.05;
        dummy.scale.setScalar(p.size * 0.7 * (0.6 + Math.sin(time * 0.25 + p.phase) * 0.4));
        break;
      case 'chispas':
        p.y += 0.01 * delta + p.vy * delta;
        p.x += (Math.sin(time * 0.02 + p.phase) * 0.004 + p.vx) * delta;
        dummy.rotation.z = p.phase;
        dummy.scale.setScalar(p.size * 0.6 * (0.6 + Math.sin(time * 0.2 + p.phase) * 0.4));
        break;
      default: {
        const petals = this.weather === 'petalos';
        p.y += (p.vy - (petals ? 0.011 : 0.003) * pace) * delta;
        p.x += (p.vx + 0.004 + this.wind * 0.012 + Math.sin(time * 0.02 + p.phase) * 0.006) * delta;
        dummy.rotation.z = time * 0.03 + p.phase;
        const size = p.size * (petals ? 1.5 : 0.45);
        dummy.scale.set(size, size * (0.4 + Math.abs(Math.sin(time * 0.04 + p.phase)) * 0.6), 1);
      }
    }
    if (p.y < -0.95) p.y += 6.6;
    if (p.y > 5.7) p.y -= 6.6;
    if (p.x > 10) p.x -= 20;
    if (p.x < -10) p.x += 20;
  }

  dispose(): void {
    this.meshes.forEach((mesh) => {
      (mesh.material as THREE.Material).dispose();
      mesh.geometry.dispose();
      mesh.dispose();
    });
  }
}
export const climateOf = ({ weather, wind = 0 }: Pick<StageInfo, 'weather' | 'wind'>): Climate => new Climate(weather, wind);
