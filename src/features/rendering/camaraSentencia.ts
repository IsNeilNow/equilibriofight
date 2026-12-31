import { clamp, degToRad, lerp } from '../../shared/lib/math';
import type { CameraShot, CharacterId } from '../characters/types';
import type { SentencePhase } from '../combat/sentencia';
import type { FighterState, MatchState } from '../combat/state';
import { LENS_TAN, type Orbit } from './hondura';
import type { Framing } from './view';

/**
 * Cómo se filma un plano. Los ángulos van en grados: `yaw` positivo se asoma por el lado hacia donde mira quien ataca (se le ve de frente) y
 * negativo por el otro (se le ve la cara a quien recibe). `turn` y `push` son lo que gira y se acerca en cada cuadro: la cámara nunca está quieta.
 */
interface Setup {
  readonly at: 'medio' | 'atacante' | 'victima';
  readonly dx: number;
  readonly y: number;
  readonly height: number;
  readonly roll: number;
  readonly yaw: number;
  readonly pitch: number;
  readonly turn: number;
  readonly push: number;
  /** Corte: aparece ya en su sitio. Si no, llega planeando. */
  readonly cut: boolean;
  /** Primer plano: `y` se cuenta desde el centro de la cabeza. */
  readonly face: boolean;
}
const setup = (at: Setup['at'], y: number, height: number, yaw: number, pitch: number, turn: number, rest: Partial<Setup> = {}): Setup => ({ at, y, height, yaw, pitch, turn, dx: 0, roll: 0, push: 0.0016, cut: true, face: false, ...rest });
const SETUPS: Readonly<Record<CameraShot, Setup>> = {
  normal: setup('medio', 1.18, 3.45, -9, 3, 0.13, { cut: false }),
  cerca: setup('medio', 1.28, 2.75, 15, 2, -0.12),
  rostro: setup('atacante', -0.22, 1.5, 12, -3, -0.07, { dx: 0.08, roll: -2, face: true }),
  victima: setup('victima', 1.3, 2.55, -20, 2, 0.14, { roll: 2 }),
  bajo: setup('atacante', 1.3, 2.75, 17, -9, -0.1, { dx: 0.3, roll: -3 }),
  cenital: setup('victima', 0.6, 3.1, -12, 21, 0.12, { roll: 3 }),
  orbita: setup('medio', 1.22, 3, -25, 4, 0.55),
  lejos: setup('medio', 1.45, 4.2, 12, 5, -0.1, { cut: false }),
  impacto: setup('victima', 1.35, 2.5, -19, -4, 0.2, { roll: 4 }),
  vuelo: setup('medio', 1.35, 3.5, 18, -8, -0.12, { roll: -4 }),
  duelo: setup('medio', 1.2, 3.2, 0, 1, 0.1, { cut: false }),
};
/** Los dos frente a frente, y la cámara que se les acerca mientras todo se apaga. */
const OPENING = setup('medio', 1.25, 0, -11, 3, 0.16, { cut: false, push: 0 });
/** La pose que queda después del último golpe: media vuelta alrededor, casi detenida. */
const AFTERMATH = setup('medio', 1.12, 2.95, 24, -3, -0.46, { push: 0.0035 });
/** Quien ganó, visto desde abajo. */
const HERO = setup('atacante', 1.36, 2.7, 15, -8, -0.045, { dx: 0.12, push: 0.0006, cut: false });
/** Antes de quedarse con quien ganó, se ve lo que hizo. */
const VERDICT = setup('medio', 1.2, 2.9, -13, -5, 0.09);
const VERDICT_FRAMES = 84;
/** Detrás de ellas la cámara no se pega: se les ve de cuerpo entero o de frente. */
const FROM_THE_FRONT: ReadonlySet<CharacterId> = new Set(['gato', 'caballo', 'ajolote']);
/** Lo que ocupa un cuerpo a cada lado de su centro. */
const HALF = 0.85;
/** Cuánto se acerca al empezar. */
const ZOOM = 1.3;
/** Lo que el lugar se deja ver mientras manda la sentencia: la oscuridad va detrás de los dos. */
const VEIL = 0.7;
const [MOST_YAW, LOW_PITCH, HIGH_PITCH] = [28, -11, 24];
/** Golpes que van a las piernas: ahí el cuadro baja hasta el piso, o no se entiende qué pasó. */
const LOW_BLOWS = /^(dhk|dlk|lk)$/;
const LEGS = /^(pierna|pie|muslo)/;
/** Desde cuántos cuadros antes se prepara el cuadro, y cuánto se queda. */
const LOW_BEFORE = 14;
const LOW_AFTER = 34;
/** Parte del alto que queda entre las franjas negras, del centro a la orilla. */
const VISIBLE = 0.41;
/** Lo más bajo que baja la cámara, para no meterse en el piso. */
const KNEE = 0.42;

