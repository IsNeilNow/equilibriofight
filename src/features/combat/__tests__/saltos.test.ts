import { describe, expect, it } from 'vitest';
import { clipDuration, poseAt, ROSTER } from '../../characters';
import type { CharacterId } from '../../characters/types';
import { animationOf, createMatch, stepMatch } from '../engine';
import { BIT } from '../input';
import { asUpright, JUMP_PROFILES, LEAPS, leapHeight, leapOf } from '../saltos';
import type { MatchState } from '../state';

const ready = (id: CharacterId): MatchState => {
  const state = createMatch({ players: [id, 'perro'], mode: 'practica', seed: 3 });
  state.phase = { kind: 'fight', t: 0 };
  return state;
};
/** Salta y anota la altura de cada cuadro hasta que vuelve a estar en guardia. */
function jumpOf(id: CharacterId, hold: number = BIT.UP): { heights: number[]; x: number; kinds: string[] } {
  const state = ready(id);
  const start = state.fighters[0].x;
  const heights: number[] = [];
  const kinds: string[] = [];
  for (let i = 0; i < 140; i++) {
    stepMatch(state, [i < 2 ? hold : 0, 0]);
    heights.push(state.fighters[0].y);
    kinds.push(state.fighters[0].action.kind);
    if (i > 5 && state.fighters[0].action.kind === 'idle') break;
  }
  return { heights, x: state.fighters[0].x - start, kinds };
}

describe('saltos según el peso', () => {
  it.each(ROSTER.map((c) => c.id))('%s se agacha, llega a su altura y cae en su tiempo', (id) => {
    const { squat, height, up, down, land, frames } = LEAPS[id];
    const { heights, kinds } = jumpOf(id);
    expect(heights.slice(0, squat - 1).every((y) => y === 0)).toBe(true);
    expect(Math.max(...heights)).toBeCloseTo(height, 1);
    const air = heights.filter((y) => y > 0).length;
    expect(Math.abs(air - (up + down))).toBeLessThanOrEqual(2);
    expect(kinds.filter((k) => k === 'land').length).toBe(land);
    expect(leapHeight(id, squat + up)).toBeCloseTo(height, 5);
    expect(leapHeight(id, frames)).toBeCloseTo(0, 5);
    // El dibujo dura lo mismo que el salto.
    expect(clipDuration(id, 'jump-n')).toBe(frames);
    expect(clipDuration(id, 'jump-f')).toBe(frames);
    expect(clipDuration(id, 'getup')).toBe(LEAPS[id].standUp);
  });
  it('nadie salta igual que otro', () => {
    const marks = ROSTER.map(({ id }) => { const { squat, height, up, down, across } = LEAPS[id]; return [squat, height, up, down, across].join('/'); });
    expect(new Set(marks).size).toBe(marks.length);
  });
  it('el pesado tarda más en levantarse', () => {
    const { gato, oso, panda, tigre } = LEAPS;
    expect(Math.min(oso.standUp, panda.standUp)).toBeGreaterThan(Math.max(gato.standUp, tigre.standUp) + 5);
  });
  it('el cuervo planea y el oso se desploma', () => {
    expect(LEAPS.cuervo.down).toBeGreaterThan(LEAPS.cuervo.up * 1.3);
    expect(LEAPS.oso.down).toBeLessThan(LEAPS.oso.up);
  });
  it('un golpe en el aire no cambia lo que dura el salto', () => {
    const { frames } = LEAPS.gato;
    const state = ready('gato');
    let landed = 0;
    for (let i = 1; i < 90 && landed === 0; i++) {
      const events = stepMatch(state, [i <= 2 ? BIT.UP : i === 12 ? BIT.HK : 0, 0]);
      if (events.some((e) => e.type === 'land')) landed = i;
    }
    expect(Math.abs(landed - frames)).toBeLessThanOrEqual(2);
  });
});

