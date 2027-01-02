import { useCallback, useEffect, useRef, useState } from 'react';
import { getSettings, updateSettings } from '../../shared/lib/settings';
import { audio } from '../audio/audioEngine';
import { BOSS_ID } from '../characters';
import type { Difficulty } from '../combat/ai';
import { FightScreen } from '../fight/FightScreen';
import type { FightConfig, FightResult } from '../fight/FightSession';
import { TransitionOverlay, useTransition, type TransitionKind } from '../flow/Transition';
import { chronicleName, endingOf, getChronicle, isCampaign, prologue, RANK_NAMES } from './cronicas';
import type { ChronicleId, Rank } from './cronicas/tipos';
import { getAlbum, mark, noteFight, seeEnding, seeOrigin } from '../logros/album';
import { SceneScreen } from './escena/SceneScreen';
import { Briefing, ChapterDone, ChapterList, ChronicleMap, EndingCard, ReadingChoice, Retry } from './pantallas';
import { SaveSlots } from './SaveSlots';
import { addPlaytime, getSlot, isDone, isDue, isOpen, progressOf, rankOf, restart, saveBeat, saveEnding, saveFloor, saveStars, setDifficulty, useSlots, type Beat, type SlotIndex } from './partidas';
import { isUnlocked, recordChronicle, recordFight } from '../progreso/desbloqueo';
import { relayLife, starsFor, storyConfig, storyDifficulty } from './reglas';

interface Place { readonly slot: SlotIndex; readonly id: ChronicleId; readonly chapter: number }
type View =
  | { readonly at: 'partidas' }
  | { readonly at: 'lectura'; readonly then: View }
  | { readonly at: 'prologo'; readonly then: View }
  | { readonly at: 'mapa'; readonly slot: SlotIndex; readonly from: ChronicleId | null }
  | { readonly at: 'capitulos'; readonly slot: SlotIndex; readonly id: ChronicleId }
  | ({ readonly at: 'escena'; readonly part: 'antes' | 'despues'; readonly stars: number } & Place)
  | ({ readonly at: 'aviso' } & Place)
  | { readonly at: 'origen'; readonly slot: SlotIndex; readonly id: ChronicleId; readonly then: View }
  | ({ readonly at: 'pelea'; readonly relay: number; readonly losses: number; readonly config: FightConfig } & Place)
  | ({ readonly at: 'derrota'; readonly relay: number; readonly losses: number; readonly difficulty: Difficulty } & Place)
  | ({ readonly at: 'hecho'; readonly stars: number } & Place)
  | { readonly at: 'final' | 'cierre'; readonly slot: SlotIndex; readonly id: ChronicleId; readonly rank: Rank };

const LOWER: Readonly<Partial<Record<Difficulty, Difficulty>>> = { normal: 'facil', dificil: 'normal', experto: 'dificil', leyenda: 'experto' };
const difficultyOf = (slot: SlotIndex): Difficulty => getSlot(slot)?.difficulty ?? 'normal';

function fightView(place: Place, relay = 0, life = 1, losses = 0): View {
  const { chapters } = getChronicle(place.id);
  const { fight } = chapters[place.chapter]!;
  return { ...place, at: 'pelea', relay, losses, config: storyConfig(fight, relay, storyDifficulty(difficultyOf(place.slot), place.chapter, chapters.length, fight.harder, fight.rivals[relay]!.id === BOSS_ID), life, losses) };
}
/** Nadie pelea porque sí: antes de cada combate se dice por qué. */
const beforeFight = (place: Place): View => ({ ...place, at: 'aviso' });
function resume(place: Place, beat: Beat): View {
  if (beat === 'antes') return { ...place, at: 'escena', part: 'antes', stars: 0 };
  if (beat === 'pelea') return beforeFight(place);
  return { ...place, at: 'escena', part: 'despues', stars: progressOf(getSlot(place.slot), place.id).stars[place.chapter] ?? 1 };
}
const continueStory = (slot: SlotIndex, id: ChronicleId): View => {
  const progress = progressOf(getSlot(slot), id);
  const { chapter, beat, finished } = progress;
  if (finished) return { at: 'capitulos', slot, id };
  if (chapter >= getChronicle(id).chapters.length) return { at: 'final', slot, id, rank: rankOf(getSlot(slot), id) };
  const next = resume({ slot, id, chapter }, beat);
  // La primera vez, la crónica empieza por su origen.
  return chapter === 0 && beat === 'antes' && !isDone(progress) && getChronicle(id).origin ? { at: 'origen', slot, id, then: next } : next;
};

/** La primera vez que alguien entra a la historia ve de qué se trata. */
const afterReading = (then: View): View => (getAlbum().marks.includes('prologo') ? then : { at: 'prologo', then });
/** Antes que nada se pregunta cómo la quiere ver: sola o con clic. Solo una vez; después se cambia en cualquier escena o en Opciones. */
const openStory = (then: View): View => (getSettings().reading === null ? { at: 'lectura', then } : afterReading(then));

