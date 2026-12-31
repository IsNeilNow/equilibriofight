import { clamp } from '../../shared/lib/math';
import { partCenter } from '../animation/dibujos';
import { getCharacter, getMove, hasClip, poseAt, totalFrames } from '../characters';
import type { Button, CharacterId, Direction, Move, Shortcut } from '../characters/types';
import { cutPoint, expandCut, isMissing, limbDamage, limbOf, missingArm, missingLeg, mobility, soreness, strikePoint, strikesWithMissing, weakness, zoneAt, zoneState, type ZoneId } from './anatomy';
import { cinematicSpeed, sampleCinematic, type CinematicFrame } from './cinematic';
import { superScene, ultimateScene, withCinema } from './supers';
import { hurtBoxes, overlaps, toWorldBox, type HurtShape, type OrientedBox } from './collision';
import * as C from './constants';
import { CENTER, headFirst, heldAt, holdOf, soreSpot, type HeldView } from './llaves';
import { asUpright, LEAPS, leapOf, tossOf } from './saltos';
import { strikePath, type StrikePath } from './trayectos';
import { bloodAmount, damageRatio, forceOf, getDamageTier, scaledDamage, type HitForce } from './damage';
import { DISCIPLINES, isHold } from './disciplines';
import { backBit, BIT, commandKey, createInputMemory, forwardBit, isHeld, matchesCommand, recordInput, type InputMask } from './input';
import { DEFAULT_RULES } from './state';
import type { FighterAction, FighterState, GameEvent, HitRegion, MatchMode, MatchRules, MatchState, Projectile, Side } from './state';

/* ───────────── Creación y copia ───────────── */

function createFighter(id: CharacterId, side: Side, rules: MatchRules): FighterState {
  const { stats } = getCharacter(id);
  const maxHp = Math.round(stats.health * rules.vitality[side]);
  const hp = Math.round(maxHp * rules.start[side]);
  return {
    id, side, x: side === 0 ? -C.START_DISTANCE : C.START_DISTANCE, y: 0, vx: 0, vy: 0, facing: side === 0 ? 1 : -1,
    hp, maxHp, recoverable: hp, guard: C.GUARD_MAX, meter: rules.meter[side], max: 0, wins: 0, zones: {}, lost: [],
    action: { kind: 'intro', t: 0 }, comboTaken: 0, comboDamage: 0, sinceHurt: 999, sinceBlock: 999,
    chain: [], recentMoves: [], input: createInputMemory(), hidden: false,
  };
}

export interface MatchOptions {
  readonly players: readonly [CharacterId, CharacterId];
  readonly mode: MatchMode;
  readonly seed?: number;
  /** Segundos por round; 0 = sin límite. */
  readonly roundSeconds?: number;
  readonly rules?: MatchRules;
}

export function createMatch({ players, mode, seed = 1, roundSeconds = 99, rules = DEFAULT_RULES }: MatchOptions): MatchState {
  const training = mode === 'practica';
  const fighters: [FighterState, FighterState] = [createFighter(players[0], 0, rules), createFighter(players[1], 1, rules)];
  if (training) for (const f of fighters) f.action = { kind: 'idle', t: 0 };
  return {
    rules, frame: 0, mode, seed, round: 1, timer: roundSeconds * C.FPS, roundFrames: roundSeconds * C.FPS, infiniteHealth: true, timerEnabled: !training && roundSeconds > 0, hitstop: 0,
    phase: training ? { kind: 'fight', t: 0 } : { kind: 'intro', t: 0 },
    fighters, projectiles: [], nextProjectileId: 1,
  };
}

/** Copia completa del estado: base para guardar y restaurar frames en rollback. */
export const cloneMatch = (state: MatchState): MatchState => structuredClone(state);

/* ───────────── Consultas ───────────── */

export const isGrounded = (f: FighterState): boolean => f.y <= 0;
const isFree = ({ id, action }: FighterState): boolean =>
  action.kind === 'idle' || action.kind === 'walk' || action.kind === 'crouch' || action.kind === 'block' || (action.kind === 'land' && action.t >= LEAPS[id].stuck);

export function hurtShape(f: FighterState): HurtShape {
  switch (f.action.kind) {
    case 'down': case 'getup': case 'held': case 'victory': case 'defeat': case 'cinematic': return 'lying';
    case 'jump': return f.y > 0 ? 'airborne' : 'standing';
    case 'launched': return 'airborne';
    case 'crouch': return 'crouching';
    case 'block': case 'blockstun': return f.action.low ? 'crouching' : 'standing';
    case 'attack': return DISCIPLINES[f.id].low?.includes(f.action.moveId) || f.action.moveId.startsWith('dl') || f.action.moveId === 'dhk' ? 'crouching' : f.action.air ? 'airborne' : 'standing';
    default: return 'standing';
  }
}

export const fighterHurtBoxes = (f: FighterState): OrientedBox[] => hurtBoxes(hurtShape(f), 2 - Number(isMissing(f, 'pierna-a')) - Number(isMissing(f, 'pierna-b'))).map((b) => toWorldBox(b, f.x, f.y, f.facing));

export function activeHitBox(f: FighterState): OrientedBox | null {
  if (f.action.kind !== 'attack') return null;
  const move = getMove(f.id, f.action.moveId);
  if (move.kind === 'especial' && (move.effect.kind === 'proyectil' || (move.effect.kind === 'parry' && !move.effect.strikes))) return null;
  const { startup, active } = move.frames;
  if (f.action.t < startup || f.action.t >= startup + active) return null;
  const extra = DISCIPLINES[f.id].reach?.(move) ?? 0;
  const hit = extra ? { ...move.hit, x: move.hit.x + extra / 2, w: move.hit.w + extra } : move.hit;
  return toWorldBox(lacksLimb(f, move) ? { ...hit, x: hit.x - 0.24, w: Math.max(0.3, hit.w - 0.3) } : hit, f.x, f.y, f.facing);
}

/** El golpe usa un miembro que ya no está. */
const lacksLimb = (f: FighterState, move: Move): boolean => f.lost.length > 0 && strikesWithMissing(f, f.id, poseAt(f.id, move.id, move.frames.startup).frame);

/** Zona del cuerpo que recibe un impacto en coordenadas del escenario. */
export function struckZone(f: FighterState, x: number, y: number): ZoneId {
  const { clip, frame } = animationOf(f);
  const pose = poseAt(f.id, clip, frame);
  return zoneAt(f.id, pose.frame, f.lost, (x - f.x) * f.facing - pose.x, y - f.y - pose.y);
}

/* ───────────── Selección de movimiento ───────────── */

/** Abajo y adelante, o abajo y atrás, a la vez: los dos atajos en diagonal. */
const heldDiagonal = (f: FighterState): Shortcut | null => {
  const { held } = f.input;
  if (!isHeld(held, BIT.DOWN)) return null;
  return isHeld(held, forwardBit(f.facing)) ? 'DF' : isHeld(held, backBit(f.facing)) ? 'DB' : null;
};
const heldDirection = (f: FighterState): Direction | 'N' => {
  const { held } = f.input;
  if (isHeld(held, BIT.DOWN)) return 'D';
  if (isHeld(held, forwardBit(f.facing))) return 'F';
  if (isHeld(held, backBit(f.facing))) return 'B';
  return 'N';
};

interface Selection {
  readonly moveId: string;
  readonly inputKey: string;
}

/** Súper y oculto se revisan antes que los especiales porque su gesto contiene al del especial. */
function selectSuper(f: FighterState, button: Button, frame: number): Move | null {
  for (const move of getCharacter(f.id).moves) {
    if (move.kind !== 'super' && move.kind !== 'oculto') continue;
    if (!matchesCommand(f.input, move.command, button, frame, C.LONG_MOTION_WINDOW)) continue;
    if (move.kind === 'super' && f.meter >= C.SUPER_COST) return move;
    if (move.kind === 'oculto' && canUseHidden(f)) return move;
  }
  return null;
}
export const canUseHidden = (f: FighterState): boolean => f.max > 0 && f.meter >= C.HIDDEN_COST && f.hp <= f.maxHp * C.HIDDEN_HEALTH;

function selectSpecial(f: FighterState, button: Button, frame: number): string | null {
  const { moves } = getCharacter(f.id);
  const held = heldDiagonal(f) ?? heldDirection(f);
  for (const move of moves) {
    if (move.kind !== 'especial') continue;
    if (button === 'SP' && move.shortcut === held) return move.id;
    if (matchesCommand(f.input, move.command, button, frame, C.MOTION_WINDOW)) return move.id;
  }
  return null;
}

const wantsUltimate = (f: FighterState, button: Button): boolean =>
  (button === 'HP' || button === 'HK') && isHeld(f.input.held, BIT.HP) && isHeld(f.input.held, BIT.HK) && f.meter >= C.ULTIMATE_COST;

function inputKeys(f: FighterState, button: Button): string[] {
  const held = heldDirection(f);
  return held === 'N' ? [button] : [`${held}+${button}`, button];
}

