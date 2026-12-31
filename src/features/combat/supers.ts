import type { CameraShot, Character, CharacterId, CinemaWorld, FatalityStep, HiddenMove, Move } from '../characters/types';
import { holdOf } from './llaves';

/** Escena lista para el motor: pasos con su frame y lo que dura. */
export interface Scene { readonly steps: readonly FatalityStep[]; readonly duration: number }

type Beat = Omit<FatalityStep, 'at'>;
type Spot = readonly [number, number];
interface Blow extends Beat {
  /** Cómo reacciona el rival en cada impacto; se repite si hay más golpes. */
  readonly reaction?: readonly string[];
  /** A dónde lo manda cada impacto. */
  readonly path?: readonly Spot[];
  /** Cuántos impactos tiene; por omisión, los del golpe. */
  readonly times?: number;
  readonly power?: number;
  /** Frames que se quedan después del último impacto. */
  readonly rest?: number;
  /** Lo que se añade solo al último impacto. */
  readonly last?: Beat;
}

/** Va encadenando tomas y golpes; los impactos caen solos en el frame en que el puño o el pie llegan. */
class Script {
  private t = 0;
  private readonly steps: FatalityStep[] = [];
  /** Dónde quedó el rival: distancia al atacante y altura. */
  private spot: Spot = [1, 0];
  constructor(private readonly character: Character) {}

  take(beat: Beat, frames: number): this {
    this.steps.push({ at: Math.round(this.t), ...beat });
    if (beat.victimTo) this.spot = beat.victimTo;
    this.t += frames;
    return this;
  }

  hit(moveId: string, { reaction = ['hit-high', 'hit-mid'], path = [], times, power = 26, rest = 12, last = {}, ...beat }: Blow = {}): this {
    const { frames, hits } = this.move(moveId);
    const count = times ?? hits;
    // Los arranques largos se recortan: la escena no espera a nadie.
    const skip = Math.max(0, frames.startup - 11);
    const start = this.t;
    // Las distancias son relativas a quien ataca: si él avanza, el hueco se cierra al mismo tiempo.
    const near = path[0];
    const close = near && !beat.victimTo && Math.abs(near[0] - this.spot[0]) > 0.08 ? { victimTo: [near[0], this.spot[1]] as const } : null;
    this.steps.push({ at: Math.round(start), attacker: moveId, skip, ...close, ...beat });
    if (beat.victimTo) this.spot = beat.victimTo;
    const contact = start + frames.startup - skip + 1;
    for (let k = 0; k < count; k++) {
      const spot = path[Math.min(k, path.length - 1)];
      this.steps.push({
        at: Math.round(contact + (k * frames.active) / count), victim: reaction[k % reaction.length]!, blood: power, shake: 0.35 + power / 90,
        ...(spot && { victimTo: spot }), ...(k === count - 1 ? last : {}),
      });
    }
    if (path.length > 0) this.spot = path[Math.min(count, path.length) - 1]!;
    this.t = contact + ((count - 1) * frames.active) / count + rest;
    return this;
  }

  /** Llave: el rival viaja en las manos y se estrella al soltarlo. */
  grab(moveId: string, { path = [[0.9, 0]], power = 60, rest = 26, last = {}, ...beat }: Blow = {}): this {
    const { frames } = this.move(moveId);
    const skip = Math.max(0, frames.startup - 8);
    const start = this.t;
    this.steps.push({ at: Math.round(start), attacker: moveId, skip, ...beat });
    this.steps.push({ at: Math.round(start + frames.startup - skip), victim: 'held', hold: true });
    const technique = holdOf(this.character.id, moveId);
    this.t = start + frames.startup - skip + frames.active * (technique?.slam ?? 1);
    // Si la llave acaba en el piso, ahí queda: donde se estrelló.
    const floor = technique?.exit === 'piso' ? technique.grips[technique.grips.length - 1]!.spot : undefined;
    const spot: Spot = floor && path[0]![1] === 0 ? [floor[0], 0] : path[0]!;
    this.steps.push({ at: Math.round(this.t), victim: floor && path[0]![1] === 0 ? 'down' : 'folded', victimTo: spot, hold: false, blood: power, shake: 1.1, ...last });
    this.spot = spot;
    this.t += rest;
    return this;
  }

