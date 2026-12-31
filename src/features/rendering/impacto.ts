import type * as THREE from 'three';
import type { View } from './campo';
import { dice, gray, Strokes } from './trazos';

const PAPER = gray(1);
const INK = [0.047, 0.055, 0.078] as const;
const CUTS = 90;
const BLOTS = 60;
/** Lados de cada gota: de cerca se ve redonda. */
const SIDES = 9;
/** Un poco más grande que la pantalla, para que la sacudida no enseñe la orilla. */
const OVER = 1.25;

/** Fondo del cuadro de impacto: papel blanco, cuñas negras y salpicadura de tinta. Cada golpe tiene el suyo. */
export class ImpactPlate {
  private readonly strokes = new Strokes(1 + CUTS + BLOTS * SIDES, 9);
  private seed = 8;
  private drawn = '';

  get mesh(): THREE.Object3D { return this.strokes.mesh; }

  show(view: View): void {
    const { strokes } = this;
    const { mesh } = strokes;
    mesh.position.set(view.x, view.y, 0);
    mesh.scale.setScalar(view.height / 2);
    // Se dibuja una vez por golpe: son unos cuantos cuadros y la tinta no se mueve.
    const key = `${this.seed}/${view.aspect.toFixed(3)}/${view.lines}`;
    if (this.drawn === key) { mesh.visible = true; return; }
    this.drawn = key;
    const { seed } = this;
    const w = view.aspect;
    strokes.begin(2 / view.lines);
    strokes.sheet(w * OVER, OVER, PAPER);
    const at = (a: number, r: number): readonly [number, number] => [Math.cos(a) * w * 2 * r, -0.1 + Math.sin(a) * 2 * r];
    for (let i = 0; i < CUTS; i++) {
      const a = dice(i, seed) * Math.PI * 2;
      const [from, to] = [at(a, 0.3 + dice(i, seed + 1) * 0.3), at(a, 1)];
      const wide = Math.hypot(to[0], to[1]) * 2 * (0.004 + dice(i, seed + 2) ** 2 * 0.03);
      strokes.line(from[0], from[1], to[0], to[1], 0, wide, INK);
    }
    for (let i = 0; i < BLOTS; i++) {
      const [x, y] = at(dice(i, seed + 3) * Math.PI * 2, 0.16 + dice(i, seed + 4) * 0.3);
      const r = 0.003 + dice(i, seed + 5) ** 3 * 0.036;
      strokes.fan(x, y, Array.from({ length: SIDES }, (_, k) => [x + Math.cos((k / SIDES) * 6.2832) * r, y + Math.sin((k / SIDES) * 6.2832) * r] as const), INK);
    }
    strokes.end();
  }
  hide(): void {
    if (!this.strokes.mesh.visible) return;
    this.strokes.mesh.visible = false;
    this.seed += 7;
  }
  dispose(): void { this.strokes.dispose(); }
}
