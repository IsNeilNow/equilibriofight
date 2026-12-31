import { STEP_MS } from '../combat/constants';
import type { InputMask } from '../combat/input';
import type { Side } from '../combat/state';
import { CLOCK, MOST, type Pulse } from './paquete';

/** Los primeros cuadros, con los dos entrando al escenario, corren sin entradas de nadie. */
export const LEAD_IN = 10;
export const LEAST = 2;
export const SLOWEST = 14;
/** Cuadros seguidos en que sobra tiempo antes de atreverse a responder más rápido. */
const PATIENCE = 300;

/**
 * El compás de una pelea a distancia. Las dos computadoras corren la misma pelea, cuadro por cuadro, con las mismas
 * entradas; lo único que cruza la red son los botones. Lo que aprieta cada quien vale unos cuadros después, lo justo para
 * que alcance a llegar al otro lado. Si no llega, se espera: nunca se inventa lo que hizo el otro.
 */
export class Compas {
  /** Entradas de cada lado por cuadro. */
  readonly inputs: readonly [InputMask[], InputMask[]] = [Array<number>(LEAD_IN).fill(0), Array<number>(LEAD_IN).fill(0)];
  /** El siguiente cuadro que toca pelear. */
  frame = 0;
  /** Cuadros entre apretar un botón y que valga. */
  delay: number;
  /** El otro ya tiene las mías hasta aquí. */
  private known = LEAD_IN;
  /** Lo que se ha apretado desde la última entrada puesta: un toque corto nunca se pierde. */
  private pressed = 0;
  private held = 0;
  /** Ida y vuelta, y cuánto varía, en milisegundos. */
  private round: number | null = null;
  private jitter = 4;
  private heard: { readonly sent: number; readonly at: number } | null = null;
  /** Cuántos cuadros le llevo de ventaja al otro. */
  private lead = 0;
  private easy = 0;

  constructor(readonly side: Side, private readonly bout: number, delay = 4) { this.delay = delay; }

  private get mine(): InputMask[] { return this.inputs[this.side]; }
  private get theirs(): InputMask[] { return this.inputs[this.side === 0 ? 1 : 0]; }

  /** Lo que se está apretando en este instante. */
  feed(mask: InputMask): void { this.held = mask; this.pressed |= mask; }

  /** Pone mis entradas hasta donde alcanza la demora. Si se acortó, no pone ninguna hasta que el juego la alcance. */
  private lay(): void {
    while (this.mine.length <= this.frame + this.delay) {
      this.mine.push(this.pressed | this.held);
      this.pressed = 0;
    }
  }

  /** Las entradas de los dos para el cuadro que toca, y avanza; `null` si la del otro no ha llegado. */
  take(): readonly [InputMask, InputMask] | null {
    this.lay();
    const { frame } = this;
    if (frame >= this.theirs.length) return null;
    this.frame++;
    return [this.inputs[0][frame]!, this.inputs[1][frame]!];
  }

  /** ¿Ya está la entrada del otro para el cuadro que toca? */
  get ready(): boolean { return this.frame < this.theirs.length; }

  pulse(now: number): Pulse {
    const { mine, known, heard } = this;
    return { bout: this.bout, from: known, masks: mine.slice(known, known + MOST), got: this.theirs.length, frame: this.frame, sent: Math.round(now) % CLOCK, echo: heard?.sent ?? 0, held: heard ? Math.max(1, Math.round(now - heard.at)) : 0 };
  }

  receive({ bout, from, masks, got, frame, sent, echo, held }: Pulse, now: number): void {
    if (bout !== (this.bout & 0xff)) return;
    const { theirs } = this;
    // Vienen seguidas desde la última que confirmé; un hueco quiere decir que este paquete se adelantó a otro.
    if (from <= theirs.length) for (let i = theirs.length - from; i < masks.length; i++) theirs.push(masks[i]!);
    this.known = Math.max(this.known, Math.min(got, this.mine.length));
    this.heard = { sent, at: now };
    if (held > 0) this.time((((Math.round(now) - echo - held) % CLOCK) + CLOCK) % CLOCK);
    const ahead = this.frame - (frame + (this.round ?? 0) / 2 / STEP_MS);
    this.lead += (ahead - this.lead) * 0.08;
  }

  private time(round: number): void {
    // Una computadora dormida puede contestar cualquier cosa.
    if (round > 5000) return;
    if (this.round === null) { this.round = round; this.jitter = Math.max(4, round * 0.15); return; }
    this.jitter += (Math.abs(round - this.round) - this.jitter) * 0.06;
    this.round += (round - this.round) * 0.06;
  }

  /** La demora que hace falta: lo que tarda en llegar un botón, más lo que se pueda atrasar. */
  get needed(): number {
    if (this.round === null) return this.delay;
    return Math.min(SLOWEST, Math.max(LEAST, Math.ceil((this.round / 2 + this.jitter * 2 + 4) / STEP_MS) + 1));
  }

  /** Una vez por cuadro peleado. Alargar la demora es inmediato; para acortarla, primero tiene que sobrar un buen rato. */
  tune(stalled: boolean): void {
    const { needed } = this;
    if (needed > this.delay) { this.delay = Math.min(needed, this.delay + 1); this.easy = 0; return; }
    if (needed === this.delay || stalled) { this.easy = 0; return; }
    if (++this.easy < PATIENCE) return;
    this.delay--;
    this.easy = 0;
  }

  /** Ida y vuelta en milisegundos. */
  get ping(): number | null { return this.round === null ? null : Math.round(this.round); }

  /** Quien va adelantado afloja un poco, para que ninguno tenga que esperar de golpe. */
  get pace(): number { return this.lead > 3 ? 0.9 : this.lead > 1 ? 0.965 : 1; }
}
