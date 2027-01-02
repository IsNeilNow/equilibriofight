import type { SongId } from '../../audio/songs';
import type { CharacterId } from '../../characters/types';
import type { Mood } from '../../rendering/mood';
import type { StageId, Weather } from '../../rendering/stages';
import type { SignId, Tone } from '../emociones';
import type { Feeling } from '../escena/Fondo';

/** Cada crónica pertenece a un luchador; «alianza» cruza sus caminos y «marea» es la campaña final con todos. */
export type ChronicleId = CharacterId | 'alianza' | 'marea';

/** Nombre de un actor en escena: casi siempre el del animal, a veces un alias (`chico`, `kla`…). */
export type Slot = string;
export type { Tone } from '../emociones';
export type Shot = 'bajo' | 'cerca' | 'cara' | 'dos' | 'plano' | 'lejos' | 'suelo';
export const PROPS = ['carta', 'cinta', 'tinta', 'lampara', 'te', 'pergamino', 'corona', 'medalla', 'guante', 'nota', 'moneda', 'sombrero', 'mascara', 'foto', 'libreta', 'lista', 'papel', 'cascabel', 'familia', 'reloj', 'silla', 'arroz', 'libro', 'rosa', 'hoja'] as const;
export type PropId = (typeof PROPS)[number];

/** Los dos momentos pintados de cada quien: el que lo marcó y el que se lo quitó de encima. */
export const MOMENTS = ['origen', 'verdad'] as const;
export type Moment = (typeof MOMENTS)[number];

export interface Casting {
  readonly slot: Slot;
  readonly id: CharacterId;
  readonly x: number;
  /** Entra caminando desde el borde más cercano. */
  readonly walks: boolean;
  /** Entra corriendo. */
  readonly runs: boolean;
  readonly size: 'normal' | 'chico' | 'grande';
  readonly ink: boolean;
  readonly hurt: boolean;
  readonly back: boolean;
  /** Giro de tono en grados: otro animal de la misma especie. */
  readonly hue: number;
  /** Con canas. */
  readonly gray: boolean;
  readonly name: string;
}

export type Step =
  | { readonly do: 'lugar'; readonly stage: StageId; readonly mood: Mood; readonly weather: Weather | null }
  | { readonly do: 'musica'; readonly song: SongId }
  | { readonly do: 'silencio' | 'negro' | 'tiembla' | 'destello' | 'quita' }
  | { readonly do: 'titulo'; readonly text: string }
  | { readonly do: 'espera'; readonly seconds: number }
  | { readonly do: 'sonido'; readonly name: string }
  | { readonly do: 'actor'; readonly cast: Casting }
  | { readonly do: 'sale' | 'cae' | 'levanta' | 'aura'; readonly slot: Slot }
  | { readonly do: 'va' | 'corre' | 'salta'; readonly slot: Slot; readonly x: number }
  /** Un intercambio coreografiado: quien ataca entra, pega y el otro reacciona. */
  | { readonly do: 'ataca'; readonly slot: Slot; readonly target: Slot; readonly clip: string; readonly answer: 'encaja' | 'cae' | 'bloquea' }
  /** Plano de viaje: recorre un lugar en perspectiva hacia la cámara. */
  | { readonly do: 'viaja'; readonly cast: Casting; readonly stage: StageId; readonly mood: Mood; readonly weather: Weather | null }
  | { readonly do: 'hace'; readonly slot: Slot; readonly clip: string }
  /** Signo de historieta sobre la cabeza; null = a todos. */
  | { readonly do: 'signo'; readonly slot: Slot | null; readonly sign: SignId }
  /** El lugar desaparece y queda el ánimo. */
  | { readonly do: 'fondo'; readonly feeling: Feeling; readonly slot: Slot | null }
  /** Caída de comedia: patas arriba y de vuelta. */
  | { readonly do: 'zukon'; readonly slot: Slot | null }
  /** Chistes con su ritmo: se raya el disco, cantan los grillos o cae el redoble. */
  | { readonly do: 'gag'; readonly gag: Gag }
  | { readonly do: 'camara'; readonly shot: Shot; readonly slot: Slot | null }
  | { readonly do: 'objeto'; readonly prop: PropId; readonly text: string }
  /** Página de manga en tinta y papel, para lo que cambia la historia. */
  | { readonly do: 'vineta'; readonly panels: readonly VinetaPanel[]; readonly text: string }
  /** La última hoja del Pergamino, y lo que alguien escribe en ella. null = entre todos. */
  | { readonly do: 'escribe'; readonly id: CharacterId | null; readonly text: string }
  /** El mundo que amanece después: su lámina a pantalla completa y su nombre. */
  | { readonly do: 'mundo'; readonly id: CharacterId; readonly text: string }
  /** Lámina a pantalla completa mientras siguen hablando: se queda hasta `quita`, el telón u otro lugar. */
  | { readonly do: 'lamina'; readonly id: CharacterId; readonly moment: Moment }
  /** Página de historieta: cada cosa que se dice descubre la viñeta que sigue. Se queda hasta `quita`, el telón, otro lugar u otra página. */
  | { readonly do: 'pagina'; readonly layout: LayoutId; readonly panels: readonly string[] }
  | { readonly do: 'narra'; readonly text: string }
  /** `slot` null = voz fuera de cuadro. */
  | { readonly do: 'dice'; readonly slot: Slot | null; readonly name: string; readonly tone: Tone; readonly text: string };

