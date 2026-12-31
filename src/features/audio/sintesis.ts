import type { SfxId } from './combatAudio';

/** Un cuerpo que se desploma de tono: el puñetazo grave, el hueso, el metal. */
interface Tone { readonly from: number; readonly to: number; readonly seconds: number; readonly gain: number; readonly wave?: OscillatorType; readonly at?: number }
/** Aire, piel, crujido: ruido que pasa por un filtro, quieto o en movimiento. */
interface Noise { readonly filter: BiquadFilterType; readonly from: number; readonly to?: number; readonly q?: number; readonly seconds: number; readonly gain: number; readonly rise?: number; readonly at?: number }
interface Recipe { readonly tones?: readonly Tone[]; readonly noises?: readonly Noise[]; /** Segundos entre los rebotes del eco. */ readonly echo?: number }

const slap = (from: number, gain: number, seconds = 0.035): Noise => ({ filter: 'bandpass', from, q: 0.8, seconds, gain });
const thud = (from: number, to: number, seconds: number, gain: number): Tone => ({ from, to, seconds, gain });
const crack = (at: number, gain: number): readonly Noise[] => [0, 0.018, 0.041].map((later, i) => ({ filter: 'bandpass', from: 1900 + i * 700, q: 3, seconds: 0.03, gain: gain * (1 - i * 0.22), at: at + later }));
const metal = (base: number, seconds: number, gain: number): readonly Tone[] => [1, 1.52, 2.71].map((ratio, i) => ({ from: base * ratio, to: base * ratio * 0.985, seconds: seconds / (1 + i * 0.6), gain: gain / (1 + i), wave: 'triangle' }));

/**
 * De qué está hecho cada sonido cuando no hay archivo: un oscilador que cae de tono y ruido filtrado encima. Nada de pitidos:
 * ninguno se queda en una sola nota.
 */
export const RECIPES: Readonly<Record<SfxId, Recipe>> = {
  'hit-light': { tones: [thud(260, 110, 0.07, 0.5)], noises: [slap(2600, 0.75, 0.03), slap(900, 0.5)] },
  'hit-medium': { tones: [thud(190, 62, 0.15, 0.9)], noises: [slap(1700, 0.7), slap(520, 0.6, 0.07)] },
  'hit-heavy': { tones: [thud(150, 42, 0.26, 1.1), thud(90, 38, 0.34, 0.6)], noises: [slap(1500, 0.8, 0.045), slap(380, 0.7, 0.12)] },
  'kick-light': { tones: [thud(230, 84, 0.1, 0.7)], noises: [slap(2100, 0.7, 0.035), slap(700, 0.5, 0.05)] },
  'kick-heavy': { tones: [thud(135, 40, 0.3, 1.15)], noises: [slap(1900, 0.9, 0.05), slap(420, 0.75, 0.12)] },
  crit: { tones: [thud(140, 34, 0.42, 1.2), thud(70, 30, 0.6, 0.7)], noises: [slap(2300, 1, 0.05), slap(340, 0.8, 0.16), ...crack(0.02, 0.7)], echo: 0.13 },
  bone: { tones: [thud(320, 120, 0.05, 0.3)], noises: crack(0, 0.9) },
  blood: { noises: [{ filter: 'lowpass', from: 2400, to: 500, seconds: 0.16, gain: 0.5 }, { filter: 'bandpass', from: 1100, to: 420, q: 2, seconds: 0.12, gain: 0.5, at: 0.05 }] },
  gore: { tones: [thud(120, 40, 0.3, 0.8)], noises: [{ filter: 'lowpass', from: 3000, to: 320, seconds: 0.36, gain: 0.9 }, { filter: 'bandpass', from: 800, to: 260, q: 3, seconds: 0.28, gain: 0.7, at: 0.09 }, ...crack(0.03, 0.6)] },
  block: { tones: [thud(210, 120, 0.07, 0.7)], noises: [slap(1200, 0.6, 0.04), { filter: 'highpass', from: 3600, seconds: 0.02, gain: 0.25 }] },
  'block-heavy': { tones: [thud(150, 70, 0.17, 1), ...metal(420, 0.12, 0.16)], noises: [slap(900, 0.7, 0.07)] },
  'perfect-block': { tones: [thud(180, 90, 0.09, 0.6), ...metal(980, 0.5, 0.28)], noises: [slap(4200, 0.4, 0.03)] },
  parry: { tones: [thud(200, 90, 0.09, 0.6), ...metal(1240, 0.62, 0.34)], noises: [slap(5200, 0.5, 0.04)] },
  'guard-break': { tones: [thud(170, 36, 0.5, 1.1), ...metal(310, 0.3, 0.22)], noises: [slap(1400, 0.9, 0.09), ...crack(0.03, 0.8), { filter: 'highpass', from: 2600, seconds: 0.3, gain: 0.3, at: 0.05 }] },
  counter: { tones: [thud(170, 44, 0.3, 1), ...metal(760, 0.3, 0.2)], noises: [slap(2400, 0.9, 0.05)], echo: 0.1 },
  grab: { tones: [thud(170, 80, 0.09, 0.6)], noises: [{ filter: 'bandpass', from: 700, to: 1600, q: 1, seconds: 0.1, gain: 0.6, rise: 0.03 }] },
  fall: { tones: [thud(110, 36, 0.34, 1.2)], noises: [slap(420, 0.9, 0.16), { filter: 'highpass', from: 2400, seconds: 0.12, gain: 0.14, at: 0.05 }] },
  wall: { tones: [thud(120, 32, 0.5, 1.2)], noises: [slap(760, 1, 0.16), ...crack(0.05, 0.6), { filter: 'bandpass', from: 2200, to: 700, seconds: 0.5, gain: 0.25, at: 0.08 }] },
  'swing-light': { noises: [{ filter: 'bandpass', from: 900, to: 2600, q: 1.6, seconds: 0.11, gain: 0.45, rise: 0.05 }] },
  'swing-heavy': { noises: [{ filter: 'bandpass', from: 420, to: 1700, q: 1.3, seconds: 0.22, gain: 0.7, rise: 0.1 }] },
  'ko-impact': { tones: [thud(130, 28, 0.9, 1.3), thud(62, 26, 1.4, 0.9)], noises: [slap(1900, 1, 0.06), slap(300, 0.9, 0.3), ...crack(0.03, 0.8)], echo: 0.22 },
  'sentence-hit': { tones: [thud(140, 30, 0.6, 1.3), thud(66, 28, 0.9, 0.9)], noises: [slap(2400, 1, 0.06), slap(320, 0.9, 0.22), ...crack(0.025, 0.9), { filter: 'lowpass', from: 2600, to: 300, seconds: 0.4, gain: 0.5, at: 0.06 }], echo: 0.17 },
};