  end(): Scene { return { steps: this.steps, duration: Math.round(this.t) }; }

  private move(id: string): Move {
    const move = this.character.moves.find((m) => m.id === id);
    if (!move) throw new Error(`${this.character.id} no tiene ${id}`);
    return move;
  }
}

/** El golpe que abre la escena: el tiempo casi se detiene. */
const contact = (s: Script, reaction = 'hit-mid', camera: CameraShot = 'impacto'): Script =>
  s.take({ attacker: 'hp', skip: 11, victim: reaction, victimTo: [0.95, 0], camera, blood: 24, shake: 0.6, slow: 0.35 }, 9);
/** Los ojos llenan la pantalla. */
const eyes = (s: Script, world: CinemaWorld, attacker = 'charge', gap = 1.9): Script =>
  s.take({ panel: 'mirada', attacker, victim: 'dizzy', victimTo: [gap, 0], world, camera: 'duelo', slow: 1 }, 42);
const scream = (s: Script, frames = 30): Script => s.take({ panel: 'grito', slow: 1, shake: 0.5 }, frames);
const agony = (s: Script, frames = 20): Script => s.take({ panel: 'dolor', slow: 1, blood: 40, shake: 1.2 }, frames);

/** Cada súper es una escena propia: su arte marcial, su recorrido y su manera de terminar. */
const SCENES: Readonly<Record<CharacterId, (s: Script) => Script>> = {
  /** Lucy: patea en el piso, lo sube a la luna, lo alcanza arriba y lo baja de un hachazo. */
  gato: (s) => {
    eyes(contact(s, 'hit-mid'), 'sello', 'gaze', 2.1);
    s.hit('sp3', { world: 'lado', camera: 'cerca', attackerTo: [1.0, 0], path: [[1.15, 0.1]], reaction: ['hit-mid'], power: 30, rest: 6 });
    s.hit('end1', { camera: 'impacto', path: [[1.1, 0.1], [1.15, 0.25]], power: 26, rest: 5 });
    s.hit('sp2', { camera: 'orbita', world: 'subida', path: [[1.0, 0.5], [1.0, 0.8], [1.0, 1.1]], reaction: ['hit-high', 'hit-mid', 'launched'], rest: 5 });
    s.hit('sp4', { camera: 'bajo', path: [[0.9, 3.4]], reaction: ['launched'], power: 40, rest: 14, last: { slow: 0.5 } });
    s.take({ cut: true, world: 'cielo', attacker: 'jump-f', attackerTo: [0.8, 6.7], victim: 'launched', victimTo: [1.3, 6.9], camera: 'vuelo', slow: 1 }, 16);
    s.hit('super', { times: 7, camera: 'orbita', path: [[1.0, 6.7], [1.0, 6.9], [1.0, 6.75], [1.05, 7.0], [1.0, 6.8], [1.0, 6.95], [1.1, 7.1]], reaction: ['hit-high', 'hit-mid', 'hit-belly'], power: 20, rest: 6 });
    scream(s);
    s.hit('fhk', { world: 'caida', camera: 'impacto', attackerTo: [0.8, 7.0], path: [[1.0, 6.7]], reaction: ['folded'], power: 40, rest: 8, last: { slow: 0.45 } });
    s.take({ victim: 'launched', victimTo: [1.2, 3.0], camera: 'victima', slow: 1 }, 16);
    s.take({ cut: true, world: 'negro', attacker: 'crouch', attackerTo: [0.7, 0], victim: 'down', victimTo: [1.5, 0], prop: 'crater', blood: 90, splash: 1, shake: 1.8, camera: 'normal', slow: 0.5 }, 26);
    return s.take({ world: 'lugar', attacker: 'lentes', camera: 'cerca', slow: 1 }, 48);
  },
  /** Kure: desaparece y pega desde los cuatro lados; la bandada cierra la noche. */
  cuervo: (s) => {
    eyes(contact(s, 'hit-high'), 'negro', 'taunt', 1.7);
    s.hit('hp', { cut: true, attackerTo: [2.9, 0], victimTo: [-0.95, 0], camera: 'impacto', reaction: ['hit-mid'], rest: 6 });
    s.hit('lk', { cut: true, attackerTo: [1.0, 0], victimTo: [0.95, 0], camera: 'cerca', reaction: ['hit-leg'], rest: 6 });
    s.hit('fhp', { cut: true, attackerTo: [2.9, 0], victimTo: [-0.9, 0], camera: 'impacto', reaction: ['hit-high'], rest: 6 });
    s.hit('sp2', { cut: true, attackerTo: [0.9, 0], victimTo: [0.9, 0], world: 'subida', camera: 'bajo', path: [[0.9, 1.4]], reaction: ['launched'], power: 38, rest: 12, last: { xray: true, slow: 0.5 } });
    s.take({ cut: true, world: 'cielo', show: true, attacker: 'jump-f', attackerTo: [0.6, 6.4], victim: 'launched', victimTo: [1.3, 7.0], camera: 'vuelo', slow: 1 }, 20);
    s.hit('super', { times: 8, camera: 'orbita', path: [[0.85, 6.6], [0.9, 6.8]], reaction: ['hit-high', 'hit-belly', 'hit-high', 'hit-mid'], power: 18, rest: 5 });
    scream(s, 26);
    s.hit('sp5', { world: 'caida', camera: 'impacto', attackerTo: [0.8, 6.9], path: [[0.85, 6.5]], reaction: ['folded'], power: 45, rest: 8, last: { slow: 0.4 } });
    agony(s);
    s.take({ cut: true, world: 'blanco', attacker: 'end3', skip: 14, attackerTo: [0.9, 0], victim: 'down', victimTo: [1.0, 0], prop: 'crater', blood: 95, splash: 1, shake: 1.8, camera: 'normal', slow: 0.45 }, 24);
    return s.take({ world: 'lugar', attacker: 'taunt', camera: 'cerca', slow: 1 }, 40);
  },
  /** Pam Pam: casi no se mueve. Ocho palmas, silencio… y el río entero sale por la espalda. */
  panda: (s) => {
    eyes(contact(s, 'hit-belly'), 'sello', 'charge', 1.6);
    s.hit('sp3', { camera: 'bajo', path: [[1.5, 0.8]], reaction: ['launched'], prop: 'crater', power: 26, rest: 8 });
    s.hit('super', { times: 6, world: 'sello', camera: 'cerca', attackerTo: [0.55, 0], path: [[1.0, 0.5], [1.0, 0.45], [1.0, 0.5], [1.0, 0.4]], reaction: ['hit-mid', 'hit-belly', 'hit-high'], power: 20, rest: 6 });
    s.hit('end1', { camera: 'impacto', path: [[1.05, 0.4]], reaction: ['hit-mid'], power: 34, rest: 10, last: { xray: true, slow: 0.4 } });
    s.take({ world: 'blanco', attacker: 'gaze', victim: 'held', victimTo: [1.3, 0.35], camera: 'duelo', slow: 1 }, 34);
    scream(s);
    s.take({ world: 'sello', show: true, attacker: 'charge', camera: 'rostro' }, 22);
    s.hit('ult', { world: 'lado', camera: 'normal', path: [[2.2, 0.9]], times: 1, reaction: ['whirl'], power: 95, rest: 26, prop: 'palma', last: { splash: 1, slow: 0.45, xray: true } });
    return s.take({ world: 'lugar', attacker: 'gaze', victim: 'down', victimTo: [2.6, 0], camera: 'cerca', slow: 1 }, 46);
  },
  /** Tatti: la carga no se detiene; lo lleva por delante y la manada pasa encima. */
  caballo: (s) => {
    eyes(contact(s, 'hit-mid'), 'lado', 'run', 2.6);
    s.take({ attacker: 'run', attackerTo: [1.2, 0], victim: 'dizzy', victimTo: [1.5, 0], camera: 'bajo' }, 22);
    s.hit('sp2', { camera: 'impacto', path: [[1.0, 0.15]], reaction: ['folded'], power: 34, rest: 10, last: { slow: 0.4 } });
    s.hit('sp5', { camera: 'normal', slow: 1, path: [[1.1, 0.2], [1.0, 0.6], [1.0, 1.0]], reaction: ['hit-leg', 'whirl', 'launched'], power: 24, rest: 5 });
    s.hit('sp4', { world: 'subida', camera: 'bajo', path: [[0.9, 2.8]], reaction: ['launched'], power: 36, rest: 14, last: { xray: true, slow: 0.5 } });
    scream(s);
    s.take({ world: 'negro', show: true, attacker: 'run', attackerTo: [0.6, 0], victim: 'launched', victimTo: [1.6, 0.9], camera: 'normal', shake: 0.6 }, 30);
    s.hit('super', { times: 8, camera: 'orbita', attackerTo: [1.4, 0], path: [[1.0, 0.5], [1.0, 0.7], [1.0, 0.5], [1.1, 0.8]], reaction: ['hit-high', 'hit-mid', 'hit-belly'], power: 18, rest: 4 });
    agony(s);
    s.hit('sp6', { world: 'blanco', camera: 'normal', path: [[2.6, 0.5]], reaction: ['whirl'], power: 95, rest: 26, last: { splash: 1, slow: 0.45 } });
    return s.take({ world: 'lugar', attacker: 'victory', victim: 'down', victimTo: [2.9, 0], camera: 'cerca', slow: 1 }, 46);
  },
  /** Zac: acorrala, abre las costillas golpe por golpe y cuenta hasta el gancho. */
  perro: (s) => {
    eyes(contact(s, 'hit-belly'), 'negro', 'idle-f', 1.2);
    s.hit('sp6', { world: 'lado', camera: 'cerca', attackerTo: [0.3, 0], path: [[0.95, 0], [0.95, 0.05], [1.0, 0.1]], power: 24, rest: 5 });
    s.hit('super', { times: 9, camera: 'impacto', path: [[0.9, 0.1]], reaction: ['hit-belly', 'hit-mid'], power: 17, rest: 4, last: { xray: true, slow: 0.5 } });
    s.hit('sp5', { camera: 'orbita', slow: 1, path: [[0.95, 0.1], [0.95, 0.3]], reaction: ['hit-high', 'hit-belly'], power: 28, rest: 6 });
    s.take({ world: 'blanco', attacker: 'dash-b', victim: 'dizzy', victimTo: [0.95, 0], camera: 'duelo' }, 20);
    scream(s, 26);
    s.take({ world: 'subida', show: true, attacker: 'charge', camera: 'bajo', victim: 'dizzy' }, 18);
    s.hit('sp2', { camera: 'impacto', path: [[0.9, 0.4]], reaction: ['hit-high'], power: 50, rest: 10, last: { slow: 0.3, xray: true } });
    agony(s, 24);
    s.take({ cut: true, world: 'cielo', attacker: 'victory', victim: 'launched', attackerTo: [0.3, 3.2], victimTo: [0.9, 6.6], camera: 'victima', prop: 'campana', slow: 0.8 }, 26);
    s.take({ cut: true, world: 'negro', attacker: 'idle-f', attackerTo: [0.3, 0], victim: 'down', victimTo: [1.3, 0], blood: 95, splash: 1, shake: 1.7, prop: 'crater', camera: 'normal', slow: 0.5 }, 26);
    return s.take({ world: 'lugar', attacker: 'taunt', camera: 'cerca', slow: 1 }, 40);
  },
  /** Adán: lo abraza, lo levanta hasta el cielo y se deja caer con él. El templo termina el trabajo. */
  oso: (s) => {
    eyes(contact(s, 'folded'), 'negro', 'charge', 1.5);
    s.hit('sp3', { world: 'lado', camera: 'cerca', attackerTo: [0.6, 0], path: [[1.0, 0.1]], reaction: ['folded'], power: 34, rest: 8 });
    s.grab('sp2', { world: 'blanco', camera: 'impacto', path: [[0.85, 0.2]], power: 45, rest: 10, last: { xray: true, slow: 0.4 } });
    s.hit('dhp', { slow: 1, world: 'subida', camera: 'bajo', path: [[0.8, 3.2]], reaction: ['launched'], power: 30, rest: 14 });
    scream(s);
    s.take({ cut: true, world: 'cielo', attacker: 'jump-f', attackerTo: [0.4, 6.4], victim: 'launched', victimTo: [0.9, 6.9], camera: 'vuelo' }, 14);
    s.grab('sp4', { world: 'caida', camera: 'orbita', path: [[0.4, 6.2]], power: 40, rest: 4 });
    s.take({ cut: true, world: 'negro', show: true, attacker: 'crouch', attackerTo: [0.6, 0], victim: 'down', victimTo: [1.0, 0], prop: 'crater', blood: 90, splash: 1, shake: 2, camera: 'normal', slow: 0.45 }, 30);
    s.take({ prop: 'columna', camera: 'cenital', slow: 1 }, 26);
    s.take({ blood: 60, shake: 1.6, victim: 'down', camera: 'victima' }, 22);
    return s.take({ world: 'lugar', attacker: 'victory', camera: 'cerca' }, 46);
  },
  /** Marc: entra bailando, gira sobre las manos y no deja que el otro toque el piso. */
  mono: (s) => {
    eyes(contact(s, 'hit-high'), 'blanco', 'taunt', 1.6);
    s.hit('sp2', { world: 'lado', camera: 'cerca', attackerTo: [0.6, 0], path: [[1.0, 0.1], [1.05, 0.25]], power: 26, rest: 5 });
    s.hit('sp5', { camera: 'bajo', path: [[1.0, 0.3], [0.95, 0.9]], reaction: ['hit-leg', 'launched'], power: 26, rest: 5 });
    s.hit('sp3', { world: 'subida', show: true, camera: 'orbita', path: [[1.0, 0.8], [1.0, 1.0], [1.0, 0.8], [1.0, 1.1]], reaction: ['whirl', 'hit-mid', 'whirl', 'launched'], power: 22, rest: 5 });
    s.hit('sp6', { camera: 'bajo', path: [[0.9, 3.2]], reaction: ['launched'], power: 36, rest: 12, last: { xray: true, slow: 0.5 } });
    scream(s, 26);
    s.take({ cut: true, world: 'cielo', attacker: 'jump-f', attackerTo: [0.5, 6.4], victim: 'launched', victimTo: [1.3, 6.9], camera: 'vuelo', slow: 1 }, 14);
    s.hit('super', { times: 9, camera: 'orbita', path: [[1.0, 6.5], [1.0, 6.75], [1.0, 6.45], [1.0, 6.7]], reaction: ['hit-high', 'whirl', 'hit-mid'], power: 17, rest: 5 });
    s.hit('fhk', { world: 'caida', camera: 'impacto', path: [[1.0, 6.1]], reaction: ['folded'], power: 45, rest: 8, last: { slow: 0.4 } });
    agony(s);
    s.take({ cut: true, world: 'negro', attacker: 'crouch', attackerTo: [0.4, 0], victim: 'down', victimTo: [1.5, 0], prop: 'crater', blood: 90, splash: 1, shake: 1.8, camera: 'normal', slow: 0.5 }, 24);
    return s.take({ world: 'lugar', attacker: 'victory', camera: 'cerca', slow: 1 }, 44);
  },
  /** Ryder: apaga la luz, acecha en cuatro patas y salta por la espalda. */
  tigre: (s) => {
    eyes(contact(s, 'hit-high'), 'negro', 'crouch', 2.2);
    s.take({ world: 'negro', attacker: 'crouch', victim: 'dizzy', camera: 'duelo' }, 14);
    s.hit('sp2', { cut: true, attackerTo: [3.0, 0], victimTo: [-1.1, 0], camera: 'impacto', path: [[-0.95, 0.05]], reaction: ['hit-high'], power: 32, rest: 6 });
    s.hit('sp3', { cut: true, attackerTo: [1.0, 0], victimTo: [1.05, 0], camera: 'normal', path: [[1.05, 0.1]], reaction: ['hit-leg'], power: 28, rest: 7 });
    s.hit('super', { times: 10, world: 'lado', show: true, camera: 'cerca', path: [[1.0, 0.1], [1.0, 0.2]], reaction: ['hit-high', 'hit-mid', 'hit-belly', 'hit-mid'], power: 18, rest: 4, last: { xray: true, slow: 0.5 } });
    s.hit('sp5', { slow: 1, world: 'subida', camera: 'bajo', path: [[1.0, 1.7]], reaction: ['launched'], power: 36, rest: 12 });
    scream(s);
    s.take({ world: 'blanco', attacker: 'charge', victim: 'launched', victimTo: [1.4, 0.9], camera: 'duelo' }, 20);
    s.hit('end3', { camera: 'impacto', path: [[1.0, 0.6]], reaction: ['hit-mid'], power: 50, rest: 8, last: { slow: 0.3 } });
    agony(s, 22);
    s.take({ world: 'blanco', attacker: 'crouch', victim: 'whirl', victimTo: [2.7, 0.5], blood: 95, splash: 1, shake: 1.8, camera: 'normal', slow: 0.5 }, 26);
    return s.take({ world: 'lugar', attacker: 'taunt', victim: 'down', victimTo: [3.0, 0], camera: 'cerca', slow: 1 }, 44);
  },
  /** La Muerte Rosa: primera, segunda y tercera caída, con tope desde lo más alto. */
  ajolote: (s) => {
    eyes(contact(s, 'hit-mid'), 'blanco', 'victory', 1.7);
    s.hit('sp2', { world: 'lado', camera: 'cerca', attackerTo: [0.6, 0], path: [[1.0, 0.1]], reaction: ['folded'], power: 32, rest: 8 });
    s.grab('sp6', { camera: 'orbita', path: [[0.8, 0]], power: 45, rest: 14, last: { shake: 1.4 } });
    s.hit('dhp', { world: 'subida', camera: 'bajo', path: [[0.9, 1.0]], reaction: ['launched'], power: 26, rest: 8 });
    s.hit('sp3', { camera: 'orbita', path: [[0.95, 1.1], [0.95, 1.3], [1.0, 1.5]], reaction: ['whirl', 'hit-mid', 'launched'], power: 26, rest: 8, last: { xray: true, slow: 0.5 } });
    scream(s);
    s.take({ cut: true, world: 'cielo', show: true, attacker: 'jump-f', attackerTo: [-0.2, 6.8], victim: 'launched', victimTo: [1.4, 6.3], camera: 'vuelo', slow: 1 }, 22);
    s.hit('super', { times: 7, camera: 'cerca', attackerTo: [0.3, 6.5], path: [[0.9, 6.6], [0.95, 6.8]], reaction: ['hit-high', 'hit-mid', 'hit-belly'], power: 20, rest: 4 });
    s.hit('sp5', { world: 'caida', camera: 'impacto', path: [[0.85, 6.2]], reaction: ['folded'], power: 45, rest: 8, last: { slow: 0.4 } });
    agony(s);
    s.take({ cut: true, world: 'negro', attacker: 'crouch', attackerTo: [0.5, 0], victim: 'down', victimTo: [1.2, 0], prop: 'crater', blood: 95, splash: 1, shake: 2, camera: 'normal', slow: 0.5 }, 28);
    return s.take({ world: 'lugar', attacker: 'victory', camera: 'cerca', slow: 1 }, 46);
  },
  /** Neil: pisa fuerte, empuja sin parar y cae del cielo con todo su peso. */
  rana: (s) => {
    eyes(contact(s, 'hit-belly'), 'negro', 'shiko', 1.8);
    s.take({ attacker: 'shiko', skip: 20, victim: 'dizzy', camera: 'bajo', shake: 1.1, prop: 'crater' }, 22);
    s.hit('sp2', { world: 'lado', camera: 'cerca', attackerTo: [0.7, 0], path: [[1.05, 0.1]], reaction: ['folded'], power: 34, rest: 6 });
    s.hit('super', { times: 9, camera: 'orbita', attackerTo: [1.3, 0], path: [[1.0, 0.1], [1.05, 0.2]], reaction: ['hit-mid', 'hit-high', 'hit-belly'], power: 18, rest: 4, last: { xray: true, slow: 0.5 } });
    s.grab('sp6', { slow: 1, world: 'blanco', camera: 'cerca', path: [[0.9, 0.1]], power: 40, rest: 12 });
    s.hit('dhp', { world: 'subida', camera: 'bajo', path: [[0.9, 3.0]], reaction: ['launched'], power: 30, rest: 12 });
    scream(s);
    s.take({ cut: true, world: 'cielo', attacker: 'jump-f', attackerTo: [0.8, 8.0], victim: 'launched', victimTo: [0.4, 6.2], camera: 'vuelo', slow: 1 }, 24);
    s.take({ world: 'caida', attacker: 'ap', attackerTo: [0.9, 6.6], victim: 'folded', victimTo: [0.25, 5.8], blood: 40, shake: 1, camera: 'impacto', slow: 0.6 }, 16);
    agony(s);
    s.take({ cut: true, world: 'negro', show: true, attacker: 'crouch', attackerTo: [0.9, 0], victim: 'down', victimTo: [0.9, 0], prop: 'crater', blood: 100, splash: 1, shake: 2.2, camera: 'normal', slow: 0.45 }, 30);
    return s.take({ world: 'lugar', attacker: 'victory', camera: 'cerca', slow: 1 }, 46);
  },
  /** Maestro Andre: ocho lecciones, cada una por un lado distinto. La última es bajo el agua. */
  pulpo: (s) => {
    eyes(contact(s, 'hit-mid'), 'negro', 'charge', 1.9);
    s.hit('sp3', { world: 'negro', show: true, camera: 'normal', path: [[1.3, 0.1], [1.25, 0.3], [1.3, 0.1], [1.25, 0.4]], reaction: ['hit-high', 'hit-belly', 'hit-leg', 'hit-mid'], power: 24, rest: 6 });
    s.grab('sp5', { world: 'blanco', camera: 'cerca', path: [[1.0, 0.1]], power: 42, rest: 12, last: { xray: true, slow: 0.45 } });
    s.hit('super', { times: 8, slow: 1, world: 'lado', camera: 'orbita', path: [[1.2, 0.3], [1.2, 0.6], [1.2, 0.3], [1.2, 0.7]], reaction: ['hit-high', 'hit-mid', 'hit-belly', 'whirl'], power: 18, rest: 5 });
    scream(s);
    s.take({ world: 'caida', prop: 'tentaculos', attacker: 'victory', victim: 'held', victimTo: [1.5, 1.6], camera: 'bajo', shake: 0.8 }, 34);
    s.take({ victim: 'held', blood: 45, shake: 1, xray: true, camera: 'victima' }, 22);
    s.take({ victim: 'folded', victimTo: [1.4, 1.9], camera: 'impacto', blood: 40, slow: 0.5 }, 14);
    agony(s);
    s.take({ world: 'blanco', attacker: 'throw-f', skip: 20, victim: 'down', victimTo: [1.4, 0], prop: 'crater', blood: 95, splash: 1, shake: 2, camera: 'normal', slow: 0.5 }, 28);
    return s.take({ world: 'lugar', attacker: 'gaze', camera: 'cerca', slow: 1 }, 46);
  },
};

