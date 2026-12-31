import type { CSSProperties } from 'react';
import { brushUrl } from '../../shared/lib/assets';
import { ArtName } from '../../shared/ui/ArtName';
import { InkWords } from '../../shared/ui/InkWords';
import { getCharacter } from '../characters';
import { auraOf } from '../characters/tintes';
import type { Sentence } from '../combat/sentencia';
import type { FightConfig } from './FightSession';
import './sentencia.css';

/** Encima de la escena mientras manda la sentencia: orillas en sombra, el destello de cada golpe, el nombre del remate al empezar y el fallo al final. */
export function SentenceOverlay({ sentence: { phase, title, attacker, blow }, config }: { sentence: Sentence; config: FightConfig }) {
  if (phase === 'idle') return null;
  const id = config.players[attacker];
  const look = config.looks?.[attacker];
  return (
    <div className="sentencia" data-fase={phase} data-lado={attacker === 0 ? 'izq' : 'der'} style={{ '--aura': auraOf(id, look?.tone ?? 0) } as CSSProperties}>
      <i className="sentencia__sombra" />
      {blow?.flash && <i key={blow.id} className="sentencia__destello" />}
      {phase === 'dramatic_zoom' && (
        <header className="sentencia__nombre" role="status" aria-label={title}>
          <ArtName id={id} />
          <p style={{ '--letras': title.length } as CSSProperties}><InkWords text={title} /></p>
        </header>
      )}
      {phase === 'victory' && (
        <div className="sentencia__fallo" role="status" aria-label={`Sentencia. ${getCharacter(id).name}: ${title}`}>
          <strong><InkWords text="SENTENCIA" entrance="cae" pace={24} /></strong>
          <img src={brushUrl('sello-sentencia')} alt="" />
          <p><b>{look?.ink ? 'Sombra: ' : ''}{getCharacter(id).name}</b> · {title}</p>
        </div>
      )}
    </div>
  );
}