const hiss = new WeakMap<BaseAudioContext, AudioBuffer>();
/** Un segundo de ruido parejo: se hace una vez y todos los sonidos lo leen desde un sitio distinto. */
function noiseOf(context: BaseAudioContext): AudioBuffer {
  let buffer = hiss.get(context);
  if (!buffer) {
    buffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    hiss.set(context, buffer);
  }
  return buffer;
}

/** Lo que dura el sonido completo, con sus rebotes. */
export function secondsOf({ tones = [], noises = [], echo }: Recipe): number {
  return Math.max(...[...tones, ...noises].map(({ seconds, at = 0 }) => at + seconds)) + (echo ? echo * 2 : 0);
}

/** Lo toca en ese momento, sin archivo. Todo lo que crea se apaga solo. Devuelve cuánto dura. */
export function synthesize(context: BaseAudioContext, output: AudioNode, id: SfxId, at: number, rate = 1): number {
  const recipe = RECIPES[id];
  const { tones = [], noises = [], echo } = recipe;
  const envelope = (start: number, gain: number, rise: number, seconds: number, to: AudioNode): GainNode => {
    const level = context.createGain();
    level.gain.setValueAtTime(0.0001, start);
    level.gain.exponentialRampToValueAtTime(gain, start + rise);
    level.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    level.connect(to);
    return level;
  };
  const strike = (start: number, loud: number, high: boolean): void => {
    for (const { from, to, seconds, gain, wave = 'sine', at: later = 0 } of tones) {
      const t = start + later;
      const source = context.createOscillator();
      source.type = wave;
      source.frequency.setValueAtTime(from * rate, t);
      source.frequency.exponentialRampToValueAtTime(Math.max(20, to * rate), t + seconds * 0.6);
      source.connect(envelope(t, gain * loud, 0.002, seconds, output));
      source.start(t);
      source.stop(t + seconds + 0.02);
    }
    // Los rebotes solo devuelven lo grave: lo agudo se queda en la pared.
    if (!high) return;
    for (const { filter, from, to = from, q = 0.7, seconds, gain, rise = 0.0015, at: later = 0 } of noises) {
      const t = start + later;
      const source = context.createBufferSource();
      source.buffer = noiseOf(context);
      source.loop = true;
      const shape = context.createBiquadFilter();
      shape.type = filter;
      shape.Q.value = q;
      shape.frequency.setValueAtTime(from * rate, t);
      shape.frequency.exponentialRampToValueAtTime(to * rate, t + seconds);
      source.connect(shape).connect(envelope(t, gain * loud, rise, seconds, output));
      source.start(t, Math.random() * 0.9);
      source.stop(t + seconds + 0.02);
    }
  };
  strike(at, 1, true);
  if (echo) { strike(at + echo, 0.3, false); strike(at + echo * 2, 0.12, false); }
  return secondsOf(recipe);
}
