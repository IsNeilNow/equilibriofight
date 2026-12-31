import type { ImgHTMLAttributes } from 'react';
import type { Tone } from '../../features/characters/tintes';
import type { CharacterId } from '../../features/characters/types';
import { useDyed } from '../lib/tinte';

/** Imagen de un luchador en el color elegido. `art` = `laminas/guardia`, `retrato-ileso`… */
export function Dyed({ id, art, tone = 0, alt = '', style, ...rest }: { id: CharacterId; art: string; tone?: Tone | undefined } & Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'id'>) {
  const url = useDyed(`${id}/${art}`, id, tone);
  return <img {...rest} src={url} alt={alt} style={url ? style : { ...style, visibility: 'hidden' }} />;
}