function selectNormal(f: FighterState, button: Button): Selection | null {
  const { moves } = getCharacter(f.id);
  for (const key of inputKeys(f, button)) {
    const move = moves.find((m) => (m.kind === 'normal' || m.kind === 'agarre') && commandKey(m.command) === key);
    // Con un solo brazo no se puede agarrar.
    if (move && !(move.kind === 'agarre' && missingArm(f))) return { moveId: move.id, inputKey: key };
  }
  return null;
}

function selectChain(f: FighterState, button: Button): Selection | null {
  for (const key of inputKeys(f, button)) {
    const attempt = [...f.chain, key];
    for (const combo of getCharacter(f.id).combos) {
      const matches = attempt.length <= combo.inputs.length && attempt.every((k, i) => commandKey(combo.inputs[i]!) === k);
      if (matches && attempt.length > 1) return { moveId: combo.moveIds[attempt.length - 1]!, inputKey: key };
    }
  }
  return null;
}

/* ───────────── Motor ───────────── */

export function stepMatch(state: MatchState, inputs: readonly [InputMask, InputMask]): GameEvent[] {
  const events: GameEvent[] = [];
  state.frame++;
  state.fighters.forEach((f, i) => recordInput(f.input, inputs[i as Side], f.facing, state.frame));
  if (state.hitstop > 0) {
    state.hitstop--;
    return events;
  }
  if (state.phase.kind === 'cinematic' && state.phase.t >= 0) {
    // Cámara lenta: el tiempo de la escena avanza a pedazos, pero los cuerpos se siguen moviendo.
    state.phase.pace += cinematicSpeed(state.phase.steps, state.phase.t);
    if (state.phase.pace < 1) {
      applyCinematic(state, state.phase.pace);
      return events;
    }
    state.phase.pace -= 1;
  }
  state.phase.t++;
  switch (state.phase.kind) {
    case 'intro': stepIntro(state, events); break;
    case 'fight': stepFight(state, events); break;
    case 'roundEnd': stepRoundEnd(state, events); break;
    case 'finish': stepFinish(state, events); break;
    case 'cinematic': stepCinematic(state, events); break;
    case 'matchEnd': simulate(state, events, false); letGo(state, events); break;
  }
  return events;
}

const opponentOf = (state: MatchState, f: FighterState): FighterState => state.fighters[f.side === 0 ? 1 : 0];

function stepIntro(state: MatchState, events: GameEvent[]): void {
  if (state.phase.t === 1) events.push({ type: 'round', round: state.round, final: state.rules.rounds > 1 && state.fighters.every((f) => f.wins === state.rules.rounds - 1) });
  for (const f of state.fighters) f.action.t++;
  if (state.phase.t < C.INTRO_FRAMES) return;
  for (const f of state.fighters) f.action = { kind: 'idle', t: 0 };
  state.phase = { kind: 'fight', t: 0 };
  events.push({ type: 'fight' });
}

function stepFight(state: MatchState, events: GameEvent[]): void {
  if (state.timerEnabled) state.timer--;
  simulate(state, events, true);
  // El mundo se detiene un instante para anunciar el súper.
  for (const event of events) {
    if (event.type === 'super') state.hitstop = Math.max(state.hitstop, C.SUPER_FREEZE);
    if (event.type === 'special' && event.moveId === 'ult') state.hitstop = Math.max(state.hitstop, C.ULTIMATE_FREEZE);
  }
  if (state.rules.wind !== 0) blow(state);
  if (state.phase.kind !== 'fight') return;
  if (state.mode === 'practica') {
    state.fighters.forEach((f) => refillForTraining(f, state.infiniteHealth));
    return;
  }
  const [a, b] = state.fighters;
  const timeUp = state.timerEnabled && state.timer <= 0;
  if (a.hp > 0 && b.hp > 0 && !timeUp) return;
  const ratioA = a.hp / a.maxHp;
  const ratioB = b.hp / b.maxHp;
  const ahead: Side | null = ratioA === ratioB ? null : ratioA > ratioB ? 0 : 1;
  const winner = timeUp && a.hp > 0 && b.hp > 0 && state.rules.timeWinner !== null ? state.rules.timeWinner : ahead;
  endRound(state, winner, timeUp, events);
}

/** Ráfagas que van y vienen: empujan a quien está de pie y más a quien salta. */
function blow(state: MatchState): void {
  const gust = Math.max(0, Math.sin(state.frame * 0.011)) * state.rules.wind;
  for (const f of state.fighters) if (f.action.kind !== 'down' && f.action.kind !== 'cinematic' && f.action.kind !== 'held') f.x = Math.max(-C.STAGE_HALF_WIDTH, Math.min(C.STAGE_HALF_WIDTH, f.x + gust * (isGrounded(f) ? 1 : 1.8)));
}

const TRAINING_REFILL_DELAY = 90;

function refillForTraining(f: FighterState, infinite: boolean): void {
  f.meter = C.METER_MAX;
  const rested = f.sinceHurt > TRAINING_REFILL_DELAY && f.comboTaken === 0;
  if (rested && (infinite || f.hp <= 0)) {
    f.hp = f.recoverable = f.maxHp;
    f.zones = {};
    f.lost = [];
  }
}

function endRound(state: MatchState, winner: Side | null, timeUp: boolean, events: GameEvent[]): void {
  state.projectiles = [];
  if (winner !== null) state.fighters[winner].wins++;
  const loser: Side = winner === 0 ? 1 : 0;
  const matchPoint = winner !== null && state.fighters[winner].wins >= state.rules.rounds;
  if (matchPoint && !timeUp && !state.rules.merciful && state.rules.fatalities) {
    const victim = state.fighters[loser];
    victim.hp = 0;
    state.phase = { kind: 'finish', t: 0, winner };
    events.push({ type: 'finishHim' });
    if (isGrounded(victim) && victim.action.kind !== 'down') victim.action = { kind: 'dizzy', t: 0, duration: C.FINISH_FRAMES * 2 };
    return;
  }
  events.push({ type: 'ko', loser, double: winner === null, timeUp });
  state.phase = { kind: 'roundEnd', t: 0, winner };
  if (!timeUp) state.fighters.filter((f) => f.hp <= 0).forEach((f) => knockOut(f));
}

function knockOut(f: FighterState): void {
  f.hp = 0;
  f.recoverable = 0;
  if (f.action.kind === 'launched' || f.action.kind === 'down') return;
  launch(f, -f.facing * 0.07, 0.13);
}

function stepRoundEnd(state: MatchState, events: GameEvent[]): void {
  simulate(state, events, false);
  if (state.phase.kind !== 'roundEnd') return;
  const { winner, t } = state.phase;
  if (t === C.VERDICT_FRAME) {
    for (const f of state.fighters) {
      if (!isGrounded(f)) continue;
      // Si se acabó el tiempo, quien perdió sigue de pie y lo acepta a su manera.
      if (f.side === winner) f.action = { kind: 'victory', t: 0 };
      else if (f.hp > 0 && isFree(f)) f.action = { kind: 'defeat', t: 0 };
    }
  }
  if (t < C.ROUND_END_FRAMES) return;
  if (winner !== null && state.fighters[winner].wins >= state.rules.rounds) {
    finishMatch(state, winner, false, events);
    return;
  }
  startRound(state);
}

function startRound(state: MatchState): void {
  state.round++;
  state.timer = state.roundFrames;
  state.projectiles = [];
  state.phase = { kind: 'intro', t: 30 };
  state.fighters = state.fighters.map((old, i) => ({
    ...createFighter(old.id, i as Side, state.rules), wins: old.wins, meter: old.meter, recentMoves: old.recentMoves, action: { kind: 'idle', t: 0 },
  })) as [FighterState, FighterState];
  // El primer frame del intro anuncia el round: se fuerza reiniciando el contador.
  state.phase.t = 0;
}

function finishMatch(state: MatchState, winner: Side, fatality: boolean, events: GameEvent[]): void {
  const f = state.fighters[winner];
  const { y, hidden, lost } = opponentOf(state, f);
  state.phase = { kind: 'matchEnd', t: 0, winner, fatality, hanging: fatality && y > 0 && !hidden && !lost.includes('torso') };
  f.action = { kind: 'victory', t: 0 };
  events.push({ type: 'matchEnd', winner, fatality });
}

/** Al terminar la sentencia se va lo que tenía clavado al vencido: lo que quedó en el aire cae y se queda tendido. */
function letGo(state: MatchState, events: GameEvent[]): void {
  const { phase } = state;
  if (phase.kind !== 'matchEnd' || !phase.hanging) return;
  const f = state.fighters[phase.winner === 0 ? 1 : 0];
  if (f.y > 0) return;
  phase.hanging = false;
  f.action = { kind: 'cinematic', t: 0, clip: 'down' };
  events.push({ type: 'fall', x: f.x, by: f.side, weight: LEAPS[f.id].weight });
}

