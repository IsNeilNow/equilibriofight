import { useCallback, useEffect, useRef } from 'react';
import type { Sentence } from '../combat/sentencia';
import type { FightConfig, FightSession } from '../fight/FightSession';
import { audio } from './audioEngine';
import { announcer, type LineId, type SayOptions } from './announcer';

/** Después del golpe final se deja un respiro antes de anunciarlo. */
const AFTER_KO = 650;
const FIGHT_LINES: readonly LineId[] = ['combate-1', 'combate-2', 'combate-3', 'combate-final', 'inicien', 'ejecutalo', 'sentencia', 'fuera-de-combate', 'doble-caida', 'tiempo'];

/**
 * El narrador durante la pelea: «¡Combate 1… inicien!» al empezar cada combate, «¡Ejecútalo!» cuando al rival se le acaba la vida y
 * «¡Sentencia!» cuando termina el remate y cae el letrero. Los componentes no hacen sonar nada por su cuenta.
 */
export function useAnnouncer(session: FightSession | null, { phase }: Sentence, { players, rules, stage }: FightConfig): void {
  /** Lo que ya se dijo en este combate. React puede volver a dibujar cuanto quiera: nada se repite. */
  const said = useRef(new Set<string>());
  const once = useCallback((moment: string, line: LineId, options?: SayOptions): void => {
    if (said.current.has(moment)) return;
    said.current.add(moment);
    announcer.say(line, options);
  }, []);

  useEffect(() => {
    if (!session) return;
    const spoken = said.current;
    spoken.clear();
    announcer.warm([...FIGHT_LINES, `gana-${players[0]}`, `gana-${players[1]}`]);
    const leave = session.onEvent((event) => {
      switch (event.type) {
        case 'round':
          // Combate nuevo, frases nuevas.
          spoken.clear();
          once('combate', event.final ? 'combate-final' : (`combate-${Math.min(3, event.round)}` as LineId));
          break;
        case 'fight': once('inicien', 'inicien'); break;
        case 'finishHim': once('ejecutalo', 'ejecutalo'); break;
        case 'ko': once('fin', event.timeUp ? (rules?.timeWinner === 0 ? 'aguantaste' : 'tiempo') : event.double ? 'doble-caida' : 'fuera-de-combate', { wait: event.timeUp ? 0 : AFTER_KO }); break;
        case 'matchEnd': if (!event.fatality) once('gana', `gana-${players[event.winner]}`, { wait: 250 }); break;
        default: break;
      }
    });
    return () => { leave(); announcer.hush(); };
  }, [session, once, players, rules]);

  useEffect(() => {
    if (phase !== 'victory' || said.current.has('sentencia')) return;
    // Cae el letrero: el golpe grave y la palabra, juntos.
    audio.verdict(stage);
    once('sentencia', 'sentencia', { wait: 120 });
  }, [phase, once, stage]);
}