function transitionTo(next: View): TransitionKind {
  switch (next.at) {
    case 'escena': case 'final': case 'origen': case 'prologo': return 'puertas';
    case 'pelea': return 'choque';
    case 'derrota': case 'hecho': case 'cierre': return 'mancha';
    default: return 'tinta';
  }
}

/** Reloj de la partida: suma lo jugado cada vez que se cambia de pantalla. */
function usePlaytime(slot: SlotIndex | null): void {
  const since = useRef(performance.now());
  useEffect(() => {
    if (slot === null) return;
    since.current = performance.now();
    const flush = (): void => {
      const now = performance.now();
      const seconds = (now - since.current) / 1000;
      since.current = now;
      // Una pestaña olvidada no cuenta como juego.
      if (seconds >= 1) addPlaytime(slot, Math.min(seconds, 90));
    };
    const timer = window.setInterval(flush, 30_000);
    return () => { window.clearInterval(timer); flush(); };
  }, [slot]);
}

/** Modo historia completo: partidas, crónicas, escenas y peleas. Guarda solo en cada paso. */
export function StoryMode({ onExit }: { onExit: () => void }) {
  const [view, setView] = useState<View>({ at: 'partidas' });
  const { overlay, run } = useTransition();
  const go = useCallback((next: View): void => run(transitionTo(next), () => setView(next)), [run]);
  usePlaytime('slot' in view ? view.slot : null);
  useEffect(() => {
    if (view.at === 'partidas' || view.at === 'mapa' || view.at === 'capitulos') { audio.setFury(false); void audio.ambience(null); audio.play('menu'); }
    if (view.at === 'derrota') { audio.setFury(false); audio.play('recuerdo'); }
    if (view.at === 'hecho' || view.at === 'cierre') audio.setFury(false);
  }, [view.at]);
  return <><StoryView view={view} go={go} onExit={onExit} />{overlay && <TransitionOverlay {...overlay} />}</>;
}

function StoryView({ view, go, onExit }: { view: View; go: (next: View) => void; onExit: () => void }) {
  const slots = useSlots();
  switch (view.at) {
    case 'partidas': return <SaveSlots onBack={onExit} onOpen={(slot) => go(openStory({ at: 'mapa', slot, from: getSlot(slot)?.last ?? null }))} onContinue={(slot) => { const last = getSlot(slot)?.last; go(openStory(last ? continueStory(slot, last) : { at: 'mapa', slot, from: null })); }} />;
    case 'lectura': return <ReadingChoice onPick={(reading) => { updateSettings({ reading }); go(afterReading(view.then)); }} onBack={() => go({ at: 'partidas' })} />;
    case 'prologo': { const leave = (): void => { mark('prologo'); go(view.then); }; return <SceneScreen chronicle="prologo" steps={prologue().steps} label={`Prólogo: ${prologue().title}`} onDone={leave} onExit={leave} />; }
    case 'mapa': return <ChronicleMap save={slots[view.slot]} initial={view.from} onDifficulty={(d) => setDifficulty(view.slot, d)} onBack={() => go({ at: 'partidas' })} onPick={(id) => { if (isOpen(slots[view.slot], id) && (isCampaign(id) || isUnlocked(id))) go({ at: 'capitulos', slot: view.slot, id }); }} />;
    case 'capitulos': {
      const { slot, id } = view;
      return <ChapterList id={id} progress={progressOf(slots[slot], id)} difficulty={slots[slot]?.difficulty ?? 'normal'} onBack={() => go({ at: 'mapa', slot, from: id })} onContinue={() => go(continueStory(slot, id))} onChapter={(chapter) => go(resume({ slot, id, chapter }, 'antes'))} onEnding={(rank) => go({ at: 'final', slot, id, rank })}
        onOrigin={() => go({ at: 'origen', slot, id, then: { at: 'capitulos', slot, id } })} onRestart={(difficulty) => { restart(slot, id, difficulty); go(resume({ slot, id, chapter: 0 }, 'antes')); }} />;
    }
    case 'origen': {
      const { id, then } = view;
      const film = getChronicle(id).origin;
      return film && <SceneScreen chronicle={id} steps={film.steps} label={`Origen de ${chronicleName(id)}: ${film.title}`} onExit={() => go({ at: 'capitulos', slot: view.slot, id })} onDone={(skipped) => { if (!isCampaign(id)) seeOrigin(id); if (!skipped) mark('funcion'); go(then); }} />;
    }
    case 'escena': return <StoryScene key={`${view.id}-${view.chapter}-${view.part}`} view={view} go={go} />;
    case 'aviso': return <Briefing key={`${view.id}-${view.chapter}`} id={view.id} chapter={getChronicle(view.id).chapters[view.chapter]!} onFight={() => go(fightView(view))} onBack={() => go({ at: 'capitulos', slot: view.slot, id: view.id })} />;
    case 'pelea': return <FightScreen config={view.config} exitLabel="Salir a los capítulos" onExit={() => go({ at: 'capitulos', slot: view.slot, id: view.id })} onFinish={(result) => go(afterFight(view, result))} />;
    case 'derrota': {
      const lower = LOWER[view.difficulty];
      const { fight } = getChronicle(view.id).chapters[view.chapter]!;
      return <Retry fight={fight} relay={view.relay} losses={view.losses} onRetry={() => go(fightView(view, view.relay, 1, view.losses))} onLeave={() => go({ at: 'capitulos', slot: view.slot, id: view.id })} onEasier={lower ? () => { setDifficulty(view.slot, lower); go(fightView(view, view.relay, 1, view.losses)); } : null} />;
    }
    case 'hecho': {
      const { slot, id, chapter, stars } = view;
      const total = getChronicle(id).chapters.length;
      const last = chapter + 1 >= total;
      // Al último capítulo se puede llegar repitiéndolo a media vuelta: el final espera a que se ganen los demás.
      const early = last && progressOf(slots[slot], id).chapter < total;
      const next: View = early ? continueStory(slot, id) : last ? { at: 'final', slot, id, rank: rankOf(getSlot(slot), id) } : resume({ slot, id, chapter: chapter + 1 }, 'antes');
      return <ChapterDone id={id} chapter={chapter} stars={stars} next={early ? 'Seguir con tu vuelta' : last ? 'Ver el final' : 'Siguiente capítulo'} onNext={() => go(next)} onLeave={() => go({ at: 'capitulos', slot, id })} />;
    }
    case 'final': {
      const { slot, id, rank } = view;
      const ending = endingOf(id, rank);
      const finish = (): void => {
        // Volver a ver un final desde los capítulos no cierra la vuelta que está en curso.
        const again = progressOf(getSlot(slot), id).endings.includes(rank);
        const due = isDue(getSlot(slot), id, rank);
        if (!isDone(progressOf(getSlot(slot), id))) recordChronicle();
        if (!again || due) saveEnding(slot, id, rank);
        seeEnding(id, rank);
        go({ at: 'cierre', slot, id, rank });
      };
      return <SceneScreen key={`${id}-${rank}`} chronicle={id} steps={ending.steps} label={`Final de ${chronicleName(id)}${isCampaign(id) ? '' : `, ${RANK_NAMES[rank]}`}: ${ending.title}`} onExit={() => go({ at: 'capitulos', slot, id })} onDone={finish} />;
    }
    case 'cierre': return <EndingCard id={view.id} rank={view.rank} save={slots[view.slot]} onNext={() => go({ at: 'mapa', slot: view.slot, from: view.id })} />;
  }
}