function stepFinish(state: MatchState, events: GameEvent[]): void {
  if (state.phase.kind !== 'finish') return;
  const { winner, t } = state.phase;
  const attacker = state.fighters[winner];
  const victim = opponentOf(state, attacker);
  if (victim.action.kind === 'getup' && victim.action.t > 10) victim.action = { kind: 'dizzy', t: 0, duration: C.FINISH_FRAMES * 2 };
  const fatality = findFatality(attacker, state.frame);
  if (fatality && isGrounded(attacker) && victim.action.kind === 'dizzy' && attacker.action.kind !== 'launched') {
    startCinematic(state, attacker, { type: 'fatality', title: fatality.name, steps: fatality.steps, duration: fatality.duration, damage: 0 }, events);
    return;
  }
  const hits = simulate(state, events, true);
  const struck = hits && victim.action.kind !== 'dizzy';
  if (!struck && t < C.FINISH_FRAMES) return;
  events.push({ type: 'ko', loser: victim.side, double: false, timeUp: false });
  knockOut(victim);
  state.phase = { kind: 'roundEnd', t: 0, winner };
}

function findFatality(f: FighterState, frame: number) {
  const pressed = f.input.buffered;
  if (!pressed || pressed.frame !== frame) return undefined;
  return getCharacter(f.id).fatalities.find((x) => matchesCommand(f.input, x.command, pressed.button, frame, C.FATALITY_WINDOW));
}

type CinematicSpec = Pick<Extract<MatchState['phase'], { kind: 'cinematic' }>, 'type' | 'title' | 'steps' | 'duration' | 'damage'>;

const CINEMATIC_ROOM = 2.9;

export function startCinematic(state: MatchState, attacker: FighterState, spec: CinematicSpec, events: GameEvent[]): void {
  const victim = opponentOf(state, attacker);
  const edge = C.STAGE_HALF_WIDTH - CINEMATIC_ROOM;
  attacker.facing = victim.x >= attacker.x ? 1 : -1;
  victim.facing = attacker.facing === 1 ? -1 : 1;
  const targetX = attacker.facing > 0 ? Math.min(attacker.x, edge) : Math.max(attacker.x, -edge);
  state.projectiles = [];
  state.phase = {
    kind: 'cinematic', t: -1, attacker: attacker.side, originX: attacker.x, targetX, gap: Math.abs(victim.x - attacker.x), pace: 0, dir: attacker.facing, lift: [attacker.y, victim.y], ...spec,
  };
  events.push({ type: 'cinematicStart', cinematic: spec.type, title: spec.title, attacker: attacker.side });
  applyCinematic(state);
}

function applyCinematic(state: MatchState, ahead = 0): void {
  const { phase } = state;
  if (phase.kind !== 'cinematic') return;
  const attacker = state.fighters[phase.attacker];
  const victim = opponentOf(state, attacker);
  const frame = sampleCinematic(phase.steps, Math.max(0, phase.t + ahead), phase.gap, phase.lift);
  const { dir } = phase;
  const slide = clamp(phase.t / 24, 0, 1);
  const origin = phase.originX + (phase.targetX - phase.originX) * slide;
  attacker.x = origin + frame.attackerOffset[0] * dir;
  attacker.y = frame.attackerOffset[1];
  const carried = frame.hold ? inHands(attacker, victim, frame) : null;
  victim.x = attacker.x + (carried?.reach ?? frame.victimOffset[0]) * dir;
  victim.y = carried ? attacker.y + carried.height : frame.victimOffset[1];
  // Quien aparece por la espalda pega mirando hacia el rival.
  attacker.facing = frame.behind ? (dir === 1 ? -1 : 1) : dir;
  const view = carried?.view;
  // Durante la llave no se voltea aunque pase al otro lado: el giro ya va en el dibujo.
  victim.facing = view ? (attacker.facing === 1 ? -1 : 1) : victim.x >= attacker.x ? -1 : 1;
  attacker.action = { kind: 'cinematic', t: frame.attackerClipFrame, clip: frame.attackerClip };
  victim.action = view ? { kind: 'cinematic', t: view.frame, clip: view.clip, view } : { kind: 'cinematic', t: frame.victimClipFrame, clip: frame.victimClip };
  victim.hidden = frame.victimHidden;
}

/** En una escena, la llave lleva a la víctima igual que en la pelea. */
function inHands(attacker: FighterState, victim: FighterState, { attackerClip, attackerClipFrame, victimClipFrame }: CinematicFrame): { reach: number; height: number; view: HeldView | null } {
  if (!holdOf(attacker.id, attackerClip)) return { reach: 0.85, height: 0, view: null };
  const { startup, active } = getMove(attacker.id, attackerClip).frames;
  const { x, y, rot, spin, clip, frame, cover } = heldAt(attacker.id, attackerClip, attackerClipFrame, Math.max(0, (attackerClipFrame - startup) / active), victim.id, victimClipFrame);
  return { reach: x, height: Math.max(0, y - CENTER), view: { clip, frame, rot, spin, dy: Math.min(0, y - CENTER), cover } };
}

function stepCinematic(state: MatchState, events: GameEvent[]): void {
  const { phase } = state;
  if (phase.kind !== 'cinematic') return;
  const attacker = state.fighters[phase.attacker];
  const victim = opponentOf(state, attacker);
  const bloody = phase.steps.filter((s) => s.blood).length || 1;
  for (const step of phase.steps) {
    if (step.at !== phase.t) continue;
    events.push({ type: 'cinematicStep', step, attacker: phase.attacker });
    if (step.sever && state.rules.dismember) victim.lost = [...new Set([...victim.lost, ...expandCut(step.sever)])];
    if (!step.blood || !phase.damage) continue;
    victim.hp = Math.max(0, victim.hp - Math.round(phase.damage / bloody));
    victim.recoverable = victim.hp;
  }
  applyCinematic(state);
  if (phase.t < phase.duration) return;
  if (phase.type === 'fatality') {
    finishMatch(state, phase.attacker, true, events);
    return;
  }
  state.phase = { kind: 'fight', t: 0 };
  attacker.y = 0;
  attacker.facing = phase.dir;
  attacker.action = { kind: 'idle', t: 0 };
  victim.y = Math.min(victim.y, 0.6);
  launch(victim, phase.dir * 0.08, 0.05);
}

/** Avanza un frame de física y golpes. Devuelve true si alguien fue golpeado. */
function simulate(state: MatchState, events: GameEvent[], canAct: boolean): boolean {
  for (const f of state.fighters) {
    if (canAct) decide(state, f, events);
    advance(state, f, events);
  }
  resolveBodies(state);
  const landed = canAct ? resolveHits(state, events) : false;
  stepProjectiles(state, events);
  for (const f of state.fighters) recover(state, f, events);
  return landed;
}

/* ───────────── Decisión del jugador ───────────── */

function decide(state: MatchState, f: FighterState, events: GameEvent[]): void {
  const opponent = opponentOf(state, f);
  const { held, buffered } = f.input;
  const inFinish = state.phase.kind === 'finish';
  if (inFinish && state.phase.kind === 'finish' && state.phase.winner !== f.side) return;

  if (tryBreaker(state, f, opponent, events)) return;
  if (tryMax(f, events)) return;
  if (tryRiposte(state, f, opponent, events)) return;
  const fresh = buffered && state.frame - buffered.frame <= C.INPUT_BUFFER_FRAMES ? buffered : null;
  if (fresh && tryAttack(state, f, fresh.button, events)) {
    f.input.buffered = null;
    return;
  }
  if (!isFree(f) || !isGrounded(f)) return;
  f.facing = opponent.x >= f.x ? 1 : -1;

  if (isHeld(held, BIT.UP)) return jump(f);
  const dash = missingLeg(f) ? null : doubleTap(f, state.frame);
  if (dash) {
    f.action = { kind: 'dash', t: 0, dir: dash };
    return;
  }
  const down = isHeld(held, BIT.DOWN);
  if (isHeld(held, BIT.BL)) return keep(f, { kind: 'block', t: 0, low: down });
  if (down) return keep(f, { kind: 'crouch', t: 0 });
  if (isHeld(held, forwardBit(f.facing))) return keep(f, { kind: 'walk', t: 0, dir: 1 });
  if (isHeld(held, backBit(f.facing))) return keep(f, { kind: 'walk', t: 0, dir: -1 });
  // Sin tocar nada, termina de recomponerse de la caída.
  if (f.action.kind !== 'land') keep(f, { kind: 'idle', t: 0 });
}

/** Cambia de estado solo si es distinto, para no reiniciar la animación. */
function keep(f: FighterState, next: FighterAction): void {
  const same = f.action.kind === next.kind
    && (next.kind !== 'walk' || (f.action.kind === 'walk' && f.action.dir === next.dir))
    && (next.kind !== 'block' || (f.action.kind === 'block' && f.action.low === next.low));
  if (!same) f.action = next;
}

