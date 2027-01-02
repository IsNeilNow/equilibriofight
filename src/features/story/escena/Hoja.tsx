import { plateUrl, worldUrl } from '../../../shared/lib/assets';
import { InkWords } from '../../../shared/ui/InkWords';
import { Seal } from '../../../shared/ui/Seal';
import { getCharacter } from '../../characters';
import { auraOf } from '../../characters/tintes';
import type { CharacterId } from '../../characters/types';
import type { Moment } from '../cronicas/tipos';
import type { Parting } from './Pagina';
import './hoja.css';

/** Once manos, once tintas: cada quien escribe la suya. */
const HANDS: readonly CharacterId[] = ['gato', 'cuervo', 'panda', 'caballo', 'perro', 'oso', 'mono', 'tigre', 'ajolote', 'rana', 'pulpo'];

/** La última hoja del Pergamino: la frase aparece mientras la escriben. */
export function LastPage({ id, text }: { id: CharacterId | null; text: string }) {
  const words = text.split(' ');
  const starts = words.map((_, i) => words.slice(0, i).join(' ').length + (i > 0 ? 1 : 0));
  return (
    <div className="hoja" role="img" aria-label={`En la última hoja: «${text}»`}>
      <div className="hoja__papel">
        <p data-juntos={id === null} style={{ '--largo': text.length } as React.CSSProperties}>
          {words.map((word, i) => (
            <bdi key={i} style={id === null ? { color: `color-mix(in srgb, ${auraOf(HANDS[i % HANDS.length]!)} 52%, #17101a)`, rotate: `${((i * 37) % 9) - 4}deg` } : undefined}>
              {[...word].map((letter, k) => <b key={k} style={{ animationDelay: `${0.55 + (starts[i]! + k) * 0.046}s` }}>{letter}</b>)}
            </bdi>
          ))}
        </p>
        <Seal className="hoja__sello" />
      </div>
    </div>
  );
}

/** El mundo que amaneció: ocupa la pantalla entera, con su nombre y el de quien lo escribió. */
export function WorldPlate({ id, title }: { id: CharacterId; title: string }) {
  return (
    <figure className="mundo entera" style={{ '--aura': auraOf(id), '--lamina': `url("${worldUrl(id)}")` } as React.CSSProperties}>
      <img src={worldUrl(id)} alt="" />
      <figcaption>
        <span>El mundo de {getCharacter(id).name}</span>
        <strong><InkWords text={title} pace={42} wait={700} /></strong>
      </figcaption>
    </figure>
  );
}

/** Lo que cae delante de cada lámina; lo demás ya viene pintado. */
const FALLS: Partial<Record<`${CharacterId}-${Moment}`, 'nieve' | 'lluvia' | 'brasas' | 'petalos'>> = {
  'gato-origen': 'nieve', 'perro-origen': 'nieve', 'gato-verdad': 'nieve', 'cuervo-origen': 'brasas', 'oso-origen': 'brasas', 'oso-verdad': 'brasas', 'cuervo-verdad': 'brasas', 'panda-verdad': 'petalos',
  'mono-origen': 'petalos', 'mono-verdad': 'petalos', 'rana-verdad': 'petalos', 'ajolote-verdad': 'brasas', 'caballo-verdad': 'brasas', 'tigre-origen': 'lluvia', 'ajolote-origen': 'lluvia', 'pulpo-origen': 'lluvia', 'pulpo-verdad': 'lluvia',
};

/** El recuerdo que alguien carga, pintado a pantalla completa. La cámara se acerca al dolor y se aleja de él. */
export function MomentPlate({ id, moment, parting }: { id: CharacterId; moment: Moment; parting?: Parting | undefined }) {
  const falls = FALLS[`${id}-${moment}`];
  return <figure className="lamina entera" data-momento={moment} data-sale={parting} style={{ '--lamina': `url("${plateUrl(id, moment)}")` } as React.CSSProperties} aria-hidden="true"><img src={plateUrl(id, moment)} alt="" />{falls && <><i data-cae={falls} /><i data-cae={falls} data-cerca /></>}</figure>;
}
