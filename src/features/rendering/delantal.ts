import type * as THREE from 'three';
import { apronUrl } from '../../shared/lib/assets';
import { clipDuration } from '../characters';
import type { CharacterId } from '../characters/types';
import { stamp, type Stamp } from './estampa';
import { picture } from './textures';

/** Momento de su entrada (0..1) en que Neil abre los brazos y ya no lo lleva puesto. */
const DROP = 0.82;
const SIZE = { width: 0.362, height: 0.612 } as const;
/** Dónde colgaba, respecto a sus pies. */
const HUNG = { x: 0.27, y: 0.46 } as const;
const LIFE = 78;

/** El delantal bordado con el que Neil hace su ceremonia: al terminarla se lo quita y sale volando. */
export class Apron {
  readonly mesh: Stamp;
  private readonly map: THREE.Texture | null;
  private seen = 1;
  private age = LIFE;
  private dir = 1;

  constructor(order: number) {
    const url = apronUrl();
    this.map = url ? picture(url) : null;
    this.mesh = stamp(SIZE.width, SIZE.height, { picture: this.map }, order);
    this.mesh.visible = false;
  }

  /** Mira qué está haciendo Neil y suelta el delantal en su momento. */
  watch(id: CharacterId, clip: string, frame: number, root: THREE.Object3D): void {
    const progress = id === 'rana' && clip === 'intro' ? frame / clipDuration(id, clip) : 1;
    if (this.seen < DROP && progress >= DROP && clip === 'intro') {
      this.age = 0;
      this.dir = Math.sign(root.scale.x) || 1;
      this.mesh.position.set(root.position.x + HUNG.x * this.dir, root.position.y + HUNG.y, 0);
    }
    this.seen = progress;
  }

  wipe(): void { this.age = LIFE; this.seen = 1; this.mesh.visible = false; }

  update(delta: number): void {
    const { mesh } = this;
    mesh.visible = this.age < LIFE && Boolean(this.map?.image);
    if (!mesh.visible) return;
    this.age += delta;
    // Sube de golpe, se frena en el aire y planea hacia atrás dando la vuelta.
    const rush = Math.exp(-this.age * 0.06);
    mesh.position.x -= this.dir * (0.05 * rush + 0.012) * delta;
    mesh.position.y += (0.085 * rush - 0.006) * delta;
    mesh.rotation.z += this.dir * (0.05 * rush + 0.012) * delta;
    mesh.scale.x = Math.cos(this.age * 0.11) * 0.7 + (Math.cos(this.age * 0.11) < 0 ? -0.3 : 0.3);
    mesh.material.opacity = Math.min(1, (LIFE - this.age) / 18);
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