/** Primero se agacha; el despegue llega unos cuadros después, según su peso. */
function jump(f: FighterState): void {
  const { held } = f.input;
  const dir = isHeld(held, forwardBit(f.facing)) ? 1 : isHeld(held, backBit(f.facing)) ? -1 : 0;
  f.vx = 0;
  f.action = { kind: 'jump', t: 0, dir, attacked: false };
}
function leap(f: FighterState, action: Extract<FighterAction, { kind: 'jump' }>, events: GameEvent[]): void {
  if (action.t !== LEAPS[f.id].squat) return;
  // Todavía puede cambiar de idea hacia dónde salta mientras está agachado.
  const { held } = f.input;
  action.dir = isHeld(held, forwardBit(f.facing)) ? 1 : isHeld(held, backBit(f.facing)) ? -1 : action.dir;
  action.back = action.dir < 0;
  const { push, across, weight } = leapOf(f.id, action.back);
  f.vy = push;
  f.vx = action.dir * f.facing * across;
  f.y = 0.001;
  events.push({ type: 'jump', x: f.x, by: f.side, weight });
}

function doubleTap(f: FighterState, frame: number): 1 | -1 | null {
  const [a, b] = f.input.taps.slice(-2);
  if (!a || !b || a.dir !== b.dir || b.frame - a.frame > C.DOUBLE_TAP_WINDOW || frame - b.frame > 2) return null;
  return a.dir === 'F' ? 1 : a.dir === 'B' ? -1 : null;
}

function tryBreaker(state: MatchState, f: FighterState, opponent: FighterState, events: GameEvent[]): boolean {
  const helpless = f.action.kind === 'hitstun' || f.action.kind === 'launched';
  const command = isHeld(f.input.held, BIT.BL) && isHeld(f.input.held, forwardBit(f.facing));
  if (!helpless || !command || f.meter < C.BREAKER_COST || f.hp <= 0 || f.comboTaken < 2) return false;
  f.meter -= C.BREAKER_COST;
  f.y = 0;
  f.vx = f.vy = 0;
  f.action = { kind: 'idle', t: 0 };
  endCombo(f);
  opponent.action = { kind: 'hitstun', t: 0, duration: 34, region: 'high' };
  opponent.vx = f.facing * 0.14;
  state.hitstop = 12;
  events.push({ type: 'breaker', x: f.x, y: 1.2, by: f.side });
  return true;
}

/** Bloqueo + Agarre a la vez, en el suelo y sin estar golpeado: estalla la energía. */
function tryMax(f: FighterState, events: GameEvent[]): boolean {
  const { held, buffered } = f.input;
  if (f.max > 0 || f.meter < C.MAX_COST || buffered?.button !== 'TH' || !isHeld(held, BIT.BL) || !isHeld(held, BIT.TH)) return false;
  if (!isGrounded(f) || !isFree(f)) return false;
  f.input.buffered = null;
  f.meter -= C.MAX_COST;
  f.max = C.MAX_FRAMES;
  events.push({ type: 'max', by: f.side, x: f.x, y: 1.1 });
  return true;
}

/** Contraataque: quien bloqueó justo a tiempo responde con puño fuerte mientras el otro sigue vendido. */
function tryRiposte(state: MatchState, f: FighterState, opponent: FighterState, events: GameEvent[]): boolean {
  const { action, input: { buffered } } = f;
  if (action.kind !== 'blockstun' || !action.perfect || action.t > C.COUNTER_WINDOW) return false;
  if (buffered?.button !== 'HP' || state.frame - buffered.frame > C.INPUT_BUFFER_FRAMES) return false;
  f.input.buffered = null;
  f.facing = opponent.x >= f.x ? 1 : -1;
  if (!counterattack(f)) return false;
  events.push({ type: 'riposte', by: f.side, x: f.x + f.facing * 0.4, y: 1.15 });
  return true;
}

/** Pega como su segundo remate, con su propia animación: leer, desviar y castigar. */
const COUNTER_MOVE = 'end2';
function counterattack(f: FighterState): boolean {
  if (!getCharacter(f.id).moves.some((m) => m.id === COUNTER_MOVE)) return false;
  f.chain = [];
  f.action = { kind: 'attack', t: 0, moveId: COUNTER_MOVE, hitsDone: 0, contact: false, grabbed: false, ex: false, air: false, rush: false, linked: false, armor: 0, counter: true };
  return true;
}

function tryAttack(state: MatchState, f: FighterState, button: Button, events: GameEvent[]): boolean {
  const { action } = f;
  if (action.kind === 'jump') {
    if (f.y <= 0 || action.attacked || button === 'TH' || button === 'TA' || button === 'SP') return false;
    const { t: since, back = false } = action;
    startMove(f, button === 'LP' || button === 'HP' ? 'ap' : 'ak', events, true);
    if (f.action.kind === 'attack') Object.assign(f.action, { since, back });
    return true;
  }
  if (action.kind === 'attack') return tryCancel(state, f, action, button, events);
  if (!isFree(f) && action.kind !== 'dash') return false;
  if (button === 'TA') {
    f.action = { kind: 'taunt', t: 0 };
    events.push({ type: 'taunt', by: f.side });
    return true;
  }
  if (wantsUltimate(f, button)) return startUltimate(f, events);
  const powerful = selectSuper(f, button, state.frame);
  if (powerful) return startSuper(f, powerful, events);
  const special = selectSpecial(f, button, state.frame);
  if (special) return startSpecial(f, special, events);
  const normal = selectNormal(f, button);
  if (!normal) return false;
  f.chain = [normal.inputKey];
  startMove(f, normal.moveId, events);
  return true;
}

function tryCancel(
  state: MatchState, f: FighterState, action: Extract<FighterAction, { kind: 'attack' }>, button: Button, events: GameEvent[],
): boolean {
  if (action.air || action.grabbed) return false;
  // Puño fuerte + patada fuerte rara vez caen en el mismo frame: se admite un margen corto.
  if (action.t <= 4 && wantsUltimate(f, button)) return startUltimate(f, events);
  const current = getMove(f.id, action.moveId);
  const maxCancel = f.max > 0 && action.contact && current.kind === 'especial';
  if (current.kind !== 'normal' && current.kind !== 'remate' && !maxCancel) return false;
  const { startup, active } = current.frames;
  const from = action.contact ? startup : startup + active;
  if (action.t < from || action.t > startup + active + C.CANCEL_WINDOW) return false;
  if (action.contact) {
    if (wantsUltimate(f, button)) return startUltimate(f, events);
    const powerful = selectSuper(f, button, state.frame);
    if (powerful) return startSuper(f, powerful, events);
    const special = selectSpecial(f, button, state.frame);
    if (special && special !== current.id) return startSpecial(f, special, events);
  }
  const next = selectChain(f, button) ?? freeChain(f, current, action.contact, button);
  if (!next) return false;
  f.chain.push(next.inputKey);
  startMove(f, next.moveId, events);
  return true;
}

/** Lo que cada arte marcial encadena por su cuenta: patadas, puños o un agarre después de pegar. */
function freeChain(f: FighterState, current: Move, contact: boolean, button: Button): Selection | null {
  if (!contact || f.chain.length >= C.MAX_CHAIN) return null;
  const { chains, grappler } = DISCIPLINES[f.id];
  const normal = selectNormal(f, button);
  if (!normal || normal.moveId === current.id) return null;
  const move = getMove(f.id, normal.moveId);
  return (grappler && move.kind === 'agarre') || chains?.(current, move) ? normal : null;
}

function startMove(f: FighterState, moveId: string, events: GameEvent[], air = false, ex = false): void {
  const { action } = f;
  const rush = action.kind === 'dash' && action.dir === 1;
  const linked = action.kind === 'attack' && action.contact;
  f.action = { kind: 'attack', t: 0, moveId, hitsDone: 0, contact: false, grabbed: false, ex, air, rush, linked, armor: DISCIPLINES[f.id].armor?.(getMove(f.id, moveId)) ?? 0 };
  f.recentMoves = [...f.recentMoves, moveId].slice(-5);
  const { damage } = getMove(f.id, moveId);
  events.push({ type: 'swing', heavy: damage >= 70, by: f.side });
}

function startSpecial(f: FighterState, moveId: string, events: GameEvent[]): boolean {
  const ex = isHeld(f.input.held, BIT.BL) && f.meter >= C.EX_COST;
  if (ex) f.meter -= C.EX_COST;
  f.chain = [];
  startMove(f, moveId, events, false, ex);
  events.push({ type: 'special', by: f.side, moveId, ex });
  return true;
}

function startSuper(f: FighterState, move: Move, events: GameEvent[]): boolean {
  f.meter -= move.kind === 'oculto' ? C.HIDDEN_COST : C.SUPER_COST;
  if (move.kind === 'oculto') f.max = 0;
  f.chain = [];
  startMove(f, move.id, events);
  events.push({ type: 'super', by: f.side, moveId: move.id });
  return true;
}

function startUltimate(f: FighterState, events: GameEvent[]): boolean {
  f.meter = 0;
  f.chain = [];
  startMove(f, 'ult', events);
  events.push({ type: 'special', by: f.side, moveId: 'ult', ex: true });
  return true;
}

/* ───────────── Avance de cada estado ───────────── */

const FRICTION = 0.86;

