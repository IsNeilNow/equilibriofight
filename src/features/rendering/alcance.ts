import { partCenter } from '../animation/dibujos';
import type { PartId } from '../animation/piezas';
import { strikePoint } from '../combat/anatomy';
import type { CharacterId, HitBox } from '../characters/types';
import type { Placed } from './apoyo';

/** Un luchador tal como se ve en este cuadro. */
export interface Body { readonly id: CharacterId; readonly pose: Placed; readonly x: number; readonly y: number; readonly facing: 1 | -1; readonly lost: readonly PartId[] }

const CENTER = 0.98;
/** Dónde está de verdad una pieza, ya con el giro del cuerpo. */
export function placeOf({ id, pose, x, y, facing }: Body, part: PartId): readonly [number, number] | null {
  const at = partCenter(id, pose.frame, part);
  return at && inWorld(at, pose, x, y, facing);
}
function inWorld([ax, ay]: readonly [number, number], { x: px, y: py, rot }: Placed, x: number, y: number, facing: 1 | -1): readonly [number, number] {
  const turn = (rot * Math.PI) / 180;
  const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
  return [x + facing * (px + ax * cos - (ay - CENTER) * sin), y + py + CENTER + ax * sin + (ay - CENTER) * cos];
}

/** Con qué puede llegar primero, y cuánto sobresale de su centro: rodando, lo que pega es la espalda. */
const LEADING: readonly (readonly [PartId, number])[] = [['mano-a', 0.05], ['mano-b', 0.05], ['pie-a', 0.07], ['pie-b', 0.07], ['cabeza', 0.16], ['torso', 0.3]];
/** Qué se puede golpear y qué tan ancho es, del centro a la orilla. */
const TARGETS: readonly (readonly [PartId, number, number])[] = [['cabeza', 0.17, 0.17], ['torso', 0.22, 0.34], ['muslo-a', 0.13, 0.2], ['muslo-b', 0.13, 0.2], ['pierna-a', 0.09, 0.18], ['pierna-b', 0.09, 0.18]];
/** Los de cuerpo ancho. */
const BULK: Readonly<Partial<Record<CharacterId, number>>> = { oso: 1.4, rana: 1.55, panda: 1.45, pulpo: 1.15, tigre: 1.1, gato: 0.85, ajolote: 0.88, caballo: 0.92 };
/** Cuánto se hunde el puño: si apenas roza, no se siente. */
const DEPTH = 0.07;
/** Más lejos que esto no es que le falte alcance: pegó otra cosa, un proyectil o una onda. */
const TOO_FAR = 0.95;

/** Lo que le falta (o le sobra) al golpe para quedar justo en el cuerpo: `ahead` hacia el frente de quien pega, `up` hacia arriba. */
export interface Miss { readonly ahead: number; readonly up: number }
export function missOf(striker: Body, victim: Body, hit: HitBox | null): Miss | null {
  const { id, pose, x, y, facing, lost } = striker;
  const upright = Math.abs(((pose.rot % 360) + 540) % 360 - 180) < 25;
  let tip: readonly [number, number] | null = null;
  const local = hit && upright ? strikePoint(id, pose.frame, hit, lost) : null;
  if (local) tip = inWorld(local, pose, x, y, facing);
  else {
    // De cabeza o en una escena sin caja de golpe: pega lo que más se adelanta.
    for (const [part, girth] of LEADING) {
      const at = lost.includes(part) ? null : placeOf(striker, part);
      if (!at || at[1] < 0.25 + y) continue;
      const front = at[0] + facing * girth;
      if (!tip || (front - tip[0]) * facing > 0) tip = [front, at[1]];
    }
  }
  if (!tip) return null;
  const bulk = BULK[victim.id] ?? 1;
  let best: { readonly ahead: number; readonly up: number; readonly cost: number } | null = null;
  for (const [part, wide, tall] of TARGETS) {
    const at = victim.lost.includes(part) ? null : placeOf(victim, part);
    if (!at) continue;
    const radius = part === 'torso' ? wide * bulk : wide;
    const over = tip[1] - at[1];
    const up = Math.abs(over) <= tall ? 0 : over - Math.sign(over) * tall;
    const ahead = (at[0] - tip[0]) * facing - radius + DEPTH;
    // Lo que está a su altura; y de eso, lo que tiene más cerca.
    const cost = Math.abs(up) * 3 + Math.abs(ahead);
    if (!best || cost < best.cost) best = { ahead, up, cost };
  }
  return best && Math.abs(best.ahead) < TOO_FAR ? { ahead: best.ahead, up: best.up } : null;
}

const clamp = (value: number, low: number, high: number): number => Math.min(high, Math.max(low, value));
/** Cuánto se acomoda quien pega: dentro de la pelea apenas se nota; en una escena hay más libertad. */
export const GIVE = { pelea: { back: 0.16, ahead: 0.34, up: 0 }, escena: { back: 0.5, ahead: 0.62, up: 0.3 }, /** Lo que se le viene encima quien recibe. */ jalon: { back: 0, ahead: 0.24, up: 0 } } as const;

/**
 * El paso que hace que un golpe sí toque. El motor decide si entró; el dibujo, del mismo tamaño para todos los rivales, podía
 * quedarse corto con uno flaco o atravesar a uno ancho. En el impacto quien pega se acomoda hasta tocar, aguanta ahí y vuelve.
 */
export class Lunge {
  private goal = 0;
  private lift = 0;
  private at = 0;
  private high = 0;
  private hold = 0;

  /** Entró el golpe: a esto hay que llegar. `hold` = cuadros que se queda. */
  land({ ahead, up }: Miss, { back, ahead: most, up: tall }: (typeof GIVE)[keyof typeof GIVE], hold: number): void {
    // Lo que ya se había acomodado cuenta: `ahead` se midió sin eso.
    this.goal = clamp(ahead, -back, most);
    this.lift = clamp(up, -tall, tall);
    this.hold = hold;
  }
  reset(): void { this.goal = this.lift = this.at = this.high = this.hold = 0; }

  /** `real` = cuadros de pantalla; en la pausa del impacto también corre, para llegar mientras todo está quieto. */
  step(real: number): { readonly ahead: number } {
    if (this.hold > 0) this.hold -= real;
    else { this.goal *= 0.86 ** real; this.lift *= 0.86 ** real; }
    const quick = 1 - 0.42 ** real;
    this.at += (this.goal - this.at) * quick;
    this.high += (this.lift - this.high) * quick;
    if (Math.abs(this.at) < 0.002 && this.goal === 0) this.at = 0;
    return { ahead: this.at };
  }
  /** Cuánto sube o baja quien recibe, si va por el aire. */
  get lifted(): number { return this.high; }
}
