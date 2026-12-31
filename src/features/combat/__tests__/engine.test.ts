import { describe, expect, it } from 'vitest';
import { clipDuration, getCharacter, getMove, poseAt, ROSTER } from '../../characters';
import type { CharacterId } from '../../characters/types';
import { clipIds } from '../../animation/dibujos';
import { createAi, thinkAi } from '../ai';
import { overlaps } from '../collision';
import { ULTIMATE_FREEZE, VERDICT_FRAME } from '../constants';
import { comboScaling, getDamageTier } from '../damage';
import { animationOf, cloneMatch, createMatch, stepMatch } from '../engine';
import { BIT, commandKey, type InputMask } from '../input';
import type { GameEvent, MatchState } from '../state';

const idle: InputMask = 0;
type Script = readonly (readonly [mask: InputMask, frames: number])[];

function startFight(p1: CharacterId = 'gato', distance = 0.95): MatchState {
  const state = createMatch({ players: [p1, 'cuervo'], mode: 'versus' });
  while (state.phase.kind === 'intro') stepMatch(state, [idle, idle]);
  state.fighters[0].x = -distance / 2;
  state.fighters[1].x = distance / 2;
  return state;
}

function play(state: MatchState, p1: Script, p2Mask: InputMask = idle): GameEvent[] {
  return p1.flatMap(([mask, frames]) => Array.from({ length: frames }, () => stepMatch(state, [mask, p2Mask])).flat());
}

describe('daño y sangre', () => {
  it('escala 10 % menos por golpe con piso', () => {
    expect(comboScaling(0)).toBe(1);
    expect(comboScaling(3)).toBeCloseTo(0.7);
    expect(comboScaling(30)).toBe(0.2);
  });
  it('asigna el nivel visual según la vida perdida', () => {
    expect(getDamageTier(0).id).toBe('ileso');
    expect(getDamageTier(0.2).id).toBe('bajo');
    expect(getDamageTier(0.5).id).toBe('medio');
    expect(getDamageTier(0.7).id).toBe('alto');
    expect(getDamageTier(0.95).id).toBe('critico');
  });
});

describe('fichas de personaje', () => {
  it.each(ROSTER.map((c) => [c.id, c] as const))('%s: combos y fatalities usan animaciones existentes', (_id, c) => {
    const ids = new Set([...c.moves.map((m) => m.id), ...clipIds(c.id)]);
    for (const combo of c.combos) {
      expect(combo.inputs.length).toBe(combo.moveIds.length);
      combo.moveIds.forEach((id) => expect(ids).toContain(id));
    }
    for (const step of c.fatalities.flatMap((f) => f.steps)) {
      if (step.attacker) expect(ids).toContain(step.attacker);
      if (step.victim) expect(ids).toContain(step.victim);
    }
    const keys = c.moves.filter((m) => m.command.length > 0).map((m) => commandKey(m.command));
    expect(new Set(keys).size).toBe(keys.length);
  });
  it('todas las poses son finitas', () => {
    for (const c of ROSTER) {
      for (const clip of [...c.moves.map((m) => m.id), ...clipIds(c.id)]) {
        for (let f = 0; f <= clipDuration(c.id, clip); f += 3) {
          expect(Object.values(poseAt(c.id, clip, f)).every(Number.isFinite), `${c.id}/${clip}`).toBe(true);
        }
      }
    }
  });
});

