import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ROSTER } from '../characters';

/** Cada prueba empieza con una partida recién estrenada. */
async function fresh(saved?: unknown) {
  vi.resetModules();
  const store = new Map<string, string>(saved === undefined ? [] : [['equilibriofight-progreso', JSON.stringify({ at: 5, value: saved })]]);
  vi.stubGlobal('localStorage', { getItem: (key: string) => store.get(key) ?? null, setItem: (key: string, value: string) => { store.set(key, value); }, removeItem: (key: string) => { store.delete(key); } });
  return import('./desbloqueo');
}
const WIN = { won: true, clean: false, fatality: false } as const;
const LOSS = { won: false, clean: false, fatality: false } as const;
const ALL = ROSTER.map(({ id }) => id);

describe('peleadores que se abren poco a poco', () => {
  beforeEach(() => { vi.unstubAllGlobals(); });

  it('cuatro desde el principio y siete con candado, cada uno con su propia hazaña', async () => {
    const { isUnlocked, LOCKS, STARTERS, goalsOf } = await fresh();
    expect(ALL.filter((id) => isUnlocked(id)).sort()).toEqual([...STARTERS].sort());
    expect(Object.keys(LOCKS)).toHaveLength(ALL.length - STARTERS.length);
    expect(new Set(Object.values(LOCKS).map(({ counter }) => counter)).size).toBe(Object.keys(LOCKS).length);
    expect(goalsOf()[0]).toMatchObject({ id: 'panda', have: 0, need: 3, ready: false });
  });

  it('la tercera victoria abre a Pam Pam; perder no', async () => {
    const { getRecord, goalsOf, isUnlocked, recordFight, welcome } = await fresh();
    recordFight(LOSS);
    recordFight(WIN);
    recordFight(WIN);
    expect(isUnlocked('panda')).toBe(false);
    recordFight(WIN);
    expect(getRecord().fresh).toEqual(['panda']);
    welcome('panda');
    expect([getRecord().fresh, isUnlocked('panda'), goalsOf()[0]!.id]).toEqual([[], true, 'oso']);
  });

  it('una sola pelea nunca abre a dos: los demás se forman y salen en las siguientes', async () => {
    const { getRecord, goalsOf, recordFight, welcome } = await fresh();
    const order: string[] = [];
    recordFight(WIN);
    recordFight(WIN);
    // De una sentada: la tercera victoria, limpia, con sentencia, quince agarres y un combo de nueve.
    recordFight({ won: true, clean: true, fatality: true, throws: 15, combo: 9 });
    expect(getRecord().unlocked).toHaveLength(1);
    expect(goalsOf().filter(({ ready }) => ready).map(({ id }) => id)).toEqual(['oso', 'mono']);
    for (let i = 0; i < 3; i++) {
      for (const id of getRecord().fresh) { order.push(id); welcome(id); }
      // Presentar a uno no destapa al siguiente.
      expect(getRecord().fresh).toEqual([]);
      recordFight(LOSS);
    }
    expect(order).toEqual(['panda', 'oso', 'mono']);
  });

  it('nunca se abren dos de golpe, se juegue como se juegue', async () => {
    const { getRecord, recordChronicle, recordFight, unlockAll } = await fresh();
    let before = 0;
    for (let i = 0; i < 60; i++) {
      if (i === 21) recordChronicle(); else recordFight({ won: i % 3 !== 0, clean: i % 4 === 0, fatality: i % 5 === 0, throws: i % 2, combo: 2 + (i % 8), tower: i === 31, summit: i === 31 });
      const now = getRecord().unlocked.length;
      expect(now - before).toBeLessThanOrEqual(1);
      before = now;
    }
    expect(before).toBe(7);
    unlockAll();
    expect(getRecord().unlocked).toHaveLength(7);
  });

  it('Maestro Andre solo baja de la torre más alta: ni las victorias ni las torres chicas lo abren', async () => {
    const { isUnlocked, LOCKS, recordFight } = await fresh();
    for (let i = 0; i < 60; i++) recordFight({ ...WIN, tower: true });
    expect([isUnlocked('pulpo'), LOCKS.pulpo?.wins, ALL.filter((id) => !isUnlocked(id))]).toEqual([false, null, ['pulpo']]);
    recordFight({ ...LOSS, tower: true, summit: true });
    expect(isUnlocked('pulpo')).toBe(false);
    recordFight({ ...WIN, tower: true, summit: true });
    expect(isUnlocked('pulpo')).toBe(true);
  });

  it('terminar una crónica o la torre se premia en el momento, aunque haya otros formados', async () => {
    const { isUnlocked, recordChronicle, recordFight } = await fresh();
    recordFight({ ...LOSS, throws: 15, combo: 9 });
    recordChronicle();
    expect(isUnlocked('rana')).toBe(true);
    recordFight({ ...WIN, tower: true, summit: true });
    expect([isUnlocked('pulpo'), isUnlocked('panda')]).toEqual([true, false]);
  });

  it('a fuerza de victorias también se llega', async () => {
    const { featOf, getRecord, isUnlocked, lockProgress, recordFight } = await fresh();
    for (let i = 0; i < 10; i++) recordFight(WIN);
    expect(isUnlocked('oso')).toBe(true);
    expect(featOf('oso')).toBe('10 peleas ganadas');
    expect(featOf('panda')).toBe('3 peleas ganadas');
    // El número acompaña a lo que dice el letrero (un combo de 9), no a las victorias.
    expect(lockProgress('mono')).toEqual({ have: getRecord().combo, need: 9 });
    expect(lockProgress('oso')).toEqual({ have: 15, need: 15 });
  });

  it('quien ya jugaba conserva a los que traía; quien empieza, no los tiene', async () => {
    const old = await fresh({ wins: 3, unlocked: ['mono'], fresh: [] });
    old.settle(false);
    expect(['panda', 'oso', 'mono'].every((id) => old.isUnlocked(id as 'panda'))).toBe(true);
    expect(old.getRecord()).toMatchObject({ version: 2, fresh: [] });
    const newcomer = await fresh();
    newcomer.settle(false);
    expect(newcomer.isUnlocked('panda')).toBe(false);
    // Una partida ya puesta al día no se vuelve a tocar.
    newcomer.recordFight(LOSS);
    newcomer.settle(true);
    expect(newcomer.isUnlocked('oso')).toBe(false);
  });

  it('empezar de cero deja solo a los cuatro, y no los devuelve la partida vieja', async () => {
    const { getRecord, goalsOf, parseRecord, startOver, STARTERS, isUnlocked } = await fresh({ wins: 30, unlocked: ALL, fresh: [], version: 2 });
    startOver();
    expect(ALL.filter((id) => isUnlocked(id)).sort()).toEqual([...STARTERS].sort());
    expect(goalsOf()[0]).toMatchObject({ id: 'panda', have: 0 });
    expect(parseRecord(JSON.parse(JSON.stringify(getRecord()))).renewed).toBe(true);
  });

  it('el código abre a todos y sanea lo que venga dañado', async () => {
    const { getRecord, isUnlocked, parseRecord, unlockAll } = await fresh();
    unlockAll();
    expect(ALL.every((id) => isUnlocked(id))).toBe(true);
    expect(getRecord().fresh).toEqual([]);
    expect(parseRecord({ wins: -4, combo: 'x', unlocked: ['dragon', 'mono', 'mono'], fresh: 'x' })).toMatchObject({ wins: 0, combo: 0, unlocked: ['mono'], fresh: [], version: 1 });
    expect(parseRecord('nada').unlocked).toEqual([]);
  });
});
