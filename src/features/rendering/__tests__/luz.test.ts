import { describe, expect, it } from 'vitest';
import { toneCurve } from '../acabado';
import { Pacer } from '../ritmo';
import { typicalBeat } from '../../../shared/lib/cadencia';
import { cardName, GRAPHICS, isSoftware, tierFor, TIERS } from '../../../shared/lib/equipo';

describe('mapeo de tono', () => {
  it('deja intactos los colores del dibujo', () => {
    for (const color of [[0, 0, 0], [0.2, 0.5, 0.1], [0.86, 0.3, 0.05]] as const) expect(toneCurve(color)).toEqual([...color]);
  });
  it('apenas toca el blanco del papel', () => {
    const [r, g, b] = toneCurve([1, 1, 1]);
    expect(Math.min(r, g, b)).toBeGreaterThan(0.94);
    expect(r).toBeCloseTo(g, 6);
  });
  it('una luz enorme no se quema ni cambia de matiz de golpe', () => {
    const [r, g, b] = toneCurve([3, 1.5, 0.3]);
    expect(r).toBeLessThanOrEqual(1);
    expect(r).toBeGreaterThan(g);
    expect(g).toBeGreaterThan(b);
  });
  it('más luz nunca sale más oscura', () => {
    let before = 0;
    for (let v = 0; v < 6; v += 0.05) { const [r] = toneCurve([v, v * 0.6, v * 0.2]); expect(r).toBeGreaterThanOrEqual(before - 1e-9); before = r; }
  });
});

describe('cuidado de la fluidez', () => {
  interface Frame { /** Milisegundos entre cuadro y cuadro. */ readonly span: number; /** Lo que tarda la tarjeta, si se sabe. */ readonly paint?: number }
  /** Pinta `frames` cuadros con lo que resulte del tamaño del lienzo y devuelve los tamaños que fue pidiendo. */
  const play = (cost: (share: number) => Frame, frames = 1200, goal = 1000 / 60): number[] => {
    const pacer = new Pacer({ goal });
    const asked: number[] = [];
    let now = 1000;
    for (let i = 0; i < frames; i++) {
      const { span, paint } = cost(pacer.share);
      now += span;
      const next = pacer.tick(now, paint ?? null);
      if (next !== null) asked.push(next);
    }
    return asked;
  };
  const beats = (ms: number): number => Math.max(1, Math.ceil(ms / 16.7)) * 16.7;

  it('si la pelea va fluida no toca nada', () => expect(play(() => ({ span: 16.7, paint: 9 }))).toEqual([]));
  it('achica el lienzo de una vez hasta donde la tarjeta alcanza, y ahí se queda', () => {
    const asked = play((share) => ({ span: beats(24 * share ** 2 + 2), paint: 24 * share ** 2 }));
    expect(asked.length).toBeLessThanOrEqual(2);
    expect(24 * asked.at(-1)! ** 2).toBeLessThan(13.4);
    expect(asked.at(-1)!).toBeGreaterThan(0.68);
  });
  it('treinta cuadros por ahorro de energía no le quitan nitidez a nadie', () => {
    expect(play(() => ({ span: 33.4, paint: 5 }), 3000)).toEqual([]);
    expect(play(() => ({ span: 33.4 }), 3000, 33.4)).toEqual([]);
  });
  it('si no se sabe cuánto tarda la pintura y achicar no ayuda, regresa la imagen a su tamaño y ya no la toca', () => {
    const asked = play(() => ({ span: 24 }), 4000);
    expect(asked).toHaveLength(2);
    expect(asked.at(-1)).toBe(1);
  });
  it('cuando vuelve a sobrar tiempo, devuelve la nitidez', () => {
    let i = 0;
    const asked = play((share) => { const paint = (++i < 200 ? 30 : 6) * share ** 2; return { span: beats(paint + 2), paint }; }, 3000);
    expect(asked[0]).toBeLessThan(0.75);
    expect(asked.at(-1)).toBeGreaterThan(0.95);
  });
  it('no anda subiendo y bajando', () => expect(play((share) => ({ span: beats(20 * share ** 2 + 2), paint: 20 * share ** 2 }), 6000).length).toBeLessThanOrEqual(3));
  it('una carga suelta no cuenta, pero ir a tirones sí', () => {
    let i = 0;
    expect(play(() => ({ span: ++i % 40 === 0 ? 900 : 16.7 }))).toEqual([]);
    expect(play(() => ({ span: 400 }), 60).length).toBeGreaterThan(0);
  });
  it('avisa cuando ya no queda qué achicar', () => {
    const pacer = new Pacer({ share: 0.6 });
    let warned = false;
    for (let i = 1; i < 200; i++) { pacer.tick(i * 60, 55); warned ||= pacer.exhausted; }
    expect(warned).toBe(true);
    expect(pacer.share).toBe(0.6);
  });
});

