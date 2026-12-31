import type { StageId } from '../rendering/stages';
import raw from './temas.json';

export type SongId = keyof typeof raw;
/** Duración exacta del bucle en segundos y capas extra (r = ritmo, f = furia). Lo escribe scripts/sonido/musica.py. */
export const SONGS = Object.fromEntries(Object.entries(raw).map(([id, [seconds, layers]]) => [id, { seconds: seconds as number, layers: layers as string }])) as Readonly<Record<SongId, { readonly seconds: number; readonly layers: string }>>;
/** Segundos repetidos antes y después del bucle: así el corte no se oye aunque el MP3 añada silencio. */
export const GUARD = 0.25;

/** Tema de cada escenario; los lugares nuevos comparten el que mejor les va. */
export const STAGE_SONG: Readonly<Record<StageId, SongId>> = {
  dojang: 'dojang', bangkok: 'bangkok', templo: 'templo', gimnasio: 'gimnasio', estepa: 'estepa', palestra: 'palestra', roda: 'roda', arrozal: 'arrozal', arena: 'arena', tatami: 'tatami', muelle: 'muelle', bosque: 'bosque', abismo: 'abismo',
  pantano: 'pantano', club: 'dojang', barco: 'muelle', calle: 'bangkok', escalera: 'templo', pasillo: 'gimnasio', compuerta: 'pantano', boveda: 'abismo',
};
