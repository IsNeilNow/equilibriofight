import { partCenter } from '../animation/dibujos';
import type { PartId } from '../animation/piezas';
import type { CharacterId } from '../characters/types';

/** Dónde está dibujado el cuerpo: lo que da `poseAt`. */
export interface Placed { readonly frame: number; readonly x: number; readonly y: number; readonly rot: number }
/** Una mano o un pie que acaba de llegar al piso. */
export interface Landing { readonly x: number; readonly hand: boolean }

const LIMBS: readonly PartId[] = ['pie-a', 'pie-b', 'mano-a', 'mano-b'];
/** Altura del eje de giro del dibujo. */
const CENTER = 0.98;
/** A qué altura queda el centro de un pie o de una mano cuando ya carga peso, y desde dónde se considera que venía por el aire. */
const TOUCH = { foot: 0.15, hand: 0.13 };
const AIR = 0.3;
/** Lo más que se corrige: más allá, quien avanza es el luchador y no un pie que resbala. */
const REACH = 0.16;
/** Cuánto de la corrección sobrevive cada cuadro cuando ya nadie apoya. */
const LET_GO = 0.8;

/**
 * El pie o la mano que carga el peso no patina. El motor mueve al luchador parejo y el dibujo cambia por saltitos: entre uno
 * y otro la punta apoyada se corría. Aquí se recuerda dónde pisó y se acomoda el cuerpo unos centímetros para que siga ahí.
 */
export class Footing {
  private limb: PartId | null = null;
  private spot = 0;
  private shift = 0;
  private readonly aloft = new Map<PartId, boolean>();

  constructor(private readonly id: CharacterId) {}

  reset(): void { this.limb = null; this.shift = 0; this.aloft.clear(); }

  /** Cuánto correr el cuerpo a los lados en este cuadro, y qué acaba de pisar. `x` e `y`, dónde lo tiene el motor. */
  step({ frame, x: px, y: py, rot }: Placed, x: number, y: number, facing: 1 | -1, delta: number): { readonly shift: number; readonly landings: readonly Landing[] } {
    const turn = (rot * Math.PI) / 180;
    const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
    const landings: Landing[] = [];
    let kept: number | null = null;
    let best: { readonly limb: PartId; readonly at: number; readonly height: number } | null = null;
    for (const limb of LIMBS) {
      const at = partCenter(this.id, frame, limb);
      if (!at) continue;
      const hand = limb.startsWith('mano');
      const height = y + py + CENTER + at[0] * sin + (at[1] - CENTER) * cos;
      const wide = x + facing * (px + at[0] * cos - (at[1] - CENTER) * sin);
      const down = height < (hand ? TOUCH.hand : TOUCH.foot);
      if (height > AIR) this.aloft.set(limb, true);
      if (!down) continue;
      if (this.aloft.get(limb)) { this.aloft.set(limb, false); landings.push({ x: wide, hand }); }
      if (limb === this.limb) kept = wide;
      // Manda lo que esté más pegado al piso; las manos, solo si de verdad cargan el cuerpo.
      if ((!hand || Math.abs(((rot % 360) + 540) % 360 - 180) > 40) && (!best || height < best.height - 0.02)) best = { limb, at: wide, height };
    }
    if (kept !== null) {
      const wanted = this.spot - kept;
      this.shift = Math.max(-REACH, Math.min(REACH, wanted));
      // Si ya no alcanza, se deja llevar: el punto de apoyo se arrastra con el cuerpo.
      this.spot = kept + this.shift;
    } else {
      this.shift *= LET_GO ** Math.max(delta, 0.2);
      this.limb = null;
      if (best) { this.limb = best.limb; this.spot = best.at + this.shift; }
    }
    if (Math.abs(this.shift) < 0.002) this.shift = 0;
    return { shift: this.shift, landings };
  }
}
