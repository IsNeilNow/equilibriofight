import { useSyncExternalStore } from 'react';
import { RELEASE } from '../../shared/lib/partes';
import { getSettings, goreLook, updateSettings } from '../../shared/lib/settings';
import { apart } from '../characters/tintes';
import { ROSTER } from '../characters';
import type { CharacterId } from '../characters/types';
import type { Tone } from '../characters/tintes';
import { stepMatch } from '../combat/engine';
import { DEFAULT_RULES, type Side } from '../combat/state';
import { STAGES, type StageId } from '../rendering/stages';
import { cleanName, newCode } from './codigo';
import { Duelo } from './duelo';
import type { Link } from './enlace';
import type { Bout, Message, Pick, Taste, Vote } from './mensajes';
import type { Door } from './redes';

/** `puerta` = fuera de cualquier sala; `esperando` = la abrí y falta el otro; `buscando` = tecleé el código de alguien. */
export type RoomPhase = 'puerta' | 'esperando' | 'buscando' | 'eleccion' | 'pelea';
export interface Room {
  readonly phase: RoomPhase;
  readonly code: string;
  /** Quien abre la sala pelea de lado izquierdo y elige el mapa. */
  readonly side: Side;
  readonly names: readonly [string, string];
  readonly picks: readonly [Pick, Pick];
  readonly votes: readonly [Vote | null, Vote | null];
  /** Ida y vuelta en milisegundos. */
  readonly ping: number | null;
  /** Por qué se acabó la sala o no se pudo entrar. */
  readonly trouble: string | null;
  /** La sala se rompió con el otro adentro: hay que avisarlo encima de lo que sea. */
  readonly broken: boolean;
  /** Lleva un buen rato y no hay por dónde salir a internet. */
  readonly offline: boolean;
}

const FIRST_PICKS: readonly [Pick, Pick] = [{ id: 'gato', tone: 0, ready: false }, { id: 'cuervo', tone: 0, ready: false }];
const OUTSIDE: Room = { phase: 'puerta', code: '', side: 0, names: ['Jugador 1', 'Jugador 2'], picks: FIRST_PICKS, votes: [null, null], ping: null, trouble: null, broken: false, offline: false };

const LOOK_FOR_MS = 45_000;
const GREET_WITHIN_MS = 8000;
/** Cada cuánto se repite el saludo mientras no contesten. */
const KNOCK_MS = 350;
/** Al mismo rival se le puede encontrar por dos caminos: si uno dice «llena», quizá el otro ya viene con «pasa». */
const SECOND_WAY_MS = 1500;
const BEAT_MS = 2000;
/** Con el canal abierto llega algo cada dos segundos; tanto silencio es que ya no está. */
const SILENCE_MS = 14_000;
const OFFLINE_AFTER_MS = 7000;

const other = (side: Side): Side => (side === 0 ? 1 : 0);
const put = <T,>(pair: readonly [T, T], side: Side, value: T): readonly [T, T] => (side === 0 ? [value, pair[1]] : [pair[0], value]);

const taste = (): Taste => {
  const settings = getSettings();
  return { dismember: settings.dismember && goreLook(settings).damage, fatalities: settings.fatalities, cinematics: settings.cinematics };
};
/** Lo que llega de fuera se revisa antes de usarlo: un luchador, un color o un mapa que no existen no pasan. */
const isFighter = (id: unknown): id is CharacterId => ROSTER.some((c) => c.id === id);
const isTone = (tone: unknown): tone is Tone => Number.isInteger(tone) && (tone as number) >= 0 && (tone as number) <= 3;
const isStage = (id: unknown): id is StageId => STAGES.some((s) => s.id === id);
const validPick = (pick: Pick | undefined): pick is Pick => !!pick && isFighter(pick.id) && isTone(pick.tone) && typeof pick.ready === 'boolean';
const validBout = (bout: Bout | undefined): bout is Bout =>
  !!bout && Number.isInteger(bout.n) && Number.isInteger(bout.seed) && Array.isArray(bout.players) && bout.players.length === 2 && bout.players.every(isFighter) && Array.isArray(bout.tones) && bout.tones.length === 2 && bout.tones.every(isTone) && isStage(bout.stage) && [0, 60, 99].includes(bout.roundSeconds) && typeof bout.rules === 'object';