describe('motor de combate', () => {
  it('un jab conecta y resta vida', () => {
    const state = startFight();
    const events = play(state, [[BIT.LP, 2], [idle, 20]]);
    expect(events.some((e) => e.type === 'hit')).toBe(true);
    expect(state.fighters[1].hp).toBeLessThan(state.fighters[1].maxHp);
  });
  it('el bloqueo evita el daño y gasta postura', () => {
    const state = startFight();
    play(state, [[idle, 3], [BIT.LP, 2], [idle, 18]], BIT.BL);
    expect(state.fighters[1].hp).toBe(state.fighters[1].maxHp);
    expect(state.fighters[1].guard).toBeLessThan(100);
  });
  it('↓ → + patada fuerte lanza el proyectil de la Gata', () => {
    const state = startFight('gato', 4);
    play(state, [[BIT.DOWN, 3], [BIT.DOWN | BIT.RIGHT, 2], [BIT.RIGHT, 2], [BIT.RIGHT | BIT.HK, 2], [idle, 34]]);
    expect(state.projectiles).toHaveLength(1);
  });
  it('encadena un combo de tres golpes', () => {
    const state = startFight('perro', 0.8);
    const events = play(state, [[BIT.LP, 2], [idle, 12], [BIT.LP, 2], [idle, 20], [BIT.HP, 2], [idle, 30]]);
    expect(events.filter((e) => e.type === 'hit').map((e) => e.moveId)).toEqual(['lp', 'hp', 'end1']);
  });
  it('el agarre ignora el bloqueo', () => {
    const state = startFight('panda', 0.7);
    play(state, [[BIT.TH, 2], [idle, 80]], BIT.BL);
    expect(state.fighters[1].hp).toBeLessThan(state.fighters[1].maxHp);
  });
  it('el Pulpo desvía el tercer uso del mismo golpe', () => {
    const state = createMatch({ players: ['gato', 'pulpo'], mode: 'versus' });
    while (state.phase.kind === 'intro') stepMatch(state, [idle, idle]);
    state.fighters[0].recentMoves = ['hk', 'hk'];
    [state.fighters[0].x, state.fighters[1].x] = [-0.45, 0.45];
    const events = play(state, [[BIT.HK, 2], [idle, 20]]);
    expect(events.some((e) => e.type === 'parry')).toBe(true);
  });
  it('quien bloquea justo a tiempo contraataca con puño fuerte', () => {
    const state = startFight();
    const jab = getMove('gato', 'lp').frames.startup;
    // El bloqueo llega un par de cuadros antes del golpe.
    for (let i = 0; i < jab - 3; i++) stepMatch(state, [i < 2 ? BIT.LP : idle, idle]);
    const events: GameEvent[] = [];
    while (state.fighters[1].action.kind !== 'blockstun' && state.frame < 1000) events.push(...stepMatch(state, [idle, BIT.BL]));
    expect(events.some((e) => e.type === 'block' && e.perfect)).toBe(true);
    for (let i = 0; i < 60; i++) {
      events.push(...stepMatch(state, [idle, i < 12 ? BIT.BL | BIT.HP : idle]));
      if (state.fighters[1].action.kind === 'attack') expect(animationOf(state.fighters[1]).clip).toBe('contra');
    }
    expect(events.filter((e) => e.type === 'riposte')).toHaveLength(1);
    expect(events.some((e) => e.type === 'hit' && e.victim === 0 && e.moveId === 'end2')).toBe(true);
  });
  it('un bloqueo tardío no da derecho a contraatacar', () => {
    const state = startFight();
    play(state, [[idle, 20]], BIT.BL);
    const events = play(state, [[BIT.LP, 2], [idle, 8]], BIT.BL);
    expect(events.some((e) => e.type === 'block' && !e.perfect)).toBe(true);
    const later = Array.from({ length: 10 }, () => stepMatch(state, [idle, BIT.BL | BIT.HP])).flat();
    expect(later.some((e) => e.type === 'riposte')).toBe(false);
  });
  it('si se acaba el tiempo, el que perdió lo acepta de pie y el otro celebra', () => {
    const state = startFight('gato', 3);
    state.fighters[1].hp -= 200;
    state.timer = 2;
    play(state, [[idle, 4]]);
    expect(state.phase.kind).toBe('roundEnd');
    play(state, [[idle, VERDICT_FRAME + 4]]);
    expect(state.fighters.map((f) => animationOf(f).clip)).toEqual(['victory', 'derrota']);
  });
  it('los once tienen contraataque y derrota propios, y el contraataque dura lo que su segundo remate', () => {
    for (const { id } of ROSTER) {
      expect(clipIds(id)).toEqual(expect.arrayContaining(['contra', 'derrota']));
      expect(clipDuration(id, 'contra')).toBe(clipDuration(id, 'end2'));
    }
  });
  it('fatality completa: remata y cierra el combate', () => {
    const state = startFight();
    state.fighters[0].wins = 1;
    state.fighters[1].hp = 1;
    play(state, [[BIT.LP, 2], [idle, 60]]);
    expect(state.phase.kind).toBe('finish');
    const { command } = getCharacter('gato').fatalities[0];
    const masks: Record<string, number> = { D: BIT.DOWN, F: BIT.RIGHT, B: BIT.LEFT, HK: BIT.HK };
    const events = play(state, [...command.flatMap(([t]) => [[masks[t!]!, 3], [idle, 3]] as const), [idle, 600]]);
    expect(events).toContainEqual(expect.objectContaining({ type: 'matchEnd', fatality: true }));
  });
  it.each(ROSTER.flatMap((c) => c.fatalities.map((f) => [c.id, f.name, f.command] as const)))('%s: %s sale con sus teclas', (id, _name, command) => {
    const state = startFight(id);
    state.fighters[0].wins = 1;
    state.fighters[1].hp = 1;
    play(state, [[BIT.LP, 2], [idle, 60]]);
    expect(state.phase.kind).toBe('finish');
    const keys: Record<string, number> = { D: BIT.DOWN, U: BIT.UP, F: BIT.RIGHT, B: BIT.LEFT, LP: BIT.LP, HP: BIT.HP, LK: BIT.LK, HK: BIT.HK };
    play(state, command.flatMap(([t]) => [[keys[t!]!, 3], [idle, 3]] as const));
    expect(state.phase.kind).toBe('cinematic');
  });
  it('es determinista: restaurar una copia y repetir entradas da el mismo resultado', () => {
    const state = createMatch({ players: ['perro', 'pulpo'], mode: 'versus', seed: 7 });
    const inputs: [InputMask, InputMask][] = [];
    const ais = [createAi(3), createAi(9)] as const;
    let saved: MatchState | undefined;
    for (let i = 0; i < 1500; i++) {
      if (i === 700) saved = cloneMatch(state);
      const input: [InputMask, InputMask] = [thinkAi(ais[0], state, 0, 'dificil'), thinkAi(ais[1], state, 1, 'leyenda')];
      inputs.push(input);
      stepMatch(state, input);
    }
    const replay = saved!;
    inputs.slice(700).forEach((input) => stepMatch(replay, input));
    expect(replay).toEqual(state);
  });
  it('la CPU termina combates completos con cualquier pareja', () => {
    const summary: string[] = [];
    for (const a of ROSTER) for (const b of ROSTER) {
      if (a.id === b.id) continue;
      const state = createMatch({ players: [a.id, b.id], mode: 'versus', seed: 5 });
      const ais = [createAi(11), createAi(23)] as const;
      let guard = 0;
      while (state.phase.kind !== 'matchEnd' && guard++ < 40000) {
        stepMatch(state, [thinkAi(ais[0], state, 0, 'dificil'), thinkAi(ais[1], state, 1, 'dificil')]);
        for (const f of state.fighters) expect(Number.isFinite(f.x + f.y + f.hp)).toBe(true);
      }
      expect(state.phase.kind).toBe('matchEnd');
      if (state.phase.kind === 'matchEnd') summary.push(`${a.id}-${b.id}:${state.fighters[state.phase.winner].id}${state.phase.fatality ? '*' : ''}@${state.frame}`);
    }
    console.log(summary.join(' '));
  }, 60_000);
});

