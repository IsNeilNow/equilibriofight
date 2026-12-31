import { describe, expect, it } from 'vitest';
import { createMatch, stepMatch } from '../../combat/engine';
import type { FightResult } from '../../fight/FightSession';
import { CHRONICLES, getChronicle, ranksOf } from '../cronicas';
import type { StoryFight } from '../cronicas/tipos';
import { completion, createSlot, exportSlot, getSlot, importSlot, isOpen, parseSlot, progressOf, rankOf, restart, saveBeat, saveEnding, saveFloor, saveStars, setDifficulty } from '../partidas';
import { starsFor, storyConfig, storyDifficulty } from '../reglas';

const FIGHT: StoryFight = { hero: 'gato', rivals: [{ id: 'perro', ink: false }], stage: 'dojang', mood: 'dia', weather: null, rules: [], harder: 0 };
const WIN: FightResult = { winner: 0, life: 0.8, roundsLost: 0, bySuper: false, fatality: null, said: 0, lost: [], throws: 0, combo: 0 };

describe('partidas', () => {
  it('guarda el avance y no retrocede al repetir un capítulo', () => {
    createSlot(0, 'normal');
    saveBeat(0, 'gato', 2, 'pelea');
    saveBeat(0, 'gato', 0, 'antes');
    saveBeat(0, 'gato', 2, 'antes');
    expect(progressOf(getSlot(0), 'gato')).toMatchObject({ chapter: 2, beat: 'pelea' });
    saveStars(0, 'gato', 1, 3);
    saveStars(0, 'gato', 1, 1);
    expect(progressOf(getSlot(0), 'gato').stars).toEqual([0, 3]);
  });
  it('dos crónicas abren la alianza, la alianza abre la marea, y todo suma el 100 %', () => {
    createSlot(1, 'facil');
    saveEnding(1, 'gato', 0);
    expect(isOpen(getSlot(1), 'alianza')).toBe(false);
    saveEnding(1, 'perro', 2);
    expect(isOpen(getSlot(1), 'alianza')).toBe(true);
    expect(isOpen(getSlot(1), 'marea')).toBe(false);
    saveEnding(1, 'alianza', 0);
    expect(isOpen(getSlot(1), 'marea')).toBe(true);
    CHRONICLES.forEach((id) => ranksOf(id).forEach((rank) => saveEnding(1, id, rank)));
    expect(completion(getSlot(1))).toBe(1);
  });
  it('el final depende de la dificultad más baja que se usó en la vuelta', () => {
    createSlot(1, 'leyenda');
    expect(rankOf(getSlot(1), 'oso')).toBe(2);
    saveFloor(1, 'oso', 'leyenda');
    saveFloor(1, 'oso', 'dificil');
    saveFloor(1, 'oso', 'experto');
    expect(rankOf(getSlot(1), 'oso')).toBe(1);
    // Subir la dificultad a media vuelta no borra la pelea fácil.
    saveFloor(1, 'oso', 'normal');
    setDifficulty(1, 'leyenda');
    expect(rankOf(getSlot(1), 'oso')).toBe(0);
    saveEnding(1, 'oso', 0);
    restart(1, 'oso', 'experto');
    expect(progressOf(getSlot(1), 'oso')).toMatchObject({ chapter: 0, finished: false, floor: null, endings: [0] });
    expect(rankOf(getSlot(1), 'oso')).toBe(2);
    expect(rankOf(getSlot(1), 'marea')).toBe(0);
  });
  it('una partida de antes, con un solo final, lo conserva como «El regreso»', () => {
    const slot = parseSlot({ difficulty: 'facil', progress: { gato: { chapter: 8, beat: 'antes', stars: [], finished: true }, alianza: { chapter: 9, beat: 'antes', stars: [], finished: true } } });
    expect([progressOf(slot, 'gato').endings, progressOf(slot, 'alianza').endings]).toEqual([[1], [0]]);
  });
  it('la copia en archivo va y vuelve, y rechaza lo que no es una partida', () => {
    createSlot(0, 'dificil');
    saveBeat(0, 'oso', 3, 'despues');
    expect(importSlot(2, exportSlot(0))).toBe(true);
    expect(getSlot(2)).toEqual(getSlot(0));
    expect(importSlot(2, '{"hola":1}')).toBe(false);
    expect(importSlot(2, 'no es json')).toBe(false);
    expect(getSlot(2)?.difficulty).toBe('dificil');
  });
  it('sanea datos dañados', () => {
    const slot = parseSlot({ difficulty: 'dios', last: 'dragon', seconds: 'x', progress: { gato: { chapter: 999, beat: '?', stars: [9, -4] }, dragon: {} } });
    expect(slot).toMatchObject({ difficulty: 'normal', last: null, seconds: 0, progress: { gato: { chapter: getChronicle('gato').chapters.length, beat: 'antes', stars: [3, 0], finished: false } } });
  });
});

