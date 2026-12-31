import { useState } from 'react';
import { Dyed } from '../../shared/ui/Dyed';
import { SlantButton } from '../../shared/ui/controls';
import type { Tone } from '../characters/tintes';
import type { CharacterId } from '../characters/types';
import { ControlsPanel } from '../menu/ControlsPanel';
import { OptionsPanel } from '../menu/OptionsPanel';
import { MoveList } from '../moveset/MoveList';

type Panel = 'inicio' | 'movimientos' | 'opciones' | 'controles';
const TITLES: Readonly<Record<Panel, string>> = { inicio: 'Pausa', movimientos: 'Lista de movimientos', opciones: 'Audio y gráficos', controles: 'Controles' };

interface PauseMenuProps {
  readonly character: CharacterId;
  readonly tone?: Tone | undefined;
  readonly onResume: () => void;
  /** Sin esto no se puede reiniciar: en línea, o donde las caídas se cuentan. */
  readonly onRestart?: (() => void) | undefined;
  readonly onExit: () => void;
  readonly exitLabel: string;
  /** Entre dos computadoras no se puede detener. */
  readonly online?: boolean;
}

export function PauseMenu({ character, tone, onResume, onRestart, onExit, exitLabel, online = false }: PauseMenuProps) {
  const [panel, setPanel] = useState<Panel>('inicio');
  const title = online && panel === 'inicio' ? 'Menú' : TITLES[panel];
  return (
    <div className="pause" data-viva={online} role="dialog" aria-modal="true" aria-label={title}>
      {panel === 'inicio' && <Dyed className="pause__art" id={character} tone={tone} art="laminas/bloqueo" />}
      <h2>{title}</h2>
      {online && <p className="pause__viva">En línea la pelea no se detiene: tu rival sigue peleando.</p>}
      {panel === 'inicio' && (
        <div className="pause__menu">
          <SlantButton onClick={onResume} tone="principal" autoFocus>Continuar</SlantButton>
          <SlantButton onClick={() => setPanel('movimientos')}>Lista de movimientos</SlantButton>
          <SlantButton onClick={() => setPanel('controles')}>Controles</SlantButton>
          <SlantButton onClick={() => setPanel('opciones')}>Audio y gráficos</SlantButton>
          {!online && onRestart && <SlantButton onClick={onRestart}>Reiniciar combate</SlantButton>}
          <SlantButton onClick={onExit}>{exitLabel}</SlantButton>
        </div>
      )}
      {panel === 'movimientos' && <MoveList initial={character} tone={tone} locked />}
      {panel === 'opciones' && <OptionsPanel />}
      {panel === 'controles' && <ControlsPanel />}
      {panel !== 'inicio' && <SlantButton icon="volver" onClick={() => setPanel('inicio')}>Volver a la pausa</SlantButton>}
    </div>
  );
}
