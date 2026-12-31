import * as THREE from 'three';
import type { Mist } from './bruma';
import { Caustics } from './causticas';
import { Shade, type Ground } from './sombras';

/** La luz que comparten el lugar y quienes están en él: siluetas para las sombras y cáusticas del agua. */
export class SceneLight {
  readonly shade: Shade;
  private readonly caustics: Caustics;
  /** Fuerza de las cáusticas sobre los cuerpos; 0 = aquí no hay agua que las haga. */
  readonly uShimmer = { value: 0 };
  /** El lugar tiene agua: hay que calcular cómo se mueve la luz. */
  wet = false;
  /** Las sombras del piso del lugar que se está viendo. */
  ground: Ground | null = null;
  /** Y su bruma. */
  mist: Mist | null = null;

  constructor(private readonly renderer: THREE.WebGLRenderer) {
    this.shade = new Shade(renderer);
    this.caustics = new Caustics(renderer);
  }
  get uCaustic(): { value: THREE.Texture } { return this.caustics.uniform; }
  /** Lo que necesita saber el sombreado de un cuerpo. */
  get uniforms(): Record<string, THREE.IUniform> { return { ...this.shade.uniforms, uCaustic: this.uCaustic, uShimmer: this.uShimmer }; }

  /** Antes de cada cuadro. */
  prepare(scene: THREE.Scene, x: number, seconds: number): void {
    this.shade.render(scene, x);
    this.ground?.paint(this.renderer);
    this.mist?.paint(this.renderer);
    if (this.wet) this.caustics.render(seconds);
  }
  dispose(): void {
    this.shade.dispose();
    this.caustics.dispose();
  }
}
