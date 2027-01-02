import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ROSTER } from '../../characters';
import { CHRONICLES, getChronicle, infernoTale, towerTale } from '../cronicas';
import { TOWER_SIZES, type ChronicleId, type Step } from '../cronicas/tipos';
import type { Director } from '../escena/Director';
import { ScenePlayer } from '../escena/ScenePlayer';

/** Director de mentira: acepta todo y no dibuja nada. */
const stubDirector = (): Director => new Proxy({}, { get: (_, name) => (name === 'place' ? () => Promise.resolve() : name === 'isCloseOn' ? () => false : () => undefined) }) as Director;

describe('reproductor de escenas', () => {
  beforeEach(() => { vi.useFakeTimers(); vi.stubGlobal('window', globalThis); });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

  it.each(CHRONICLES)('todas las escenas de «%s» llegan al final', async (id) => {
    await runAll([...scenesOf(id)]);
  });
  it.each(ROSTER.map((c) => c.id))('las torres de «%s» y su bajada al Infierno también', async (id) => {
    await runAll([...TOWER_SIZES.map((size) => towerTale(id, size)), infernoTale(id)].flatMap((tale) => [tale.intro, tale.summit, tale.end]));
  });

  const scenesOf = (id: ChronicleId): readonly (readonly Step[])[] => { const { chapters, origin, endings } = getChronicle(id); return [...(origin ? [origin.steps] : []), ...chapters.flatMap((c) => [c.before, c.after]), ...endings.map((e) => e.steps)]; };
  const runAll = async (scenes: readonly (readonly Step[])[]): Promise<void> => {
    for (const steps of scenes) {
      const done = vi.fn();
      const player = new ScenePlayer(stubDirector(), steps, done);
      void player.play();
      for (let i = 0; i < steps.length * 4 && done.mock.calls.length === 0; i++) { player.advance(); await vi.advanceTimersByTimeAsync(700); }
      expect(done).toHaveBeenCalledTimes(1);
      const spoken = steps.filter((s) => s.do === 'dice' || s.do === 'narra').length;
      expect(player.getView().log).toHaveLength(spoken);
    }
  };

  it.each(CHRONICLES)('en «%s» el personaje no se asoma antes de una página', async (id) => {
    const hides = new Set<Step['do']>(['pagina', 'lamina', 'negro', 'mundo']);
    const quiet = new Set<Step['do']>(['musica', 'silencio', 'camara', 'aura', 'sonido', 'quita']);
    for (const steps of scenesOf(id)) for (let i = 0; i < steps.length; i++) {
      if (steps[i]!.do !== 'lugar') continue;
      const next = steps.findIndex((s, k) => k > i && !quiet.has(s.do) && !(s.do === 'actor' && !s.cast.walks));
      if (next < 0 || !hides.has(steps[next]!.do)) continue;
      let seen = false;
      const player = new ScenePlayer(stubDirector(), steps.slice(i, next + 1), () => undefined);
      player.subscribe(() => { seen ||= !player.getView().covered; });
      void player.play();
      // Justo antes del paso que tapa todo, el telón sigue abajo.
      await vi.advanceTimersByTimeAsync(3000);
      expect(seen).toBe(false);
    }
  });
  it('el telón se levanta en cuanto alguien habla', async () => {
    const player = new ScenePlayer(stubDirector(), [{ do: 'lugar', stage: 'barco', mood: 'dia', weather: null }, { do: 'pagina', layout: 'g', panels: ['no/existe'] }, { do: 'quita' }, { do: 'narra', text: 'Uno.' }, { do: 'espera', seconds: 9 }], () => undefined);
    void player.play();
    await vi.advanceTimersByTimeAsync(6000);
    expect(player.getView()).toMatchObject({ covered: false, comic: null, line: { text: 'Uno.' } });
  });

  it('saltar termina una sola vez', async () => {
    const done = vi.fn();
    const player = new ScenePlayer(stubDirector(), getChronicle('gato').chapters[0]!.before, done);
    void player.play();
    await vi.advanceTimersByTimeAsync(2000);
    player.skip();
    player.skip();
    await vi.advanceTimersByTimeAsync(9000);
    expect(done).toHaveBeenCalledTimes(1);
  });
});
