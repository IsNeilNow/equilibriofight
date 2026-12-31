import type { PartId } from '../animation/piezas';

export type CharacterId = 'gato' | 'cuervo' | 'panda' | 'caballo' | 'perro' | 'pulpo' | 'oso' | 'mono' | 'tigre' | 'ajolote' | 'rana';

export type Direction = 'F' | 'B' | 'D' | 'U';
/** LP/HP puños, LK/HK patadas, BL bloqueo, TH agarre, SP especial directo, TA burla. */
export type Button = 'LP' | 'HP' | 'LK' | 'HK' | 'BL' | 'TH' | 'SP' | 'TA';
export type InputToken = Direction | Button;
/** Un paso del comando. Varios tokens en el mismo paso = pulsación simultánea. */
export type CommandStep = readonly InputToken[];
export type Command = readonly CommandStep[];

export type GuardLevel = 'alto' | 'medio' | 'bajo' | 'overhead' | 'imbloqueable';

export interface FrameData {
  readonly startup: number;
  readonly active: number;
  readonly recovery: number;
}

/** Caja orientada (OBB) relativa al luchador mirando a la derecha. x,y = centro; rot en grados. */
export interface HitBox {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly rot: number;
}

interface MoveBase {
  readonly id: string;
  readonly name: string;
  readonly command: Command;
  readonly frames: FrameData;
  readonly damage: number;
  readonly hitstun: number;
  readonly blockstun: number;
  readonly guardDamage: number;
  readonly level: GuardLevel;
  readonly hit: HitBox;
  /** Empuje [horizontal, vertical]. Vertical > 0 lanza al rival. */
  readonly push: readonly [number, number];
  readonly hits: number;
  readonly knockdown: boolean;
  /** Desplazamiento propio: velocidad por frame durante startup y active. */
  readonly drive: readonly [number, number];
}

export type ProjectileKind = 'media-luna' | 'plumas' | 'onda' | 'dragon' | 'tinta' | 'guante' | 'disco' | 'coco' | 'zarpazo' | 'ola' | 'sal';

/** N = sin dirección; DF y DB = abajo y adelante, abajo y atrás. */
export type Shortcut = 'N' | 'F' | 'B' | 'D' | 'DF' | 'DB';

export type SpecialEffect =
  | { readonly kind: 'golpe' }
  | { readonly kind: 'proyectil'; readonly projectile: ProjectileKind; readonly speed: number }
  | { readonly kind: 'parry'; readonly window: number; readonly strikes: boolean }
  | { readonly kind: 'agarre' };

export type NormalMove = MoveBase & { readonly kind: 'normal' };
export type AerialMove = MoveBase & { readonly kind: 'aereo' };
export type ThrowMove = MoveBase & { readonly kind: 'agarre' };
export type EnderMove = MoveBase & { readonly kind: 'remate' };
export type SpecialMove = MoveBase & {
  readonly kind: 'especial';
  readonly effect: SpecialEffect;
  /** Atajo: dirección + botón Especial. */
  readonly shortcut: Shortcut;
};
export type UltimateMove = MoveBase & { readonly kind: 'definitivo'; readonly tagline: string };

/** Súper de una barra: comando doble. Si el primer golpe entra, empieza su escena. */
export type SuperMove = MoveBase & { readonly kind: 'super' };
/** Superespecial oculto: solo sale en modo MAX y con poca vida. No aparece en la lista hasta descubrirlo. */
export type HiddenMove = MoveBase & { readonly kind: 'oculto'; readonly tagline: string; readonly hint: string; readonly steps: readonly FatalityStep[]; readonly duration: number };

export type Move = NormalMove | AerialMove | ThrowMove | EnderMove | SpecialMove | SuperMove | UltimateMove | HiddenMove;
export type MoveKind = Move['kind'];

export interface Combo {
  readonly id: string;
  readonly name: string;
  /** Comandos que pulsa el jugador, en orden. */
  readonly inputs: readonly Command[];
  /** Movimiento que sale en cada paso (mismo largo que inputs). */
  readonly moveIds: readonly string[];
}

