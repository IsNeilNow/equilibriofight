import { useSettings, type InputDevice } from '../../shared/lib/settings';
import { swatchOf, toneName, TONES, type Tone } from '../characters/tintes';
import type { CharacterId } from '../characters/types';

/** Con qué se pasa al siguiente color según lo que tenga en las manos. */
const KEYCAP: Readonly<Record<InputDevice, string>> = { teclado1: 'C', teclado2: 'C', xbox: 'Y', playstation: '△' };

interface ToneRowProps {
  readonly id: CharacterId;
  readonly tone: Tone;
  /** El color que ya lleva su gemelo: no se puede repetir. */
  readonly taken: Tone | null;
  /** Solo quien está eligiendo responde a la tecla. */
  readonly active: boolean;
  readonly onPick: (tone: Tone) => void;
  readonly onNext: () => void;
}

/** Los cinco colores de un luchador, como pruebas de tinta en una paleta. */
export function ToneRow({ id, tone, taken, active, onPick, onNext }: ToneRowProps) {
  const { device } = useSettings();
  return (
    <div className="tonos" role="group" aria-label="Color">
      <p className="tonos__nombre" key={`${id}-${tone}`} aria-live="polite">{toneName(id, tone)}</p>
      <div className="tonos__fila">
        {TONES.map((t) => {
          const [fur, cloth] = swatchOf(id, t);
          return (
            <button key={t} type="button" className="tonos__color" data-sound="propio" aria-label={t === taken ? `${toneName(id, t)}, ya lo lleva el otro` : toneName(id, t)} aria-pressed={t === tone} disabled={t === taken} onClick={() => onPick(t)}>
              <i style={{ '--pelo': fur, '--ropa': cloth } as React.CSSProperties} />
            </button>
          );
        })}
        {active && <button type="button" className="tonos__tecla" data-sound="propio" data-pad="color" aria-label="Siguiente color" onClick={onNext}><kbd className="glyph__key glyph__key--dir" data-pad={device === 'xbox' || device === 'playstation'}>{KEYCAP[device]}</kbd></button>}
      </div>
    </div>
  );
}
