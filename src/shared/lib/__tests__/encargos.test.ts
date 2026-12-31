import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { Courier } from '../encargos';

interface FakeScript { src: string; async: boolean; removed: boolean; onload: (() => void) | null; onerror: (() => void) | null; remove(): void }
/** Los scripts que la página pidió, en orden. */
const asked: FakeScript[] = [];
beforeAll(() => {
  vi.stubGlobal('window', globalThis);
  vi.stubGlobal('dispatchEvent', () => true);
  vi.stubGlobal('document', {
    createElement: (): FakeScript => ({ src: '', async: false, removed: false, onload: null, onerror: null, remove() { this.removed = true; } }),
    head: { append: (script: FakeScript) => { asked.push(script); } },
  });
});
beforeEach(() => { asked.length = 0; });
/** El script se lee: corre su código y luego avisa que terminó. */
const read = (script: FakeScript, run: () => void): void => { run(); script.onload?.(); };

describe('paquetes que viajan como scripts', () => {
  it('pedir dos veces el mismo es un solo viaje, y llega a los dos', async () => {
    const courier = new Courier<string>();
    const first = courier.fetch('gato-1', 'gato-1.js');
    const second = courier.fetch('gato-1', 'gato-1.js');
    expect(asked).toHaveLength(1);
    read(asked[0]!, () => courier.receive('gato-1', 'dibujos'));
    expect(await Promise.all([first, second])).toEqual(['dibujos', 'dibujos']);
  });
  it('después de recogido se puede volver a pedir, y el aviso tardío del primero no estorba', async () => {
    const courier = new Courier<string>();
    const first = courier.fetch('oso-1', 'oso-1.js');
    courier.receive('oso-1', 'a');
    const again = courier.fetch('oso-1', 'oso-1.js');
    asked[0]!.onload?.();
    read(asked[1]!, () => courier.receive('oso-1', 'b'));
    expect(await first).toBe('a');
    expect(await again).toBe('b');
  });
  it('si el archivo no está, o está cortado y no entrega nada, avisa en vez de esperar para siempre', async () => {
    const courier = new Courier<string>();
    const missing = courier.fetch('x', 'x.js');
    asked[0]!.onerror?.();
    await expect(missing).rejects.toThrow('x.js');
    const cut = courier.fetch('y', 'y.js');
    asked[1]!.onload?.();
    await expect(cut).rejects.toThrow('y.js');
  });
});

describe('dibujos de los luchadores', () => {
  it('viajan de dos en dos, todos llegan y ninguno viaja dos veces', async () => {
    const { fetchArt } = await import('../arte');
    const heroes = ['gato', 'cuervo', 'panda', 'caballo', 'perro', 'oso'] as const;
    const everything = heroes.map((id) => fetchArt(id, [0, 1, 2]));
    await vi.waitFor(() => expect(asked).toHaveLength(2));
    // Con todos en camino, otra pantalla vuelve a pedir los primeros: antes, uno de los dos se quedaba esperando para siempre.
    const again = heroes.map((id) => fetchArt(id, [0]));
    await new Promise((resolve) => { setTimeout(resolve, 5); });
    expect(asked).toHaveLength(2);
    for (let i = 0; i < 18; i++) {
      await vi.waitFor(() => expect(asked.length).toBeGreaterThan(i));
      expect(asked.length).toBeLessThanOrEqual(i + 2);
      read(asked[i]!, () => window.__arte!(/([a-z]+-\d)\.js$/.exec(asked[i]!.src)![1]!, 'AAAA'));
    }
    await expect(Promise.all([...everything, ...again])).resolves.toHaveLength(12);
    expect(new Set(asked.map(({ src }) => src)).size).toBe(18);
    expect(asked).toHaveLength(18);
    // Cargar los índices de todos los dibujos ya tarda unos segundos en una computadora ocupada.
  }, 30_000);
  it('el que falla deja pasar al siguiente', async () => {
    const courier = new Courier<string>(1);
    const lost = courier.fetch('perdido', 'perdido.js');
    const next = courier.fetch('bueno', 'bueno.js');
    expect(asked).toHaveLength(1);
    asked[0]!.onerror?.();
    await expect(lost).rejects.toThrow('perdido.js');
    expect(asked).toHaveLength(2);
    read(asked[1]!, () => courier.receive('bueno', 'aquí'));
    await expect(next).resolves.toBe('aquí');
  });
});
