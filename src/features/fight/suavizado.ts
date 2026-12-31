import type { MatchState } from '../combat/state';

interface Spot { x: number; y: number }
/** Más que esto en un solo cuadro no es moverse, es aparecer en otro lado (otro combate, un remate): no se desliza. */
const LEAP = 0.6;
/** Pantallas de más de 70 cuadros por segundo. */
const FAST_MS = 14;
/** Lo que puede temblar el reloj del navegador alrededor de un cuadro exacto. */
const WOBBLE_MS = 1.2;

/**
 * La pelea se calcula a sesenta cuadros por segundo, siempre, para que sea igual en todas las computadoras. En una pantalla de
 * 144 eso se vería a saltitos desiguales, y en cámara lenta, peor. Aquí se recuerda dónde estaba cada quien un cuadro antes
 * y se dibuja el punto intermedio que toca. Solo cambia lo que se ve: la pelea no se entera.
 */
export class Smoother {
  private readonly before = new Map<Spot, Spot>();
  private span = 1000 / 60;

  /** Dónde está cada quien justo antes de que avance la pelea. */
  remember({ fighters, projectiles }: MatchState): void {
    this.before.clear();
    for (const thing of [...fighters, ...projectiles]) this.before.set(thing, { x: thing.x, y: thing.y });
  }

  /** Toma el ritmo de la pantalla. En una de sesenta devuelve cuadros exactos: así nunca toca uno de más ni uno de menos. */
  beat(elapsed: number, step: number): number {
    this.span += (Math.min(elapsed, 50) - this.span) * 0.1;
    return Math.abs(elapsed - step) < WOBBLE_MS ? step : elapsed;
  }

  /** Vale la pena: la pantalla va más rápido que la pelea, o la pelea va en cámara lenta. */
  helps(speed: number): boolean { return speed < 0.9 || this.span < FAST_MS; }

  /** Dibuja con cada quien en su punto intermedio (`part`: 0 = el cuadro de antes, 1 = el de ahora) y lo deja todo como estaba. */
  between(state: MatchState, part: number, draw: () => void): void {
    const moved: (readonly [thing: Spot, x: number, y: number])[] = [];
    if (part < 1) for (const thing of [...state.fighters, ...state.projectiles]) {
      const old = this.before.get(thing);
      if (!old || (old.x === thing.x && old.y === thing.y) || Math.abs(thing.x - old.x) > LEAP || Math.abs(thing.y - old.y) > LEAP) continue;
      moved.push([thing, thing.x, thing.y]);
      thing.x = old.x + (thing.x - old.x) * part;
      thing.y = old.y + (thing.y - old.y) * part;
    }
    try { draw(); } finally { for (const [thing, x, y] of moved) { thing.x = x; thing.y = y; } }
  }
}
