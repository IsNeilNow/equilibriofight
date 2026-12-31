import { describe, expect, it } from 'vitest';
import { boneFrames, clipIds, drawingCount, framesOf, packSizes, partCenter, STORY_CLIPS } from '../../animation/dibujos';
import { PART_IDS } from '../../animation/piezas';
import { getMove, hasClip, poseAt, ROSTER } from '../../characters';
import { createAi, thinkAi } from '../ai';
import { cutPoint, expandCut, limbOf, strikingLimb, zoneAt, zoneBoxes, ZONE_IDS, zoneState } from '../anatomy';
import { activeHitBox, createMatch, fighterHurtBoxes, startCinematic, stepMatch, struckZone } from '../engine';
import { BIT } from '../input';
import { DEFAULT_RULES, type GameEvent, type MatchState } from '../state';
import type { CharacterId } from '../../characters/types';

const RULES = { ...DEFAULT_RULES, dismember: true };
function fight(a: CharacterId = 'gato', b: CharacterId = 'cuervo', rules = RULES): MatchState {
  const state = createMatch({ players: [a, b], mode: 'versus', rules });
  while (state.phase.kind === 'intro') stepMatch(state, [0, 0]);
  state.fighters[0].x = -0.5;
  state.fighters[1].x = 0.5;
  return state;
}
/** Dos máquinas pelean con el lado 2 muy castigado de brazos y piernas hasta que alguien pierde un miembro. */
function brawl(rules = RULES): { state: MatchState; sever: Extract<GameEvent, { type: 'sever' }> | undefined } {
  let state = fight('perro', 'cuervo', rules);
  for (let seed = 1; seed < 6; seed++) {
    state = fight('perro', 'cuervo', rules);
    const ais = [createAi(seed), createAi(seed + 40)] as const;
    for (let i = 0; i < 2400 && state.phase.kind === 'fight'; i++) {
      const victim = state.fighters[1];
      victim.hp = victim.maxHp * 0.35;
      state.fighters[0].hp = state.fighters[0].maxHp;
      for (const zone of ZONE_IDS) if (limbOf(zone)) victim.zones[zone] = Math.max(victim.zones[zone] ?? 0, 0.1);
      const sever = stepMatch(state, [thinkAi(ais[0], state, 0, 'dificil'), thinkAi(ais[1], state, 1, 'facil')]).find((e) => e.type === 'sever');
      if (sever) return { state, sever };
    }
  }
  return { state, sever: undefined };
}

describe('zonas del cuerpo', () => {
  it.each(ROSTER.map((c) => c.id))('%s: en guardia se ven todas sus zonas principales', (id) => {
    for (const frame of [...framesOf(id, 'idle'), ...framesOf(id, 'walk-f')]) {
      const zones = zoneBoxes(id, frame, []).map((b) => b.zone);
      expect(zones, `${id}/${frame}`).toEqual(expect.arrayContaining(['cabeza', 'torso', 'abdomen', 'cuello']));
      expect(zones.length, `${id}/${frame}`).toBeGreaterThan(10);
    }
  });
  it.each(ROSTER.map((c) => c.id))('%s: los impactos se reparten de arriba abajo', (id) => {
    const frame = framesOf(id, 'idle')[0]!;
    const [x, y] = partCenter(id, frame, 'cabeza')!;
    expect(zoneAt(id, frame, [], x, y)).toBe('cabeza');
    expect(limbOf(zoneAt(id, frame, [], 0.3, 0.05))).toMatch(/^pierna/);
  });
  it.each(ROSTER.map((c) => c.id))('%s: están todos sus dibujos, mapas, fondos y esqueletos', (id) => {
    const sizes = packSizes(id);
    for (const kind of ['cuadros', 'zonas', 'bajo'] as const) expect(sizes[kind], `${id}/${kind}`).toHaveLength(drawingCount(id));
    expect(sizes.huesos).toHaveLength(boneFrames(id).length);
    expect([...sizes.cuadros, ...sizes.zonas, ...sizes.huesos].every((bytes) => bytes > 100)).toBe(true);
    const fought = new Set(clipIds(id).filter((clip) => !STORY_CLIPS.has(clip)).flatMap((clip) => framesOf(id, clip)));
    expect([...fought].filter((frame) => sizes.bajo[frame]! <= 100)).toEqual([]);
    for (const clip of clipIds(id)) for (const frame of framesOf(id, clip)) expect(frame, `${id}/${clip}`).toBeLessThan(drawingCount(id));
  });
  it('una zona pasa de sana a herida, rota y perdida', () => {
    const at = (damage: number, lost = false) => zoneState({ zones: { 'mano-a': damage }, lost: lost ? ['mano-a'] : [] }, 'mano-a');
    expect([at(0), at(0.1), at(0.2), at(0.2, true)]).toEqual(['sano', 'herido', 'roto', 'perdido']);
  });
  it('al cortar se va lo que cuelga', () => {
    expect(expandCut(['brazo-a']).sort()).toEqual(['antebrazo-a', 'brazo-a', 'mano-a']);
    expect(expandCut(['todo'])).toEqual([...PART_IDS]);
  });
});

