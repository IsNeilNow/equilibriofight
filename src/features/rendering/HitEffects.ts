import * as THREE from 'three';
import { graphics } from '../../shared/lib/equipo';
import { seeded } from '../../shared/lib/math';
import type { HitForce } from '../combat/damage';
import type { GameEvent } from '../combat/state';
import type { StrikePath } from '../combat/trayectos';
import type { View } from './campo';
import type { Effects } from './effects';
import { Strokes, type Ink } from './trazos';

/** Lo que se ve en el punto exacto donde entra un golpe, según su fuerza. Las distancias van en unidades del escenario y las prisas, por cuadro. */
export interface Splash {
  /** Estallido pintado y cuántos cuadros dura. */
  readonly star: number;
  readonly hold: number;
  /** Largo del destello blanco del contacto. */
  readonly flash: number;
  /** Gotas sueltas, de todos los tamaños, y gotas que salen disparadas como hilos. */
  readonly drops: number;
  readonly jets: number;
  readonly speed: number;
  /** Cuánto se abre el abanico: el golpe fuerte manda todo hacia el mismo lado. */
  readonly spread: number;
  /** Sacudida de la cámara, empujón hacia donde va el golpe y temblor de quien lo recibe mientras todo está detenido. */
  readonly shake: number;
  readonly kick: number;
  readonly tremble: number;
}
export const SPLASH: Readonly<Record<HitForce, Splash>> = {
  light: { star: 0.5, hold: 8, flash: 0.45, drops: 9, jets: 4, speed: 0.15, spread: 0.85, shake: 0.016, kick: 0.012, tremble: 0.02 },
  medium: { star: 0.7, hold: 10, flash: 0.62, drops: 13, jets: 7, speed: 0.19, spread: 0.7, shake: 0.034, kick: 0.028, tremble: 0.034 },
  heavy: { star: 0.98, hold: 13, flash: 0.95, drops: 15, jets: 11, speed: 0.25, spread: 0.5, shake: 0.075, kick: 0.07, tremble: 0.058 },
  brutal: { star: 1.12, hold: 14, flash: 1.3, drops: 22, jets: 18, speed: 0.31, spread: 0.42, shake: 0.13, kick: 0.11, tremble: 0.08 },
};
/** Hacia dónde sale lo que salpica según por dónde venía el golpe: ángulo sobre el piso, para quien pega a la derecha. */
export const AIM: Readonly<Record<StrikePath, number>> = { recto: 0.14, lado: 0.32, arriba: 1.12, abajo: -0.5, barrida: 0.42 };
export const heading = (dir: 1 | -1, from: StrikePath): number => (dir > 0 ? AIM[from] : Math.PI - AIM[from]);

type HitEvent = Extract<GameEvent, { type: 'hit' }>;
type BlockEvent = Extract<GameEvent, { type: 'block' }>;

/** Orilla de color y centro casi blanco. */
interface Heat { readonly edge: Ink; readonly core: Ink }
const WARM: Heat = { edge: [1, 0.62, 0.22], core: [1, 0.98, 0.9] };
const COLD: Heat = { edge: [0.3, 0.68, 1], core: [0.94, 0.99, 1] };
const LUCKY: Heat = { edge: [0.42, 0.92, 0.3], core: [0.97, 1, 0.9] };
const GOLD: Heat = { edge: [1, 0.74, 0.18], core: [1, 0.98, 0.82] };
export const HEATS = { warm: WARM, cold: COLD, lucky: LUCKY, gold: GOLD } as const;
export type HeatId = keyof typeof HEATS;
const INK: Ink = [0.05, 0.03, 0.09];

interface Spark { life: number; max: number; x: number; y: number; vx: number; vy: number; size: number; heat: Heat }
interface Glint { life: number; max: number; x: number; y: number; angle: number; size: number; heat: Heat }
interface Gust { life: number; max: number; x: number; y: number; angle: number; reach: number; size: number }

