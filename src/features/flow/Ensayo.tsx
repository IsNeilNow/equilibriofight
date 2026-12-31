import { useEffect, useState } from 'react';
import { Screen, SlantButton } from '../../shared/ui/controls';
import { STARTERS } from '../progreso/desbloqueo';
import { HudRehearsal } from '../fight/Hud';
import { TransitionOverlay, type TransitionKind } from './Transition';

const WIPES: readonly TransitionKind[] = ['puertas', 'choque', 'mancha', 'tinta'];
const noop = (): void => undefined;
/** Una cosa a la vez, para no estorbarle a la carga. */
const ACTS = [
  () => <HudRehearsal players={[STARTERS[0]!, STARTERS[1]!]} />,
  () => <>{WIPES.map((kind) => <TransitionOverlay key={kind} kind={kind} phase="abre" />)}</>,
  () => <Screen title="Ensayo" onBack={noop}><SlantButton tone="principal" icon="jugar" onClick={noop}>Ensayo</SlantButton><SlantButton onClick={noop}>Ensayo</SlantButton></Screen>,
] as const;
const ACT_MS = 1100;

/**
 * Ensayo de lo que pinta la página. La tarjeta gráfica prepara cada degradado, máscara y filtro la primera vez que lo ve, y eso
 * detenía la imagen una décima de segundo con el primer combo, el primer súper o la primera pantalla. Aquí pasa todo una vez,
 * casi transparente, detrás de la carga: después, ya está listo para toda la visita.
 */
export function PageRehearsal() {
  const [act, setAct] = useState(0);
  useEffect(() => {
    if (act >= ACTS.length) return;
    const timer = window.setTimeout(() => setAct(act + 1), ACT_MS);
    return () => window.clearTimeout(timer);
  }, [act]);
  const show = ACTS[act];
  return show ? <div className="ensayo" aria-hidden="true" inert>{show()}</div> : null;
}