describe('reglas de historia', () => {
  /** Nadie se mueve hasta que se acaba la pelea. */
  const idleWinner = (fight: StoryFight): number => {
    const { players, rules, roundSeconds, mode } = storyConfig(fight, 0, 'normal');
    const state = createMatch({ players, mode, roundSeconds, rules: rules! });
    for (let i = 0; i < 60 * 240 && state.phase.kind !== 'matchEnd'; i++) stepMatch(state, [0, 0]);
    return state.phase.kind === 'matchEnd' ? state.phase.winner : -1;
  };
  it('resistir gana cuando se acaba el tiempo; la contrarreloj se pierde', () => {
    expect(idleWinner({ ...FIGHT, rules: ['resiste'] })).toBe(0);
    expect(idleWinner({ ...FIGHT, rules: ['contrarreloj'] })).toBe(1);
  });
  it('herido, gigante y furia cambian el arranque', () => {
    const { players, rules } = storyConfig({ ...FIGHT, rules: ['herido', 'gigante', 'furia'] }, 0, 'normal');
    const { fighters: [hero, rival] } = createMatch({ players, mode: 'historia', rules: rules! });
    expect(hero.hp / hero.maxHp).toBeCloseTo(0.7, 2);
    expect(rival.maxHp).toBeGreaterThan(createMatch({ players, mode: 'historia' }).fighters[1].maxHp);
    expect(rival.meter).toBe(200);
  });
  it('en la historia nadie muere: un K.O. termina la pelea sin «Acábalo»', () => {
    const { players, rules, mode } = storyConfig({ ...FIGHT, rules: ['unico'] }, 0, 'normal');
    const state = createMatch({ players, mode, rules: rules! });
    const phases = new Set<string>();
    for (let i = 0; i < 900; i++) {
      if (state.phase.kind === 'fight') { state.fighters[1].hp = 0; }
      stepMatch(state, [0, 0]);
      phases.add(state.phase.kind);
    }
    expect(phases.has('finish')).toBe(false);
    expect(phases.has('matchEnd')).toBe(true);
  });
  it('el viento empuja a los dos', () => {
    const { players, rules, mode } = storyConfig({ ...FIGHT, rules: ['viento'] }, 0, 'normal');
    const state = createMatch({ players, mode, rules: rules! });
    const before = state.fighters.map((f) => f.x);
    for (let i = 0; i < 280; i++) stepMatch(state, [0, 0]);
    state.fighters.forEach((f, i) => expect(f.x).toBeGreaterThan(before[i]!));
  });
  it('reparte estrellas y gradúa la dificultad', () => {
    expect(starsFor(FIGHT, WIN)).toBe(3);
    expect(starsFor(FIGHT, { ...WIN, roundsLost: 1, life: 0.2 })).toBe(1);
    expect(starsFor(FIGHT, { ...WIN, life: 0.1, bySuper: true })).toBe(3);
    expect(storyDifficulty('normal', 0, 8, 0)).toBe('facil');
    expect(storyDifficulty('normal', 7, 8, 1)).toBe('dificil');
    expect(storyDifficulty('leyenda', 7, 8, 1)).toBe('leyenda');
    expect(storyDifficulty('normal', 7, 8, 0, true)).toBe('normal');
  });
});