interface Shot { readonly x: number; readonly y: number; readonly height: number; readonly roll: number; readonly yaw: number; readonly pitch: number }
/** Hasta dónde está pintado el lugar, a cada lado del centro. */
const PAINTED = 10;
/** En una esquina la cámara solo se asoma hacia adentro, sin atravesar las paredes: gira hacia afuera nada más lo que alcanza el lugar. */
export function indoors(yaw: number, x: number, height: number, aspect: number, walls: number): number {
  const half = Math.atan(aspect * LENS_TAN * 1.05);
  const away = height / 2 / LENS_TAN;
  // Con giro negativo la cámara mira hacia la derecha.
  const out = yaw < 0 ? x : -x;
  let turn = Math.min(Math.abs(yaw), Math.max(0, 55 - (half * 180) / Math.PI));
  while (turn > 0 && -out + away * Math.sin(degToRad(turn)) > walls - 0.5) turn -= 0.5;
  while (turn > 0 && out + away * (Math.cos(degToRad(turn)) * Math.tan(half + degToRad(turn)) - Math.sin(degToRad(turn))) > PAINTED) turn -= 0.5;
  return Math.sign(yaw) * Math.max(0, turn);
}

/** Centro de una cabeza, o nada si ya no está. */
export type Head = { readonly x: number; readonly y: number } | null;

/** Filma la sentencia: decide el encuadre, cuánto gira la cámara y cuánta profundidad se ve. */
export class SentenceCamera {
  private deep = 0;
  private dark = 0;
  private yaw = 0;
  private pitch = 0;
  private age = 0;
  private key = '';
  private from = 3.6;
  /** Cuadros que lleva en esta fase. */
  private since = 0;
  private last: SentencePhase = 'idle';
  phase: SentencePhase = 'idle';
  /** Distancia del centro a las paredes de los lados. */
  walls = 30;

  get rolling(): boolean { return this.deep > 0; }
  get orbit(): Orbit | null { return this.deep > 0 ? { yaw: this.yaw, pitch: this.pitch, deep: this.deep } : null; }
  /** Cuánto se oscurece el lugar detrás de los luchadores. */
  get veil(): number { return this.dark * VEIL; }
  /** Listo para otra pelea. */
  reset(): void { Object.assign(this, { deep: 0, dark: 0, yaw: 0, pitch: 0, age: 0, key: '', since: 0, last: 'idle', phase: 'idle' }); }

  /** ¿Lo que está pasando pasa a ras del piso? */
  private low({ phase }: MatchState): boolean {
    if (this.phase === 'victory' || phase.kind !== 'cinematic') return false;
    return phase.steps.some((s) => s.at - LOW_BEFORE <= phase.t && phase.t <= s.at + LOW_AFTER && (s.victim === 'hit-leg' || s.victim === 'hit-low' || s.sever?.some((part) => LEGS.test(part)) || (s.attacker !== undefined && LOW_BLOWS.test(s.attacker))));
  }

  private choose({ phase }: MatchState): { readonly plan: Setup; readonly key: string } {
    if (this.phase === 'dramatic_zoom') return { plan: { ...OPENING, height: Math.max(2.7, this.from / ZOOM) }, key: 'acerca' };
    if (this.phase === 'impact_slowmo') return { plan: AFTERMATH, key: 'queda' };
    if (this.phase === 'victory' && this.since < VERDICT_FRAMES) return { plan: VERDICT, key: 'juicio' };
    if (this.phase === 'victory' || phase.kind !== 'cinematic') return { plan: HERO, key: 'gana' };
    const step = [...phase.steps].reverse().find((s) => s.at <= Math.max(0, phase.t) && s.camera) ?? phase.steps[0]!;
    return { plan: SETUPS[step.camera ?? 'normal'], key: `${step.at}` };
  }