function StoryScene({ view, go }: { view: Extract<View, { at: 'escena' }>; go: (next: View) => void }) {
  const { slot, id, chapter, part, stars } = view;
  const { before, after, title } = getChronicle(id).chapters[chapter]!;
  useEffect(() => { saveBeat(slot, id, chapter, part); }, [slot, id, chapter, part]);
  const onDone = (): void => {
    if (part === 'antes') { saveBeat(slot, id, chapter, 'pelea'); go(beforeFight({ slot, id, chapter })); return; }
    saveBeat(slot, id, chapter + 1, 'antes');
    go({ at: 'hecho', slot, id, chapter, stars });
  };
  return <SceneScreen chronicle={id} steps={part === 'antes' ? before : after} label={`${title}: ${part === 'antes' ? 'antes de la pelea' : 'después de la pelea'}`} onDone={onDone} onExit={() => go({ at: 'capitulos', slot, id })} />;
}

function afterFight(view: Extract<View, { at: 'pelea' }>, result: FightResult): View {
  const { slot, id, chapter, relay, losses } = view;
  const { fight } = getChronicle(id).chapters[chapter]!;
  noteFight(view.config, result, result.winner === 0);
  recordFight({ won: result.winner === 0, clean: result.roundsLost === 0, fatality: result.fatality !== null, throws: result.throws, combo: result.combo });
  if (result.winner !== 0) return { at: 'derrota', slot, id, chapter, relay, losses: losses + 1, difficulty: difficultyOf(slot) };
  if (relay + 1 < fight.rivals.length) return fightView({ slot, id, chapter }, relay + 1, relayLife(result.life), losses);
  const stars = starsFor(fight, result, losses);
  // Repetir por gusto un capítulo que no toca no cambia a qué final va la vuelta.
  if (progressOf(getSlot(slot), id).chapter === chapter) saveFloor(slot, id, difficultyOf(slot));
  saveStars(slot, id, chapter, stars);
  saveBeat(slot, id, chapter, 'despues');
  return { at: 'escena', part: 'despues', slot, id, chapter, stars };
}
