import { expect, it } from 'vitest';
import type { FightConfig, FightResult } from '../fight/FightSession';
import type { NetPlay } from '../online/duelo';
import { getAlbum, noteFight } from './album';

const NOON = new Date(2026, 0, 1, 12);
const online = (side: 0 | 1): FightConfig => ({ mode: 'versus', players: ['rana', 'ajolote'], stage: 'roda', opponent: 'humano', difficulty: 'normal', roundSeconds: 99, online: { seed: 1, net: { side } as NetPlay } });
const result = (winner: 0 | 1): FightResult => ({ winner, life: 0.6, roundsLost: 1, bySuper: false, fatality: null, said: null, lost: [], throws: 0, combo: 0 });

it('en línea, quien entró a la sala gana con su peleador y no con el del otro', () => {
  // «¡AN-FI-BIO!»: La Muerte Rosa le gana a Neil. Aquí Neil está a la izquierda.
  noteFight(online(0), result(0), true, NOON);
  expect(getAlbum().marks).not.toContain('anfibio');
  noteFight(online(1), result(1), true, NOON);
  expect(getAlbum().marks).toContain('anfibio');
});
