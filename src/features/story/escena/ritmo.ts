/** El respiro que queda después de que la voz termina de hablar. */
export const restMs = (letters: number): number => 950 + Math.min(160, letters) * 7;
/** Lo que se deja leer una línea sin voz. */
const SILENT_BASE_MS = 1900;
const SILENT_LETTER_MS = 48;
/** Un clic con la voz a punto de acabar espera a que acabe; otro más la corta. */
export const TAIL_SECONDS = 1.5;
/** Si el audio se atora, la escena no se queda esperándolo para siempre. */
const STUCK_MS = 4000;

/** Letras por segundo para que el texto acabe casi junto con la voz. */
export const paceOf = (letters: number, seconds: number): number => letters / (seconds * 0.96);

/** Decide cuándo pasar a la línea que sigue: nunca antes de que termine la voz. */
export class LinePace {
  private elapsed = 0;
  private quiet = 0;
  private voiced: boolean;
  private asked = false;
  constructor(private readonly letters: number, private readonly seconds: number) { this.voiced = seconds > 0; }
  /** Ya no suena nadie. */
  get over(): boolean { return this.quiet > 0; }
  /** Pasa `ms`; `left` es lo que le falta a la voz, en segundos. true = toca seguir. */
  tick(ms: number, left: number, typed: boolean, auto: boolean): boolean {
    this.elapsed += ms;
    if (left > 0) this.voiced = true;
    if (left > 0 && this.elapsed < this.seconds * 1000 + STUCK_MS) { this.quiet = 0; return false; }
    if (this.asked) return true;
    if (!typed) return false;
    this.quiet += ms;
    return auto && this.quiet >= (this.voiced ? restMs(this.letters) : SILENT_BASE_MS + this.letters * SILENT_LETTER_MS);
  }
  /** Piden seguir. true = ya; false = en cuanto acabe la palabra. */
  ask(left: number): boolean {
    if (left <= 0 || left > TAIL_SECONDS || this.asked) return true;
    this.asked = true;
    return false;
  }
}
