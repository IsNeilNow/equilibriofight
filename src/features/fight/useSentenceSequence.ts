import { useEffect, useReducer } from 'react';
import { advanceSentence, PHASE_FRAMES, RESTING, type Sentence } from '../combat/sentencia';
import type { FightSession } from './FightSession';

/**
 * Lleva la sentencia de principio a fin: `idle → dramatic_zoom → attack → impact_slowmo → victory`. Escucha los avisos de la pelea, le dice
 * a la sesión en qué fase va (ella frena el ritmo, mueve la cámara y deja de leer las manos de los dos) y es el único que lleva el reloj:
 * un solo `requestAnimationFrame` que se cancela al cambiar de fase o al salir. Cuenta los cuadros de la pelea, así que en pausa también espera.
 */
export function useSentenceSequence(session: FightSession | null): Sentence {
  const [sentence, cue] = useReducer(advanceSentence, RESTING);
  const { phase } = sentence;

  useEffect(() => {
    if (!session) return;
    const leave = session.onSentence(cue);
    return () => { leave(); cue({ type: 'corta' }); };
  }, [session]);

  useEffect(() => { session?.direct(phase); }, [session, phase]);

  useEffect(() => {
    const length = PHASE_FRAMES[phase];
    if (!session || length === null) return;
    const start = session.frame;
    let request = 0;
    const watch = (): void => {
      if (session.frame - start >= length) cue({ type: 'tiempo' });
      else request = requestAnimationFrame(watch);
    };
    request = requestAnimationFrame(watch);
    return () => cancelAnimationFrame(request);
  }, [session, phase]);

  return sentence;
}
