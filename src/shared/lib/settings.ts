import { useSyncExternalStore } from 'react';
import type { Tone } from '../../features/characters/tintes';
import type { CharacterId } from '../../features/characters/types';
import type { Difficulty } from '../../features/combat/ai';
import { DEFAULT_BINDINGS, type Bindings } from '../../features/fight/bindings';
import type { Tier } from './equipo';
import { openVault, save } from './guardado';

/** Con qué juega la persona: decide qué teclas o botones se muestran en las ayudas. */
export type InputDevice = 'teclado1' | 'teclado2' | 'xbox' | 'playstation';
/** Cuánta sangre se ve. */
export type Blood = 'nada' | 'poca' | 'normal' | 'mucha';
export type Intensity = 'suave' | 'normal' | 'brutal';
/** `auto` mide la computadora y elige; las demás las fija quien juega. */
export type Quality = 'auto' | Tier;
/** Cómo avanzan las historias: solas, cuando acaba cada voz, o cuando quien juega hace clic. */
export type Reading = 'auto' | 'clic';

export interface Settings {
  readonly difficulty: Difficulty;
  readonly roundSeconds: 60 | 99 | 0;
  readonly music: number;
  readonly effects: number;
  readonly voice: number;
  readonly quality: Quality;
  /** Versión de estos ajustes: la 2 trajo la calidad automática. */
  readonly version: 2;
  readonly bindings: readonly [Bindings, Bindings];
  readonly endings: readonly CharacterId[];
  /** Superespeciales ocultos ya descubiertos. */
  readonly secrets: readonly CharacterId[];
  readonly device: InputDevice;
  /** El último color que se eligió para cada luchador. */
  readonly colors: Readonly<Partial<Record<CharacterId, Tone>>>;
  /** Los cuerpos pueden perder partes, en la pelea y en los remates. */
  readonly dismember: boolean;
  readonly blood: Blood;
  /** Heridas, moretones y ropa rota. */
  readonly bodyDamage: boolean;
  readonly fatalities: boolean;
  /** Escenas del definitivo y del superespecial oculto. */
  readonly cinematics: boolean;
  readonly intensity: Intensity;
  /** null = todavía no lo elige: el modo historia se lo pregunta la primera vez. */
  readonly reading: Reading | null;
  /** Cómo te ven los demás al jugar en línea. */
  readonly player: string;
}

const KEY = 'equilibriofight';
const DEFAULTS: Settings = {
  difficulty: 'normal', roundSeconds: 99, music: 0.5, effects: 0.8, voice: 0.8, quality: 'auto', version: 2, bindings: DEFAULT_BINDINGS, endings: [], secrets: [], device: 'teclado1', colors: {}, dismember: true,
  blood: 'normal', bodyDamage: true, fatalities: true, cinematics: true, intensity: 'normal', reading: null, player: '',
};

const complete = (value: unknown): Settings => {
  const saved = typeof value === 'object' && value !== null ? (value as Partial<Settings>) : {};
  // Antes todos empezaban en «alta» sin haberla elegido: ahora el juego mide primero.
  const quality = saved.version === 2 && saved.quality ? saved.quality : DEFAULTS.quality;
  return { ...DEFAULTS, ...saved, quality, version: 2 };
};

let current = complete(openVault(KEY, (value) => { current = complete(value); listeners.forEach((notify) => notify()); }));
const listeners = new Set<() => void>();

export const getSettings = (): Settings => current;

export function updateSettings(patch: Partial<Settings>): void {
  current = { ...current, ...patch };
  save(KEY, current);
  listeners.forEach((notify) => notify());
}

const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const useSettings = (): Settings => useSyncExternalStore(subscribe, getSettings);

const BLOOD_AMOUNT: Readonly<Record<Blood, number>> = { nada: 0, poca: 0.4, normal: 1, mucha: 1.8 };
const INTENSITY: Readonly<Record<Intensity, number>> = { suave: 0.4, normal: 1, brutal: 1.5 };
/** Ajustes de violencia ya traducidos a números para el dibujado. */
export const goreLook = ({ blood, bodyDamage, intensity }: Settings): { blood: number; damage: boolean; intensity: number } => ({ blood: BLOOD_AMOUNT[blood], damage: bodyDamage, intensity: INTENSITY[intensity] });
