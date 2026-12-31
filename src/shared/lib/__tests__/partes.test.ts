import { describe, expect, it } from 'vitest';
import pkg from '../../../../package.json';
import { ROSTER } from '../../../features/characters';
import { STARTERS } from '../../../features/progreso/desbloqueo';
import { isPartThreeSound, nearby, PART_TWO, RELEASE } from '../partes';

describe('entrega en tres partes', () => {
  it('la marca de las partes es la versión del juego', () => expect(RELEASE).toBe(pkg.version));
  it('las voces de la pelea van en la primera; las de la historia, en la tercera', () => {
    expect(['v-pelea', 'm-menu', 'golpes', 'v-gato', 'v-torre-oso', 'v-infierno', 'v-dichos'].filter(isPartThreeSound)).toEqual(['v-gato', 'v-torre-oso', 'v-infierno', 'v-dichos']);
    expect(nearby(3)[0]).toBe('../../EquilibrioFight-3/equilibriofight/');
  });
  it('la primera parte trae a los que están abiertos desde el principio', () => {
    const first = ROSTER.map((c) => c.id).filter((id) => !PART_TWO.includes(id));
    expect(STARTERS.filter((id) => !first.includes(id))).toEqual([]);
  });
});
