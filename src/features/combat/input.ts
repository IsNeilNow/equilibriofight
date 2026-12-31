import type { Button, Command, Direction } from '../characters/types';

export const BIT = {
  LEFT: 1, RIGHT: 2, UP: 4, DOWN: 8,
  LP: 16, HP: 32, LK: 64, HK: 128, BL: 256, TH: 512, SP: 1024, TA: 2048,
} as const;

/** Entrada de un jugador en un frame, compacta para poder enviarla por red. */
export type InputMask = number;

export interface DirectionTap {
  dir: Direction;
  frame: number;
}

export interface InputMemory {
  held: InputMask;
  taps: DirectionTap[];
  buffered: { button: Button; frame: number } | null;
}

const MAX_TAPS = 10;
const ATTACK_BUTTONS: readonly Button[] = ['LP', 'HP', 'LK', 'HK', 'TH', 'SP', 'TA'];

export const createInputMemory = (): InputMemory => ({ held: 0, taps: [], buffered: null });

export const isHeld = (mask: InputMask, bit: number): boolean => (mask & bit) !== 0;

/** Izquierda + derecha a la vez se anulan (SOCD neutro), como en los mandos de torneo. */
export function cleanOpposites(mask: InputMask): InputMask {
  const both = BIT.LEFT | BIT.RIGHT;
  const horizontal = (mask & both) === both ? mask & ~both : mask;
  const vertical = BIT.UP | BIT.DOWN;
  return (horizontal & vertical) === vertical ? horizontal & ~BIT.DOWN : horizontal;
}

export const forwardBit = (facing: 1 | -1): number => (facing > 0 ? BIT.RIGHT : BIT.LEFT);
export const backBit = (facing: 1 | -1): number => (facing > 0 ? BIT.LEFT : BIT.RIGHT);

export function recordInput(memory: InputMemory, rawMask: InputMask, facing: 1 | -1, frame: number): void {
  const mask = cleanOpposites(rawMask);
  const pressed = mask & ~memory.held;
  memory.held = mask;
  const edges: [number, Direction][] = [[BIT.DOWN, 'D'], [BIT.UP, 'U'], [backBit(facing), 'B'], [forwardBit(facing), 'F']];
  for (const [bit, dir] of edges) if (pressed & bit) memory.taps.push({ dir, frame });
  if (memory.taps.length > MAX_TAPS) memory.taps.splice(0, memory.taps.length - MAX_TAPS);
  for (const button of ATTACK_BUTTONS) if (pressed & BIT[button]) memory.buffered = { button, frame };
}

/** ¿Las últimas direcciones más este botón completan el comando dentro de la ventana? */
export function matchesCommand(memory: InputMemory, command: Command, button: Button, frame: number, window: number): boolean {
  const last = command[command.length - 1];
  if (!last || last[0] !== button) return false;
  const directions = command.slice(0, -1).map((step) => step[0]);
  const recent = memory.taps.slice(-directions.length);
  if (directions.length === 0 || recent.length < directions.length) return false;
  if (frame - recent[0]!.frame > window) return false;
  return directions.every((dir, i) => recent[i]!.dir === dir);
}

export const commandKey = (command: Command): string => command.map((step) => step.join('+')).join(',');
