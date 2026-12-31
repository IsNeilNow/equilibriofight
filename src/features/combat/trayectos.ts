import type { CharacterId } from '../characters/types';
import paths from './trayectos.json';

/** De dónde viene un golpe para quien lo recibe. */
export type StrikePath = 'recto' | 'lado' | 'arriba' | 'abajo' | 'barrida';
/** Lo mide scripts/arte/luchadores/trayectos.py: hacia dónde va el puño, el pie o la cabeza justo antes de pegar. */
const PATHS = paths as unknown as Readonly<Record<CharacterId, Readonly<Record<string, StrikePath>>>>;

/** En una ráfaga ningún golpe entra igual que el anterior. */
export function strikePath(id: CharacterId, moveId: string, hit = 0): StrikePath {
  const own = PATHS[id][moveId] ?? 'recto';
  if (hit % 2 === 0) return own;
  return own === 'lado' ? 'recto' : 'lado';
}
