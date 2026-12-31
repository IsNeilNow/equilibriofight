import type { Tone } from '../characters/tintes';
import type { CharacterId } from '../characters/types';
import type { MatchRules } from '../combat/state';
import type { StageId } from '../rendering/stages';

/** Lo que cada quien acepta ver. Solo pasa lo que aceptan los dos. */
export interface Taste { readonly dismember: boolean; readonly fatalities: boolean; readonly cinematics: boolean }

export interface Pick { readonly id: CharacterId; readonly tone: Tone; readonly ready: boolean }

/** Todo lo que define una pelea: con esto, las dos computadoras arrancan de la misma. */
export interface Bout {
  readonly n: number;
  readonly players: readonly [CharacterId, CharacterId];
  readonly tones: readonly [Tone, Tone];
  readonly stage: StageId;
  readonly seed: number;
  readonly roundSeconds: number;
  readonly rules: MatchRules;
}

export type Vote = 'revancha' | 'cambio';

/** Lo que se dicen las dos computadoras por el canal que no pierde nada. */
export type Message =
  | { readonly k: 'hola' | 'pasa'; readonly nombre: string; readonly version: string; readonly gusto: Taste }
  | { readonly k: 'llena' | 'adios' }
  | { readonly k: 'elige'; readonly pick: Pick }
  | { readonly k: 'arranca'; readonly bout: Bout }
  | { readonly k: 'voto'; readonly vote: Vote }
  /** Resumen del estado de la pelea en un cuadro, para saber si las dos siguen iguales. */
  | { readonly k: 'huella'; readonly n: number; readonly f: number; readonly h: number }
  /** El estado completo, si dejaron de serlo. */
  | { readonly k: 'estado'; readonly n: number; readonly f: number; readonly s: string }
  | { readonly k: 'toc' | 'tac'; readonly t: number };
