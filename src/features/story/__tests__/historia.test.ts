import { describe, expect, it, vi } from 'vitest';
import { BOSS_ID, ROSTER } from '../../characters';
import { createAi, thinkAi, type Difficulty } from '../../combat/ai';
import { createMatch, stepMatch } from '../../combat/engine';
import type { FightResult } from '../../fight/FightSession';
import { CHRONICLES, getChronicle } from '../cronicas';
import { readScript } from '../cronicas/lector';
import type { Step } from '../cronicas/tipos';
import type { Director } from '../escena/Director';
import { ScenePlayer } from '../escena/ScenePlayer';
import { createSlot, getSlot, isDue, parseSlot, progressOf, rankOf, restart, saveBeat, saveEnding, saveFloor, setDifficulty } from '../partidas';
import { relayLife, starsFor, storyConfig, storyDifficulty } from '../reglas';

const TOTAL = getChronicle('gato').chapters.length;
const lap = () => progressOf(getSlot(0), 'gato');
/** Gana un capítulo como lo hace la pantalla. */
const win = (chapter: number, difficulty: Difficulty): void => {
  for (const beat of ['antes', 'pelea'] as const) saveBeat(0, 'gato', chapter, beat);
  if (lap().chapter === chapter) saveFloor(0, 'gato', difficulty);
  saveBeat(0, 'gato', chapter, 'despues');
  saveBeat(0, 'gato', chapter + 1, 'antes');
};

describe('otra vuelta', () => {
  it('jugar el último capítulo no se salta los demás ni regala el final', () => {
    createSlot(0, 'normal');
    for (let i = 0; i < TOTAL; i++) win(i, 'normal');
    expect(isDue(getSlot(0), 'gato', 0)).toBe(true);
    saveEnding(0, 'gato', 0);
    restart(0, 'gato', 'experto');
    win(0, 'experto');
    win(TOTAL - 1, 'experto');
    expect(lap()).toMatchObject({ chapter: 1, beat: 'antes' });
    for (let i = 1; i < TOTAL; i++) win(i, 'experto');
    expect(lap().chapter).toBe(TOTAL);
    // El final que ya se vio se puede repetir sin que cierre la vuelta que espera el suyo.
    expect([0, 1, 2].map((rank) => isDue(getSlot(0), 'gato', rank as 0 | 1 | 2))).toEqual([false, false, true]);
  });
  it('con la crónica cerrada, subir la dificultad no cambia el final', () => {
    createSlot(0, 'normal');
    win(0, 'normal');
    saveEnding(0, 'gato', 0);
    setDifficulty(0, 'leyenda');
    expect(rankOf(getSlot(0), 'gato')).toBe(0);
    const old = parseSlot({ difficulty: 'leyenda', progress: { gato: { chapter: TOTAL, beat: 'antes', stars: [], finished: true } } });
    expect(rankOf(old, 'gato')).toBe(1);
  });
  it('quien cayó y se levantó no gana la estrella de no perder', () => {
    const result: FightResult = { winner: 0, life: 0.9, roundsLost: 0, bySuper: false, fatality: null, said: 0, lost: [], throws: 0, combo: 0 };
    const { fight } = getChronicle('gato').chapters[0]!;
    expect([starsFor(fight, result), starsFor(fight, result, 1)]).toEqual([3, 2]);
  });
});

describe('las peleas de la historia', () => {
  it.each(CHRONICLES)('todas las de «%s» terminan, con sus relevos, en Fácil y en Leyenda', (id) => {
    const { chapters } = getChronicle(id);
    for (const base of ['facil', 'leyenda'] as const) chapters.forEach(({ fight, title }, n) => fight.rivals.forEach((rival, relay) => {
      const difficulty = storyDifficulty(base, n, chapters.length, fight.harder, rival.id === BOSS_ID);
      const { players, rules, roundSeconds } = storyConfig(fight, relay, difficulty, relay > 0 ? relayLife(0.2) : 1);
      const state = createMatch({ players, mode: 'historia', seed: n * 13 + relay + 1, roundSeconds, rules: rules! });
      const minds = [createAi(n + 3), createAi(n + 17)] as const;
      let frame = 0;
      while (state.phase.kind !== 'matchEnd' && frame++ < 60 * 420) stepMatch(state, [thinkAi(minds[0], state, 0, 'dificil'), thinkAi(minds[1], state, 1, difficulty)]);
      expect(state.phase.kind, `${title}, rival ${relay + 1}`).toBe('matchEnd');
      expect(state.fighters.every((f) => [f.x, f.y, f.hp, f.meter].every(Number.isFinite))).toBe(true);
    }));
  }, 30_000);
});

describe('escenas', () => {
  it('después de un viaje nadie entra sin que se sitúe el lugar', () => {
    const script = (extra: string): string => `=== FIN | Prueba\n[lugar barco noche]\n[viaja rana barco]\n> Zarpó.\n${extra}[pon rana 0]`;
    expect(() => readScript(ROSTER[0]!.id, script(''))).toThrow(/línea 5: después de un viaje/);
    expect(() => readScript(ROSTER[0]!.id, script('[lugar barco noche]\n'))).not.toThrow();
  });
  const scene = async (steps: readonly Step[], place: () => Promise<unknown>, run: (player: ScenePlayer, done: ReturnType<typeof vi.fn>) => Promise<void>): Promise<void> => {
    vi.useFakeTimers();
    vi.stubGlobal('window', globalThis);
    const done = vi.fn();
    const player = new ScenePlayer(new Proxy({}, { get: (_, name) => (name === 'place' ? place : () => undefined) }) as Director, steps, done);
    void player.play();
    try { await run(player, done); } finally { vi.useRealTimers(); vi.unstubAllGlobals(); }
  };
  const steps: readonly Step[] = [{ do: 'lugar', stage: 'barco', mood: 'dia', weather: null }, { do: 'narra', text: 'Uno.' }, { do: 'espera', seconds: 1 }];
  it('en pausa no se acaba por detrás', () => scene(steps, () => Promise.resolve(), async (player, done) => {
    await vi.advanceTimersByTimeAsync(2000);
    player.advance();
    player.hold(true);
    await vi.advanceTimersByTimeAsync(20_000);
    expect(done).not.toHaveBeenCalled();
    player.hold(false);
    await vi.advanceTimersByTimeAsync(5000);
    expect(done).toHaveBeenCalledTimes(1);
  }));
  it('sigue aunque un dibujo no llegue', () => scene(steps, () => Promise.reject(new Error('sin conexión')), async (player) => {
    await vi.advanceTimersByTimeAsync(3000);
    expect(player.getView()).toMatchObject({ covered: false, line: { text: 'Uno.' } });
  }));
});
