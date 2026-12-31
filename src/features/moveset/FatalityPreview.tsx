import { useEffect, useRef, useState } from 'react';
import { getSettings } from '../../shared/lib/settings';
import { Brew } from '../../shared/ui/Carga';
import { ROSTER } from '../characters';
import type { Character, Fatality } from '../characters/types';
import { STEP_MS } from '../combat/constants';
import { stepMatch } from '../combat/engine';
import { SentenceRun } from '../combat/sentencia';
import { staged, TAIL, type Scene } from '../rendering/ensayo';
import { FightRenderer } from '../rendering/FightRenderer';
import { HOME_STAGE } from '../rendering/stages';

/** Lo que tarda en irse a negro entre una vuelta y la siguiente. */
const FADE_MS = 260;

/** Reproduce la secuencia completa con el mismo motor y escenario del juego, en bucle. Empieza cuando ya está todo cargado y ensayado. */
export function FatalityPreview({ character, fatality }: { character: Character; fatality: Fatality }) {
  const container = useRef<HTMLDivElement>(null);
  const [part, setPart] = useState(0);
  const [dark, setDark] = useState(true);
  useEffect(() => {
    if (!container.current) return;
    setPart(0);
    setDark(true);
    const victim = ROSTER[(ROSTER.indexOf(character) + 1) % ROSTER.length]!;
    const players = [character.id, victim.id] as const;
    const scene: Scene = { type: 'fatality', title: fatality.name, steps: fatality.steps, duration: fatality.duration };
    const renderer = new FightRenderer({
      container: container.current, players, stage: HOME_STAGE[character.id], dismember: getSettings().dismember, play: scene, onProgress: setPart,
    });
    let gone = false;
    let raf = 0;
    let curtain = 0;
    /** Una vuelta completa; al terminar se va a negro y vuelve a empezar con todo limpio. */
    const perform = (): void => {
      const { state, events } = staged(players, 0, scene);
      renderer.reset();
      // Con las mismas fases que en la pelea: acercamiento, golpes, cámara lenta y pose final.
      const sentence = new SentenceRun((phase) => renderer.judge(phase));
      renderer.handle(events, state);
      sentence.hear(events, state);
      setDark(false);
      let last = performance.now();
      let pending = 0;
      let played = 0;
      const loop = (now: number): void => {
        const elapsed = Math.max(0, Math.min(80, now - last));
        last = now;
        const { tempo } = sentence;
        pending += elapsed * tempo;
        while (pending >= STEP_MS) {
          pending -= STEP_MS;
          played++;
          const happened = stepMatch(state, [0, 0]);
          renderer.handle(happened, state);
          sentence.hear(happened, state);
        }
        sentence.pass(elapsed / STEP_MS);
        renderer.render(state, (elapsed / STEP_MS) * tempo, elapsed / STEP_MS);
        if (played < scene.duration + TAIL) { raf = requestAnimationFrame(loop); return; }
        setDark(true);
        curtain = window.setTimeout(perform, FADE_MS);
      };
      raf = requestAnimationFrame(loop);
    };
    void renderer.ready.then(() => { if (!gone) perform(); });
    return () => {
      gone = true;
      cancelAnimationFrame(raf);
      window.clearTimeout(curtain);
      renderer.dispose();
    };
  }, [character, fatality]);
  return (
    <div className="stage-canvas stage-canvas--remate" data-dark={dark}>
      <div className="stage-canvas__lienzo" ref={container} />
      {part < 1 && <Brew part={part} what="Preparando el remate" />}
    </div>
  );
}
