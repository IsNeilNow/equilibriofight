import type { CharacterId } from '../characters/types';

/** Con qué celebra cada campeón en la pantalla de victoria. */
export const CELEBRATION: Readonly<Record<CharacterId, readonly string[]>> = {
  gato: ['victory', 'sp4', 'taunt'], cuervo: ['taunt', 'victory', 'end3'], panda: ['victory', 'end1', 'taunt'], caballo: ['victory', 'end2', 'taunt'],
  perro: ['victory', 'end3', 'taunt'], oso: ['victory', 'end3', 'taunt'], mono: ['victory', 'end1', 'taunt'], tigre: ['victory', 'end1', 'taunt'],
  ajolote: ['victory', 'end3', 'taunt'], rana: ['victory', 'end3', 'taunt'], pulpo: ['victory', 'end1', 'taunt'],
};
/** Y cómo queda el vencido. */
export const FALLEN = 'down';
