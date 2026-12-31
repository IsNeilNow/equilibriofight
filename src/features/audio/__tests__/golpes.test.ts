import { describe, expect, it, vi } from 'vitest';
import pack from '../../../../public/sonido/golpes.js?raw';
import { blockCues, CombatAudio, hitCues, isCritical, pitchOf, sceneCues, SFX, SFX_IDS, takeName, type SfxId } from '../combatAudio';
import { RECIPES, secondsOf, synthesize } from '../sintesis';

const files = Object.keys(import.meta.glob('../../../../public/sounds/sfx/*.mp3')).map((path) => path.split('/').pop()!.replace('.mp3', '')).sort();
const takes = SFX_IDS.flatMap((id) => Array.from({ length: SFX[id] }, (_, i) => takeName(id, i + 1))).sort();
const punch = { x: 0, force: 'light', damage: 30, counter: false, moveId: 'lp', blood: 3, sore: 0 } as const;
const ids = (cues: readonly { readonly id: SfxId }[]): string[] => cues.map(({ id }) => id);

describe('sonidos de golpe', () => {
  it('cada toma tiene su archivo, y no sobra ninguno', () => expect(files).toEqual(takes));
  it('y viaja en el paquete que se lee con doble clic', () => {
    const inside = [...(pack as string).matchAll(/"([a-z]+(?:-[a-z0-9]+)*)":\s*"/g)].map(([, name]) => name!).sort();
    expect(inside).toEqual(takes);
  });
  it('si falta el archivo, todos se pueden hacer al momento y ninguno es un pitido', () => {
    for (const id of SFX_IDS) {
      const { tones = [], noises = [] } = RECIPES[id];
      expect(noises.length, id).toBeGreaterThan(0);
      expect(tones.every(({ from, to }) => from > to), id).toBe(true);
      expect(secondsOf(RECIPES[id]), id).toBeLessThan(2.2);
    }
  });
});

describe('qué suena con cada golpe', () => {
  it('ligero seco, medio con cuerpo, fuerte grave', () => {
    expect(ids(hitCues(punch, 'gato'))).toEqual(['hit-light']);
    expect(ids(hitCues({ ...punch, force: 'medium', damage: 55, moveId: 'ap' }, 'gato'))).toEqual(['hit-medium']);
    expect(ids(hitCues({ ...punch, force: 'heavy', damage: 72, moveId: 'hp' }, 'gato'))).toEqual(['hit-heavy']);
    expect(ids(hitCues({ ...punch, force: 'heavy', damage: 72, moveId: 'hk' }, 'gato'))).toEqual(['kick-heavy']);
  });
  it('el crítico va en capas: impacto, crujido y salpicadura', () => {
    const heavy = { ...punch, force: 'brutal', damage: 100, moveId: 'fhk', blood: 40 } as const;
    expect(ids(hitCues(heavy, 'oso'))).toEqual(['kick-heavy', 'bone', 'blood']);
    expect(ids(hitCues({ ...heavy, counter: true }, 'oso'))).toEqual(['crit', 'counter', 'blood']);
    expect(isCritical({ ...punch, counter: true })).toBe(false);
  });
  it('bloquear nunca suena a sangre ni a hueso', () => {
    for (const force of ['light', 'medium', 'heavy', 'brutal'] as const) for (const perfect of [true, false]) expect(ids(blockCues({ x: 0, force, perfect }, 'tigre')).join()).toMatch(/block/);
  });
  it('la sentencia pega más hondo que un súper', () => {
    expect(ids(sceneCues({ blood: 160, sever: ['cabeza'] }, true))).toEqual(['sentence-hit', 'gore']);
    expect(ids(sceneCues({ blood: 160 }, false))).toEqual(['crit', 'blood']);
    expect(sceneCues({}, true)).toEqual([]);
  });
  it('el pesado suena más grave que el ligero', () => expect(pitchOf('oso')).toBeLessThan(pitchOf('gato')));
});

/** Una mesa de sonido de mentira: anota lo que se enciende. */
function fakeContext(started: { rate: number; gain: number }[]) {
  const param = () => ({ value: 1, setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() });
  const node = () => { const self = { connect: (to: unknown) => to, disconnect: vi.fn() }; return self; };
  let last = param();
  return {
    state: 'running', currentTime: 1, sampleRate: 8000,
    createBuffer: () => ({ getChannelData: () => new Float32Array(8000) }),
    createStereoPanner: () => ({ ...node(), pan: param() }),
    createGain: () => { last = param(); return { ...node(), gain: last }; },
    createBiquadFilter: () => ({ ...node(), type: '', Q: param(), frequency: param() }),
    createOscillator: () => ({ ...node(), type: '', frequency: param(), start: vi.fn(), stop: vi.fn() }),
    createBufferSource: () => { const source = { ...node(), buffer: null, loop: false, playbackRate: param(), onended: null, stop: vi.fn(), start: () => { started.push({ rate: source.playbackRate.value, gain: last.value }); } }; return source; },
  };
}

describe('CombatAudio', () => {
  it('un combo rápido no corta nada: cada golpe tiene su propia fuente, y ninguno sale igual', () => {
    vi.useFakeTimers();
    vi.stubGlobal('window', globalThis);
    const started: { rate: number; gain: number }[] = [];
    const context = fakeContext(started);
    const audio = new CombatAudio();
    audio.plug(context as unknown as AudioContext, {} as AudioNode);
    const takes = (audio as unknown as { takes: Map<string, AudioBuffer> }).takes;
    const buffer = { getChannelData: () => new Float32Array([1]), sampleRate: 8000 } as unknown as AudioBuffer;
    for (let i = 1; i <= SFX['hit-light']; i++) takes.set(takeName('hit-light', i), buffer);
    for (let i = 0; i < 12; i++) { context.currentTime += 0.05; audio.play('hit-light'); }
    expect(started).toHaveLength(12);
    expect(new Set(started.map(({ rate }) => rate.toFixed(4))).size).toBeGreaterThan(9);
    expect(started.every(({ rate, gain }) => rate > 0.92 && rate < 1.08 && gain > 0.87 && gain < 1.13)).toBe(true);
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
  it('sin archivos también suena', () => {
    const context = fakeContext([]);
    for (const id of SFX_IDS) expect(synthesize(context as unknown as AudioContext, {} as AudioNode, id, 1)).toBeCloseTo(secondsOf(RECIPES[id]));
  });
});
