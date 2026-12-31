import { inkCloseUpUrl } from '../../../shared/lib/assets';
import { getCharacter } from '../../characters';
import type { VinetaPanel } from '../cronicas/tipos';
import './vineta.css';

interface VinetaProps { readonly panels: readonly VinetaPanel[]; readonly text: string }

/** Página de manga: tres recuadros cortados en diagonal y un grito a brocha que se sale de ellos. */
export function Vineta({ panels, text }: VinetaProps) {
  const who = [...new Set(panels.map((panel) => getCharacter(panel.id).name))].join(' y ');
  return (
    <div className="vineta" role="img" aria-label={`Viñeta: ${who}. ${text}`}>
      {panels.map((panel, i) => (
        <figure key={i} className={`vineta__cuadro vineta__cuadro--${i + 1}`} data-shot={panel.shot}>
          <i><img src={inkCloseUpUrl(panel.id, panel.shot)} alt="" /></i>
        </figure>
      ))}
      {text && <strong className="vineta__grito">{text.split(' ').map((word, i) => <span key={i}>{word}</span>)}</strong>}
    </div>
  );
}
