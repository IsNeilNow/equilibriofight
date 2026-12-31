import type { CharacterId, DamageTierId, FatalityStep, ProjectileKind } from '../characters/types';
import type { PartId } from '../animation/piezas';
import type { ZoneDamage, ZoneId } from './anatomy';
import type { HitForce } from './damage';
import type { InputMemory } from './input';
import type { HeldView } from './llaves';
import type { StrikePath } from './trayectos';

export type HitRegion = 'high' | 'mid' | 'low';
export type Side = 0 | 1;

/** Máquina de estados del luchador. `t` = frames dentro del estado. */
export type FighterAction =
  | { kind: 'idle'; t: number }
  | { kind: 'walk'; t: number; dir: 1 | -1 }
  | { kind: 'crouch'; t: number }
  | { kind: 'block'; t: number; low: boolean }
  /** Se agacha, despega, vuela y cae. */
  | { kind: 'jump'; t: number; dir: -1 | 0 | 1; attacked: boolean; /** Despegó hacia atrás: su arco es otro. */ back?: boolean }
  /** Acaba de tocar el piso y se recompone. */
  | { kind: 'land'; t: number; back?: boolean }
  | { kind: 'dash'; t: number; dir: 1 | -1 }
  | { kind: 'attack'; t: number; moveId: string; hitsDone: number; contact: boolean; grabbed: boolean; ex: boolean; air: boolean; /** Sale de una carrera. */ rush: boolean; /** Viene de un golpe que entró. */ linked: boolean; /** Golpes que todavía aguanta. */ armor: number; /** Es la respuesta a un desvío: tiene su propia animación. */ counter?: boolean; /** Golpe en el aire: cuadros que llevaba de salto al empezarlo, y si iba hacia atrás. */ since?: number; back?: boolean }
  | { kind: 'hitstun'; t: number; duration: number; region: HitRegion; zone?: ZoneId; /** De dónde vino el golpe. */ from?: StrikePath }
  | { kind: 'blockstun'; t: number; duration: number; low: boolean; /** Bloqueó justo a tiempo: puede contraatacar. */ perfect?: boolean }
  | { kind: 'launched'; t: number; from?: StrikePath }
  | { kind: 'down'; t: number }
  | { kind: 'getup'; t: number }
  | { kind: 'dizzy'; t: number; duration: number }
  | { kind: 'held'; t: number; /** Cómo lo lleva quien lo sujeta. */ view?: HeldView }
  | { kind: 'taunt'; t: number }
  | { kind: 'victory'; t: number }
  /** Se acabó el tiempo y perdió de pie. */
  | { kind: 'defeat'; t: number }
  | { kind: 'intro'; t: number }
  | { kind: 'cinematic'; t: number; clip: string; /** Va en las manos del otro. */ view?: HeldView };

export interface FighterState {
  id: CharacterId;
  side: Side;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  recoverable: number;
  guard: number;
  meter: number;
  /** Frames que quedan de modo MAX; 0 = apagado. */
  max: number;
  wins: number;
  /** Daño acumulado en cada zona del cuerpo, como fracción de la vida máxima. */
  zones: ZoneDamage;
  /** Piezas que ya no tiene. */
  lost: PartId[];
  action: FighterAction;
  /** Golpes seguidos recibidos sin poder defenderse. */
  comboTaken: number;
  comboDamage: number;
  sinceHurt: number;
  sinceBlock: number;
  chain: string[];
  /** Últimos 5 movimientos usados: los lee la IA y la armadura del Pulpo. */
  recentMoves: string[];
  input: InputMemory;
  hidden: boolean;
}

export interface Projectile {
  id: number;
  owner: Side;
  kind: ProjectileKind;
  moveId: string;
  ex: boolean;
  x: number;
  y: number;
  vx: number;
  t: number;
}

export type CinematicKind = 'super' | 'ultimate' | 'oculto' | 'fatality';

export type MatchPhase =
  | { kind: 'intro'; t: number }
  | { kind: 'fight'; t: number }
  | { kind: 'roundEnd'; t: number; winner: Side | null }
  | { kind: 'finish'; t: number; winner: Side }
  | {
      kind: 'cinematic'; t: number; type: CinematicKind; attacker: Side; title: string;
      steps: readonly FatalityStep[]; duration: number; originX: number; targetX: number; gap: number; damage: number;
      /** Resto de la cámara lenta. */
      pace: number;
      /** Hacia dónde ataca y a qué altura estaba cada quien al empezar. */
      dir: 1 | -1; lift: readonly [attacker: number, victim: number];
    }
  | { kind: 'matchEnd'; t: number; winner: Side; fatality: boolean; /** El vencido quedó en el aire: falta que caiga. */ hanging: boolean };