/** Definitivo: encadena remates y especiales propios, con huesos a la vista y el espectáculo completo. */
function ultimate(s: Script, character: Character): Script {
  const strikes = character.moves.filter((m) => m.kind === 'especial' && m.effect.kind === 'golpe').map((m) => m.id);
  const [one = 'end1', two = 'end2'] = strikes;
  eyes(contact(s, 'hit-high'), 'sello', 'charge', 1.5);
  s.hit('end1', { world: 'lado', camera: 'impacto', attackerTo: [0.5, 0], path: [[1.0, 0.1]], reaction: ['hit-high'], power: 32, rest: 9, last: { xray: true, slow: 0.45 } });
  s.hit(one, { slow: 1, camera: 'cerca', path: [[1.0, 0.1], [1.0, 0.3]], power: 26, rest: 6 });
  s.hit('end2', { world: 'blanco', camera: 'victima', path: [[1.0, 0.5]], reaction: ['hit-mid'], power: 34, rest: 9, last: { xray: true, slow: 0.45 } });
  s.hit(two, { slow: 1, world: 'subida', camera: 'orbita', path: [[1.0, 0.7], [1.0, 1.0]], reaction: ['launched', 'whirl'], power: 26, rest: 6 });
  s.hit('end3', { camera: 'bajo', path: [[1.0, 1.5]], reaction: ['launched'], power: 34, rest: 12, last: { xray: true, slow: 0.5 } });
  scream(s, 34);
  s.take({ world: 'sello', show: true, attacker: 'charge', victim: 'held', victimTo: [1.5, 0.7], camera: 'duelo', slow: 1 }, 30);
  s.hit('ult', { times: 4, world: 'lado', camera: 'orbita', path: [[1.1, 0.6], [1.1, 0.8]], reaction: ['hit-high', 'hit-belly', 'hit-mid'], power: 40, rest: 6 });
  agony(s, 24);
  return s.take({ world: 'blanco', attacker: 'super', skip: 14, victim: 'whirl', victimTo: [2.7, 0.7], blood: 120, splash: 1, shake: 2, xray: true, camera: 'normal', slow: 0.45 }, 30)
    .take({ world: 'lugar', attacker: 'victory', victim: 'down', victimTo: [3.0, 0], camera: 'cerca', slow: 1 }, 44);
}

