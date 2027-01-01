import { expect, it } from 'vitest';
import { Recent } from '../recientes';

it('suelta el que lleva más tiempo sin usarse', () => {
  const gone: string[] = [];
  const recent = new Recent(2, (key) => gone.push(key));
  for (const key of ['a', 'b', 'a', 'c', 'd']) recent.keep(key);
  expect(gone).toEqual(['b', 'a']);
});