export type FatalityProp =
  | 'yinyang' | 'rayo-ocular' | 'cuervos' | 'bambu' | 'estampida' | 'lanza'
  | 'tentaculos' | 'campana' | 'palma' | 'crater' | 'columna' | 'berimbau' | 'zarpas' | 'mascara' | 'sapo';

export type CameraShot = 'normal' | 'cerca' | 'rostro' | 'victima' | 'bajo' | 'cenital' | 'orbita' | 'lejos' | 'impacto' | 'vuelo' | 'duelo';

/** Lo que hay detrás durante un súper: el lugar, líneas de velocidad, el cielo abierto, el papel en blanco o el sello de la Fundación. */
export type CinemaWorld = 'lugar' | 'lado' | 'subida' | 'caida' | 'cielo' | 'blanco' | 'negro' | 'sello';
/** Primer plano a toda pantalla: los ojos o el grito de quien ataca, o la cara de quien recibe. */
export type CinemaPanel = 'mirada' | 'grito' | 'dolor';

/** Un paso de la secuencia. `at` = frame desde el inicio de la fatality. */
export interface FatalityStep {
  readonly at: number;
  readonly attacker?: string;
  readonly victim?: string;
  /** Destino [distancia al atacante, altura] de la víctima; se interpola hasta el siguiente paso. */
  readonly victimTo?: readonly [number, number];
  /** Avance del atacante desde su posición inicial. */
  readonly attackerTo?: readonly [number, number];
  readonly camera?: CameraShot;
  readonly prop?: FatalityProp;
  readonly blood?: number;
  readonly shake?: number;
  readonly xray?: boolean;
  readonly victimHidden?: boolean;
  /** Piezas que se desprenden en este paso; «todo» desarma lo que quede. */
  readonly sever?: readonly (PartId | 'todo')[];
  readonly caption?: string;
  /** Velocidad de la escena desde este paso: 0.4 = cámara lenta. */
  readonly slow?: number;
  /** Fondo desde este paso; se queda hasta que otro lo cambie. */
  readonly world?: CinemaWorld;
  /** Primer plano que tapa la escena mientras dura este paso. */
  readonly panel?: CinemaPanel;
  /** Corte de cine: los dos aparecen ya en su sitio, sin recorrer el camino. */
  readonly cut?: boolean;
  /** Frame de la animación por el que entra el atacante. */
  readonly skip?: number;
  /** La víctima va en las manos del atacante. */
  readonly hold?: boolean;
  /** Suelta el espectáculo propio del luchador (cuervos, pétalos, columnas…). */
  readonly show?: boolean;
  /** Mancha de sangre que se estampa detrás, 0..1. */
  readonly splash?: number;
}

export interface Fatality {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly command: Command;
  readonly duration: number;
  readonly steps: readonly FatalityStep[];
}

export interface FighterStats {
  readonly health: number;
  readonly walkSpeed: number;
  readonly dashSpeed: number;
  readonly guardRecovery: number;
  /** Multiplicador de daño causado. */
  readonly power: number;
}

export interface Palette {
  readonly primary: string;
  readonly secondary: string;
  readonly aura: string;
}

export interface DialogueLine {
  readonly speaker: 'self' | 'rival';
  readonly text: string;
}

export interface Character {
  readonly id: CharacterId;
  readonly name: string;
  readonly style: string;
  readonly motto: string;
  readonly stats: FighterStats;
  readonly palette: Palette;
  readonly moves: readonly Move[];
  readonly combos: readonly Combo[];
  readonly fatalities: readonly [Fatality, Fatality];
}

export type DamageTierId = 'ileso' | 'bajo' | 'medio' | 'alto' | 'critico';

export interface DamageTier {
  readonly id: DamageTierId;
  readonly label: string;
  /** Se activa cuando la vida perdida (0..1) alcanza este umbral. */
  readonly minDamage: number;
  readonly blood: number;
  readonly bruises: number;
  readonly tears: number;
  readonly fatigue: number;
}