type Knock = typeof import('./redes').knock;

/** La sala: quién está, qué eligió cada quien y cuándo arranca la pelea. React solo la mira. */
export class Sala {
  private room: Room = OUTSIDE;
  private readonly watchers = new Set<() => void>();
  private readonly starters = new Set<(bout: Bout, duelo: Duelo) => void>();
  private door: Door | null = null;
  private link: Link | null = null;
  private theirs: Taste = { dismember: true, fatalities: true, cinematics: true };
  private duelo: Duelo | null = null;
  private bouts = 0;
  private lastHeard = 0;
  /** Cada intento de entrar o abrir tiene su número: lo que conteste tarde de uno anterior se ignora. */
  private attempt = 0;
  private timers: ReturnType<typeof setTimeout>[] = [];

  constructor(private readonly open: () => Promise<Knock> = async () => (await import('./redes')).knock) {}

  readonly subscribe = (watcher: () => void): (() => void) => { this.watchers.add(watcher); return () => { this.watchers.delete(watcher); }; };
  readonly look = (): Room => this.room;
  /** Avisa cuando las dos computadoras tienen lista la misma pelea. */
  readonly onBout = (starter: (bout: Bout, duelo: Duelo) => void): (() => void) => { this.starters.add(starter); return () => { this.starters.delete(starter); }; };

  private set(patch: Partial<Room>): void { this.room = { ...this.room, ...patch }; this.watchers.forEach((notify) => notify()); }
  private later(task: () => void, wait: number): void { this.timers.push(setTimeout(task, wait)); }
  private every(task: () => void, wait: number): void { this.timers.push(setInterval(task, wait)); }
  private get mine(): string { return cleanName(getSettings().player); }
  get playing(): Duelo | null { return this.duelo; }

  /* ───────────── Entrar y salir ───────────── */

  create(code = newCode()): void { this.reset({ phase: 'esperando', code, side: 0, names: [this.mine, 'Tu rival'] }); this.seek(code, true); }
  join(code: string): void { this.reset({ phase: 'buscando', code, side: 1, names: ['Tu rival', this.mine] }); this.seek(code, false); }

  private seek(code: string, host: boolean): void {
    const attempt = ++this.attempt;
    const current = (): boolean => attempt === this.attempt;
    this.open().then((knock) => {
      if (!current()) return;
      this.door = knock(code, host, {
        onLink: (link) => { if (current()) this.greet(link); else link.close(); },
        // Dos salas con el mismo código, una entre millones: se cambia y ya.
        onTaken: () => { if (current() && this.room.phase === 'esperando') this.create(); },
      });
    }, () => { if (current()) this.fail('No se pudo abrir la conexión. Cierra el juego, ábrelo otra vez e inténtalo de nuevo.'); });
    this.every(() => { if (current() && !this.link) this.set({ offline: !(this.door?.reachable() ?? false) }); }, OFFLINE_AFTER_MS);
    if (host) return;
    this.later(() => {
      if (!current() || this.link) return;
      this.fail(!this.door?.reachable() ? 'No hay por dónde salir a internet. Revisa tu conexión y vuelve a intentar.'
        : this.door.met() ? 'Encontré a tu rival, pero su red o la tuya no deja que hablen directo. Prueben con otra red: a veces basta con compartir internet desde el celular.'
          : `No encontré la sala ${code}. Revisa las letras y que tu rival la tenga abierta.`);
    }, LOOK_FOR_MS);
  }

  leave(): void {
    this.link?.say({ k: 'adios' });
    this.reset(OUTSIDE);
  }