describe('desmembramiento en la pelea', () => {
  it('un golpe fuerte arranca un miembro castigado y actualiza cajas y movilidad', () => {
    const { state, sever } = brawl();
    const before = zoneBoxes('cuervo', framesOf('cuervo', 'idle')[0]!, []).length;
    expect(sever).toBeDefined();
    const { lost, id } = state.fighters[sever!.victim];
    expect(lost.length).toBeGreaterThan(0);
    expect(lost.some((p) => p === 'cabeza' || p === 'torso')).toBe(false);
    expect(zoneBoxes(id, framesOf(id, 'idle')[0]!, lost).length).toBeLessThan(before);
    for (let y = 0; y < 2; y += 0.1) expect(lost as readonly string[]).not.toContain(struckZone(state.fighters[sever!.victim], state.fighters[sever!.victim].x - 0.3, y));
  });
  it('con la opción apagada nadie pierde nada', () => {
    const { state, sever } = brawl(DEFAULT_RULES);
    expect(sever).toBeUndefined();
    expect(state.fighters[1].lost).toEqual([]);
  });
  it('sin una pierna la caja baja se estrecha y camina más lento', () => {
    const state = fight();
    const f = state.fighters[0];
    const [, , whole] = fighterHurtBoxes(f);
    const walk = (): number => { const x = f.x; for (let i = 0; i < 10; i++) stepMatch(state, [BIT.LEFT, 0]); return Math.abs(f.x - x); };
    const fast = walk();
    f.lost = expandCut([cutPoint('pierna-b')]);
    expect(fighterHurtBoxes(f)[2]!.halfW).toBeLessThan(whole!.halfW);
    expect(walk()).toBeLessThan(fast);
    f.lost = expandCut(['pierna-a', 'pierna-b']);
    expect(fighterHurtBoxes(f)).toHaveLength(2);
  });
  it('sin el brazo que golpea el puñetazo queda corto', () => {
    const reach = (lost: boolean): number => {
      const state = fight('perro');
      state.fighters[1].x = 3;
      if (lost) state.fighters[0].lost = expandCut([cutPoint(strikingLimb('perro', poseAt('perro', 'hp', getMove('perro', 'hp').frames.startup).frame)!)]);
      for (let i = 0; i < 40; i++) {
        stepMatch(state, [i < 2 ? BIT.HP : 0, 0]);
        const box = activeHitBox(state.fighters[0]);
        if (box) return box.x + box.halfW - state.fighters[0].x;
      }
      return 0;
    };
    expect(reach(true)).toBeLessThan(reach(false));
  });
  it('el cuerpo vuelve completo en el siguiente round', () => {
    const state = fight();
    state.fighters[1].lost = expandCut(['antebrazo-a']);
    state.fighters[1].hp = 0;
    for (let i = 0; i < 400 && state.round === 1; i++) stepMatch(state, [0, 0]);
    expect(state.round).toBe(2);
    expect(state.fighters[1].lost).toEqual([]);
  });
});

describe('fatalities: todas contra todos', () => {
  const pairs = ROSTER.flatMap((a) => ROSTER.map((b) => [a.id, b.id] as const));
  it.each(pairs)('%s ejecuta a %s', (a, b) => {
    for (const fatality of ROSTER.find((c) => c.id === a)!.fatalities) {
      const state = fight(a, b);
      state.fighters[0].wins = 2;
      startCinematic(state, state.fighters[0], { type: 'fatality', title: fatality.name, steps: fatality.steps, duration: fatality.duration, damage: 0 }, []);
      let lostBefore = 0;
      // Con cámara lenta la escena tarda más que su guion.
      for (let i = 0; i <= fatality.duration * 2 && state.phase.kind === 'cinematic'; i++) {
        stepMatch(state, [0, 0]);
        for (const f of state.fighters) {
          expect([f.x, f.y].every(Number.isFinite)).toBe(true);
          if (f.action.kind === 'cinematic') {
            expect(hasClip(f.id, f.action.clip), `${f.id}/${f.action.clip}`).toBe(true);
            expect(Number.isFinite(poseAt(f.id, f.action.clip, f.action.t).x)).toBe(true);
          }
        }
        // Lo cortado no vuelve a crecer a mitad de la escena.
        expect(state.fighters[1].lost.length).toBeGreaterThanOrEqual(lostBefore);
        lostBefore = state.fighters[1].lost.length;
      }
      expect(state.phase.kind).toBe('matchEnd');
      expect(lostBefore, fatality.name).toBeGreaterThan(0);
    }
  });
  it('los veintidós remates son distintos entre sí', () => {
    const scripts = ROSTER.flatMap((c) => c.fatalities.map((f) => JSON.stringify(f.steps.map(({ attacker, victim, prop, sever, camera }) => [attacker, victim, prop, sever, camera]))));
    expect(new Set(scripts).size).toBe(22);
    for (const c of ROSTER) for (const [i, f] of c.fatalities.entries()) expect(f.steps.some((s) => s.attacker === `fat${i + 1}`), `${c.id} ${f.name}`).toBe(true);
  });
});

it('en peleas completas entre máquinas los cortes ocurren de vez en cuando, no siempre', () => {
  let severs = 0;
  let matches = 0;
  for (let i = 0; i < 20; i++) {
    const state = createMatch({ players: [ROSTER[i % 11]!.id, ROSTER[(i * 3 + 4) % 11]!.id], mode: 'versus', seed: i + 3, rules: RULES });
    const ais = [createAi(i + 1), createAi(i + 50)] as const;
    for (let f = 0; f < 16000 && state.phase.kind !== 'matchEnd'; f++) severs += stepMatch(state, [thinkAi(ais[0], state, 0, 'normal'), thinkAi(ais[1], state, 1, 'normal')]).filter((e) => e.type === 'sever').length;
    matches++;
  }
  // eslint-disable-next-line no-console
  console.info(`cortes por pelea: ${severs / matches}`);
  expect(severs).toBeGreaterThan(0);
  expect(severs / matches).toBeLessThan(3);
});
