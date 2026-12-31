import { useCallback, useEffect, useRef, useState } from 'react';
import { audio } from '../audio/audioEngine';

/** Cada destino entra de una forma: puertas de papel, choque en diagonal, mancha o pinceladas. */
export type TransitionKind = 'puertas' | 'choque' | 'mancha' | 'tinta';
type Phase = 'cierra' | 'abre';
const COVER_MS = 430;
const REVEAL_MS = 520;

/**
 * Cubre la pantalla, ejecuta el cambio cuando no se ve nada y la descubre. Mientras cubre ignora otras pulsaciones, salvo lo que no se
 * puede perder (`must`): una pelea en línea que arranca o una que terminó esperan su turno y entran enseguida.
 */
export function useTransition(): { overlay: { kind: TransitionKind; phase: Phase } | null; run: (kind: TransitionKind, change: () => void, must?: boolean) => void } {
  const [overlay, setOverlay] = useState<{ kind: TransitionKind; phase: Phase } | null>(null);
  const timers = useRef<number[]>([]);
  const busy = useRef(false);
  const queued = useRef<(() => void) | null>(null);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  const run = useCallback((kind: TransitionKind, change: () => void, must = false): void => {
    if (busy.current) { if (must) queued.current = () => run(kind, change); return; }
    busy.current = true;
    // Si la pantalla anterior aún se estaba descubriendo, esta toma el relevo.
    timers.current.forEach((t) => window.clearTimeout(t));
    audio.swoosh(kind);
    setOverlay({ kind, phase: 'cierra' });
    timers.current = [
      window.setTimeout(() => { change(); busy.current = false; setOverlay({ kind, phase: 'abre' }); const next = queued.current; queued.current = null; next?.(); }, COVER_MS),
      window.setTimeout(() => setOverlay(null), COVER_MS + REVEAL_MS),
    ];
  }, []);
  return { overlay, run };
}

export function TransitionOverlay({ kind, phase }: { kind: TransitionKind; phase: Phase }) {
  return <div className={`wipe wipe--${kind} wipe--${phase}`} aria-hidden="true"><i /><i /><i /><i /></div>;
}