  private reset(room: Partial<Room>): void {
    this.attempt++;
    this.timers.forEach((timer) => { clearTimeout(timer); clearInterval(timer); });
    this.timers = [];
    this.duelo?.dispose();
    this.duelo = null;
    const { door, link } = this;
    this.door = this.link = null;
    if (link) { link.onClosed = link.onMessage = link.onPulse = null; setTimeout(() => link.close(), 150); }
    door?.close();
    const { id, tone } = this.room.picks[this.room.side];
    const pick: Pick = { id, tone, ready: false };
    this.set({ ...OUTSIDE, ...room, picks: put(FIRST_PICKS, room.side ?? 0, pick) });
  }

  private fail(trouble: string, broken = false): void { this.reset({ trouble, broken }); }
  /** Ya lo leyó. */
  forget(): void { this.set({ trouble: null, broken: false }); }

  /* ───────────── El saludo ───────────── */

  private greeting(k: 'hola' | 'pasa'): Message { return { k, nombre: this.mine, version: RELEASE, gusto: taste() }; }

  /** Un canal abierto todavía no es un rival: primero dice quién es y con qué versión juega. */
  private greet(link: Link): void {
    if (this.link) { link.say({ k: 'llena' }); setTimeout(() => link.close(), 400); return; }
    const host = this.room.side === 0;
    const { attempt } = this;
    const current = (): boolean => attempt === this.attempt;
    // Mi lado del canal puede abrir antes que el suyo, y lo que se diga entonces se pierde: se saluda hasta que conteste.
    const knocking = host ? undefined : setInterval(() => link.say(this.greeting('hola')), KNOCK_MS);
    const calm = (): void => { clearTimeout(impatient); clearInterval(knocking); };
    const impatient = setTimeout(() => { calm(); link.close(); }, GREET_WITHIN_MS);
    link.onClosed = calm;
    link.onMessage = (message) => {
      if (message.k === 'llena' && !host) { calm(); setTimeout(() => { if (current() && !this.link) this.fail('Esa sala ya está llena: solo caben dos.'); }, SECOND_WAY_MS); return; }
      if (message.k !== (host ? 'hola' : 'pasa')) return;
      calm();
      // El mismo rival puede tocar por los dos caminos: se queda el primero.
      if (this.link) { if (host) link.say({ k: 'llena' }); setTimeout(() => link.close(), 400); return; }
      if (host) link.say(this.greeting('pasa'));
      if (message.version !== RELEASE) {
        const trouble = `Tu rival tiene la versión ${cleanName(message.version, 'desconocida')} del juego y tú la ${RELEASE}. Los dos necesitan la misma.`;
        setTimeout(() => { link.close(); if (current()) this.fail(trouble); }, 300);
        return;
      }
      this.settle(link, cleanName(message.nombre), message.gusto);
    };
    if (!host) link.say(this.greeting('hola'));
  }

  private settle(link: Link, name: string, gusto: Taste | undefined): void {
    this.timers.forEach((timer) => { clearTimeout(timer); clearInterval(timer); });
    this.timers = [];
    this.link = link;
    this.door?.close();
    this.door = null;
    this.theirs = { dismember: gusto?.dismember === true, fatalities: gusto?.fatalities === true, cinematics: gusto?.cinematics === true };
    link.onMessage = (message) => this.hear(message);
    link.onPulse = (data) => { this.lastHeard = Date.now(); this.duelo?.receive(data); };
    link.onClosed = () => this.lost();
    this.lastHeard = Date.now();
    this.every(() => {
      link.say({ k: 'toc', t: Math.round(performance.now()) });
      if (Date.now() - this.lastHeard > SILENCE_MS) this.lost();
    }, BEAT_MS);
    link.say({ k: 'toc', t: Math.round(performance.now()) });
    this.set({ phase: 'eleccion', names: put(this.room.names, other(this.room.side), name), offline: false, trouble: null });
    link.say({ k: 'elige', pick: this.room.picks[this.room.side] });
  }

  private lost(): void { this.fail(`Se cortó la conexión con ${this.room.names[other(this.room.side)]}.`, true); }

  /* ───────────── Con el otro adentro ───────────── */