function advance(state: MatchState, f: FighterState, events: GameEvent[]): void {
  const { action } = f;
  const { stats } = getCharacter(f.id);
  action.t++;
  switch (action.kind) {
    case 'walk': f.vx = action.dir * f.facing * stats.walkSpeed * mobility(f) * (action.dir > 0 ? 1 : 0.82); break;
    case 'dash':
      f.vx = action.dir * f.facing * stats.dashSpeed * (DISCIPLINES[f.id].dash ?? 1) * (1 - action.t / C.DASH_FRAMES) * 1.25;
      if (action.t >= C.DASH_FRAMES) f.action = { kind: 'idle', t: 0 };
      break;
    case 'attack': advanceAttack(state, f, action, events); break;
    case 'jump': leap(f, action, events); break;
    case 'land':
      f.vx *= 0.6;
      if (action.t >= leapOf(f.id, action.back).land) f.action = { kind: 'idle', t: 0 };
      break;
    case 'launched': case 'held': break;
    case 'hitstun': case 'blockstun': case 'dizzy':
      f.vx *= FRICTION;
      if (action.t >= action.duration) f.action = { kind: 'idle', t: 0 };
      break;
    case 'down':
      f.vx *= 0.8;
      if (action.t >= C.DOWN_FRAMES && f.hp > 0) f.action = { kind: 'getup', t: 0 };
      else if (state.phase.kind === 'finish' && action.t >= C.DOWN_FRAMES) f.action = { kind: 'getup', t: 0 };
      break;
    case 'getup':
      f.vx = 0;
      if (action.t >= LEAPS[f.id].standUp) f.action = { kind: 'idle', t: 0 };
      break;
    case 'taunt':
      f.vx = 0;
      f.meter = Math.min(C.METER_MAX, f.meter + 0.35);
      if (action.t >= 80) f.action = { kind: 'idle', t: 0 };
      break;
    default: f.vx = 0;
  }
  moveBody(f, events);
}

function advanceAttack(state: MatchState, f: FighterState, action: Extract<FighterAction, { kind: 'attack' }>, events: GameEvent[]): void {
  const move = getMove(f.id, action.moveId);
  const { startup, active } = move.frames;
  if (!action.air) {
    const driving = action.t <= startup + active && !action.contact;
    const run = action.rush && action.t <= startup + GRAB_WINDOW && (DISCIPLINES[f.id].momentum || (DISCIPLINES[f.id].grappler && isHold(move))) ? 0.085 : 0;
    const forward = Math.max(move.drive[0] * (action.t < startup ? 0.6 : 1), comboStep(f, opponentOf(state, f), startup - action.t), run);
    f.vx = driving ? (move.drive[0] < 0 && run === 0 ? move.drive[0] : forward) * f.facing : f.vx * FRICTION;
  }
  if (move.kind === 'especial' && move.effect.kind === 'proyectil' && action.t === startup) {
    state.projectiles.push({
      id: state.nextProjectileId++, owner: f.side, kind: move.effect.projectile, moveId: move.id, ex: action.ex,
      x: f.x + f.facing * 0.9, y: 1.05, vx: move.effect.speed * f.facing * (action.ex ? 1.3 : 1), t: 0,
    });
  }
  if (move.kind === 'especial' && move.effect.kind !== 'parry' && action.t === Math.round(startup * 0.6)) {
    state.hitstop = Math.max(state.hitstop, action.ex ? C.EX_FREEZE : C.SPECIAL_FREEZE);
    events.push({ type: 'charge', by: f.side, moveId: move.id, ex: action.ex });
  }
  if (isHold(move)) advanceGrab(state, f, action, move, events);
  if (action.t < totalFrames(move.frames) - (DISCIPLINES[f.id].recovery?.(move) ?? 0)) return;
  f.chain = [];
  // Retoma el salto en el punto en que iría sin el golpe.
  f.action = action.air && f.y > 0 ? { kind: 'jump', t: (action.since ?? 0) + action.t, dir: 0, attacked: true, back: action.back ?? false } : { kind: 'idle', t: 0 };
}

const COMBO_STEP_SPEED = 0.11;

/** Dentro de un combo el atacante da un paso hacia el rival para que el siguiente golpe no quede corto. */
function comboStep(f: FighterState, opponent: FighterState, framesLeft: number): number {
  if (f.chain.length < 2 || framesLeft <= 0) return 0;
  const gap = Math.abs(opponent.x - f.x) - C.PUSH_WIDTH;
  return clamp(gap / framesLeft, 0, COMBO_STEP_SPEED);
}

/** ¿El golpe actual tiene continuación en algún combo? Entonces no derriba: deja al rival a tiro. */
function hasFollowUp(f: FighterState): boolean {
  if (f.chain.length < 2) return false;
  return getCharacter(f.id).combos.some((combo) => combo.inputs.length > f.chain.length && f.chain.every((key, i) => commandKey(combo.inputs[i]!) === key));
}

const GRAB_WINDOW = 5;

function advanceGrab(
  state: MatchState, f: FighterState, action: Extract<FighterAction, { kind: 'attack' }>, move: Move, events: GameEvent[],
): void {
  const { startup, active } = move.frames;
  if (!action.grabbed) {
    if (action.t === startup + GRAB_WINDOW) action.t = startup + active;
    return;
  }
  const victim = opponentOf(state, f);
  const isThrow = move.kind === 'agarre';
  if (victim.action.kind === 'held' && isThrow && victim.action.t > 1 && victim.action.t <= C.THROW_TECH_WINDOW && victim.input.buffered?.button === 'TH') {
    techThrow(f, victim, events);
    return;
  }
  f.vx = 0;
  const technique = holdOf(f.id, move.id);
  const slam = startup + Math.round(active * (technique?.slam ?? 1));
  carry(f, victim, move, action.t, (action.t - startup) / active);
  // Los golpes a media llave se llevan su parte; el azotón, el resto. El total es el de siempre.
  const beats = technique?.beats ?? (isThrow ? [] : [0.35, 0.7]);
  const share = beats.length === 0 ? 0 : Math.min(isThrow ? 0.16 : 0.25, 0.5 / beats.length);
  const fade = (hit: number): number => 1 - C.SCALING_PER_HIT * hit;
  const whole = beats.reduce((sum, _, i) => sum + share * fade(i), 0) + (1 - share * beats.length) * fade(beats.length);
  const base = (move.damage * (isThrow ? 1 : 0.875)) / whole;
  const where = (): [x: number, y: number] => {
    const [ahead, height] = victim.action.kind === 'held' && victim.action.view ? soreSpot(victim.id, victim.action.view) : [0, 1.1];
    return [victim.x + ahead * victim.facing, victim.y + height];
  };
  for (const beat of beats) {
    if (action.t !== startup + Math.round(active * beat)) continue;
    hurt(state, f, victim, move, base * share, events, ...where());
    // Nadie cae a la mitad: el que remata es el último.
    victim.hp = Math.max(1, victim.hp);
  }
  if (action.t < slam) return;
  const side: 1 | -1 = victim.x === f.x ? f.facing : victim.x > f.x ? 1 : -1;
  hurt(state, f, victim, move, base * (1 - share * beats.length), events, ...where());
  action.grabbed = false;
  action.contact = true;
  const exit = technique?.exit ?? [Math.abs(move.push[0]), move.push[1]] as const;
  if (exit !== 'piso') {
    victim.y = Math.max(victim.y, 0.05);
    launch(victim, exit[0] * side, exit[1]);
    return;
  }
  // Ya se estrelló: rebota ahí mismo, no sale volando, y queda tendido hacia donde le cayó la cabeza.
  if (victim.action.kind === 'held' && victim.action.view && headFirst(victim.action.view)) victim.facing = f.facing;
  victim.y = 0;
  victim.vy = 0;
  victim.vx = side * 0.03;
  victim.action = { kind: 'down', t: 0 };
  events.push({ type: 'fall', x: victim.x, by: victim.side, weight: LEAPS[victim.id].weight * 1.25 });
  endCombo(victim);
}

/** Primeros cuadros en que el cuerpo todavía va de donde estaba a las manos de quien lo tomó. */
const REACH_FRAMES = 6;
/** Lo más que se mueve en un cuadro el cuerpo que llevan cargando. */
const MAX_CARRY = 0.46;
/** El rival va donde lo lleva la llave: cada una dice qué mano lo sujeta, de dónde, y cómo gira hasta estrellarse. */
function carry(f: FighterState, victim: FighterState, move: Move, t: number, progress: number): void {
  if (victim.action.kind !== 'held') return;
  victim.facing = f.facing === 1 ? -1 : 1;
  if (!holdOf(f.id, move.id)) {
    victim.x += (f.x + f.facing * 0.9 - victim.x) * 0.3;
    return;
  }
  const { x, y, rot, spin, clip, frame, cover } = heldAt(f.id, move.id, t, progress, victim.id, victim.action.t);
  const reach = Math.min(1, (victim.action.t + 1) / REACH_FRAMES);
  const drop = y - CENTER;
  // Contra la pared, quien agarra es el que se hace a un lado: el rival nunca sale del escenario.
  const goal = f.x + x * f.facing;
  f.x -= (goal - clamp(goal, -C.STAGE_HALF_WIDTH, C.STAGE_HALF_WIDTH)) * 0.35;
  const [dx, dy] = [f.x + x * f.facing - victim.x, Math.max(0, drop) - victim.y];
  // Un tirón brusco lo arrastra en dos o tres cuadros, como un cuerpo con peso.
  const k = Math.min(reach, MAX_CARRY / Math.max(MAX_CARRY, Math.hypot(dx, dy)));
  victim.x += dx * k;
  victim.y = Math.max(0, victim.y + dy * k);
  victim.action.view = { clip, frame, rot: rot * reach, spin, dy: Math.min(0, drop), cover };
}