const cache = new Map<string, Scene>();
function once(key: string, make: () => Scene): Scene {
  let scene = cache.get(key);
  if (!scene) cache.set(key, (scene = make()));
  return scene;
}
export const superScene = (character: Character): Scene => once(`${character.id}/super`, () => SCENES[character.id](new Script(character)).end());
export const ultimateScene = (character: Character): Scene => once(`${character.id}/ult`, () => ultimate(new Script(character), character).end());

const WORLDS: readonly CinemaWorld[] = ['negro', 'lado', 'sello', 'blanco'];
/** Los ocultos ya traen su coreografía: se les pone la mirada al entrar, un fondo por toma y la mancha del último golpe. */
export const withCinema = (move: HiddenMove): Scene => once(`oculto/${move.name}`, () => {
  const heavy = Math.max(...move.steps.map((s) => s.blood ?? 0));
  const last = move.steps[move.steps.length - 1]!;
  // Al final el polvo baja, vuelve el color y quien ganó se queda mirando.
  const close: FatalityStep = { at: last.at + 34 + 30, world: 'lugar', attacker: 'gaze', victim: 'down', victimTo: [(last.victimTo?.[0] ?? 2) + 0.2, 0], camera: 'cerca', slow: 1 };
  return {
    duration: close.at + 42,
    steps: [...move.steps.flatMap((step, i): FatalityStep[] => {
      const at = step.at + (i === 0 ? 0 : 34);
      const high = (step.victimTo?.[1] ?? 0) >= 1.5;
      const world = step.world ?? (step.camera ? (high ? 'cielo' : i === 0 ? 'negro' : WORLDS[i % WORLDS.length]!) : undefined);
      const base: FatalityStep = { ...step, at, ...(world && { world }), ...((step.blood ?? 0) === heavy && { splash: 1, slow: 0.5 }) };
      if (i === 0) {
        const { prop, ...open } = base;
        return [{ ...open, panel: 'mirada' }, { at: 42, camera: step.camera ?? 'normal', ...(prop && { prop }) }];
      }
      return [base];
    }), close],
  };
});
