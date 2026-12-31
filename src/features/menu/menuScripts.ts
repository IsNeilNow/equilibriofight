import type { CharacterId } from '../characters/types';
import { clipDuration, getMove } from '../characters';
import { sequence, type Actor, type SceneScript } from '../rendering/StageScene';
import type { Framing } from '../rendering/view';
import type { MenuTarget } from './MainMenu';

const drift = (x: number, y: number, height: number, reach = 0.25): ((t: number) => Framing) => (t) => ({ x: x + Math.sin(t * 0.006) * reach, y: y + Math.sin(t * 0.009) * 0.04, height: height + Math.sin(t * 0.005) * 0.08, roll: Math.sin(t * 0.004) * 0.006 });
/** Los actores se colocan a la derecha: la lista de opciones ocupa la izquierda. */
const solo = (id: CharacterId, clips: readonly string[], x: number, facing: 1 | -1, extra: Partial<Actor> = {}, rest = 34): Actor => {
  const play = sequence(id, clips, rest);
  return { id, ...extra, play: (t) => ({ ...play(t), x, facing }) };
};

/** Asalto coreografiado: dos luchadores se turnan golpe y reacción en un bucle fijo. */
const EXCHANGE = [
  { at: 40, by: 0, move: 'lp', hurt: 'hit-high' }, { at: 66, by: 0, move: 'hp', hurt: 'hit-mid' }, { at: 98, by: 0, move: 'end2', hurt: 'hit-high' },
  { at: 190, by: 1, move: 'lk', hurt: 'hit-low' }, { at: 222, by: 1, move: 'hk', hurt: 'hit-high' }, { at: 310, by: 0, move: 'fhk', hurt: 'block' },
  { at: 366, by: 1, move: 'sp2', hurt: 'hit-mid' }, { at: 470, by: 0, move: 'sp2', hurt: 'hit-high' },
] as const;
const EXCHANGE_LOOP = 560;
const IMPACT = 11;
function duel(ids: readonly [CharacterId, CharacterId], center: number): { actors: Actor[]; cues: NonNullable<SceneScript['cues']> } {
  const actor = (side: 0 | 1): Actor => ({
    id: ids[side], damage: 0.28, depth: side === 0 ? 1 : 0,
    play: (time) => {
      const t = time % EXCHANGE_LOOP;
      const facing = side === 0 ? 1 : -1;
      let result = { clip: 'idle', frame: time, push: 0 };
      for (const beat of EXCHANGE) {
        const mine = beat.by === side;
        const clip = mine ? beat.move : beat.hurt;
        const from = mine ? beat.at : beat.at + IMPACT;
        const frame = t - from;
        if (frame < 0 || frame > clipDuration(ids[side], clip)) continue;
        result = { clip, frame, push: mine ? Math.min(1, frame / 10) * 0.16 : -Math.sin(Math.min(1, frame / 24) * Math.PI) * 0.16 };
      }
      return { clip: result.clip, frame: result.frame, x: center - facing * (0.72 - result.push), facing };
    },
  });
  const cues = EXCHANGE.map((beat, i) => ({
    at: beat.at + IMPACT,
    run: (fx: Parameters<NonNullable<SceneScript['cues']>[number]['run']>[0]) => {
      const dir = beat.by === 0 ? 1 : -1;
      const x = center + dir * 0.35;
      const { hit, damage } = getMove(ids[beat.by], beat.move);
      if (beat.hurt === 'block') { fx.burst('bloqueo', x, 1.15, 0.9); return; }
      fx.burst(damage >= 70 ? 'fuerte' : 'golpe', x, hit.y, damage >= 70 ? 1.2 : 0.8);
      fx.blood(x, hit.y, dir, damage >= 70 ? 16 : 6, 0.8);
      if (damage >= 85) fx.word((['crack', 'zas', 'bam'] as const)[i % 3]!, x, hit.y + 0.75, 1.6, 1);
    },
  }));
  return { actors: [actor(0), actor(1)], cues };
}

const TRAINING = ['lp', 'hp', 'bhp', 'end3', 'dhp'];
const bag = sequence('perro', TRAINING, 10);
const PRACTICE_LOOP = TRAINING.reduce((sum, clip) => sum + clipDuration('perro', clip) + 10, 0);
const versus = duel(['gato', 'cuervo'], 1.55);

