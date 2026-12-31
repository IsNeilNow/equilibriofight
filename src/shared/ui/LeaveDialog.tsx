import { useEffect, type ReactNode } from 'react';
import { SlantButton } from './controls';

/** Antes de perder lo avanzado se pregunta: Esc vuelve en cualquier menú, y es la misma tecla que abre la pausa en la pelea. */
export function LeaveDialog({ title, children, stay, leave, onStay, onLeave }: { title: string; children: ReactNode; stay: string; leave: string; onStay: () => void; onLeave: () => void }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => { if (event.code === 'Escape' && !event.repeat) onStay(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onStay]);
  return (
    <div className="pause" role="alertdialog" aria-modal="true" aria-label={title}>
      <h2>{title}</h2>
      <p>{children}</p>
      <div className="pause__menu">
        <SlantButton tone="principal" autoFocus onClick={onStay}>{stay}</SlantButton>
        <SlantButton onClick={onLeave}>{leave}</SlantButton>
      </div>
    </div>
  );
}
