import { useRef, useState, type ChangeEvent } from 'react';
import { backdropLayers, poseUrl } from '../../shared/lib/assets';
import { Choices, Screen, SlantButton } from '../../shared/ui/controls';
import { audio } from '../audio/audioEngine';
import type { Difficulty } from '../combat/ai';
import { ROSTER } from '../characters';
import { HOME_STAGE } from '../rendering/stages';
import { chronicleName, faceOf, getChronicle } from './cronicas';
import { canStore, completion, createSlot, deleteSlot, endingCount, exportSlot, importSlot, progressOf, SLOT_INDEXES, useSlots, type SaveSlot, type SlotIndex } from './partidas';

export const DIFFICULTY_OPTIONS: readonly { readonly value: Difficulty; readonly label: string }[] = [
  { value: 'facil', label: 'Fácil' }, { value: 'normal', label: 'Normal' }, { value: 'dificil', label: 'Difícil' }, { value: 'experto', label: 'Experto' }, { value: 'leyenda', label: 'Leyenda' },
];
export function playtime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}
const when = (time: number): string => new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).format(time);

function download(name: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function whereIs(slot: SaveSlot): string {
  if (!slot.last) return 'Todavía no empieza ninguna crónica';
  const { chapters } = getChronicle(slot.last);
  const { chapter, finished } = progressOf(slot, slot.last);
  const name = chronicleName(slot.last);
  return finished ? `${name}: terminada` : chapter >= chapters.length ? `${name}: falta el final` : `${name}, capítulo ${chapter + 1}: ${chapters[chapter]!.title}`;
}

function UsedSlot({ index, slot, onOpen, onContinue }: { index: SlotIndex; slot: SaveSlot; onOpen: () => void; onContinue: () => void }) {
  const [asking, setAsking] = useState(false);
  const face = faceOf(slot.last ?? 'gato');
  return (
    <>
      <div className="slot__art" style={{ backgroundImage: backdropLayers(HOME_STAGE[face]).join(', ') }}><img src={poseUrl(face, 'guardia')} alt="" /></div>
      <div className="slot__text">
        <h2>Partida {index + 1}</h2>
        <p>{whereIs(slot)}</p>
        <div className="slot__bar"><i style={{ width: `${completion(slot) * 100}%` }} /></div>
        <p className="slot__facts"><span>{Math.round(completion(slot) * 100)} % completado</span><span>{endingCount(slot)} de {ROSTER.length * 3} finales</span><span>{playtime(slot.seconds)}</span><span>{when(slot.updated)}</span></p>
      </div>
      {asking ? (
        <div className="slot__actions" role="group" aria-label={`Borrar la partida ${index + 1}`}>
          <p>¿Borrar esta partida? No se puede recuperar.</p>
          <SlantButton autoFocus tone="principal" onClick={() => setAsking(false)}>No, conservarla</SlantButton>
          <SlantButton onClick={() => deleteSlot(index)}>Sí, borrarla</SlantButton>
        </div>
      ) : (
        <div className="slot__actions">
          <SlantButton tone="principal" icon="jugar" autoFocus={index === 0} onClick={slot.last ? onContinue : onOpen}>{slot.last ? 'Continuar' : 'Empezar'}</SlantButton>
          <SlantButton icon="historia" onClick={onOpen}>Ver crónicas</SlantButton>
          <div className="slot__small"><button type="button" onClick={() => download(`EquilibrioFight-partida-${index + 1}.json`, exportSlot(index))}>Guardar copia</button><button type="button" onClick={() => setAsking(true)}>Borrar</button></div>
        </div>
      )}
    </>
  );
}

function EmptySlot({ index, onStart }: { index: SlotIndex; onStart: () => void }) {
  const file = useRef<HTMLInputElement>(null);
  const [difficulty, setDifficulty] = useState<Difficulty>('normal');
  const [error, setError] = useState(false);
  const read = (event: ChangeEvent<HTMLInputElement>): void => {
    const chosen = event.target.files?.[0];
    event.target.value = '';
    if (!chosen) return;
    void chosen.text().then((text) => { const ok = importSlot(index, text); setError(!ok); if (!ok) audio.error(); });
  };
  return (
    <>
      <div className="slot__art slot__art--vacio" aria-hidden="true">+</div>
      <div className="slot__text">
        <h2>Partida {index + 1}</h2>
        <Choices label="Dificultad" options={DIFFICULTY_OPTIONS} value={difficulty} onChange={setDifficulty} />
        {error && <p role="alert">Ese archivo no es una partida de EquilibrioFight.</p>}
      </div>
      <div className="slot__actions">
        <SlantButton tone="principal" icon="jugar" autoFocus={index === 0} onClick={() => { createSlot(index, difficulty); onStart(); }}>Partida nueva</SlantButton>
        <div className="slot__small"><button type="button" onClick={() => file.current?.click()}>Abrir una copia</button></div>
        <input ref={file} type="file" accept=".json,application/json" hidden onChange={read} />
      </div>
    </>
  );
}

export function SaveSlots({ onBack, onOpen, onContinue }: { onBack: () => void; onOpen: (slot: SlotIndex) => void; onContinue: (slot: SlotIndex) => void }) {
  const slots = useSlots();
  return (
    <Screen title="Modo historia" onBack={onBack} aside="Se guarda solo">
      <ol className="slots">
        {SLOT_INDEXES.map((index) => {
          const slot = slots[index];
          return <li key={index} className="slot">{slot ? <UsedSlot index={index} slot={slot} onOpen={() => onOpen(index)} onContinue={() => onContinue(index)} /> : <EmptySlot index={index} onStart={() => onOpen(index)} />}</li>;
        })}
      </ol>
      {!canStore() && <p className="slots__warning" role="alert">Este navegador no está dejando guardar. Usa «Guardar copia» antes de cerrar.</p>}
    </Screen>
  );
}
