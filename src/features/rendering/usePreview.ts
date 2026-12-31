import { useEffect, useRef, type RefObject } from 'react';
import { graphics } from '../../shared/lib/equipo';
import type { Tone } from '../characters/tintes';
import type { CharacterId } from '../characters/types';
import { STEP_MS } from '../combat/constants';
import type { HeldView } from '../combat/llaves';
import { PreviewRenderer } from './PreviewRenderer';

/** Un cuerpo colocado en la escena; `view` = cómo lo llevan si lo tienen agarrado. */
interface Placed { readonly clip: string; readonly frame: number; readonly x: number; readonly y: number; readonly facing: 1 | -1; readonly view?: HeldView | undefined; readonly struck?: boolean }
export interface PreviewFrame {
  readonly clip: string;
  readonly frame: number;
  /** La jugada completa, con sitio para cada quien y, si hace falta, contra una sombra de práctica. */
  readonly scene?: { readonly self: Placed; readonly foe: Placed | null; readonly top: number; readonly clips: { readonly self: readonly string[]; readonly foe: readonly string[] } };
}

interface PreviewOptions {
  readonly id: CharacterId;
  readonly tone?: Tone;
  readonly damage?: number;
  readonly facing?: 1 | -1;
  readonly speed?: number;
  /** Cambiarlo reinicia la animación. */
  readonly restartKey: string;
  readonly sample: (time: number) => PreviewFrame;
}

/** Monta una escena de vista previa y la mantiene sincronizada con las props. */
export function usePreview(options: PreviewOptions): RefObject<HTMLDivElement | null> {
  const container = useRef<HTMLDivElement>(null);
  const latest = useRef(options);
  const time = useRef(0);

  useEffect(() => { latest.current = options; });
  useEffect(() => { time.current = 0; }, [options.restartKey]);

  useEffect(() => {
    if (!container.current) return;
    const renderer = new PreviewRenderer(container.current);
    let raf = 0;
    let last = performance.now();
    const loop = (now: number): void => {
      raf = requestAnimationFrame(loop);
      if (now - last < 1000 / graphics().sceneFps - 6) return;
      const { id, tone = 0, damage = 0, facing = 1, speed = 1, sample } = latest.current;
      const delta = (Math.max(0, Math.min(80, now - last)) / STEP_MS) * speed;
      last = now;
      time.current += delta;
      renderer.setCharacter(id, tone);
      renderer.setFacing(facing);
      renderer.setDamage(damage);
      renderer.render(sample(time.current), delta);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      renderer.dispose();
    };
  }, []);

  return container;
}
