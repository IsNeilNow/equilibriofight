import { getCharacter } from '../characters';
import type { CharacterId } from '../characters/types';

/** Lo que dice el narrador. Cada frase es un archivo con ese nombre en public/sounds/announcer/. */
export type LineId =
  | 'titulo' | 'elige' | 'nuevo-peleador' | 'combate-1' | 'combate-2' | 'combate-3' | 'combate-final' | 'inicien' | 'ejecutalo' | 'sentencia'
  | 'fuera-de-combate' | 'doble-caida' | 'tiempo' | 'aguantaste' | 'victoria' | `nombre-${CharacterId}` | `gana-${CharacterId}`;

type Fixed = Exclude<LineId, `nombre-${string}` | `gana-${string}`>;
const WORDS: Readonly<Record<Fixed, string>> = {
  titulo: '¡Equilibrio Fight!', elige: '¡Elige a tu peleador!', 'nuevo-peleador': '¡Nuevo peleador!', 'combate-1': '¡Combate uno!', 'combate-2': '¡Combate dos!', 'combate-3': '¡Combate tres!',
  'combate-final': '¡Combate final!', inicien: '¡Inicien!', ejecutalo: '¡Ejecútalo!', sentencia: '¡Sentencia!', 'fuera-de-combate': '¡Fuera de combate!', 'doble-caida': '¡Cayeron los dos!',
  tiempo: '¡Se acabó el tiempo!', aguantaste: '¡Aguantaste!', victoria: '¡Victoria!',
};
/** Esa misma frase en letra: es lo que lee la voz del navegador si el archivo no está. */
export function wordsOf(line: LineId): string {
  if (line.startsWith('nombre-')) return `¡${getCharacter(line.slice(7) as CharacterId).name}!`;
  if (line.startsWith('gana-')) return `¡Gana ${getCharacter(line.slice(5) as CharacterId).name}!`;
  return WORDS[line as Fixed];
}

const FOLDER = import.meta.env.MODE === 'single' ? './public/sounds/announcer/' : `${import.meta.env.BASE_URL}sounds/announcer/`;
export const lineUrl = (line: LineId): string => `${FOLDER}${line}.mp3`;
/** Cada archivo termina con el eco de la sala: la frase siguiente puede entrar encima de él, nunca encima de la voz. */
const ECHO = 1.15;
/** Una frase que esperó más que esto ya no viene al caso. */
const STALE_MS = 2600;
/** Si un archivo no avisa que terminó, no se le espera más. */
const LONGEST_MS = 5000;

/** Nombres con que los sistemas llaman a sus voces de hombre en español. */
const MALE = /\b(jorge|pablo|ra[uú]l|diego|carlos|juan|enrique|miguel|andr[eé]s|gerardo|jos[eé]|[aá]lvaro|alonso|dar[ií]o|elias|emilio|gonzalo|lorenzo|mateo|rodrigo|sebasti[aá]n|tom[aá]s|tristan|arnau|teo|nil|sa[uú]l|yago|cecilio|liberto|pelayo|luciano|marcelo|eddy|reed|rocko|grandpa|male|hombre|masculin[oa])\b/i;
type Voice = Pick<SpeechSynthesisVoice, 'lang' | 'name'>;
export const isMale = ({ name }: Voice): boolean => MALE.test(name);
/** La mejor voz en español de las que tenga el equipo: primero de hombre, y entre ellas la de México. */
export function pickVoice<V extends Voice>(voices: readonly V[]): V | null {
  const score = (voice: V): number => (isMale(voice) ? 4 : 0) + (/^es[-_](mx|us|419)/i.test(voice.lang) ? 2 : 0) + (/^es[-_]/i.test(voice.lang) ? 1 : 0);
  return voices.filter(({ lang }) => /^es\b|^es[-_]/i.test(lang)).sort((a, b) => score(b) - score(a))[0] ?? null;
}

export interface SayOptions {
  /** Milisegundos que se guarda antes de decirla. */
  readonly wait?: number;
}
interface Request { readonly line: LineId; readonly due: number }

/**
 * El narrador. Es uno solo y nunca se pisa: lo que se le pide se forma y sale en orden. Suena desde archivos (así se oye también al abrir el
 * juego con doble clic) y, si uno falta, lo dice la voz en español del navegador, grave y despacio.
 */
export class Announcer {
  private readonly tapes = new Map<LineId, HTMLAudioElement>();
  private readonly missing = new Set<LineId>();
  private queue: Request[] = [];
  private busy = false;
  private timer = 0;
  private level = 0.9;
  /** Ya hubo un clic, un toque o una tecla: antes de eso los navegadores no dejan sonar nada. */
  private awake = false;
  /** Avisa cuántos segundos va a hablar, para que la música le haga lugar. */
  onSpeak: ((seconds: number) => void) | null = null;

