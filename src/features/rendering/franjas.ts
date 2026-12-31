import type * as THREE from 'three';
import { BANDS, bandsOf } from '../animation/dibujos';
import type { CharacterId } from '../characters/types';

/** Un nudo entre franja y franja, contando las dos orillas. */
export const KNOTS = BANDS + 1;
/** Hasta dónde se asoma lo que se pinta alrededor de la figura, en unidades del escenario. */
export interface Reach { readonly side: number; readonly up: number; readonly down: number }
export interface Room { readonly w: number; readonly h: number; /** Orilla extra del cuadro, en partes de su tamaño. */ readonly padX: number; readonly padY: number }

/**
 * Ciñe el cuadro de un luchador a su figura. Un dibujo es un rectángulo casi vacío: con esto la tarjeta se salta un tercio
 * de los puntos, que de todos modos no iban a pintar nada. Cada nudo lleva su borde izquierdo y derecho, de arriba abajo.
 */
export function hug(out: readonly THREE.Vector2[], id: CharacterId, frame: number, { w, h, padX, padY }: Room, { side, up, down }: Reach): void {
  const bands = bandsOf(id, frame);
  const tall = 1 + 2 * padY;
  let [beforeL, beforeR] = [Infinity, -Infinity];
  for (let k = 0; k < KNOTS; k++) {
    let [left, right] = [Infinity, -Infinity];
    if (k < BANDS) {
      // Lo que sube desde más abajo y lo que cuelga desde más arriba también cuenta.
      const top = -padY + (tall * k) / BANDS - down / h;
      const bottom = -padY + (tall * (k + 1)) / BANDS + up / h;
      const [from, to] = [Math.max(0, Math.floor(top * BANDS + 1e-6)), Math.min(BANDS - 1, Math.ceil(bottom * BANDS - 1e-6) - 1)];
      for (let band = from; band <= to; band++) {
        const [l, r] = [bands[band * 2]!, bands[band * 2 + 1]!];
        if (r > l) { left = Math.min(left, l / 255); right = Math.max(right, r / 255); }
      }
    }
    // El nudo abarca las dos franjas que toca: así ninguna queda cortada.
    const [l, r] = [Math.min(left, beforeL) - side / w, Math.max(right, beforeR) + side / w];
    [beforeL, beforeR] = [left, right];
    if (l < r) out[k]!.set(Math.max(-padX, l), Math.min(1 + padX, r)); else out[k]!.set(0.5, 0.5);
  }
}
/** El cuadro entero, con todo y orilla. */
export function spread(out: readonly THREE.Vector2[], padX: number): void { for (const knot of out) knot.set(-padX, 1 + padX); }
