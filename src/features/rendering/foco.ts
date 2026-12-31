import * as THREE from 'three';
import { stamp, type Stamp } from './estampa';
import { quad } from './sombreado';
import { paintTexture } from './textures';

const SIDE = 128;
/** Mancha de luz: llena en el centro y se apaga hacia la orilla. */
const glowTexture = (): THREE.Texture => paintTexture('foco', SIDE, SIDE, (ctx) => {
  const light = ctx.createRadialGradient(SIDE / 2, SIDE / 2, 2, SIDE / 2, SIDE / 2, SIDE / 2);
  light.addColorStop(0, 'rgba(255,255,255,0.9)');
  light.addColorStop(0.45, 'rgba(255,255,255,0.42)');
  light.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, SIDE, SIDE);
});

/** Lo único que sigue encendido mientras la sentencia tiene el lugar a oscuras: un círculo de luz en el piso, bajo los dos. */
export class Spotlight {
  readonly mesh: Stamp;
  private at = 0;

  constructor() {
    this.mesh = stamp(1, 1, { picture: glowTexture(), color: '#ffcf96', glow: true, floor: true }, 9.3);
    this.mesh.geometry.dispose();
    // Con varias filas se acuesta bien sobre el piso.
    this.mesh.geometry = quad(5.4, 0.92, 6, 10);
    this.mesh.visible = false;
  }
  get texture(): THREE.Texture { return glowTexture(); }
  /** `amount` de 0 a 1; sigue despacio a los luchadores. */
  follow(x: number, amount: number, delta: number): void {
    const { mesh } = this;
    if (!mesh.visible) this.at = x;
    mesh.visible = amount > 0.01;
    if (!mesh.visible) return;
    this.at += (x - this.at) * Math.min(1, 0.09 * delta);
    mesh.position.set(this.at, -0.1, 0);
    mesh.material.opacity = amount * 0.3;
  }
  dispose(): void { this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}
