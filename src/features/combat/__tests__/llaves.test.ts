import { describe, expect, it } from 'vitest';
import { hasDrawnClip, partCenter } from '../../animation/dibujos';
import type { PartId } from '../../animation/piezas';
import { getCharacter, poseAt, ROSTER } from '../../characters';
import type { CharacterId } from '../../characters/types';
import { STAGE_HALF_WIDTH } from '../constants';
import { createMatch, stepMatch } from '../engine';
import { CENTER, foreshorten, headFirst, heldAt, holdOf } from '../llaves';

const IDS = ROSTER.map((c) => c.id);
const throwsOf = (id: CharacterId) => getCharacter(id).moves.filter((m) => m.kind === 'agarre' || (m.kind === 'especial' && m.effect.kind === 'agarre'));
/** Los dibujos de quien sufre una llave ya existen para él. */
const drawn = (id: CharacterId): boolean => hasDrawnClip(id, 'v-nuca');

describe('llaves', () => {
  it('cada agarre tiene su propia técnica', () => {
    const seen = new Set<string>();
    for (const id of IDS) for (const move of throwsOf(id)) {
      const technique = holdOf(id, move.id);
      expect(technique, `${id} ${move.id}`).not.toBeNull();
      const { grips, slam, beats = [] } = technique!;
      expect(grips[0]!.at).toBe(0);
      grips.forEach((g, i) => { expect(g.at).toBeGreaterThanOrEqual(grips[i - 1]?.at ?? 0); expect(Boolean(g.grip) !== Boolean(g.spot), `${id} ${move.id} ${g.at}`).toBe(true); });
      expect(slam).toBeLessThanOrEqual(1.1);
      beats.forEach((beat) => { expect(beat).toBeLessThan(slam); });
      const shape = JSON.stringify(grips);
      expect(seen.has(shape), `${id} ${move.id} repite otra llave`).toBe(false);
      seen.add(shape);
    }
    expect(seen.size).toBeGreaterThanOrEqual(33);
  });

  it.each(IDS)('%s sujeta a cualquiera sin saltos ni pies bajo el piso', (id) => {
    for (const move of throwsOf(id)) {
      const { startup, active } = move.frames;
      const last = Math.round(active * holdOf(id, move.id)!.slam);
      for (const victim of IDS.filter(drawn)) {
        let before: ReturnType<typeof heldAt> | null = null;
        for (let i = 0; i <= last; i++) {
          const now = heldAt(id, move.id, startup + i, i / active, victim, i);
          const where = `${id} ${move.id} a ${victim}, cuadro ${i}`;
          const pose = poseAt(victim, now.clip, now.frame);
          for (const foot of ['pie-a', 'pie-b', 'cabeza'] as const) {
            const at = partCenter(victim, pose.frame, foot);
            if (!at) continue;
            const angle = ((now.rot + pose.rot) * Math.PI) / 180;
            const height = now.y + pose.y + at[0] * Math.sin(angle) + (at[1] - CENTER) * Math.cos(angle);
            expect(height, `${where}: ${foot}`).toBeGreaterThan(-0.05);
          }
          if (before) expect(Math.hypot(now.x - before.x, now.y - before.y), where).toBeLessThan(1.2);
          before = now;
        }
      }
    }
  });

  it.each(IDS)('%s tiene las manos en lo que sujeta', (id) => {
    const partsOf = { manos: ['mano-a', 'mano-b'], 'mano-a': ['mano-a'], 'mano-b': ['mano-b'], pies: ['pie-a', 'pie-b'], 'pie-a': ['pie-a'], piernas: ['pierna-a', 'pierna-b'], cabeza: ['cabeza'], torso: ['torso'] } as const;
    const middle = (who: CharacterId, clip: string, frame: number, parts: readonly PartId[], rot = 0): readonly [number, number] => {
      const pose = poseAt(who, clip, frame);
      const seen = parts.flatMap((part) => { const at = partCenter(who, pose.frame, part); return at ? [at] : []; });
      const [x, y] = [seen.reduce((sum, p) => sum + p[0], 0) / seen.length, seen.reduce((sum, p) => sum + p[1], 0) / seen.length - CENTER];
      const angle = ((rot + pose.rot) * Math.PI) / 180;
      return [pose.x + x * Math.cos(angle) - y * Math.sin(angle), pose.y + CENTER + x * Math.sin(angle) + y * Math.cos(angle)];
    };
    for (const move of throwsOf(id)) {
      const { grips } = holdOf(id, move.id)!;
      const { startup, active } = move.frames;
      for (const victim of IDS.filter(drawn)) for (const [i, held] of grips.entries()) {
        // Del cuello y del brazo, que es donde más se nota.
        if (!held.grip || !(held.body === 'v-nuca' || held.body === 'v-codo')) continue;
        const t = Math.ceil(held.at * active);
        if (grips[i + 1] && t / active >= grips[i + 1]!.at) continue;
        const now = heldAt(id, move.id, startup + t, t / active, victim, t);
        const hand = middle(id, move.id, startup + t, partsOf[held.grip[0]]);
        const [part, drop] = held.grip[1] === 'brazo' ? (['mano-b', 0] as const) : held.grip[1] === 'pecho' ? (['torso', 0.12] as const) : (['cabeza', -0.2] as const);
        const body = middle(victim, now.clip, now.frame, [part], now.rot);
        expect(Math.abs(now.y - CENTER + body[1] + drop - hand[1]), `${id} ${move.id} a ${victim}, agarre ${i}`).toBeLessThan(0.34);
      }
    }
  });

  it('contra la pared nadie termina fuera del escenario', () => {
    for (const id of IDS) for (const move of throwsOf(id)) for (const side of [-1, 1] as const) {
      const state = createMatch({ players: [id, 'gato'], mode: 'practica' });
      const [hero, foe] = state.fighters;
      [hero.x, foe.x] = [side * (STAGE_HALF_WIDTH - 0.2), side * (STAGE_HALF_WIDTH - 1.1)];
      stepMatch(state, [0, 0]);
      hero.action = { kind: 'attack', t: 0, moveId: move.id, hitsDone: 0, contact: false, grabbed: false, ex: false, air: false, rush: false, linked: false, armor: 0 };
      let before = foe.x;
      for (let i = 0; i < 130; i++) {
        stepMatch(state, [0, 0]);
        expect(Math.abs(foe.x), `${id} ${move.id} cuadro ${i}`).toBeLessThan(STAGE_HALF_WIDTH + 0.7);
        expect(Math.abs(foe.x - before), `${id} ${move.id} brinca en el cuadro ${i}`).toBeLessThan(0.75);
        before = foe.x;
      }
    }
  });

  it('un cuerpo que da la vuelta nunca se ve como una raya', () => {
    for (let spin = -720; spin <= 720; spin += 5) expect(Math.abs(foreshorten(spin))).toBeGreaterThan(0.44);
    expect(foreshorten(0)).toBeCloseTo(1);
    expect(foreshorten(-180)).toBeCloseTo(-1);
  });

  it('queda tendido hacia donde le cayó la cabeza', () => {
    const view = { clip: 'v-recto', frame: 0, spin: 0, dy: 0, cover: 'nada' } as const;
    expect(headFirst({ ...view, rot: -150 })).toBe(true);
    expect(headFirst({ ...view, rot: -268 })).toBe(false);
    expect(headFirst({ ...view, clip: 'v-alto', rot: 0 })).toBe(false);
  });
});
