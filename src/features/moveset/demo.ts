import { reachOf } from '../animation/dibujos';
import { clipDuration, getMove } from '../characters';
import type { CharacterId, Move } from '../characters/types';
import { animationOf, createMatch, stepMatch } from '../combat/engine';
import { BIT, type InputMask } from '../combat/input';
import type { HeldView } from '../combat/llaves';
import type { FighterAction, FighterState, MatchState } from '../combat/state';
import type { MovesetEntry } from './entries';

/** Un cuerpo en un instante de la demostración. */
export interface Actor {
  readonly clip: string;
  readonly frame: number;
  readonly x: number;
  readonly y: number;
  readonly facing: 1 | -1;
  /** Cómo lo llevan, si lo tienen agarrado. */
  readonly view: HeldView | undefined;
  /** Acaba de recibir. */
  readonly struck: boolean;
}
export interface Take { readonly self: Actor; readonly foe: Actor | null }
export interface Demo {
  readonly takes: readonly Take[];
  /** Lo más alto que llega un cuerpo. */
  readonly top: number;
  /** Animaciones que usa cada quien, para tenerlas listas. */
  readonly clips: { readonly self: readonly string[]; readonly foe: readonly string[] };
}

const LIMIT = 250;
/** Pausa al final, antes de repetir. */
const REST = 26;
const LEAD = 12;
/** Al encadenar, cada golpe se corta en su ventana de cancelación, igual que en combate. */
const CHAIN_EXTRA = 7;
/** Quien brinca solo no necesita rival: se queda lejos, fuera del cuadro. */
const AWAY = 4;

type Plan = (state: MatchState, tick: number) => InputMask;
interface Try { readonly gap: number; readonly plan: Plan }

const strikeWith = (moveId: string, linked: boolean): FighterAction => ({ kind: 'attack', t: 0, moveId, hitsDone: 0, contact: false, grabbed: false, ex: false, air: false, rush: false, linked, armor: 0 });
const busy = ({ action }: FighterState): boolean => !['idle', 'crouch', 'walk'].includes(action.kind);

/** Los golpes en orden: cada uno arranca donde el anterior se deja cancelar. */
const chain = (moveIds: readonly string[]): Plan => {
  let next = 0;
  return ({ fighters: [hero] }, tick) => {
    const { action } = hero;
    const last = next > 0 ? getMove(hero.id, moveIds[next - 1]!) : null;
    const open = last === null ? tick >= LEAD : action.kind === 'attack' && action.moveId === last.id && !action.grabbed && action.t >= last.frames.startup + last.frames.active + CHAIN_EXTRA;
    if (next < moveIds.length && open) hero.action = strikeWith(moveIds[next++]!, next > 1);
    return 0;
  };
};
/** Brinca hacia ese lado y, si toca, pega en el aire. */
const leap = (toward: InputMask, button = 0, at = 0): Plan => {
  let up = -1;
  return ({ fighters: [hero] }, tick) => {
    if (tick < LEAD) return 0;
    if (up < 0 && hero.action.kind === 'jump') up = tick;
    if (up < 0) return BIT.UP | toward;
    return button && tick === up + at ? button : 0;
  };
};

const actorOf = (f: FighterState, struck: boolean): Actor => {
  const { clip, frame } = animationOf(f);
  return { clip, frame, x: f.x, y: f.y, facing: f.facing, view: 'view' in f.action ? f.action.view : undefined, struck };
};

function film(id: CharacterId, { gap, plan }: Try, alone: boolean): { demo: Demo; hits: number } {
  const state = createMatch({ players: [id, id], mode: 'practica' });
  const [hero, foe] = state.fighters;
  [hero.x, foe.x] = alone ? [0, AWAY] : [-gap / 2, gap / 2];
  const takes: Take[] = [];
  let hits = 0;
  let quiet = 0;
  let begun = false;
  for (let tick = 0; tick < LIMIT && quiet < REST; tick++) {
    const events = stepMatch(state, [plan(state, tick), 0]);
    if (alone) foe.x = hero.x + AWAY;
    const landed = events.filter((e) => e.type === 'hit' && e.victim === 1).length;
    hits += landed;
    begun ||= busy(hero);
    // Tendido ya no pasa nada nuevo: basta verlo un momento.
    if (begun && !busy(hero) && (!busy(foe) || (foe.action.kind === 'down' && foe.action.t > 14) || foe.action.kind === 'getup')) quiet++;
    takes.push({ self: actorOf(hero, false), foe: alone ? null : actorOf(foe, landed > 0) });
  }
  const used = (who: 'self' | 'foe'): readonly string[] => [...new Set(takes.flatMap((t) => (t[who] ? [t[who].clip] : [])))];
  const clips = { self: used('self'), foe: used('foe') };
  const top = Math.max(...takes.flatMap(({ self, foe: other }) => [self, ...(other ? [other] : [])].map((a) => a.y + Math.min(2.2, reachOf(id, a.clip).top))));
  return { demo: { takes, top, clips }, hits };
}

