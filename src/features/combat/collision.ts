import type { HitBox } from '../characters/types';
import { degToRad } from '../../shared/lib/math';

/** Caja orientada en coordenadas del escenario. */
export interface OrientedBox {
  readonly x: number;
  readonly y: number;
  readonly halfW: number;
  readonly halfH: number;
  readonly angle: number;
}

export function toWorldBox(box: HitBox, x: number, y: number, facing: 1 | -1): OrientedBox {
  return { x: x + box.x * facing, y: y + box.y, halfW: box.w / 2, halfH: box.h / 2, angle: degToRad(box.rot) * facing };
}

const axesOf = (b: OrientedBox): [number, number][] => {
  const c = Math.cos(b.angle);
  const s = Math.sin(b.angle);
  return [[c, s], [-s, c]];
};

const radiusOn = (b: OrientedBox, [ax, ay]: [number, number]): number => {
  const [[ux, uy], [vx, vy]] = axesOf(b) as [[number, number], [number, number]];
  return b.halfW * Math.abs(ux * ax + uy * ay) + b.halfH * Math.abs(vx * ax + vy * ay);
};

/** Teorema de ejes separadores entre dos OBB. */
export function overlaps(a: OrientedBox, b: OrientedBox): boolean {
  return [...axesOf(a), ...axesOf(b)].every((axis) => {
    const distance = Math.abs((b.x - a.x) * axis[0] + (b.y - a.y) * axis[1]);
    return distance <= radiusOn(a, axis) + radiusOn(b, axis);
  });
}

const HURT = {
  standing: [{ x: 0.06, y: 1.42, w: 0.72, h: 0.8, rot: 0 }, { x: 0, y: 0.82, w: 0.56, h: 0.5, rot: 0 }, { x: 0, y: 0.3, w: 0.74, h: 0.6, rot: 0 }],
  crouching: [{ x: 0.12, y: 0.98, w: 0.72, h: 0.6, rot: 0 }, { x: 0, y: 0.38, w: 0.8, h: 0.74, rot: 0 }],
  airborne: [{ x: 0, y: 1.0, w: 0.8, h: 1.3, rot: 0 }],
  lying: [],
} satisfies Record<string, HitBox[]>;

export type HurtShape = keyof typeof HURT;
/** Sin una pantorrilla la caja baja se estrecha; sin las dos desaparece y el cuerpo solo se alcanza más arriba. */
export function hurtBoxes(shape: HurtShape, legs = 2): readonly HitBox[] {
  const boxes: readonly HitBox[] = HURT[shape];
  if (legs === 2 || boxes.length < 2) return boxes;
  const low = boxes[boxes.length - 1]!;
  return legs === 0 ? boxes.slice(0, -1) : [...boxes.slice(0, -1), { ...low, w: low.w * 0.55 }];
}