/** Acomodos de página, y de qué forma es cada hueco: G pantalla completa, D casi cuadrada, A ancha, B alta, R tira. */
export const LAYOUTS = { g: ['G'], d: ['D', 'D'], ab: ['A', 'B'], ba: ['B', 'A'], t: ['B', 'B', 'B'], i: ['D', 'R', 'R'], e: ['R', 'R', 'D'], c: ['R', 'R', 'R', 'R'] } as const;
export type LayoutId = keyof typeof LAYOUTS;
export type PanelShape = (typeof LAYOUTS)[LayoutId][number];

export const PLANOS = ['mirada', 'grito', 'dolor'] as const;
export interface VinetaPanel { readonly id: CharacterId; readonly shot: (typeof PLANOS)[number] }

export const GAGS = ['disco', 'grillos', 'redoble', 'trombon', 'fanfarria'] as const;
export type Gag = (typeof GAGS)[number];

export const RULES = ['herido', 'contrarreloj', 'resiste', 'unico', 'furia', 'gigante', 'viento'] as const;
export type RuleId = (typeof RULES)[number];

export interface StoryFight {
  /** Quién pelea del lado del jugador. */
  readonly hero: CharacterId;
  /** Uno tras otro, sin descanso, si hay más de uno. */
  readonly rivals: readonly { readonly id: CharacterId; readonly ink: boolean }[];
  readonly stage: StageId;
  readonly mood: Mood;
  readonly weather: Weather | null;
  readonly rules: readonly RuleId[];
  readonly harder: number;
}
/** Lo que está en juego antes de cada pelea: por qué pelea uno y por qué no se quita el otro. */
export interface Motive { readonly hero: string; readonly rival: string }
export interface Chapter {
  readonly title: string;
  readonly subtitle: string;
  readonly motive: Motive;
  readonly before: readonly Step[];
  readonly fight: StoryFight;
  readonly after: readonly Step[];
}
export interface Chronicle {
  readonly id: ChronicleId;
  readonly chapters: readonly Chapter[];
  /** De dónde viene: una película sin pelea antes del primer capítulo. Las campañas no la llevan. */
  readonly origin: Film | null;
  /** Tres por peleador, según la dificultad: el deseo, el regreso y la verdad. Las campañas tienen uno. */
  readonly endings: readonly Film[];
}
export interface Film { readonly title: string; readonly subtitle: string; readonly steps: readonly Step[] }
/** Cuál de los finales: 0 el deseo, 1 el regreso, 2 la verdad. */
export type Rank = 0 | 1 | 2;

/** Las tres torres, por el número de pisos. */
export const TOWER_SIZES = [5, 9, 11] as const;
export type TowerSize = (typeof TOWER_SIZES)[number];
/** Lo que cuenta una torre: no pasa en el mundo, se sueña. */
export interface TowerTale {
  readonly size: TowerSize;
  readonly title: string;
  /** Lo que la torre le pregunta a quien sube. */
  readonly question: string;
  /** Quién espera hasta arriba. */
  readonly top: CharacterId;
  readonly intro: readonly Step[];
  /** Antes del último piso. */
  readonly summit: readonly Step[];
  readonly end: readonly Step[];
}

const STAGED: ReadonlySet<Step['do']> = new Set(['ataca', 'cae', 'va', 'corre', 'salta', 'hace', 'zukon', 'objeto', 'vineta']);
/** Pasos que ocurren en el escenario: si hay una página de historieta abierta, la cierran. */
export const showsOnStage = (step: Step): boolean => STAGED.has(step.do) || (step.do === 'actor' && step.cast.walks);