/** De todas las distancias, la más larga desde la que entra completo (`whole` golpes): así se ve también cómo llega. */
function best(id: CharacterId, gaps: readonly number[], whole: number, plans: () => readonly Plan[]): Demo | null {
  let winner: { demo: Demo; hits: number } | null = null;
  for (const gap of gaps) for (const plan of plans()) {
    const take = film(id, { gap, plan }, false);
    if (take.hits > (winner?.hits ?? 0)) winner = take;
    if (take.hits >= whole) return take.demo;
  }
  return winner?.demo ?? null;
}

const alone = (id: CharacterId, plan: Plan): Demo => film(id, { gap: 0, plan }, true).demo;
const JUMPS: Readonly<Record<string, InputMask>> = { 'jump-n': 0, 'jump-f': BIT.RIGHT, 'jump-b': BIT.LEFT };

function ofMove(id: CharacterId, move: Move): Demo | null {
  switch (move.kind) {
    // Las escenas y la energía se ven en la pelea; aquí, la postura.
    case 'super': case 'definitivo': case 'oculto': return null;
    case 'aereo': return best(id, [3.2, 2.7, 2.3, 1.9, 1.5], move.hits, () => [0.45, 0.6, 0.75, 0.3].map((part) => leap(BIT.RIGHT, move.id === 'ap' ? BIT.LP : BIT.HK, Math.round(clipDuration(id, 'jump-f') * part))));
    case 'agarre': return best(id, [1.2, 0.98], 1, () => [chain([move.id])]);
    case 'especial':
      if (move.effect.kind === 'proyectil' || (move.effect.kind === 'parry' && !move.effect.strikes)) return null;
      return best(id, move.effect.kind === 'agarre' ? [1.7, 1.2, 0.98] : [2.1, 1.5, 1.15, 0.98], move.effect.kind === 'agarre' ? 1 : move.hits, () => [chain([move.id])]);
    default: return best(id, [1.4, 1.15, 0.98], move.hits, () => [chain([move.id])]);
  }
}

const shelf = new Map<string, Demo | null>();
/** La jugada completa contra una sombra de práctica, con las reglas de la pelea; `null` si se ve mejor sola. */
export function demoOf(id: CharacterId, entry: MovesetEntry): Demo | null {
  const key = `${id}/${entry.kind}/${entry.id}`;
  const known = shelf.get(key);
  if (known !== undefined) return known;
  let demo: Demo | null = null;
  if (entry.kind === 'golpe') demo = ofMove(id, entry.move);
  else if (entry.kind === 'combo') demo = best(id, [1.15, 0.98], entry.combo.moveIds.length, () => [chain(entry.combo.moveIds)]);
  else if (entry.kind === 'base' && entry.id in JUMPS) demo = alone(id, leap(JUMPS[entry.id]!));
  shelf.set(key, demo);
  return demo;
}

const mix = (a: number, b: number, k: number): number => a + (b - a) * k;
/** Entre un cuadro y el siguiente los cuerpos siguen viajando: en cámara lenta no van a brincos. */
function between(a: Actor, b: Actor | null, k: number): Actor {
  if (!b || k === 0) return a;
  const view = a.view && b.view && a.view.clip === b.view.clip ? { ...a.view, rot: mix(a.view.rot, b.view.rot, k), spin: mix(a.view.spin, b.view.spin, k), dy: mix(a.view.dy, b.view.dy, k) } : a.view;
  return { ...a, frame: a.clip === b.clip && b.frame > a.frame ? mix(a.frame, b.frame, k) : a.frame, x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), view };
}
export function takeAt({ takes }: Demo, time: number): Take {
  const at = ((time % takes.length) + takes.length) % takes.length;
  const now = takes[Math.floor(at)]!;
  const next = takes[Math.floor(at) + 1];
  if (!next) return now;
  const k = at - Math.floor(at);
  return { self: between(now.self, next.self, k), foe: now.foe && between(now.foe, next.foe, k) };
}