const SPARKS = 96;
const GLINTS = 6;
const GUSTS = 9;
/** Pedazos con que se dibuja cada arco de aire. */
const BENDS = 9;
/** Chispas por bloqueo. */
const STRUCK: Readonly<Record<HitForce, number>> = { light: 7, medium: 11, heavy: 17, brutal: 23 };
const FALL = 0.0062;
/** Formas de gota que se estiran bien: lágrima, hilo con cuentas e hilo curvo. */
const THREADS = [2, 0, 4, 0] as const;

/**
 * Los impactos: destello, sangre con dirección, chispas y aire comprimido. Todo sale de grupos de tamaño fijo que se reciclan solos y se
 * pinta de una vez en la tarjeta gráfica; aquí no se crea nada mientras se pelea.
 */
export class HitEffects {
  private readonly strokes = new Strokes(900, 27);
  private readonly sparks: Spark[] = Array.from({ length: SPARKS }, () => ({ life: 0, max: 1, x: 0, y: 0, vx: 0, vy: 0, size: 0, heat: WARM }));
  private readonly glints: Glint[] = Array.from({ length: GLINTS }, () => ({ life: 0, max: 1, x: 0, y: 0, angle: 0, size: 0, heat: WARM }));
  private readonly gusts: Gust[] = Array.from({ length: GUSTS }, () => ({ life: 0, max: 1, x: 0, y: 0, angle: 0, reach: 0, size: 0 }));
  private readonly turns = { spark: 0, glint: 0, gust: 0 };
  private readonly rnd = seeded(2077);
  /** Sin tarjeta gráfica salen menos: a ese tamaño ya no se distinguen. */
  private readonly share = graphics().lite ? 0.75 : 1;

  constructor(private readonly effects: Effects) {}
  get mesh(): THREE.Object3D { return this.strokes.mesh; }

  /** `onHit` y `onHeavyHit`. `hurt` = cuánta vida ha perdido ya, 0..1: quien viene golpeado sangra más. */
  hit({ x, y, dir, from, force, heavy, counter, blood }: HitEvent, hurt: number): Splash {
    const splash = SPLASH[force];
    const angle = heading(dir, from);
    this.effects.burst(heavy ? 'fuerte' : 'golpe', x, y, splash.star, splash.hold);
    this.glint(x, y, angle, splash.flash * (counter ? 1.25 : 1), counter ? 'cold' : 'warm');
    this.splash(x, y, angle, splash, blood, 0.7 + hurt * 0.8);
    // El fuerte trae su propio abanico, más grande (`bleed`); a los demás les toca uno corto que se va enseguida.
    if (!heavy) this.effects.fan(x + dir * 0.04, y, dir, (force === 'medium' ? 0.72 : 0.5) * (0.85 + hurt * 0.5), AIM[from] * 0.6, force === 'medium' ? 14 : 11);
    return splash;
  }

  /** `onBlock`: chispas que rebotan hacia quien pegó y aire que se aplasta contra la guardia. Ni una gota. */
  block({ x, y, dir, force, perfect }: BlockEvent): void {
    const heat: HeatId = perfect ? 'lucky' : 'cold';
    const strong = force === 'heavy' || force === 'brutal';
    this.effects.burst(perfect ? 'parry' : 'bloqueo', x, y, perfect ? 1 : strong ? 0.66 : 0.46, perfect ? 13 : 9);
    this.glint(x, y, Math.PI / 2 + dir * 0.18, SPLASH[force].flash * 0.8, heat);
    this.scatter(x, y, dir > 0 ? Math.PI - 0.55 : 0.55, STRUCK[force] + (perfect ? 9 : 0), heat, strong ? 0.2 : 0.15);
    this.gust(x, y, dir > 0 ? 0 : Math.PI, strong ? 0.85 : 0.6, strong ? 3 : 2);
  }