function techThrow(a: FighterState, b: FighterState, events: GameEvent[]): void {
  for (const f of [a, b]) {
    f.y = 0;
    f.action = { kind: 'blockstun', t: 0, duration: 16, low: false };
    f.input.buffered = null;
  }
  a.vx = -a.facing * 0.12;
  b.vx = a.facing * 0.12;
  events.push({ type: 'throwTech', x: (a.x + b.x) / 2, y: 1.2 });
}

const WALL_BOUNCE_SPEED = 0.1;

function moveBody(f: FighterState, events: GameEvent[]): void {
  if (f.action.kind === 'held') return;
  f.x += f.vx;
  if (Math.abs(f.x) > C.STAGE_HALF_WIDTH) {
    const dir: 1 | -1 = f.x > 0 ? 1 : -1;
    f.x = dir * C.STAGE_HALF_WIDTH;
    if (f.action.kind === 'launched' && Math.abs(f.vx) > WALL_BOUNCE_SPEED) {
      events.push({ type: 'wall', x: f.x, y: f.y + 0.9, dir });
      f.vx = -f.vx * 0.35;
      f.vy = Math.max(f.vy, 0.1);
    }
  }
  if (f.y <= 0 && f.vy <= 0) return;
  const own = f.action.kind === 'jump' || (f.action.kind === 'attack' && f.action.air) ? f.action : null;
  const arc = leapOf(f.id, own?.back);
  f.vy -= !own ? C.GRAVITY : f.vy > 1e-6 ? arc.rise : arc.fall;
  f.y += f.vy;
  if (f.y > 0) return;
  f.y = 0;
  f.vy = 0;
  if (f.action.kind === 'launched') {
    f.action = { kind: 'down', t: 0 };
    events.push({ type: 'fall', x: f.x, by: f.side, weight: LEAPS[f.id].weight });
    endCombo(f);
    return;
  }
  if (own) {
    f.vx *= 0.35;
    f.action = { kind: 'land', t: 0, back: own.back ?? false };
    events.push({ type: 'land', x: f.x, by: f.side, weight: arc.weight });
  }
}

/** Evita que los cuerpos se atraviesen y limita la separación máxima. */
function resolveBodies(state: MatchState): void {
  const [a, b] = state.fighters;
  if (a.action.kind === 'held' || b.action.kind === 'held') return;
  const solid = Math.abs(a.y - b.y) < 0.9 && a.action.kind !== 'down' && b.action.kind !== 'down';
  const dx = b.x - a.x;
  const overlap = C.PUSH_WIDTH - Math.abs(dx);
  if (solid && overlap > 0) {
    const dir = dx >= 0 ? 1 : -1;
    a.x -= (dir * overlap) / 2;
    b.x += (dir * overlap) / 2;
  }
  const excess = Math.abs(b.x - a.x) - C.MAX_SEPARATION;
  if (excess > 0) {
    const dir = b.x > a.x ? 1 : -1;
    a.x += (dir * excess) / 2;
    b.x -= (dir * excess) / 2;
  }
  for (const f of state.fighters) f.x = clamp(f.x, -C.STAGE_HALF_WIDTH, C.STAGE_HALF_WIDTH);
}

/* ───────────── Golpes ───────────── */

/** Lado de la caja que rodea al puño o al pie dibujado. */
const TIP_SIZE = 0.3;
interface Point { readonly x: number; readonly y: number }
/** Dónde está ahora mismo el puño, el pie o la cabeza con que se pega. */
function fistOf(f: FighterState, move: Move): Point | null {
  const { clip, frame } = animationOf(f);
  const pose = poseAt(f.id, clip, frame);
  const at = strikePoint(f.id, pose.frame, move.hit, f.lost);
  return at && { x: f.x + (at[0] + pose.x) * f.facing, y: f.y + at[1] + pose.y };
}
/** El impacto se ve sobre el cuerpo del rival, a la altura del golpe. */
function contactPoint(defender: FighterState, { x, y }: Point): Point {
  const { clip, frame } = animationOf(defender);
  const pose = poseAt(defender.id, clip, frame);
  const top = (partCenter(defender.id, pose.frame, 'cabeza')?.[1] ?? 1.5) + pose.y + 0.1;
  return { x: Math.min(defender.x + 0.24, Math.max(defender.x - 0.24, x)), y: Math.min(defender.y + top, Math.max(defender.y + 0.14, y)) };
}

/** Un golpe alto pasa por encima de quien está agachado o entra por abajo. Cubrirse no es agacharse: ahí se bloquea. */
export const ducks = (attacker: FighterState, defender: FighterState, move: Move): boolean =>
  move.level === 'alto' && attacker.action.kind === 'attack' && !attacker.action.air && hurtShape(defender) === 'crouching' && defender.action.kind !== 'block' && defender.action.kind !== 'blockstun';

function resolveHits(state: MatchState, events: GameEvent[]): boolean {
  let landed = false;
  for (const attacker of state.fighters) {
    const { action } = attacker;
    if (action.kind !== 'attack') continue;
    const box = activeHitBox(attacker);
    const move = getMove(attacker.id, action.moveId);
    if (!box || action.hitsDone >= move.hits) continue;
    const interval = move.frames.active / move.hits;
    if (action.t < move.frames.startup + Math.floor(interval * action.hitsDone)) continue;
    const defender = opponentOf(state, attacker);
    if (ducks(attacker, defender, move)) continue;
    const fist = isHold(move) ? null : fistOf(attacker, move);
    const tip = fist && toWorldBox({ x: 0, y: 0, w: TIP_SIZE, h: TIP_SIZE, rot: 0 }, fist.x, fist.y, attacker.facing);
    if (!fighterHurtBoxes(defender).some((hurtBox) => overlaps(box, hurtBox) || (tip !== null && overlaps(tip, hurtBox)))) continue;
    if (isHold(move)) {
      landed = tryGrab(attacker, defender, action, move) || landed;
      continue;
    }
    action.hitsDone++;
    action.contact = true;
    const at = contactPoint(defender, fist ?? { x: (box.x + defender.x) / 2, y: box.y });
    landed = strike(state, attacker, defender, move, action.ex, at.x, at.y, events) || landed;
    if (state.phase.kind === 'cinematic') return landed;
  }
  return landed;
}

function tryGrab(attacker: FighterState, defender: FighterState, action: Extract<FighterAction, { kind: 'attack' }>, move: Move): boolean {
  if (action.grabbed || action.contact) return false;
  // Un luchador de agarre sujeta al rival mientras todavía está aturdido por su golpe.
  const stunned = defender.action.kind === 'hitstun' && action.linked;
  const immune = !isGrounded(defender) || (!stunned && ['hitstun', 'blockstun', 'launched', 'held', 'down'].includes(defender.action.kind));
  if (immune) return false;
  action.grabbed = true;
  defender.action = { kind: 'held', t: 0 };
  defender.vx = 0;
  // Desde el primer cuadro ya se ve quién lo tiene y de dónde.
  carry(attacker, defender, move, action.t, 0);
  return true;
}

const PULPO_READ_THRESHOLD = 3;

/** Armadura reactiva: el Pulpo desvía el tercer uso del mismo golpe entre los últimos cinco. */
function pulpoReads(defender: FighterState, attacker: FighterState, moveId: string): boolean {
  if (defender.id !== 'pulpo' || !isFree(defender) || !isGrounded(defender)) return false;
  return attacker.recentMoves.filter((id) => id === moveId).length >= PULPO_READ_THRESHOLD;
}

function isParrying(f: FighterState): boolean {
  if (f.action.kind !== 'attack') return false;
  const move = getMove(f.id, f.action.moveId);
  return move.kind === 'especial' && move.effect.kind === 'parry' && f.action.t >= 1 && f.action.t <= move.effect.window;
}

function blocks(defender: FighterState, move: Move): boolean {
  const { action } = defender;
  const guarding = action.kind === 'block' || action.kind === 'blockstun';
  if (!guarding || move.level === 'imbloqueable') return false;
  if (move.level === 'bajo') return action.low;
  if (move.level === 'overhead') return !action.low;
  return true;
}