/** Condiciones especiales de una pelea; sin ellas es un combate normal. Los pares son [jugador 1, jugador 2]. */
export interface MatchRules {
  /** Rounds que hay que ganar. */
  readonly rounds: number;
  /** Multiplica la vida máxima. */
  readonly vitality: readonly [number, number];
  /** Fracción de vida con la que empieza cada quien. */
  readonly start: readonly [number, number];
  readonly meter: readonly [number, number];
  /** Quién gana si se acaba el tiempo; null = el que tenga más vida. */
  readonly timeWinner: Side | null;
  /** Empuje lateral por frame. */
  readonly wind: number;
  /** El vencido cae y ya: sin «Acábalo» ni fatality. */
  readonly merciful: boolean;
  /** Los golpes fuertes pueden arrancar un antebrazo o una pantorrilla muy castigados. */
  readonly dismember: boolean;
  /** «¡Acábalo!» y fatalities al ganar. */
  readonly fatalities: boolean;
  /** Escenas del definitivo y del oculto; sin ellas pegan como un golpe directo. */
  readonly cinematics: boolean;
}
export const DEFAULT_RULES: MatchRules = { rounds: 2, vitality: [1, 1], start: [1, 1], meter: [0, 0], timeWinner: null, wind: 0, merciful: false, dismember: false, fatalities: true, cinematics: true };

export type MatchMode = 'versus' | 'historia' | 'practica';

export interface MatchState {
  rules: MatchRules;
  frame: number;
  mode: MatchMode;
  seed: number;
  round: number;
  timer: number;
  roundFrames: number;
  timerEnabled: boolean;
  /** Solo modo práctica: la vida se rellena al terminar cada combo. */
  infiniteHealth: boolean;
  hitstop: number;
  phase: MatchPhase;
  fighters: [FighterState, FighterState];
  projectiles: Projectile[];
  nextProjectileId: number;
}

export type GameEvent =
  | { type: 'hit'; x: number; y: number; dir: 1 | -1; /** Por dónde venía. */ from: StrikePath; damage: number; force: HitForce; heavy: boolean; blood: number; victim: Side; moveId: string; counter: boolean; zone: ZoneId; /** Daño extra por pegar donde ya duele (0..0.4). */ sore: number; /** Daño perdido por pegar con algo roto (0..0.4). */ weak: number; weakZone: ZoneId }
  /** Aguantó el golpe sin soltar su técnica. */
  | { type: 'armor'; victim: Side; x: number; y: number }
  /** Momento de carga de un especial: el mundo se detiene un instante para que se lea. */
  | { type: 'charge'; by: Side; moveId: string; ex: boolean }
  | { type: 'sever'; victim: Side; parts: readonly PartId[]; dir: 1 | -1 }
  | { type: 'broken'; victim: Side; zone: ZoneId; x: number; y: number }
  | { type: 'block'; x: number; y: number; dir: 1 | -1; force: HitForce; victim: Side; perfect: boolean }
  | { type: 'parry'; x: number; y: number; by: Side }
  /** Bloqueó justo a tiempo y respondió. */
  | { type: 'riposte'; x: number; y: number; by: Side }
  | { type: 'guardBreak'; x: number; y: number; victim: Side }
  | { type: 'breaker'; x: number; y: number; by: Side }
  | { type: 'throwTech'; x: number; y: number }
  | { type: 'swing'; heavy: boolean; by: Side }
  | { type: 'taunt'; by: Side }
  | { type: 'special'; by: Side; moveId: string; ex: boolean }
  | { type: 'max'; by: Side; x: number; y: number }
  | { type: 'maxEnd'; by: Side }
  | { type: 'super'; by: Side; moveId: string }
  | { type: 'jump' | 'land' | 'fall'; x: number; by: Side; /** Peso de quien salta o cae: 1 es un cuerpo medio. */ weight: number }
  | { type: 'wall'; x: number; y: number; dir: 1 | -1 }
  | { type: 'tier'; side: Side; tier: DamageTierId }
  | { type: 'round'; round: number; final: boolean }
  | { type: 'fight' }
  | { type: 'ko'; loser: Side; double: boolean; timeUp: boolean }
  | { type: 'finishHim' }
  | { type: 'cinematicStep'; step: FatalityStep; attacker: Side }
  | { type: 'cinematicStart'; cinematic: CinematicKind; title: string; attacker: Side }
  | { type: 'matchEnd'; winner: Side; fatality: boolean };