/** Cuánto gira el dibujo en cada cuadro de un salto, y en el resto de lo que venga después. */
function turnsOf(id: CharacterId, hold: number, meddle: (state: MatchState, i: number) => void = () => undefined): { turns: number[]; kinds: string[] } {
  const state = ready(id);
  const turns: number[] = [];
  const kinds: string[] = [];
  for (let i = 0; i < 120; i++) {
    meddle(state, i);
    stepMatch(state, [i < 2 ? hold : 0, 0]);
    const [f] = state.fighters;
    const { clip, frame } = animationOf(f);
    turns.push(poseAt(id, clip, frame).rot);
    kinds.push(f.action.kind);
    if (i > 5 && f.action.kind === 'idle') break;
  }
  return { turns, kinds };
}
/** Lo que falta para volver a estar derecho. */
const tilt = (turn: number): number => Math.abs(((turn % 360) + 540) % 360 - 180);

describe('salto hacia atrás', () => {
  const IDS = ROSTER.map(({ id }) => id);
  it.each(IDS)('%s se repliega en su tiempo, a su altura y sin pasarse de su giro', (id) => {
    const arc = leapOf(id, true);
    const { heights, x, kinds } = jumpOf(id, BIT.UP | BIT.LEFT);
    expect(Math.max(...heights)).toBeCloseTo(arc.height, 1);
    expect(x).toBeLessThan(-0.7);
    expect(clipDuration(id, 'jump-b')).toBe(arc.frames);
    expect(kinds.filter((k) => k === 'land').length).toBe(arc.land);
    const { turns } = turnsOf(id, BIT.UP | BIT.LEFT);
    expect(Math.max(...turns.map(Math.abs))).toBeLessThanOrEqual(JUMP_PROFILES[id].maxBackSpinDeg);
    // Al tocar el piso ya está derecho, y el giro nunca se va juntando de un salto a otro.
    expect(tilt(turns[arc.frames]!)).toBeLessThan(1);
    expect(tilt(turns.at(-1)!)).toBeLessThan(1);
  });
  it('gira solo quien por su arte da vueltas en el aire, y nunca más de una', () => {
    for (const id of IDS) {
      const most = Math.max(...turnsOf(id, BIT.UP | BIT.RIGHT).turns.map(Math.abs));
      expect(most, id).toBeLessThanOrEqual(JUMP_PROFILES[id].allowAirSpin ? 360 : 12);
    }
  });
  it('los pesados: brinco bajo, corto y a plomo', () => {
    for (const id of IDS) {
      const { weightClass, backJumpStyle, maxBackSpinDeg } = JUMP_PROFILES[id];
      if (weightClass !== 'heavy') { expect(backJumpStyle === 'heavy_hop').toBe(false); continue; }
      const arc = leapOf(id, true);
      expect([backJumpStyle, maxBackSpinDeg]).toEqual(['heavy_hop', 0]);
      expect(arc.height).toBeLessThanOrEqual(1);
      expect(arc.down).toBeLessThan(arc.up);
      expect(LEAPS[id].weight).toBeGreaterThan(1.3);
    }
  });
  it('mirar al otro lado no suma ni un grado', () => {
    const other = turnsOf('ajolote', BIT.UP | BIT.RIGHT, (state) => { const [a, b] = state.fighters; if (a.x < b.x) [a.x, b.x] = [1.4, -1.4]; }).turns;
    expect(other.map((v) => Math.round(v))).toEqual(turnsOf('ajolote', BIT.UP | BIT.LEFT).turns.map((v) => Math.round(v)));
  });
  it('si le pegan en pleno giro, el giro se corta', () => {
    const { turns, kinds } = turnsOf('mono', BIT.UP | BIT.LEFT, (state, i) => { if (i === 16) Object.assign(state.fighters[0], { action: { kind: 'launched', t: 0 }, vx: 0, vy: 0.05 }); });
    expect(turns[15]!).toBeGreaterThan(60);
    expect(tilt(turns[kinds.indexOf('launched')]!)).toBeLessThan(5);
  });
  it('quien pega en el aire sigue desde el mismo punto del vuelo', () => {
    for (const id of IDS) {
      const [back, up] = [leapOf(id, true), LEAPS[id]];
      expect(asUpright(id, back.squat + back.up)).toBeCloseTo(up.squat + up.up);
      expect(asUpright(id, back.frames)).toBeCloseTo(up.frames);
    }
  });
});