function strike(
  state: MatchState, attacker: FighterState, defender: FighterState, move: Move, ex: boolean, x: number, y: number, events: GameEvent[],
): boolean {
  if (isParrying(defender) || pulpoReads(defender, attacker, move.id)) {
    parry(state, defender, attacker, x, y, events);
    return false;
  }
  if (blocks(defender, move)) {
    blockHit(state, attacker, defender, move, x, y, events);
    return false;
  }
  if ((move.kind === 'super' || move.kind === 'definitivo' || move.kind === 'oculto') && state.rules.cinematics) {
    const character = getCharacter(attacker.id);
    const damage = scaledDamage(move.damage, defender.comboTaken, character.stats.power);
    const scene = move.kind === 'super' ? superScene(character) : move.kind === 'definitivo' ? ultimateScene(character) : withCinema(move);
    startCinematic(state, attacker, { type: move.kind === 'definitivo' ? 'ultimate' : move.kind, title: move.name, damage, ...scene }, events);
    return true;
  }
  if (defender.action.kind === 'attack' && defender.action.armor > 0) {
    defender.action.armor--;
    hurt(state, attacker, defender, move, (move.damage / move.hits) * C.ARMOR_DAMAGE, events, x, y);
    events.push({ type: 'armor', victim: defender.side, x, y });
    return false;
  }
  const counter = isWindingUp(defender);
  hurt(state, attacker, defender, move, (move.damage / move.hits) * (ex ? C.EX_DAMAGE : 1) * (counter ? C.COUNTER_DAMAGE : 1), events, x, y, counter);
  const lastHit = attacker.action.kind !== 'attack' || attacker.action.hitsDone >= move.hits;
  const zone = struckZone(defender, x, y);
  const severed = defender.lost.length;
  react(attacker, defender, move, lastHit, y, zone);
  if (lastHit) trySever(state, attacker, defender, move, zone, events);
  if (defender.lost.length > severed) return true;
  if (counter && defender.action.kind === 'hitstun') defender.action.duration += C.COUNTER_STUN;
  return true;
}

/** ¿Está en los frames de arranque de un ataque? */
function isWindingUp({ id, action }: FighterState): boolean {
  return action.kind === 'attack' && action.t < getMove(id, action.moveId).frames.startup;
}

/** Cuál golpe de su técnica acaba de conectar. */
const hitIndex = ({ action }: FighterState): number => (action.kind === 'attack' ? action.hitsDone - 1 : 0);

/** Separación que mantiene una ráfaga entre los dos. */
const CARRY_DISTANCE = 1;
function react(attacker: FighterState, defender: FighterState, move: Move, lastHit: boolean, y: number, zone: ZoneId): void {
  const push = move.push[0] * attacker.facing * (DISCIPLINES[attacker.id].shove ?? 1);
  const airborne = !isGrounded(defender) || defender.action.kind === 'launched';
  const from = strikePath(attacker.id, move.id, hitIndex(attacker));
  const mid = hasFollowUp(attacker);
  if (airborne || (lastHit && !mid && (move.knockdown || move.push[1] > 0))) {
    const juggle = airborne ? Math.max(0.05, 0.125 - defender.comboTaken * 0.01) : move.push[1];
    launch(defender, push * 0.7, Math.max(juggle, lastHit && !airborne ? move.push[1] : 0), airborne ? undefined : from);
    return;
  }
  if (!lastHit && move.hits > 1) {
    // En una ráfaga el rival se queda en la distancia buena: ningún golpe del súper se pierde por empujarlo.
    const spot = attacker.x + attacker.facing * CARRY_DISTANCE;
    defender.vx = Math.max(-0.14, Math.min(0.14, (spot - defender.x) * 0.3 + attacker.vx * 0.6));
    defender.action = { kind: 'hitstun', t: 0, duration: move.hitstun, region: y > 1.15 ? 'high' : y > 0.55 ? 'mid' : 'low', zone, from };
    return;
  }
  const region: HitRegion = y > 1.15 ? 'high' : y > 0.55 ? 'mid' : 'low';
  defender.vx = mid ? push * 0.5 : push;
  defender.action = { kind: 'hitstun', t: 0, duration: move.hitstun + (mid ? 4 : 0), region, zone, from };
}

/** Condiciones para perder un miembro en plena pelea: regla activa, rival casi vencido, golpe fuerte y miembro ya muy castigado. */
const SEVER_HEALTH = 0.4;
const SEVER_LIMB_DAMAGE = 0.12;
const SEVER_FORCE = 80;
const MAX_SEVERED = 2;

function trySever(state: MatchState, attacker: FighterState, defender: FighterState, move: Move, zone: ZoneId, events: GameEvent[]): void {
  const limb = limbOf(zone);
  if (!state.rules.dismember || !limb || state.phase.kind !== 'fight' || defender.hp <= 0 || defender.hp > defender.maxHp * SEVER_HEALTH) return;
  if (move.damage < SEVER_FORCE || limbDamage(defender, limb) < SEVER_LIMB_DAMAGE || isMissing(defender, limb)) return;
  if (defender.lost.filter((part) => part.startsWith('antebrazo') || part.startsWith('pierna')).length >= MAX_SEVERED) return;
  const parts = expandCut([cutPoint(limb)]);
  defender.lost = [...defender.lost, ...parts];
  state.hitstop = Math.max(state.hitstop, 16);
  events.push({ type: 'sever', victim: defender.side, parts, dir: attacker.facing });
  if (limb.startsWith('pierna')) launch(defender, attacker.facing * 0.06, 0.12);
  else if (defender.action.kind === 'hitstun') defender.action.duration += 22;
}


/** Cuadros que se detiene todo al conectar: ahí es donde se siente el peso. */
const HITSTOP: Readonly<Record<HitForce, number>> = { light: 4, medium: 6, heavy: 10, brutal: 13 };

function hurt(
  state: MatchState, attacker: FighterState, defender: FighterState, move: Move, base: number, events: GameEvent[],
  x = defender.x, y = defender.y + 1.1, counter = false,
): void {
  if (defender.action.kind === 'launched' && defender.comboTaken >= C.MAX_JUGGLE) base *= 0.4;
  const before = getDamageTier(damageRatio(defender.hp, defender.maxHp));
  const discipline = DISCIPLINES[attacker.id];
  // Los agarres castigan lo que sujetan; lo demás, la zona donde entró.
  const held = defender.action.kind === 'held';
  const zone = held ? (discipline.grip?.[defender.comboTaken % discipline.grip.length] ?? 'torso') : struckZone(defender, x, y);
  const sore = soreness(defender, zone);
  const flying = move.kind === 'especial' && move.effect.kind === 'proyectil';
  const own = flying ? { factor: 1, zone } : weakness(attacker, attacker.id, poseAt(attacker.id, move.id, move.frames.startup).frame, move.hit, isHold(move));
  const rushed = attacker.action.kind === 'attack' && attacker.action.rush ? discipline.momentum ?? 1 : 1;
  const damage = scaledDamage(base * sore * own.factor * rushed * (discipline.damage?.(move) ?? 1) * (lacksLimb(attacker, move) ? 0.6 : 1) * (attacker.max > 0 ? C.MAX_DAMAGE : 1), defender.comboTaken, getCharacter(attacker.id).stats.power);
  defender.recoverable = Math.min(defender.recoverable, defender.hp - damage * (1 - C.RED_HEALTH_RATIO));
  defender.hp = Math.max(0, defender.hp - damage);
  defender.comboTaken++;
  defender.comboDamage += damage;
  defender.sinceHurt = 0;
  if (attacker.max === 0) attacker.meter = Math.min(C.METER_MAX, attacker.meter + damage * 0.3);
  defender.meter = Math.min(C.METER_MAX, defender.meter + damage * 0.18);
  const ratio = damageRatio(defender.hp, defender.maxHp);
  const after = getDamageTier(ratio);
  if (after.id !== before.id) events.push({ type: 'tier', side: defender.side, tier: after.id });
  const force = forceOf(base);
  const broken = zoneState(defender, zone) === 'roto';
  defender.zones = { ...defender.zones, [zone]: (defender.zones[zone] ?? 0) + (damage / defender.maxHp) * (limbOf(zone) ? discipline.limbWear ?? 1 : 1) };
  const snapped = !broken && zoneState(defender, zone) === 'roto';
  if (snapped) events.push({ type: 'broken', victim: defender.side, zone, x, y });
  state.hitstop = snapped && state.phase.kind === 'fight' && defender.hp > 0 ? C.BREAK_FREEZE : HITSTOP[force] + (counter ? 4 : 0);
  const from = flying ? 'recto' : strikePath(attacker.id, move.id, hitIndex(attacker));
  events.push({ type: 'hit', x, y, dir: attacker.facing, from, damage, force, heavy: force === 'heavy' || force === 'brutal', blood: bloodAmount(base, ratio), victim: defender.side, moveId: move.id, counter, zone, sore: sore - 1, weak: 1 - own.factor, weakZone: own.zone });
}

