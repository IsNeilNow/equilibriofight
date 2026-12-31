import { boneFrames } from '../animation/dibujos';
import { getCharacter, poseAt } from '../characters';
import type { CharacterId, FatalityStep } from '../characters/types';
import { animationOf, createMatch, startCinematic, stepMatch } from '../combat/engine';
import type { GameEvent, MatchState, Side } from '../combat/state';
import { superScene, ultimateScene, withCinema } from '../combat/supers';
import type { Part } from './carrete';

/** Una escena de las que detienen la pelea: remate, súper, definitivo u oculto. */
export interface Scene { readonly type: 'fatality' | 'super' | 'ultimate' | 'oculto'; readonly title: string; readonly steps: readonly FatalityStep[]; readonly duration: number }
/** Cuadros que se siguen viendo después del remate. */
export const TAIL = 60;
/** Lo que dura una radiografía dentro de una escena. */
const XRAY = 30;

const moveOf = (id: CharacterId, kind: 'super' | 'definitivo' | 'oculto'): { name: string } | undefined => getCharacter(id).moves.find((move) => move.kind === kind);
/** Todas las escenas de un luchador; primero los remates. */
export function scenesOf(id: CharacterId): readonly Scene[] {
  const character = getCharacter(id);
  const hidden = character.moves.find((move) => move.kind === 'oculto');
  return [
    ...character.fatalities.map((fatality): Scene => ({ type: 'fatality', title: fatality.name, steps: fatality.steps, duration: fatality.duration })),
    { type: 'super', title: moveOf(id, 'super')?.name ?? '', ...superScene(character) },
    { type: 'ultimate', title: moveOf(id, 'definitivo')?.name ?? '', ...ultimateScene(character) },
    ...(hidden?.kind === 'oculto' ? [{ type: 'oculto' as const, title: hidden.name, ...withCinema(hidden) }] : []),
  ];
}

/** Una partida puesta en el instante en que la escena empieza. */
export function staged(players: readonly [CharacterId, CharacterId], by: Side, scene: Scene): { state: MatchState; events: GameEvent[] } {
  const state = createMatch({ players, mode: 'versus' });
  const attacker = state.fighters[by];
  const victim = state.fighters[by === 0 ? 1 : 0];
  const events: GameEvent[] = [];
  if (scene.type === 'fatality') victim.hp = 1;
  attacker.hp = attacker.maxHp * 0.6;
  state.fighters[0].x = -0.8;
  state.fighters[1].x = 0.8;
  startCinematic(state, attacker, { type: scene.type, title: scene.title, steps: scene.steps, duration: scene.duration, damage: 0 }, events);
  return { state, events };
}

/** Corre la escena sin dibujar nada y apunta qué va a enseñar cada quien: dibujos, lo que tapan sus miembros y esqueletos. */
export function score(players: readonly [CharacterId, CharacterId], by: Side, scene: Scene): readonly [Part, Part] {
  const { state } = staged(players, by, scene);
  const parts = players.map(() => ({ drawings: new Set<number>(), unders: new Set<number>(), bones: new Set<number>() })) as [Notes, Notes];
  const skeletons = players.map((id) => new Set(boneFrames(id)));
  for (let t = 0; t < scene.duration + TAIL; t++) {
    stepMatch(state, [0, 0]);
    const { phase } = state;
    const seen = phase.kind === 'cinematic' ? [...phase.steps].reverse().find((step) => step.at <= phase.t) : undefined;
    state.fighters.forEach((fighter, side) => {
      if (fighter.hidden) return;
      const { clip, frame } = animationOf(fighter);
      const drawing = poseAt(fighter.id, clip, frame).frame;
      const { drawings, unders, bones } = parts[side as Side];
      drawings.add(drawing);
      if (fighter.lost.length > 0 || cutBy(scene, phase.kind === 'cinematic' ? phase.t : Infinity, side !== by)) unders.add(drawing);
      if (side !== by && phase.kind === 'cinematic' && seen?.xray && phase.t - seen.at < XRAY && skeletons[side]!.has(drawing)) bones.add(drawing);
    });
  }
  return parts;
}
interface Notes { readonly drawings: Set<number>; readonly unders: Set<number>; readonly bones: Set<number> }
/** ¿A la víctima ya le falta algo en ese momento? */
const cutBy = ({ steps }: Scene, t: number, victim: boolean): boolean => victim && steps.some((step) => step.at <= t && step.sever !== undefined);
