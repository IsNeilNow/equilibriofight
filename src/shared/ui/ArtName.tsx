import { ART_SCRIPTS } from '../../features/characters/escritura';
import type { CharacterId } from '../../features/characters/types';
import { brushUrl } from '../lib/assets';

/** El arte marcial del peleador en la escritura de su origen. El color sale de `--tinte`. */
export function ArtName({ id, className = '' }: { readonly id: CharacterId; readonly className?: string }) {
  const { upright, word } = ART_SCRIPTS[id];
  return <i className={`arte ${className}`} data-upright={upright} data-word={word} aria-hidden="true" style={{ '--arte': `url("${brushUrl(`arte-${id}`)}")` } as React.CSSProperties} />;
}