describe('alcance de los golpes', () => {
  const HOLD: Record<string, number> = { F: BIT.RIGHT, B: BIT.LEFT, D: BIT.DOWN, DF: BIT.DOWN | BIT.RIGHT, DB: BIT.DOWN | BIT.LEFT };
  it.each(ROSTER.map((c) => [c.id, c] as const))('%s: todos los golpes de suelo conectan cuerpo a cuerpo en modo práctica', (id, c) => {
    const missed: string[] = [];
    for (const move of c.moves) {
      if (move.kind !== 'normal' && move.kind !== 'agarre' && move.kind !== 'especial' && move.kind !== 'definitivo') continue;
      if (move.kind === 'especial' && move.effect.kind === 'parry' && !move.effect.strikes) continue;
      const state = createMatch({ players: [id, 'gato'], mode: 'practica' });
      [state.fighters[0].x, state.fighters[1].x] = [-0.52, 0.52];
      state.fighters[0].meter = 300;
      const mask = move.kind === 'especial' ? BIT.SP | (HOLD[move.shortcut] ?? 0) : move.command[0]!.reduce((sum, t) => sum | (HOLD[t] ?? BIT[t as keyof typeof BIT]), 0);
      const events = play(state, [[idle, 2], [mask, 3], [idle, 150]]);
      if (!events.some((e) => e.type === 'hit' || (e.type === 'cinematicStart' && move.kind === 'definitivo'))) missed.push(move.id);
    }
    expect(missed).toEqual([]);
  });
  it('los combos completos conectan todos sus golpes', () => {
    const broken: string[] = [];
    for (const c of ROSTER) for (const combo of c.combos) {
      const state = createMatch({ players: [c.id, 'gato'], mode: 'practica' });
      [state.fighters[0].x, state.fighters[1].x] = [-0.5, 0.5];
      const seen = new Set<string>();
      const step = (mask: number): void => { for (const e of stepMatch(state, [mask, idle])) if (e.type === 'hit') seen.add(e.moveId); };
      step(idle);
      for (const command of combo.inputs) {
        const mask = command[0]!.reduce((sum, t) => sum | (HOLD[t] ?? BIT[t as keyof typeof BIT]), 0);
        // Pulsa hasta que el golpe salga y espera a que haga contacto, como haría un jugador.
        const started = state.fighters[0].action;
        for (let i = 0; i < 40 && (state.fighters[0].action === started || state.fighters[0].action.kind !== 'attack'); i++) step(i % 4 < 2 ? mask : mask & 15);
        for (let i = 0; i < 40; i++) {
          const { action } = state.fighters[0];
          if (action.kind !== 'attack' || action.contact) break;
          step(idle);
        }
      }
      for (let i = 0; i < 40; i++) step(idle);
      const missing = combo.moveIds.filter((id) => !seen.has(id));
      if (missing.length > 0) broken.push(`${c.id}/${combo.name}: ${missing.join(',')}`);
    }
    expect(broken).toEqual([]);
  });
});