  /** `SENTENCIA` y los golpes de los súper: sale más, sube en arcos y cae a un lado de los dos, donde no los tapa. */
  scene(x: number, y: number, dir: 1 | -1, blood: number, near: number): void {
    const power = Math.min(1, blood / 150);
    const angle = heading(dir, 'recto');
    const size = 0.55 + near * 0.45;
    this.glint(x, y, angle, (0.8 + power * 0.7) * near, 'warm');
    const count = (10 + power * 16) * this.share;
    // Hilos que cruzan el aire, y gotas pesadas que se levantan y caen al piso más tarde.
    this.effects.fling({ x: x + dir * 0.08, y, angle, spread: 0.5, count, speed: 0.2 + power * 0.12, size: [0.012 * size, 0.032 * size], drag: 0.93, shapes: THREADS });
    this.effects.fling({ x: x + dir * 0.12, y, angle: angle + dir * 0.75, spread: 0.55, count: count * 0.7, speed: 0.1 + power * 0.07, size: [0.02 * size, 0.062 * size], drag: 0.992 });
  }

  private splash(x: number, y: number, angle: number, { drops, jets, speed, spread }: Splash, blood: number, wet: number): void {
    const { effects, share } = this;
    effects.fling({ x, y, angle, spread, count: (drops * wet + blood * 0.5) * share, speed: speed * 0.62, size: [0.013, 0.052], drag: 0.965 });
    effects.fling({ x, y, angle, spread: spread * 0.42, count: (jets * wet + blood * 0.3) * share, speed, size: [0.013, 0.032], drag: 0.915, shapes: THREADS });
  }

  /** Puñado de chispas hacia un lado; una de cada cuatro se escapa por encima. */
  scatter(x: number, y: number, angle: number, count: number, heat: HeatId, speed = 0.17): void {
    for (let i = 0; i < Math.round(count * this.share); i++) {
      const spark = this.sparks[this.turns.spark++ % SPARKS]!;
      const loose = i % 4 === 3;
      const a = (loose ? Math.PI / 2 : angle) + (this.rnd() + this.rnd() - 1) * (loose ? 1.5 : 1.05);
      const pace = speed * (0.35 + this.rnd() * 0.95);
      Object.assign(spark, { life: 1, max: 11 + this.rnd() * 17, x, y: y + (this.rnd() - 0.5) * 0.12, vx: Math.cos(a) * pace, vy: Math.sin(a) * pace + 0.02, size: 0.02 + this.rnd() ** 2 * 0.032, heat: HEATS[heat] });
    }
  }
  /** Destello del contacto: una aguja de luz en la línea del golpe y otra que la cruza. */
  glint(x: number, y: number, angle: number, size: number, heat: HeatId): void {
    Object.assign(this.glints[this.turns.glint++ % GLINTS]!, { life: 1, max: 5 + size * 2.4, x, y, angle, size, heat: HEATS[heat] });
  }
  /** Arcos de aire que se abren desde el contacto. */
  gust(x: number, y: number, angle: number, size: number, count: number): void {
    for (let i = 0; i < count; i++) Object.assign(this.gusts[this.turns.gust++ % GUSTS]!, { life: 1 + i * 0.24, max: 6 + i, x, y, angle, reach: 0.16 + i * 0.09, size: size * (1 - i * 0.14) });
  }

  wipe(): void {
    for (const item of [...this.sparks, ...this.glints, ...this.gusts]) item.life = 0;
    this.strokes.clear();
  }

  update(delta: number, view: View): void {
    const { strokes } = this;
    strokes.begin(view.height / view.lines);
    for (const gust of this.gusts) if (gust.life > 0) this.drawGust(gust, delta);
    for (const glint of this.glints) if (glint.life > 0) this.drawGlint(glint, delta);
    for (const spark of this.sparks) if (spark.life > 0) this.drawSpark(spark, delta);
    strokes.end();
  }

