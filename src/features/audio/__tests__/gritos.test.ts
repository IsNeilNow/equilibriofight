import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GameEvent } from '../../combat/state';
import type { CinemaPanel } from '../../characters/types';
import { AudioEngine } from '../audioEngine';

type Said = readonly [channel: string, key: string];
/** Un motor de audio sin bocinas: solo se anota qué pidió decir. */
function listen(): { play: (...events: GameEvent[]) => Said[] } {
  const engine = new AudioEngine();
  const said: Said[] = [];
  const inside = engine as unknown as Record<string, unknown>;
  inside.context = { currentTime: 0 };
  inside.duck = { gain: { cancelScheduledValues: () => undefined, setTargetAtTime: () => undefined } };
  inside.speak = (channel: string, _pack: string, key: string) => { said.push([channel, key]); return Promise.resolve(1); };
  inside.effect = () => undefined;
  return { play: (...events) => { said.length = 0; engine.handle(events, ['gato', 'oso'], 'dojang'); return [...said]; } };
}
const start = (cinematic: 'super' | 'ultimate' | 'oculto' | 'fatality', attacker: 0 | 1 = 0): GameEvent => ({ type: 'cinematicStart', cinematic, title: '', attacker });
const face = (panel: CinemaPanel, attacker: 0 | 1 = 0): GameEvent => ({ type: 'cinematicStep', attacker, step: { at: 0, panel, ...(panel === 'dolor' && { blood: 40 }) } }) as GameEvent;

describe('cada cara que llena la pantalla suena', () => {
  beforeEach(() => { vi.stubGlobal('performance', { now: () => 1e6 }); });
  afterEach(() => { vi.unstubAllGlobals(); });

  it.each([['super', 'super'], ['ultimate', 'ult'], ['oculto', 'oculto'], ['fatality', 'fatality']] as const)('en un %s ruge como toca', (cinematic, take) => {
    const { play } = listen();
    play(start(cinematic));
    expect(play(face('grito'))).toEqual([['cara-a', `gato-cara-grito-${take}`]]);
  });
  it('la mirada es del que ataca y el dolor, del que recibe', () => {
    const { play } = listen();
    play(start('super', 1));
    expect(play(face('mirada', 1))[0]).toEqual(['cara-b', expect.stringMatching(/^oso-cara-mirada-[12]$/)]);
    const hurt = play(face('dolor', 1));
    expect(hurt).toHaveLength(1);
    expect(hurt[0]).toEqual(['cara-a', expect.stringMatching(/^gato-cara-dolor-[123]$/)]);
  });
  it('nadie se queja dos veces seguidas igual', () => {
    const { play } = listen();
    play(start('super'));
    let before = '';
    for (let i = 0; i < 12; i++) { const [, key] = play(face('dolor'))[0]!; expect(key).not.toBe(before); before = key; }
  });
  it('el remate se abre con un rugido y el definitivo se anuncia al lanzarlo', () => {
    const { play } = listen();
    expect(play(start('fatality'))).toEqual([['cara-a', 'gato-cara-grito-fatality']]);
    expect(play(start('ultimate'))).toEqual([]);
    expect(play({ type: 'special', by: 0, moveId: 'ult', ex: true })).toEqual([['a', 'gato-m-ult']]);
  });
});
