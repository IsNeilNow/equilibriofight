import { drawnDuration, hasDrawnClip, sampleDrawn } from '../animation/dibujos';
import { attackTime, type SpriteState } from '../animation/pose';
import { ajolote } from './roster/ajolote';
import { caballo } from './roster/caballo';
import { cuervo } from './roster/cuervo';
import { gato } from './roster/gato';
import { mono } from './roster/mono';
import { oso } from './roster/oso';
import { panda } from './roster/panda';
import { perro } from './roster/perro';
import { pulpo } from './roster/pulpo';
import { rana } from './roster/rana';
import { tigre } from './roster/tigre';
import { inTime } from './tiempos';
import type { Character, CharacterId, FrameData, Move } from './types';

/** Sus sentencias y su oculto, con cada golpe saliendo a tiempo para llegar cuando toca. */
const timed = (character: Character): Character => ({
  ...character,
  moves: character.moves.map((move) => (move.kind === 'oculto' ? { ...move, steps: inTime(character.id, character.moves, move.steps) } : move)),
  fatalities: character.fatalities.map((fatality) => ({ ...fatality, steps: inTime(character.id, character.moves, fatality.steps) })) as unknown as Character['fatalities'],
});
export const ROSTER: readonly Character[] = [gato, cuervo, panda, caballo, perro, oso, mono, tigre, ajolote, rana, pulpo].map(timed);
export const BOSS_ID: CharacterId = 'pulpo';

const BY_ID = new Map<CharacterId, Character>(ROSTER.map((c) => [c.id, c]));
const MOVES = new Map<CharacterId, Map<string, Move>>(ROSTER.map((c) => [c.id, new Map(c.moves.map((m) => [m.id, m]))]));

export function getCharacter(id: CharacterId): Character {
  const character = BY_ID.get(id);
  if (!character) throw new Error(`Personaje desconocido: ${id}`);
  return character;
}

export function findMove(id: CharacterId, moveId: string): Move | undefined {
  return MOVES.get(id)?.get(moveId);
}

export function getMove(id: CharacterId, moveId: string): Move {
  const move = findMove(id, moveId);
  if (!move) throw new Error(`Movimiento desconocido: ${id}/${moveId}`);
  return move;
}

export const totalFrames = ({ startup, active, recovery }: FrameData): number => startup + active + recovery;

/** Duración en frames de cualquier animación. */
/** El golpe que marca el compás de una animación; el contraataque pega con los tiempos de su segundo remate. */
const timing = (id: CharacterId, clipId: string): Move | undefined => findMove(id, clipId === 'contra' ? 'end2' : clipId);

export function clipDuration(id: CharacterId, clipId: string): number {
  const move = timing(id, clipId);
  return move ? totalFrames(move.frames) : drawnDuration(id, clipId);
}

/** Dibujo y colocación de cualquier animación en un frame dado. */
export function poseAt(id: CharacterId, clipId: string, frame: number): SpriteState {
  const move = timing(id, clipId);
  // Terminado el golpe (en las escenas pasa a menudo) vuelve a respirar en guardia, no se congela.
  if (move) return frame > totalFrames(move.frames) ? sampleDrawn(id, 'idle', frame / drawnDuration(id, 'idle')) : sampleDrawn(id, clipId, attackTime(frame, move.frames));
  return sampleDrawn(id, clipId, frame / drawnDuration(id, clipId));
}

/** La animación existe: un golpe suyo o cualquiera de sus dibujos. */
export const hasClip = (id: CharacterId, clipId: string): boolean => hasDrawnClip(id, clipId);