  private drawSpark(spark: Spark, delta: number): void {
    spark.life -= delta / spark.max;
    if (spark.life <= 0) return;
    spark.vx *= 0.955 ** delta;
    spark.vy = spark.vy * 0.965 ** delta - FALL * delta;
    spark.x += spark.vx * delta;
    spark.y += spark.vy * delta;
    if (spark.y < 0.02 && spark.vy < 0) { spark.y = 0.02; spark.vy *= -0.42; spark.vx *= 0.7; }
    const { x, y, vx, vy, size, heat, life } = spark;
    // La cola mide lo que corre: rápida es una raya; lenta, una astilla.
    const pace = Math.hypot(vx, vy) || 1e-6;
    const long = 0.03 + pace * 2.3;
    const [ux, uy] = [vx / pace, vy / pace];
    const wide = size * Math.min(1, life * 1.8);
    /** Aguja con punta en los dos lados: la parte gorda va cerca de la cabeza. */
    const needle = (tail: number, w: number, ink: Ink, alpha: number): void => {
      const [kx, ky] = [x - ux * long * 0.26, y - uy * long * 0.26];
      this.strokes.line(x - ux * tail, y - uy * tail, kx, ky, 0, w, ink, alpha, alpha, true);
      this.strokes.line(kx, ky, x + ux * w * 0.8, y + uy * w * 0.8, w, 0, ink, alpha, alpha, true);
    };
    needle(long, wide * 1.9, INK, 0.7);
    needle(long * 0.96, wide * 1.25, heat.edge, 1);
    needle(long * 0.66, wide * 0.7, heat.core, 1);
  }

  private drawGlint(glint: Glint, delta: number): void {
    const { x, y, angle, size, heat, max } = glint;
    const t = 1 - Math.min(1, glint.life);
    // Sale de un golpe a su largo completo y se adelgaza hasta desaparecer.
    const long = size * (0.62 + 0.38 * Math.min(1, t * 3.2));
    const wide = size * 0.15 * (1 - t) ** 0.8;
    const needle = (a: number, length: number, k: number): void => {
      const [ex, ey] = [x + Math.cos(a) * length, y + Math.sin(a) * length];
      this.strokes.line(x, y, ex, ey, wide * k * 1.7, 0, heat.edge, 0.7);
      this.strokes.line(x, y, x + (ex - x) * 0.86, y + (ey - y) * 0.86, wide * k, 0, heat.core, 1);
    };
    this.strokes.glow(x, y, size * 0.42 * (1 - t * 0.5), heat.edge, 0.55 * (1 - t), 14);
    needle(angle, long, 1);
    needle(angle + Math.PI, long * 0.55, 1);
    needle(angle + Math.PI / 2, long * 0.42, 0.75);
    needle(angle - Math.PI / 2, long * 0.42, 0.75);
    glint.life -= delta / max;
  }

  private drawGust(gust: Gust, delta: number): void {
    gust.life -= delta / gust.max;
    // Los de atrás esperan su turno.
    if (gust.life <= 0 || gust.life > 1) return;
    const { x, y, angle, reach, size } = gust;
    const t = 1 - gust.life;
    const radius = (reach + (1 - (1 - t) ** 2.2) * 0.6) * size;
    const open = 0.95 - t * 0.2;
    const at = (k: number): readonly [number, number] => [x + Math.cos(angle + (k * 2 - 1) * open) * radius, y + Math.sin(angle + (k * 2 - 1) * open) * radius * 1.12];
    const thick = (k: number, grow: number): number => 0.085 * size * grow * (1 - t) ** 1.1 * Math.sin(Math.PI * k) ** 0.8;
    for (const [ink, grow, alpha] of [[INK, 1.75, 0.35], [COLD.core, 1, 0.9]] as const) {
      for (let i = 0; i < BENDS; i++) {
        const [k0, k1] = [i / BENDS, (i + 1) / BENDS];
        const [a, b] = [at(k0), at(k1)];
        this.strokes.line(a[0], a[1], b[0], b[1], thick(k0, grow), thick(k1, grow), ink, alpha * gust.life ** 0.8, alpha * gust.life ** 0.8, true);
      }
    }
  }
}
