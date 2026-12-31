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
