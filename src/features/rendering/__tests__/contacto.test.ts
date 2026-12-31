import { afterEach, describe, expect, it } from 'vitest';
import { holdGraphics, graphics } from '../../../shared/lib/equipo';
import { updateSettings } from '../../../shared/lib/settings';
import { getCharacter, poseAt, ROSTER } from '../../characters';
import { animationOf, createMatch, stepMatch } from '../../combat/engine';
import { BIT } from '../../combat/input';
import { Footing } from '../apoyo';
import { GIVE, Lunge, missOf, placeOf, type Body } from '../alcance';
import { scenesOf, staged } from '../ensayo';
import type { FighterState } from '../../combat/state';

const seen = (f: FighterState): Body => { const { clip, frame } = animationOf(f); return { id: f.id, pose: poseAt(f.id, clip, frame), x: f.x, y: f.y, facing: f.facing, lost: f.lost }; };

describe('apoyo', () => {
  it('al caminar, el pie que pisa patina menos que sin corregir y el cuerpo apenas se corre', () => {
    for (const { id } of ROSTER) {
      const match = createMatch({ players: [id, 'oso'], mode: 'practica', seed: 3 });
      const [walker] = match.fighters;
      const footing = new Footing(id);
      let [bare, fixed, last]: [number, number, { x: number; shift: number }[] | null] = [0, 0, null];
      for (let t = 0; t < 90; t++) {
        const body = seen(walker);
        const { shift } = footing.step(body.pose, body.x, body.y, body.facing, 1);
        expect(Math.abs(shift), id).toBeLessThanOrEqual(0.161);
        const feet = (['pie-a', 'pie-b'] as const).map((part) => { const at = placeOf(body, part); return at && at[1] < 0.14 ? { x: at[0], shift } : { x: NaN, shift }; });
        if (last) {
          const slips = feet.map((foot, i) => [Math.abs(foot.x - last![i]!.x), Math.abs(foot.x + foot.shift - last![i]!.x - last![i]!.shift)] as const).filter(([raw]) => Number.isFinite(raw));
          if (slips.length > 0) { bare += Math.min(...slips.map((s) => s[0])); fixed += Math.min(...slips.map((s) => s[1])); }
        }
        last = feet;
        stepMatch(match, [BIT.LEFT, 0]);
      }
      expect(fixed, id).toBeLessThan(bare);
    }
  });
});

describe('alcance', () => {
  it('quien pega se acomoda hasta tocar, aguanta y vuelve a su lugar', () => {
    const lunge = new Lunge();
    lunge.land({ ahead: 0.25, up: 0 }, GIVE.pelea, 7);
    let at = 0;
    for (let i = 0; i < 6; i++) at = lunge.step(1).ahead;
    expect(at).toBeCloseTo(0.25, 1);
    for (let i = 0; i < 60; i++) at = lunge.step(1).ahead;
    expect(Math.abs(at)).toBeLessThan(0.01);
    lunge.land({ ahead: 3, up: 0 }, GIVE.pelea, 7);
    for (let i = 0; i < 6; i++) at = lunge.step(1).ahead;
    expect(at).toBeLessThanOrEqual(GIVE.pelea.ahead);
  });
});

describe('sentencias que se entienden', () => {
  const BLOWS = /^(victory|idle|taunt|block|gaze|charge|shiko)/;
  it.each(ROSTER.map(({ id }) => id))('%s: primero llega el golpe y luego reacciona el otro', (id) => {
    const moves = getCharacter(id).moves;
    for (const scene of scenesOf(id)) {
      if (scene.type !== 'fatality' && scene.type !== 'oculto') continue;
      let clip = '';
      let from = 0;
      expect(scene.steps.map((s) => s.at), scene.title).toEqual([...scene.steps.map((s) => s.at)].sort((a, b) => a - b));
      for (const step of scene.steps) {
        if (step.attacker) { clip = step.attacker; from = step.at - (step.skip ?? 0); }
        const move = moves.find((m) => m.id === clip);
        if (!move || (step.blood ?? 0) < 20 || step.hold) continue;
        expect(step.at - from, `${scene.title} ${step.at} ${clip}`).toBeGreaterThanOrEqual(move.frames.startup - 1);
      }
    }
  });

  it('casi todos los golpes de las sentencias tocan al rival, sea quien sea', () => {
    let near = 0;
    let all = 0;
    for (const { id } of ROSTER) for (const { id: foe } of ROSTER) for (const scene of scenesOf(id)) {
      if (scene.type !== 'fatality') continue;
      const { state } = staged([id, foe], 0, scene);
      for (let t = 0; t < scene.duration; t++) for (const event of stepMatch(state, [0, 0])) {
        if (event.type !== 'cinematicStep' || (event.step.blood ?? 0) < 20 || event.step.hold) continue;
        const [striker, victim] = state.fighters;
        const { clip } = animationOf(striker);
        if (striker.hidden || victim.hidden || BLOWS.test(clip)) continue;
        const miss = missOf(seen(striker), seen(victim), getCharacter(id).moves.find((m) => m.id === clip)?.hit ?? null);
        if (!miss) continue;
        all++;
        const { back, ahead } = GIVE.escena;
        if (Math.abs(miss.ahead - Math.min(ahead, Math.max(-back, miss.ahead))) < 0.12) near++;
      }
    }
    expect(all).toBeGreaterThan(300);
    expect(near / all).toBeGreaterThan(0.95);
  });
});

describe('la calidad gráfica durante una pelea', () => {
  afterEach(() => updateSettings({ quality: 'auto' }));
  it('se queda como empezó aunque se cambie en las opciones, y al salir vale la nueva', () => {
    updateSettings({ quality: 'alta' });
    const high = graphics();
    const letGo = holdGraphics();
    const also = holdGraphics();
    updateSettings({ quality: 'minima' });
    expect(graphics()).toEqual(high);
    letGo(); letGo();
    expect(graphics()).toEqual(high);
    also();
    expect(graphics()).not.toEqual(high);
  });
});
