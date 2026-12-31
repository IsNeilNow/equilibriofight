import type { CSSProperties, ReactNode } from 'react';
import { cineUrl } from '../lib/assets';
import { Seal } from './Seal';
import './carga.css';

/** El círculo de brocha que se va pintando conforme avanza la carga, con el emblema girando dentro. */
function Ring({ part }: { readonly part: number }) {
  return (
    <div className="carga__aro" style={{ '--p': Math.max(0.02, Math.min(1, part)) } as CSSProperties} aria-hidden="true">
      <div className="carga__trazo"><img src={cineUrl('aro')} alt="" draggable={false} /></div>
      <Seal className="carga__sello" />
    </div>
  );
}

const percent = (part: number): string => `${Math.floor(Math.max(0, Math.min(1, part)) * 100)}\u00A0%`;

/** Carga chica, sobre el recuadro de una escena que se está preparando. */
export function Brew({ part, what }: { readonly part: number; readonly what: string }) {
  return (
    <div className="carga carga--chica" role="status" aria-label={`${what}: ${percent(part)}`}>
      <Ring part={part} />
      <p className="carga__que">{what}<b>{percent(part)}</b></p>
    </div>
  );
}

/** Pantalla completa mientras el juego se prepara. */
export function LoadingScreen({ part, what, leaving = false, children }: { readonly part: number; readonly what: string; readonly leaving?: boolean; readonly children?: ReactNode }) {
  return (
    <main className="carga carga--entera" data-leaving={leaving} role="status" aria-label={`${what}: ${percent(part)}`}>
      <Ring part={part} />
      <h1 className="carga__titulo">Equilibrio Fight</h1>
      <p className="carga__que">{what}<b>{percent(part)}</b></p>
      {children}
    </main>
  );
}