  private hear(message: Message): void {
    this.lastHeard = Date.now();
    const { side } = this.room;
    const rival = other(side);
    switch (message.k) {
      case 'adios': this.fail(`${this.room.names[rival]} salió de la sala.`, true); break;
      case 'toc': this.link?.say({ k: 'tac', t: message.t }); break;
      case 'tac': { const round = Math.round(performance.now()) - message.t; if (round >= 0) this.set({ ping: this.room.ping === null ? round : Math.round(this.room.ping * 0.6 + round * 0.4) }); break; }
      case 'elige': if (validPick(message.pick)) { const { id, tone, ready } = message.pick; this.set({ picks: put(this.room.picks, rival, { id, tone, ready }) }); } break;
      case 'arranca': if (side === 1 && validBout(message.bout)) this.begin(message.bout); break;
      case 'voto': this.count(rival, message.vote); break;
      case 'huella': case 'estado': this.duelo?.hear(message); break;
      default: break;
    }
  }

  pick(id: CharacterId, tone: Tone, ready = false): void {
    const pick: Pick = { id, tone, ready };
    this.set({ picks: put(this.room.picks, this.room.side, pick) });
    this.link?.say({ k: 'elige', pick });
  }

  /** Quien abrió la sala eligió el mapa: con eso ya está todo. */
  start(stage: StageId): void {
    const { side, picks } = this.room;
    if (side !== 0 || !this.link) return;
    const players = [picks[0].id, picks[1].id] as const;
    this.send({ players, tones: apart(players, [picks[0].tone, picks[1].tone]), stage });
  }

  private send(fight: Fight): void {
    const mine = taste();
    const { theirs } = this;
    const bout: Bout = {
      ...fight, n: ++this.bouts, seed: crypto.getRandomValues(new Uint32Array(1))[0]! % 0xffff + 1, roundSeconds: getSettings().roundSeconds,
      rules: { ...DEFAULT_RULES, dismember: mine.dismember && theirs.dismember, fatalities: mine.fatalities && theirs.fatalities, cinematics: mine.cinematics && theirs.cinematics },
    };
    this.link?.say({ k: 'arranca', bout });
    this.begin(bout);
  }

  private last: Bout | null = null;
  private begin(bout: Bout): void {
    const { link } = this;
    if (!link) return;
    this.duelo?.dispose();
    this.last = bout;
    this.bouts = bout.n;
    this.duelo = new Duelo(this.room.side, bout.n, this.room.names, link, stepMatch);
    this.set({ phase: 'pelea', votes: [null, null] });
    this.starters.forEach((start) => start(bout, this.duelo!));
  }

  /** Al terminar: otra igual, o cambiar de luchador. Para la revancha hacen falta los dos; para cambiar, basta uno. */
  vote(vote: Vote): void { this.link?.say({ k: 'voto', vote }); this.count(this.room.side, vote); }

  private count(side: Side, vote: Vote): void {
    if (this.room.phase !== 'pelea') return;
    const votes = put(this.room.votes, side, vote);
    if (vote === 'cambio') {
      const [a, b] = this.room.picks;
      this.set({ phase: 'eleccion', votes: [null, null], picks: [{ ...a, ready: false }, { ...b, ready: false }] });
      return;
    }
    this.set({ votes });
    if (votes[0] === 'revancha' && votes[1] === 'revancha' && this.room.side === 0 && this.last) { const { players, tones, stage } = this.last; this.send({ players, tones, stage }); }
  }

  rename(name: string): void { updateSettings({ player: name.slice(0, 14) }); }
}
type Fight = Omit<Bout, 'n' | 'seed' | 'roundSeconds' | 'rules'>;

export const sala = new Sala();
// Si cierra la pestaña o recarga, se despide: el otro se entera al momento y no tras un largo silencio.
if (typeof window !== 'undefined') window.addEventListener('pagehide', () => { if (sala.look().phase !== 'puerta') sala.leave(); });
export const useSala = (): Room => useSyncExternalStore(sala.subscribe, sala.look);