describe('el ritmo del navegador', () => {
  const run = (beat: number, hitches: number): number => typicalBeat(Array.from({ length: 120 }, (_, i) => (i % 5 < hitches ? 180 : beat)));
  it('las cargas no lo confunden', () => { expect(run(16.7, 3)).toBeCloseTo(16.67, 1); expect(run(6.9, 2)).toBeCloseTo(16.67, 1); });
  it('reconoce el ahorro de energía', () => expect(run(33.3, 3)).toBeCloseTo(33.3, 1));
  it('con pocos cuadros no se arriesga', () => expect(typicalBeat([33, 33, 33])).toBeCloseTo(16.67, 1));
});

describe('elegir la calidad', () => {
  const PANTALLA = 2.07;
  const WARP = 'ANGLE (Microsoft, Microsoft Basic Render Driver (0x0000008C) Direct3D11 vs_5_0 ps_5_0, D3D11)';
  it('sin tarjeta gráfica usa el dibujo sencillo', () => {
    expect(tierFor({ card: 'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device))', fill: 9999 }, PANTALLA)).toBe('minima');
    expect(tierFor({ card: WARP, fill: 9999 }, PANTALLA)).toBe('minima');
  });
  it('una tarjeta mejor nunca recibe menos, y ninguna recibe lo de una computadora sin tarjeta', () => {
    const order = [20, 300, 900, 2500, 6000, 30000].map((fill) => TIERS.indexOf(tierFor({ card: 'x', fill }, PANTALLA)));
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(order[0]).toBe(1);
    expect(order.at(-1)).toBe(3);
  });
  it('con poca memoria no enciende todo', () => expect(tierFor({ card: 'x', fill: 90000 }, PANTALLA, 2)).toBe('media'));
  it('en cualquier nivel una pantalla de 1080 líneas se pinta entera', () => {
    for (const tier of TIERS) expect(GRAPHICS[tier].pixels * 1e6).toBeGreaterThanOrEqual(1920 * 1080);
  });
  it('cada nivel pide menos que el siguiente', () => {
    for (let i = 1; i < TIERS.length; i++) {
      const [low, high] = [GRAPHICS[TIERS[i - 1]!], GRAPHICS[TIERS[i]!]];
      expect(low.pixels).toBeLessThanOrEqual(high.pixels);
      expect(low.art).toBeLessThanOrEqual(high.art);
      expect(low.keep).toBeLessThanOrEqual(high.keep);
    }
  });
  it('dice el nombre de la tarjeta como viene en la caja', () => {
    expect(cardName('ANGLE (Intel, Intel(R) UHD Graphics 620 (0x00005917) Direct3D11 vs_5_0 ps_5_0, D3D11)')).toBe('Intel UHD Graphics 620');
    expect(cardName('ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 (0x00002504) Direct3D11 vs_5_0 ps_5_0, D3D11)')).toBe('NVIDIA GeForce RTX 3060');
    expect(cardName('ANGLE (Apple, ANGLE Metal Renderer: Apple M2, Unspecified Version)')).toBe('Apple M2');
    expect(cardName('Mesa Intel(R) UHD Graphics 620 (KBL GT2)')).toBe('Mesa Intel UHD Graphics 620 (KBL GT2)');
    expect(isSoftware(WARP)).toBe(true);
    expect(isSoftware('ANGLE (AMD, AMD Radeon(TM) Graphics (0x00001638) Direct3D11 vs_5_0 ps_5_0, D3D11)')).toBe(false);
  });
});
