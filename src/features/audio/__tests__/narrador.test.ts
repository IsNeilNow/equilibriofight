import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ROSTER } from '../../characters';
import { Announcer, isMale, lineUrl, pickVoice, wordsOf, type LineId } from '../announcer';

const files = new Set(Object.keys(import.meta.glob('../../../../public/sounds/announcer/*.mp3')).map((path) => path.split('/').pop()!.replace('.mp3', '')));
const LINES: readonly LineId[] = [
  'titulo', 'elige', 'nuevo-peleador', 'combate-1', 'combate-2', 'combate-3', 'combate-final', 'inicien', 'ejecutalo', 'sentencia', 'fuera-de-combate', 'doble-caida', 'tiempo', 'aguantaste', 'victoria',
  ...ROSTER.flatMap(({ id }): LineId[] => [`nombre-${id}`, `gana-${id}`]),
];

describe('frases del narrador', () => {
  it('todas tienen su archivo', () => expect(LINES.filter((line) => !files.has(line))).toEqual([]));
  it('y todas se pueden leer en español si el archivo falta', () => {
    expect(LINES.filter((line) => !/^¡.+!$/.test(wordsOf(line)))).toEqual([]);
    expect(LINES.map(wordsOf).join(' ')).not.toMatch(/fatal|round|k\.?o|finish|winner/i);
    expect(wordsOf('gana-gato')).toBe('¡Gana Lucy!');
  });
});

describe('voz de respaldo', () => {
  const voice = (name: string, lang: string) => ({ name, lang });
  it('elige una de hombre en español, y entre ellas la de México', () => {
    expect(pickVoice([voice('Samantha', 'en-US'), voice('Paulina', 'es-MX'), voice('Jorge', 'es-ES'), voice('Microsoft Raul - Spanish (Mexico)', 'es-MX')])?.name).toMatch('Raul');
    expect(pickVoice([voice('Paulina', 'es-MX'), voice('Jorge', 'es-ES')])?.name).toBe('Jorge');
  });
  it('si no hay de hombre, cualquiera en español; si no hay español, ninguna', () => {
    expect(pickVoice([voice('Google US English', 'en-US'), voice('Google español', 'es-ES')])?.name).toBe('Google español');
    expect(pickVoice([voice('Estonian', 'et-EE'), voice('Alex', 'en-US')])).toBeNull();
    expect(isMale(voice('Microsoft Pablo Online', 'es-ES'))).toBe(true);
  });
});

/** Una grabadora de mentira: anota qué suena y deja decidir cuándo termina. */
class FakeTape extends EventTarget {
  static played: string[] = [];
  static broken = false;
  duration = 2.15;
  currentTime = 0;
  volume = 1;
  preload = '';
  error: unknown = null;
  constructor(readonly src: string) { super(); }
  load(): void { /* nada */ }
  play(): Promise<void> {
    if (FakeTape.broken) return Promise.reject(new DOMException('no está', 'NotSupportedError'));
    FakeTape.played.push(this.src);
    return Promise.resolve();
  }
}

describe('turnos', () => {
  const read: string[] = [];
  beforeEach(() => {
    vi.useFakeTimers();
    FakeTape.played = [];
    FakeTape.broken = false;
    read.length = 0;
    vi.stubGlobal('window', globalThis);
    vi.stubGlobal('Audio', FakeTape);
    vi.stubGlobal('SpeechSynthesisUtterance', class { onend: (() => void) | null = null; constructor(readonly text: string) {} });
    vi.stubGlobal('speechSynthesis', { getVoices: () => [], speak: (s: { text: string; onend: (() => void) | null }) => { read.push(s.text); s.onend?.(); } });
    return () => { vi.unstubAllGlobals(); vi.useRealTimers(); };
  });

  it('no suena nada antes del primer gesto', async () => {
    const narrator = new Announcer();
    narrator.say('combate-1');
    await vi.advanceTimersByTimeAsync(50);
    expect(FakeTape.played).toEqual([]);
    narrator.unlock();
    await vi.advanceTimersByTimeAsync(50);
    expect(FakeTape.played).toEqual([lineUrl('combate-1')]);
  });
  it('una frase no se encima en otra: la segunda espera a que acabe la voz', async () => {
    const narrator = new Announcer();
    narrator.unlock();
    narrator.say('combate-1');
    narrator.say('inicien');
    await vi.advanceTimersByTimeAsync(500);
    expect(FakeTape.played).toEqual([lineUrl('combate-1')]);
    await vi.advanceTimersByTimeAsync(700);
    expect(FakeTape.played).toEqual([lineUrl('combate-1'), lineUrl('inicien')]);
  });
  it('si el archivo falta, lee la frase la voz del navegador', async () => {
    FakeTape.broken = true;
    const narrator = new Announcer();
    narrator.unlock();
    narrator.say('sentencia');
    await vi.advanceTimersByTimeAsync(50);
    expect(read).toEqual(['¡Sentencia!']);
  });
  it('lo que quedó formado al cambiar de pantalla ya no se dice', async () => {
    const narrator = new Announcer();
    narrator.unlock();
    narrator.say('fuera-de-combate', { wait: 600 });
    narrator.hush();
    await vi.advanceTimersByTimeAsync(3000);
    expect(FakeTape.played).toEqual([]);
  });
});