describe('colisión OBB', () => {
  it('detecta cajas rotadas que se tocan y descarta las separadas', () => {
    const a = { x: 0, y: 0, halfW: 1, halfH: 0.2, angle: Math.PI / 4 };
    expect(overlaps(a, { x: 0.7, y: 0.7, halfW: 0.2, halfH: 0.2, angle: 0 })).toBe(true);
    expect(overlaps(a, { x: 0.7, y: -0.7, halfW: 0.2, halfH: 0.2, angle: 0 })).toBe(false);
  });
});

describe('súper, modo MAX y superespecial oculto', () => {
  const MASK: Readonly<Record<string, InputMask>> = { D: BIT.DOWN, F: BIT.RIGHT, B: BIT.LEFT, LP: BIT.LP, HP: BIT.HP, LK: BIT.LK, HK: BIT.HK };
  const typed = (id: 'gato' | 'perro' | 'pulpo' | 'panda', kind: 'super' | 'oculto'): Script =>
    getCharacter(id).moves.find((m) => m.kind === kind)!.command.flatMap((step) => [[MASK[step[0]!]!, 3], [0, 2]] as const);
  const goMax: Script = [[BIT.BL, 3], [BIT.BL | BIT.TH, 2], [0, 3]];

  it.each(['gato', 'perro', 'pulpo', 'panda'] as const)('%s: el súper gasta una barra y conecta', (id) => {
    const state = startFight(id);
    state.fighters[0].meter = 100;
    const events = play(state, [...typed(id, 'super'), [0, 60]]);
    expect(events.some((e) => e.type === 'super' && e.moveId === 'super')).toBe(true);
    expect(events.some((e) => e.type === 'cinematicStart' && e.cinematic === 'super')).toBe(true);
  });
  it('el modo MAX cuesta una barra y se apaga solo', () => {
    const state = startFight();
    state.fighters[0].meter = 100;
    const events = play(state, goMax);
    expect(events.some((e) => e.type === 'max')).toBe(true);
    expect(state.fighters[0].meter).toBe(0);
    expect(play(state, [[0, 560]]).some((e) => e.type === 'maxEnd')).toBe(true);
    expect(state.fighters[0].max).toBe(0);
  });
  it.each(['gato', 'perro', 'pulpo', 'panda'] as const)('%s: el oculto solo sale con MAX, dos barras y poca vida', (id) => {
    const healthy = startFight(id);
    healthy.fighters[0].meter = 300;
    play(healthy, goMax);
    expect(play(healthy, [...typed(id, 'oculto'), [0, 30]]).some((e) => e.type === 'super' && e.moveId === 'oculto')).toBe(false);

    const state = startFight(id);
    state.fighters[0].meter = 300;
    state.fighters[0].hp = state.fighters[0].recoverable = state.fighters[0].maxHp * 0.2;
    play(state, goMax);
    const events = play(state, [...typed(id, 'oculto'), [0, 40 + ULTIMATE_FREEZE]]);
    expect(events.some((e) => e.type === 'cinematicStart' && e.cinematic === 'oculto')).toBe(true);
    expect(state.fighters[0].meter).toBe(0);
  });
});