  /** Espera el primer gesto en cualquier parte de la página. */
  listen(): () => void {
    if (typeof window === 'undefined') return () => undefined;
    const gestures = ['pointerdown', 'keydown', 'touchend'] as const;
    const wake = (): void => { this.unlock(); stop(); };
    const stop = (): void => gestures.forEach((gesture) => window.removeEventListener(gesture, wake, true));
    gestures.forEach((gesture) => window.addEventListener(gesture, wake, true));
    return stop;
  }
  unlock(): void {
    if (this.awake) return;
    this.awake = true;
    // Safari solo suelta los sonidos que se tocaron durante el gesto. Pedir las voces ahora hace que ya estén cuando se necesiten.
    this.tapes.forEach((tape) => tape.load());
    if (typeof speechSynthesis !== 'undefined') speechSynthesis.getVoices();
    this.pump();
  }
  /** De 0 a 1, como la barra de «Voces». Va arriba de todo lo demás. */
  setVolume(volume: number): void {
    this.level = volume <= 0 ? 0 : Math.min(1, 0.25 + volume * 0.95);
    this.tapes.forEach((tape) => { tape.volume = this.level; });
  }
  /** Trae por adelantado lo que se va a decir pronto. */
  warm(lines: readonly LineId[]): void { for (const line of lines) this.tape(line); }

  say(line: LineId, { wait = 0 }: SayOptions = {}): void {
    if (this.level === 0) return;
    this.queue.push({ line, due: performance.now() + wait });
    this.queue.sort((a, b) => a.due - b.due);
    this.pump();
  }
  /** Se cambió de pantalla: lo que estaba formado ya no se dice. */
  hush(): void { this.queue = []; window.clearTimeout(this.timer); }

  private tape(line: LineId): HTMLAudioElement | null {
    if (typeof Audio === 'undefined') return null;
    let tape = this.tapes.get(line);
    if (!tape) {
      tape = new Audio(lineUrl(line));
      tape.preload = 'auto';
      tape.volume = this.level;
      this.tapes.set(line, tape);
    }
    return tape;
  }

  private pump(): void {
    if (this.busy || !this.awake) return;
    window.clearTimeout(this.timer);
    const now = performance.now();
    this.queue = this.queue.filter(({ due }) => now - due < STALE_MS);
    const next = this.queue[0];
    if (!next) return;
    if (next.due > now) { this.timer = window.setTimeout(() => this.pump(), next.due - now); return; }
    this.queue.shift();
    this.busy = true;
    void this.utter(next.line).then(() => { this.busy = false; this.pump(); });
  }
  private async utter(line: LineId): Promise<void> {
    if (!this.missing.has(line)) {
      if (await this.playTape(line)) return;
      this.missing.add(line);
    }
    await this.read(wordsOf(line));
  }

  /** Dice si sonó. Termina cuando acaba la voz, aunque el eco siga. */
  private playTape(line: LineId): Promise<boolean> {
    const tape = this.tape(line);
    if (!tape) return Promise.resolve(false);
    return new Promise((resolve) => {
      let limit = window.setTimeout(() => finish(true), LONGEST_MS);
      const finish = (played: boolean): void => {
        window.clearTimeout(limit);
        tape.removeEventListener('error', broken);
        tape.removeEventListener('ended', over);
        resolve(played);
      };
      const broken = (): void => finish(false);
      const over = (): void => finish(true);
      if (tape.error) { finish(false); return; }
      tape.addEventListener('error', broken);
      tape.addEventListener('ended', over);
      tape.volume = this.level;
      tape.currentTime = 0;
      tape.play().then(() => {
        const voice = Math.max(0.4, (Number.isFinite(tape.duration) ? tape.duration : 2.2) - ECHO);
        this.onSpeak?.(voice);
        window.clearTimeout(limit);
        limit = window.setTimeout(over, voice * 1000);
      }, (reason: unknown) => {
        // Todavía no lo dejan sonar: la voz del navegador tampoco podría. Se vuelve a esperar un gesto.
        const forbidden = reason instanceof DOMException && reason.name === 'NotAllowedError';
        if (forbidden) { this.awake = false; this.listen(); }
        finish(forbidden);
      });
    });
  }

  /** Respaldo: la voz en español que tenga el equipo. */
  private read(text: string): Promise<void> {
    if (typeof speechSynthesis === 'undefined') return Promise.resolve();
    return new Promise((resolve) => {
      const voice = pickVoice(speechSynthesis.getVoices());
      const speech = new SpeechSynthesisUtterance(text);
      const limit = window.setTimeout(resolve, LONGEST_MS);
      const finish = (): void => { window.clearTimeout(limit); resolve(); };
      if (voice) speech.voice = voice;
      speech.lang = voice?.lang ?? 'es-MX';
      // Una voz de hombre ya es grave; a las demás se les baja más.
      speech.pitch = voice && isMale(voice) ? 0.5 : 0.35;
      speech.rate = 0.85;
      speech.volume = this.level;
      speech.onstart = () => this.onSpeak?.(text.length * 0.09);
      speech.onend = finish;
      speech.onerror = finish;
      speechSynthesis.speak(speech);
    });
  }
}

export const announcer = new Announcer();