  /**
   * Mueve el encuadre un cuadro. `heads` = dónde está la cabeza de cada lado, si sigue en su sitio; `delta` va en tiempo de reloj: en cámara lenta los
   * luchadores casi se detienen, pero la cámara sigue girando.
   */
  film(state: MatchState, framing: Framing, heads: readonly [Head, Head], aspect: number, delta: number): void {
    const { phase } = state;
    const side = phase.kind === 'cinematic' ? phase.attacker : phase.kind === 'matchEnd' ? phase.winner : 0;
    const attacker = state.fighters[side];
    const victim = state.fighters[side === 0 ? 1 : 0];
    if (this.key === '') this.from = framing.height;
    if (this.phase !== this.last) { this.last = this.phase; this.since = 0; } else this.since += delta;
    const { plan, key } = this.choose(state);
    const fresh = key !== this.key;
    if (fresh) { this.key = key; this.age = 0; } else this.age += delta;
    const dir = phase.kind === 'cinematic' ? phase.dir : attacker.facing;
    const goal = this.compose(plan, attacker, victim, dir, side === 0 ? heads : [heads[1], heads[0]], aspect, this.low(state));
    const k = fresh && plan.cut ? 1 : 1 - (1 - (this.phase === 'dramatic_zoom' ? 0.075 : 0.13)) ** Math.max(0.2, delta);
    framing.x = lerp(framing.x, goal.x, k);
    framing.y = lerp(framing.y, goal.y, k);
    framing.height = lerp(framing.height, goal.height, k);
    framing.roll = lerp(framing.roll, goal.roll, k);
    this.yaw = lerp(this.yaw, goal.yaw, k);
    this.pitch = lerp(this.pitch, goal.pitch, k);
    this.deep = Math.min(1, this.deep + delta / 26);
    this.dark = Math.min(1, this.dark + delta / 20);
    // Muy abajo, el piso taparía la escena.
    const away = framing.height * 1.67;
    this.pitch = Math.max(this.pitch, Math.asin(clamp((KNEE - framing.y) / away, -0.9, 0)));
  }

  private compose(plan: Setup, attacker: FighterState, victim: FighterState, dir: 1 | -1, [mine, his]: readonly [Head, Head], aspect: number, low = false): Shot {
    const { age } = this;
    const push = 1 - Math.min(0.22, age * plan.push);
    // En pantallas angostas el plano se abre para que quepan los dos.
    const narrow = clamp((16 / 9) / aspect, 1, 1.8);
    const shy = FROM_THE_FRONT.has(attacker.id);
    const turned = plan.at === 'victima' && shy ? -plan.yaw * 0.7 : plan.yaw;
    const swing = clamp(turned + plan.turn * age, -MOST_YAW, MOST_YAW) * dir;
    const pose = (x: number, y: number, height: number): Shot => ({ x, y, height, roll: degToRad(plan.roll * dir), yaw: degToRad(indoors(swing, x, height, aspect, this.walls)), pitch: degToRad(clamp(plan.pitch, LOW_PITCH, HIGH_PITCH)) });
    if (plan.face) {
      const head = mine ?? { x: attacker.x, y: attacker.y + 1.9 };
      return pose(head.x + plan.dx * dir, head.y + plan.y, plan.height * narrow * push);
    }
    const alone = plan.at === 'atacante' || victim.hidden;
    const middle = (attacker.x + victim.x) / 2;
    const x = (alone ? attacker.x : plan.at === 'victima' ? lerp(victim.x, middle, 0.45) : middle) + plan.dx * dir;
    const floor = Math.max(0, alone ? attacker.y : plan.at === 'victima' ? victim.y : (attacker.y + Math.max(0, victim.y)) / 2);
    let y = floor + plan.y;
    let height = plan.height * narrow * push;
    if (!alone) {
      // Los dos enteros a lo ancho: nadie cortado a la mitad en la orilla.
      const reach = Math.max(Math.abs(attacker.x - x), Math.abs(victim.x - x)) + HALF;
      height = Math.max(height, (reach * 2) / aspect);
      if (plan.at === 'medio') height += Math.max(0, Math.abs(victim.y - attacker.y) + 2.5 - height) * 0.8;
    }
    // Nadie pierde la cabeza porque se la corte el cuadro.
    const tops = [mine, alone ? null : his].flatMap((head) => (head ? [head.y] : []));
    const over = clamp(Math.max(0, ...tops) + 0.38 - (y + height * 0.44), 0, 2);
    y += over * 0.7;
    height += over * 0.6;
    // Los pies también cuentan: se abre un poco y baja hasta que se vea dónde pisan.
    if (low) {
      height = Math.max(height, 2.95 * narrow);
      y = Math.min(y, floor - 0.14 + height * VISIBLE);
    }
    return pose(x, y, height);
  }
}
