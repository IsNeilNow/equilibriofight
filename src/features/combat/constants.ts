export const FPS = 60;
export const STEP_MS = 1000 / FPS;
export const STAGE_HALF_WIDTH = 5.7;
export const MAX_SEPARATION = 6.4;
export const START_DISTANCE = 1.5;
export const PUSH_WIDTH = 0.98;
/** Caída de quien va volando por un golpe; los saltos tienen la suya en saltos.ts. */
export const GRAVITY = 0.0108;

export const ROUNDS_TO_WIN = 2;
export const METER_MAX = 300;
export const METER_BAR = 100;
export const EX_COST = METER_BAR;
export const BREAKER_COST = METER_BAR * 2;
export const ULTIMATE_COST = METER_BAR * 3;
export const SUPER_COST = METER_BAR;
/** Pantalla congelada al soltar un súper o el definitivo. */
export const SUPER_FREEZE = 44;
export const ULTIMATE_FREEZE = 56;
/** Modo MAX: gasta una barra, sube el daño y deja cancelar golpes y especiales sin límite. */
export const MAX_COST = METER_BAR;
export const MAX_FRAMES = 9 * 60;
export const MAX_DAMAGE = 1.2;
/** El oculto pide modo MAX activo, dos barras más y la vida en rojo. */
export const HIDDEN_COST = METER_BAR * 2;
export const HIDDEN_HEALTH = 0.3;
export const EX_DAMAGE = 1.35;
/** Pausa en el momento de carga de un especial, para que se entienda qué viene. */
export const SPECIAL_FREEZE = 11;
export const EX_FREEZE = 18;
/** Pausa cuando se rompe una parte del cuerpo: es lo que dura la radiografía. */
export const BREAK_FREEZE = 30;
/** Lo que duele un golpe aguantado con armadura. */
export const ARMOR_DAMAGE = 0.6;
export const MAX_CHAIN = 4;
export const GUARD_MAX = 100;
export const GUARD_BREAK_FRAMES = 100;
export const CHIP_RATIO = 0.12;

/** Cada golpe extra del combo resta 10 %, con un piso para que rematar siga valiendo la pena. */
export const SCALING_PER_HIT = 0.1;
export const SCALING_FLOOR = 0.2;
export const RED_HEALTH_RATIO = 0.35;
export const RED_HEALTH_DELAY = 200;
export const RED_HEALTH_PER_FRAME = 0.5;

export const INPUT_BUFFER_FRAMES = 8;
export const MOTION_WINDOW = 26;
export const LONG_MOTION_WINDOW = 48;
export const FATALITY_WINDOW = 150;
export const DOUBLE_TAP_WINDOW = 13;
export const CANCEL_WINDOW = 11;
export const MAX_JUGGLE = 7;
export const THROW_TECH_WINDOW = 9;
/** Golpear a quien está arrancando un ataque: más daño y más aturdimiento. */
export const COUNTER_DAMAGE = 1.2;
export const COUNTER_STUN = 7;
/** Bloquear en los primeros frames no gasta postura y da energía. */
export const PERFECT_BLOCK_WINDOW = 6;
export const PERFECT_BLOCK_METER = 18;
/** Frames que tiene para contraatacar quien bloqueó justo a tiempo. */
export const COUNTER_WINDOW = 14;
/** Momento del final del asalto en que ganador y vencido toman su pose. */
export const VERDICT_FRAME = 70;

export const INTRO_FRAMES = 120;
export const ROUND_END_FRAMES = 200;
export const FINISH_FRAMES = 9 * FPS;
export const DASH_FRAMES = 18;
export const DOWN_FRAMES = 34;
