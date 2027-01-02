import { describe, expect, it } from 'vitest';
import { LinePace, paceOf, restMs } from '../escena/ritmo';

/** Corre una línea en automático y dice en qué milisegundo avanza. */
function run(letters: number, seconds: number, voice = seconds): number {
  const pace = new LinePace(letters, seconds);
  const typing = seconds > 0 ? (letters / paceOf(letters, seconds)) * 1000 : 800;
  for (let t = 50; t < 60000; t += 50) if (pace.tick(50, Math.max(0, voice - t / 1000), t >= typing, true)) return t;
  return Infinity;
}

describe('ritmo de los diálogos', () => {
  it('en automático nunca corta la voz, ni con frases cortas dichas despacio', () => {
    for (const [letters, seconds] of [[10, 4], [60, 6], [84, 6], [200, 12]] as const) {
      expect(run(letters, seconds)).toBeGreaterThanOrEqual(seconds * 1000 + restMs(letters) - 100);
      expect(run(letters, seconds)).toBeLessThan(seconds * 1000 + restMs(letters) + 200);
    }
  });
  it('espera también a una voz que llegó tarde', () => { expect(run(20, 0, 3.5)).toBeGreaterThanOrEqual(3500 + restMs(20) - 100); });
  it('si el audio se atora, sigue', () => { const pace = new LinePace(20, 2); let t = 0; while (!pace.tick(50, 1, true, true)) t += 50; expect(t).toBeLessThan(8000); });
  it('un clic casi al final deja acabar la palabra; el segundo la corta', () => {
    const pace = new LinePace(20, 3);
    expect(pace.ask(0.6)).toBe(false);
    expect(pace.tick(50, 0.55, true, false)).toBe(false);
    expect(pace.tick(50, 0, true, false)).toBe(true);
    expect(pace.ask(0.5)).toBe(true);
  });
  it('a media frase, un clic sí la salta', () => { expect(new LinePace(20, 5).ask(3)).toBe(true); });
});