/** Una barrida le quita el piso, no lo avienta: cae ahí mismo, de costado. */
const SWEPT = 0.62;
function launch(f: FighterState, vx: number, vy: number, from?: StrikePath): void {
  f.vx = vx * tossOf(f.id);
  f.vy = from === 'barrida' ? vy * SWEPT : vy;
  f.y = Math.max(f.y, 0.001);
  f.action = { kind: 'launched', t: 0, ...(from && { from }) };
}

function blockHit(
  state: MatchState, attacker: FighterState, defender: FighterState, move: Move, x: number, y: number, events: GameEvent[],
): void {
  const low = 'low' in defender.action && defender.action.low;
  const perfect = defender.action.kind === 'block' && defender.action.t <= C.PERFECT_BLOCK_WINDOW + (DISCIPLINES[defender.id].perfectBlock ?? 0);
  if (perfect) defender.meter = Math.min(C.METER_MAX, defender.meter + C.PERFECT_BLOCK_METER);
  else defender.guard = Math.max(0, defender.guard - move.guardDamage);
  if (perfect && DISCIPLINES[defender.id].deflects && !(move.kind === 'especial' && move.effect.kind === 'proyectil')) {
    // Ceder: quien pegó se va de frente con su propia fuerza.
    attacker.action = { kind: 'hitstun', t: 0, duration: 24, region: 'mid' };
    attacker.vx = attacker.facing * 0.05;
  }
  defender.sinceBlock = 0;
  defender.vx = attacker.facing * Math.abs(move.push[0]) * 0.8;
  attacker.vx = -attacker.facing * 0.03;
  if (move.kind === 'especial') defender.hp = Math.max(1, defender.hp - Math.round((move.damage / move.hits) * C.CHIP_RATIO));
  state.hitstop = 4;
  if (defender.guard <= 0) {
    defender.guard = C.GUARD_MAX;
    defender.action = { kind: 'dizzy', t: 0, duration: C.GUARD_BREAK_FRAMES };
    state.hitstop = 14;
    events.push({ type: 'guardBreak', x, y, victim: defender.side });
    return;
  }
  defender.action = { kind: 'blockstun', t: 0, duration: move.blockstun, low, perfect };
  events.push({ type: 'block', x, y, dir: attacker.facing, force: forceOf(move.damage / move.hits), victim: defender.side, perfect });
}

function parry(state: MatchState, defender: FighterState, attacker: FighterState, x: number, y: number, events: GameEvent[]): void {
  events.push({ type: 'parry', x, y, by: defender.side });
  state.hitstop = 14;
  attacker.action = { kind: 'hitstun', t: 0, duration: 36, region: 'high' };
  attacker.vx = defender.facing * 0.05;
  defender.meter = Math.min(C.METER_MAX, defender.meter + 25);
  if (defender.action.kind === 'attack') {
    const move = getMove(defender.id, defender.action.moveId);
    if (move.kind === 'especial' && move.effect.kind === 'parry' && move.effect.strikes) return;
  }
  counterattack(defender);
}

const PROJECTILE_BOX = { x: 0, y: 0, w: 0.6, h: 0.7, rot: 0 };
const PROJECTILE_LIFE = 110;

function stepProjectiles(state: MatchState, events: GameEvent[]): void {
  const alive: Projectile[] = [];
  for (const p of state.projectiles) {
    p.t++;
    p.x += p.vx;
    if (p.t > PROJECTILE_LIFE || Math.abs(p.x) > C.STAGE_HALF_WIDTH + 1.5) continue;
    const attacker = state.fighters[p.owner];
    const defender = opponentOf(state, attacker);
    const box = toWorldBox(PROJECTILE_BOX, p.x, p.y, 1);
    const clash = state.projectiles.some((q) => q.owner !== p.owner && Math.abs(q.x - p.x) < 0.5);
    if (clash) {
      events.push({ type: 'block', x: p.x, y: p.y, dir: attacker.facing, force: 'heavy', victim: p.owner, perfect: false });
      continue;
    }
    if (!fighterHurtBoxes(defender).some((h) => overlaps(box, h))) {
      alive.push(p);
      continue;
    }
    strike(state, attacker, defender, getMove(attacker.id, p.moveId), p.ex, p.x, p.y, events);
  }
  state.projectiles = alive;
}

/* ───────────── Recuperación pasiva ───────────── */

function endCombo(f: FighterState): void {
  f.comboTaken = 0;
  f.comboDamage = 0;
}

function recover(state: MatchState, f: FighterState, events: GameEvent[]): void {
  if (f.max > 0 && --f.max === 0) events.push({ type: 'maxEnd', by: f.side });
  f.sinceHurt++;
  f.sinceBlock++;
  const helpless = ['hitstun', 'launched', 'held'].includes(f.action.kind);
  if (!helpless && f.comboTaken > 0) endCombo(f);
  if (f.sinceBlock > 45) f.guard = Math.min(C.GUARD_MAX, f.guard + getCharacter(f.id).stats.guardRecovery * (zoneState(f, 'torso') === 'roto' || zoneState(f, 'abdomen') === 'roto' ? 0.65 : 1));
  if (state.phase.kind === 'fight' && f.sinceHurt > C.RED_HEALTH_DELAY && f.hp > 0 && f.hp < f.recoverable) {
    f.hp = Math.min(f.recoverable, f.hp + C.RED_HEALTH_PER_FRAME);
  }
}

/* ───────────── Animación ───────────── */

/** La cabeza sale disparada hacia donde la mandó el golpe. */
const HEAD_CLIPS: Readonly<Record<StrikePath, string>> = { recto: 'hit-high', lado: 'r-lado', arriba: 'r-arriba', abajo: 'r-abajo', barrida: 'hit-low' };
/** Cada zona tiene su propia reacción dibujada. */
function hitClip(zone: ZoneId | undefined, region: HitRegion, from: StrikePath = 'recto'): string {
  if (zone === 'cabeza' || zone === 'cuello' || (!zone && region === 'high')) return HEAD_CLIPS[from];
  if (!zone) return `hit-${region}`;
  if (zone === 'torso' || zone === 'abdomen') return 'hit-belly';
  return limbOf(zone)?.startsWith('brazo') ? 'hit-arm' : 'hit-leg';
}

/** Un aturdimiento largo: primero el golpe, a su velocidad, y luego se tambalea hasta recuperarse. */
const LONG_STUN = 32;
const JOLT = 18;
function stunned({ t, duration, zone, region, from }: Extract<FighterAction, { kind: 'hitstun' }>): { clip: string; frame: number } {
  const clip = hitClip(zone, region, from);
  const head = clip === 'hit-high' || clip.startsWith('r-');
  if (duration < LONG_STUN || !head) return { clip, frame: (t / duration) * 24 };
  return t < JOLT ? { clip, frame: (t / JOLT) * 17 } : { clip: 'r-tambalea', frame: t - JOLT };
}
/** Quien sale volando primero encaja el golpe; si le barrieron los pies, cae de costado. */
const SNAP = 6;
function flung({ t, from }: Extract<FighterAction, { kind: 'launched' }>): { clip: string; frame: number } {
  if (from === 'barrida') return { clip: 'r-barrida', frame: t * 1.5 };
  if (t < SNAP && (from === 'arriba' || from === 'abajo' || from === 'lado')) return { clip: HEAD_CLIPS[from], frame: 3 + t };
  return { clip: 'launched', frame: t };
}

/** Traduce el estado lógico a la animación que debe verse. */
export function animationOf(f: FighterState): { clip: string; frame: number } {
  const { action } = f;
  switch (action.kind) {
    case 'walk': return { clip: action.dir > 0 ? 'walk-f' : 'walk-b', frame: action.t };
    // Quien pegó en el aire sigue su vuelo derecho, en el mismo punto en que iba.
    case 'jump': return action.dir === 0 ? { clip: 'jump-n', frame: action.back ? asUpright(f.id, action.t) : action.t } : { clip: action.dir > 0 ? 'jump-f' : 'jump-b', frame: action.t };
    case 'land': return { clip: action.back && hasClip(f.id, 'land-b') ? 'land-b' : 'land', frame: action.t };
    case 'dash': return { clip: action.dir > 0 ? 'run' : 'dash-b', frame: action.t };
    case 'block': return { clip: action.low ? 'block-low' : 'block', frame: action.t };
    case 'blockstun': return { clip: action.low ? 'block-low' : 'block', frame: 20 + action.t };
    case 'attack': return { clip: action.counter ? 'contra' : action.moveId, frame: action.t };
    case 'defeat': return { clip: 'derrota', frame: action.t };
    case 'hitstun': return stunned(action);
    case 'launched': return flung(action);
    // En una escena el salto ya va en el aire: se brinca el momento de agacharse.
    case 'cinematic': return { clip: action.clip, frame: action.t + (action.clip.startsWith('jump') ? LEAPS[f.id].squat : 0) };
    case 'held': return action.view ?? { clip: 'held', frame: action.t };
    case 'dizzy': return { clip: f.lost.includes('cabeza') ? 'headless' : f.lost.length > 0 ? 'maimed' : 'dizzy', frame: action.t };
    default: return { clip: action.kind, frame: action.t };
  }
}
