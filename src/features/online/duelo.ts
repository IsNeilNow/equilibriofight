import type { InputMask } from '../combat/input';
import type { MatchState, Side } from '../combat/state';
import { Compas } from './compas';
import type { Message } from './mensajes';
import { pack, unpack } from './paquete';

/** Lo que la pelea necesita saber de la red. */
export interface NetPlay {
  readonly side: Side;
  /** Nombre de cada lado. */
  readonly names: readonly [string, string];
  feed(mask: InputMask): void;
  /** Las entradas de los dos para el cuadro que toca; `null` si hay que esperar. */
  take(): readonly [InputMask, InputMask] | null;
  /** Después de cada cuadro. Devuelve el estado corregido si las dos peleas dejaron de ser la misma. */
  settle(state: MatchState): MatchState | null;
  readonly pace: number;
  readonly ping: number | null;
  /** El otro lleva un rato sin dar señales. */
  readonly waiting: boolean;
}

export interface Wire { pulse(bytes: Uint8Array<ArrayBuffer>): void; say(message: Message): void }
type Step = (state: MatchState, inputs: readonly [InputMask, InputMask]) => unknown;

/** Cada cuántos cuadros se comparan las dos peleas y cuántas fotos se guardan. */
export const CHECK_EVERY = 60;
const SHOTS = 12;
/** Tras corregir, se da tiempo a que la corrección llegue antes de volver a revisar. */
const CALM = CHECK_EVERY * 3;
/** Sin cuadros nuevos también se insiste: lo último pudo perderse. */
const REPEAT_MS = 24;
const WORRY_MS = 550;

/** FNV-1a: dos textos distintos casi nunca dan el mismo número. */
export function fingerprint(text: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193);
  return hash >>> 0;
}

/** Una pelea entre dos computadoras: manda mis botones, espera los del otro y vigila que las dos sigan siendo la misma. */
export class Duelo implements NetPlay {
  private readonly compas: Compas;
  private readonly shots = new Map<number, { readonly text: string; readonly hash: number }>();
  /** Huellas del otro que llegaron antes de que yo pasara por ese cuadro. */
  private readonly early = new Map<number, number>();
  private fix: { readonly frame: number; readonly text: string } | null = null;
  private calmUntil = 0;
  private checked = 0;
  private lastSent = 0;
  private stuckSince: number | null = null;
  private readonly timer: ReturnType<typeof setInterval>;
  /** Cuántas veces hubo que corregir. */
  corrections = 0;

  constructor(readonly side: Side, private readonly bout: number, readonly names: readonly [string, string], private readonly wire: Wire, private readonly step: Step, private readonly now: () => number = () => performance.now()) {
    this.compas = new Compas(side, bout);
    this.timer = setInterval(() => { if (this.now() - this.lastSent >= REPEAT_MS) this.send(); }, REPEAT_MS);
  }

  feed(mask: InputMask): void { this.compas.feed(mask); }

  take(): readonly [InputMask, InputMask] | null {
    const stalled = this.stuckSince !== null;
    const inputs = this.compas.take();
    if (!inputs) { this.stuckSince ??= this.now(); return null; }
    this.stuckSince = null;
    this.compas.tune(stalled);
    this.send();
    return inputs;
  }

  settle(state: MatchState): MatchState | null {
    const { frame } = this.compas;
    const fixed = this.repair();
    const now = fixed ?? state;
    if (frame % CHECK_EVERY === 0 && frame !== this.checked) { this.checked = frame; this.compare(frame, now); }
    return fixed;
  }

  /** El estado que mandó el otro, puesto al día con las entradas que ya se conocen. */
  private repair(): MatchState | null {
    const { fix, compas } = this;
    if (!fix || compas.frame < fix.frame) return null;
    this.fix = null;
    this.corrections++;
    const state = JSON.parse(fix.text) as MatchState;
    for (let f = fix.frame; f < compas.frame; f++) this.step(state, [compas.inputs[0][f]!, compas.inputs[1][f]!]);
    return state;
  }

  private compare(frame: number, state: MatchState): void {
    const text = JSON.stringify(state);
    const hash = fingerprint(text);
    if (this.side === 1) { this.wire.say({ k: 'huella', n: this.bout, f: frame, h: hash }); return; }
    this.shots.set(frame, { text, hash });
    if (this.shots.size > SHOTS) this.shots.delete(this.shots.keys().next().value!);
    const theirs = this.early.get(frame);
    if (theirs === undefined) return;
    this.early.delete(frame);
    this.judge(frame, theirs);
  }

  /** Quien abrió la sala lleva la cuenta buena: si el otro se desvió, le manda la suya. */
  private judge(frame: number, theirs: number): void {
    const shot = this.shots.get(frame);
    if (!shot) { if (frame > this.compas.frame) this.early.set(frame, theirs); return; }
    if (shot.hash === theirs || frame < this.calmUntil) return;
    this.calmUntil = frame + CALM;
    this.corrections++;
    this.wire.say({ k: 'estado', n: this.bout, f: frame, s: shot.text });
  }

  hear(message: Message): void {
    if (message.k === 'huella' && message.n === this.bout && this.side === 0) this.judge(message.f, message.h);
    if (message.k === 'estado' && message.n === this.bout && this.side === 1) this.fix = { frame: message.f, text: message.s };
  }

  receive(data: ArrayBuffer): void {
    const pulse = unpack(data);
    if (pulse) this.compas.receive(pulse, this.now());
  }

  private send(): void {
    this.lastSent = this.now();
    this.wire.pulse(pack(this.compas.pulse(this.lastSent)));
  }

  get pace(): number { return this.compas.pace; }
  get ping(): number | null { return this.compas.ping; }
  get frame(): number { return this.compas.frame; }
  get delay(): number { return this.compas.delay; }
  get waiting(): boolean { return this.stuckSince !== null && !this.compas.ready && this.now() - this.stuckSince > WORRY_MS; }

  dispose(): void { clearInterval(this.timer); }
}
