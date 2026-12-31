import { ArtName } from '../../shared/ui/ArtName';
import { ART_SCRIPTS } from '../characters/escritura';
import { DISCIPLINES } from '../combat/disciplines';
import { useMemo, useState } from 'react';
import type { Tone } from '../characters/tintes';
import { moveIconUrl } from '../../shared/lib/assets';
import { useSettings } from '../../shared/lib/settings';
import { CommandGlyphs, CommandSteps, DevicePicker } from '../../shared/ui/CommandGlyphs';
import { SelectIcon } from '../../shared/ui/Portrait';
import { getCharacter, ROSTER } from '../characters';
import type { Character, CharacterId } from '../characters/types';
import { buildMoveset, entryStats, TABS, type MovesetEntry, type MovesetTab } from './entries';
import { MovePreview } from './MovePreview';

function MoveRow({ character, entry, selected, onSelect }: { character: Character; entry: MovesetEntry; selected: boolean; onSelect: () => void }) {
  const icon = moveIconUrl(character.id, entry.iconClip);
  return (
    <li>
      <button type="button" className="move" aria-pressed={selected} onClick={onSelect}>
        {icon ? <img src={icon} alt="" loading="lazy" /> : <span className="move__secret">?</span>}
        <span className="move__name">{entry.name}</span>
        <CommandGlyphs commands={entry.commands} />
      </button>
    </li>
  );
}

function MoveDetail({ character, entry }: { character: Character; entry: MovesetEntry }) {
  const stats = entryStats(character, entry);
  const note = entry.kind === 'base' ? entry.note : entry.kind === 'fatality' ? `${entry.fatality.description} Se activa cuando el narrador grita «¡Ejecútalo!», a cualquier distancia.` : null;
  return (
    <section className="detail" aria-live="polite">
      <h2>{entry.name}</h2>
      <CommandSteps commands={entry.commands} />
      {note && <p>{note}</p>}
      {stats.length > 0 && (
        <dl>{stats.map((s) => <div key={s.label}><dt>{s.label}</dt><dd>{s.value}</dd></div>)}</dl>
      )}
    </section>
  );
}

/** Lista de movimientos interactiva: personaje, pestaña, comando y vista previa. */
export function MoveList({ initial, tone, locked = false }: { initial: CharacterId; tone?: Tone | undefined; locked?: boolean }) {
  const [characterId, setCharacterId] = useState(initial);
  const [tab, setTab] = useState<MovesetTab>('especiales');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { secrets } = useSettings();
  const character = getCharacter(characterId);
  const moveset = useMemo(() => buildMoveset(character, secrets.includes(character.id)), [character, secrets]);
  const visible = moveset.filter((entry) => entry.tab === tab);
  const selected = visible.find((entry) => entry.id === selectedId) ?? visible[0]!;

  return (
    <div className="moveset">
      {!locked && (
        <nav className="moveset__roster" aria-label="Personaje">
          {ROSTER.map((c) => (
            <button key={c.id} type="button" aria-pressed={c.id === characterId} aria-label={c.name} onClick={() => setCharacterId(c.id)}><SelectIcon id={c.id} /></button>
          ))}
        </nav>
      )}
      <section className="moveset__list" aria-label={`Movimientos de ${character.name}`}>
        <header>
          <div><strong>{character.name}</strong><span>{character.style}</span><small>{ART_SCRIPTS[character.id].note}</small></div>
          <ArtName id={character.id} className="moveset__arte" />
          <p className="moveset__trait">{DISCIPLINES[character.id].trait}</p>
          <DevicePicker />
        </header>
        <div className="tabs" role="group" aria-label="Categoría">
          {TABS.map((t) => <button key={t.id} type="button" aria-pressed={t.id === tab} onClick={() => setTab(t.id)}>{t.label}</button>)}
        </div>
        <ul>
          {visible.map((entry) => (
            <MoveRow key={entry.id} character={character} entry={entry} selected={entry.id === selected.id} onSelect={() => setSelectedId(entry.id)} />
          ))}
        </ul>
      </section>
      <div className="moveset__stage">
        <MovePreview character={character} tone={characterId === initial ? tone : 0} entry={selected} />
        <MoveDetail character={character} entry={selected} />
      </div>
    </div>
  );
}
