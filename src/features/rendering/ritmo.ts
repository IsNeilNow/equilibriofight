/** Lo que se observa antes de decidir: segundo y medio y al menos una docena de cuadros. */
const WATCH = { ms: 1500, frames: 12, most: 90 } as const;
/** Una pausa más larga no cuenta si viene sola: pestaña escondida, cargas, cambio de pantalla. Varias seguidas son lentitud. */
const HICCUP = 250;
const HICCUPS = 4;
/** Parte del tiempo de un cuadro que puede ocupar la pintura: lo demás es del juego y del navegador. */
const ROOM = 0.8;
/** Cambiar el tamaño del lienzo se nota: por menos de esto no vale la pena. */
const WORTH = 0.07;

export interface Pace {
  /** Milisegundos por cuadro que se buscan. */
  readonly goal?: number;
  /** Lo más chico que puede quedar el lienzo. */
  readonly least?: number;
  /** Tamaño con que empieza, si ya se midió. */
  readonly share?: number;
}

/**
 * Cuida la fluidez sin castigar la nitidez. Solo achica el lienzo cuando lo lento es pintar: si el navegador entrega
 * treinta cuadros por ahorrar batería, o si lo que tarda es otra cosa, la imagen se queda a su tamaño. Y si después
 * sobra tiempo, lo devuelve.
 */
export class Pacer {
  private readonly goal: number;
  private readonly least: number;
  private readonly spans: number[] = [];
  private readonly paints: number[] = [];
  private watched = 0;
  private stalls = 0;
  private last = 0;
  /** El tamaño que ya demostró ser demasiado. */
  private ceiling = 1;
  /** Lo que tardaba antes de achicar, cuando el navegador no dice cuánto tarda la pintura. */
  private before: { readonly share: number; readonly span: number } | null = null;
  private calm = 0;
  /** Achicar no sirvió: lo lento no es la pintura. */
  private blind = false;
  share: number;
  /** Ya no queda qué achicar y la pintura sigue sin alcanzar: hace falta apagar cosas. */
  exhausted = false;

  constructor({ goal = 1000 / 60, least = 0.6, share = 1 }: Pace = {}) {
    this.goal = goal;
    this.least = least;
    this.share = Math.max(least, Math.min(1, share));
  }

  /** Avisa que se va a pintar un cuadro y, si se sabe, cuánto tardó la tarjeta en uno reciente. Devuelve el tamaño nuevo cuando toca cambiarlo. */
  tick(now: number, paint: number | null = null): number | null {
    this.exhausted = false;
    const span = now - this.last;
    this.last = now;
    if (paint !== null) this.paints.push(paint);
    if (span <= 0) return null;
    this.stalls = span > HICCUP ? this.stalls + 1 : 0;
    if (span > HICCUP && this.stalls < HICCUPS) return null;
    this.spans.push(Math.min(span, 1000));
    this.watched += Math.min(span, 1000);
    if (this.spans.length < WATCH.frames || (this.watched < WATCH.ms && this.spans.length < WATCH.most)) return null;
    const middle = (list: number[]): number => list.sort((a, b) => a - b)[list.length >> 1]!;
    const typical = middle(this.spans);
    const work = this.paints.length >= 5 ? middle(this.paints) : null;
    this.spans.length = 0;
    this.paints.length = 0;
    this.watched = 0;
    const late = typical > this.goal * 1.27;
    return work === null ? this.guess(typical, late) : this.know(work, late);
  }

  /** La tarjeta dice cuánto tarda: se decide con eso. */
  private know(work: number, late: boolean): number | null {
    const room = this.goal * ROOM;
    if (late && work > room) {
      if (this.share <= this.least) { this.exhausted = work > this.goal * 1.3; return null; }
      this.ceiling = Math.min(this.ceiling, this.share * 0.97);
      return this.use(this.share * Math.sqrt((room * 0.92) / work));
    }
    if (this.share < this.ceiling && work < room * 0.7) return this.use(Math.min(this.ceiling, this.share * Math.min(1.25, Math.sqrt((room * 0.88) / work))));
    return null;
  }

  /** El navegador no lo dice: se achica, y si no mejoró es que la culpa era de otra cosa. */
  private guess(typical: number, late: boolean): number | null {
    if (this.before) {
      const { share, span } = this.before;
      this.before = null;
      if (late && typical > span * 0.9) { this.blind = true; return this.use(share, true); }
    }
    if (!late) {
      // Lleva un rato fluido: se prueba un poco más grande, una sola vez por tamaño.
      if (this.share < this.ceiling && ++this.calm >= 4) { this.calm = 0; return this.use(Math.min(this.ceiling, this.share * 1.15)); }
      return null;
    }
    this.calm = 0;
    if (this.blind) return null;
    if (this.share <= this.least) { this.exhausted = true; this.blind = true; return null; }
    this.ceiling = Math.min(this.ceiling, this.share * 0.97);
    this.before = { share: this.share, span: typical };
    return this.use(this.share * Math.sqrt((this.goal * 0.95) / typical));
  }

  private use(share: number, always = false): number | null {
    const next = Math.max(this.least, Math.min(1, share));
    if (!always && Math.abs(next - this.share) < WORTH * this.share && next !== this.least && next !== 1) return null;
    if (next === this.share) return null;
    this.share = next;
    return next;
  }
}