/** Qué se ve detrás de cada opción del menú. */
export const MENU_SCENES: Readonly<Record<MenuTarget, SceneScript>> = {
  historia: {
    stage: 'muelle', loop: 600, camera: drift(1.25, 1.66, 4.5),
    actors: [
      { id: 'oso', shadow: true, scale: 1.92, play: (t) => ({ clip: 'idle', frame: t * 0.5, x: 3.75 + Math.sin(t * 0.006) * 0.12, y: -0.15, facing: -1 }) },
      solo('panda', ['taunt'], 3.05, -1, { depth: 0, scale: 0.94 }, 220), solo('tigre', ['taunt'], 0.55, 1, { depth: 1, scale: 0.96 }, 260), solo('cuervo', ['taunt'], 2.35, -1, { depth: 2 }, 180), solo('gato', ['victory'], 1.4, 1, { depth: 3 }, 150),
    ],
  },
  torre: {
    stage: 'templo', loop: 600, camera: (t) => ({ x: Math.sin(t * 0.0035) * 2.6 + 0.4, y: 1.75, height: 4.7, roll: 0 }),
    actors: [
      { id: 'pulpo', shadow: true, scale: 1.95, play: (t) => ({ clip: 'idle', frame: t, x: Math.sin(t * 0.0035) * 1.7 + 2.5, y: -0.3, facing: -1 }) },
      { id: 'gato', scale: 1.15, play: (t) => ({ clip: Math.cos(t * 0.0035) > 0 ? 'walk-f' : 'walk-b', frame: t, x: Math.sin(t * 0.0035) * 2.6 + 1.5, facing: 1 }) },
    ],
  },
  infierno: {
    stage: 'boveda', loop: 600, camera: drift(0.9, 1.5, 4.3, 0.3),
    actors: [
      { id: 'pulpo', shadow: true, scale: 2.1, play: (t) => ({ clip: 'idle', frame: t * 0.6, x: 2.9 + Math.sin(t * 0.005) * 0.2, y: -0.35, facing: -1 }) },
      { id: 'cuervo', shadow: true, scale: 1.25, play: (t) => ({ clip: 'idle', frame: t * 0.8, x: 1.9, facing: -1 }) }, solo('gato', ['taunt'], 0.55, 1, { depth: 2 }, 200),
    ],
  },
  versus: { stage: 'bangkok', loop: EXCHANGE_LOOP, camera: (t) => ({ x: 0.35 + Math.sin(t * 0.005) * 0.15, y: 1.35, height: 3.9 - Math.exp(-((((t % EXCHANGE_LOOP) - 118) / 24) ** 2)) * 0.5, roll: Math.sin(t * 0.004) * 0.015 }), ...versus },
  // Dos orillas: cada quien ensaya de su lado y se busca con la mirada.
  linea: {
    stage: 'muelle', loop: 600, camera: drift(0.55, 1.42, 4.1, 0.3),
    actors: [solo('ajolote', ['taunt', 'fhk', 'victory'], 0.7, 1, { depth: 1 }, 44), solo('mono', ['taunt', 'fhk', 'victory'], 2.95, -1, { depth: 0 }, 58)],
  },
  practica: {
    stage: 'gimnasio', loop: PRACTICE_LOOP, camera: drift(0.1, 1.3, 3.7, 0.15),
    actors: [{ id: 'perro', play: (t) => ({ ...bag(t), x: 1.35, facing: 1 }) }, { id: 'panda', depth: -1, scale: 0.92, play: (t) => ({ clip: 'crouch', frame: t, x: 3.0, y: 0.12, facing: -1 }) }],
    cues: TRAINING.map((clip, i) => ({
      at: TRAINING.slice(0, i).reduce((sum, c) => sum + clipDuration('perro', c) + 10, 0) + getMove('perro', clip).frames.startup,
      run: (fx) => { const { hit } = getMove('perro', clip); fx.burst('golpe', 1.35 + hit.x * 0.8, hit.y, 0.9); fx.dust(1.2, 2); },
    })),
  },
  movimientos: {
    stage: 'estepa', loop: 600, camera: drift(0.2, 1.35, 3.8, 0.2),
    actors: [solo('caballo', ['sp3', 'sp4', 'super', 'end2'], 1.5, 1, { aura: 0.8 }, 22)],
  },
  controles: { stage: 'dojang', loop: 600, camera: drift(0.2, 1.4, 4.0, 0.15), actors: [solo('tigre', ['walk-f', 'walk-b', 'jump-n', 'crouch', 'block', 'dash-b'], 1.6, 1, {}, 16)] },
  galeria: {
    stage: 'tatami', loop: 600, camera: drift(0.5, 1.5, 4.2, 0.35),
    actors: [solo('ajolote', ['victory'], 0.75, 1, { depth: 0 }, 60), solo('mono', ['victory'], 2.75, -1, { depth: 1 }, 74), solo('oso', ['victory'], 1.75, 1, { depth: 2, scale: 1.12 }, 50)],
  },
  opciones: { stage: 'templo', loop: 600, camera: drift(-1.6, 1.3, 3.6, 0.3), actors: [{ id: 'pulpo', play: (t) => ({ clip: 'idle', frame: t * 0.7, x: -0.1, y: Math.sin(t * 0.03) * 0.05 + 0.14, facing: -1 }), aura: 0.5 }] },
  fundacion: { stage: 'club', loop: 600, camera: drift(0.8, 1.55, 4.4, 0.4), actors: [solo('gato', ['throw-f', 'end2', 'victory'], 1.0, 1, { depth: 1 }, 40), solo('rana', ['taunt'], 2.7, -1, { depth: 0 }, 160)] },
  creditos: {
    stage: 'tatami', loop: 600, camera: drift(0.6, 1.6, 4.6, 0.5),
    actors: (['oso', 'pulpo', 'caballo', 'mono', 'panda', 'tigre', 'perro', 'ajolote', 'rana', 'cuervo', 'gato'] as const).map((id, i): Actor => solo(id, [i % 2 ? 'taunt' : 'victory'], -0.9 + i * 0.46, i > 5 ? -1 : 1, { depth: i, scale: i % 2 ? 0.84 : 0.94 }, 70 + i * 17)),
  },
};
