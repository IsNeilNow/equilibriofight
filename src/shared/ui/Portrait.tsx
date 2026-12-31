import { getCharacter } from '../../features/characters';
import type { CharacterId, DamageTierId } from '../../features/characters/types';
import type { Tone } from '../../features/characters/tintes';
import { selectIconUrl } from '../lib/assets';
import { Dyed } from './Dyed';

/** Retrato del luchador en su nivel de daño. */
export function Portrait({ id, tier = 'ileso', flipped = false, tone = 0 }: { id: CharacterId; tier?: DamageTierId; flipped?: boolean; tone?: Tone }) {
  return <Dyed id={id} tone={tone} art={`retrato-${tier}`} className={`portrait${flipped ? ' portrait--flipped' : ''}`} alt={getCharacter(id).name} draggable={false} />;
}

export function SelectIcon({ id }: { id: CharacterId }) {
  return <img className="select-icon" src={selectIconUrl(id)} alt="" draggable={false} />;
}
