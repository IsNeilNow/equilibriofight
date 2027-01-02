import { useEffect, useState } from 'react';
import { backdropLayers, plateUrl, poseUrl, worldUrl } from '../../shared/lib/assets';
import type { Reading } from '../../shared/lib/settings';
import { Choices, Screen, SlantButton } from '../../shared/ui/controls';
import { Icon } from '../../shared/ui/Icon';
import { SelectIcon } from '../../shared/ui/Portrait';
import { audio } from '../audio/audioEngine';
import { getCharacter, ROSTER } from '../characters';
import type { CharacterId } from '../characters/types';
import { fallenLine, pickTake } from '../characters/caidos';
import type { Difficulty } from '../combat/ai';
import { CHRONICLES, chronicleName, endingOf, faceOf, getChronicle, heroesOf, isCampaign, RANK_NAMES, RANK_NEEDS, ranksOf, worldOf } from './cronicas';
import type { Chapter, ChronicleId, Rank, StoryFight } from './cronicas/tipos';
import { voiceKey } from './voces';
import { ALLIANCE_NEEDS, campaignHint, completion, endingCount, FRESH, finishedCount, isDone, isOpen, progressOf, rankFor, starsOf, type ChronicleProgress, type SaveSlot } from './partidas';
import { isInfernoOpen } from '../logros/album';
import { isUnlocked, LOCKS, lockProgress, useRecord } from '../progreso/desbloqueo';
import { NextGoal } from '../progreso/NextGoal';
import { RELAY_TEXT, RULE_TEXT, secondWind } from './reglas';
import { DIFFICULTY_OPTIONS } from './SaveSlots';

const auraOf = (id: ChronicleId): string => (id === 'marea' ? '#b04cff' : id === 'alianza' ? '#ffb43a' : getCharacter(id).palette.aura);
const CAMPAIGN_ART = { marea: { place: 'abismo', cast: ['oso', 'tigre', 'gato', 'cuervo', 'perro'] }, alianza: { place: 'pasillo', cast: ['caballo', 'ajolote', 'cuervo', 'rana', 'perro'] } } as const;
const CAMPAIGN_MOTTO = { marea: 'La tinta sube. Once historias, una sola pelea.', alianza: 'Dos bandos, una traición y una puerta que no debía abrirse.' } as const;
const STAR_WORDS = ['Ganaste la pelea', 'No perdiste ni un combate', 'Te sobró vida o cerraste con un superespecial'] as const;

function Stars({ count, total = 3 }: { count: number; total?: number }) {
  return <span className="stars" aria-label={`${count} de ${total} estrellas`}>{Array.from({ length: total }, (_, i) => <i key={i} data-on={i < count} />)}</span>;
}
function Rivals({ fight }: { fight: StoryFight }) {
  return <span className="rivals">{fight.rivals.map((r, i) => <span key={i} data-ink={r.ink} title={`${r.ink ? 'Sombra: ' : ''}${getCharacter(r.id).name}`}><SelectIcon id={r.id} /></span>)}</span>;
}
const rivalNames = (fight: StoryFight): string => fight.rivals.map((r) => `${r.ink ? 'la sombra de ' : ''}${getCharacter(r.id).name}`).join(', ');

/** Los tres finales de una crónica: encendidos los que ya se vieron. */
export function EndingDots({ seen }: { seen: readonly Rank[] }) {
  return <span className="finales-luces" aria-label={`${seen.length} de 3 finales`}>{RANK_NAMES.map((name, rank) => <i key={name} data-rango={rank} data-on={seen.includes(rank as Rank)} title={name} />)}</span>;
}

/* ───────────── Mapa de crónicas ───────────── */

interface ChronicleMapProps { readonly save: SaveSlot | null; readonly initial: ChronicleId | null; readonly onPick: (id: ChronicleId) => void; readonly onBack: () => void; readonly onDifficulty: (difficulty: Difficulty) => void }

export function ChronicleMap({ save, initial, onPick, onBack, onDifficulty }: ChronicleMapProps) {
  const [active, setActive] = useState<ChronicleId>(initial ?? 'gato');
  const record = useRecord();
  /** Quién falta por abrir para jugarla: en las campañas se pelea con varios. */
  const missing = (id: ChronicleId): readonly CharacterId[] => (isCampaign(id) ? heroesOf(id) : [id]).filter((hero) => !isUnlocked(hero, record));
  const sealed = (id: ChronicleId): boolean => missing(id).length > 0 && !(isCampaign(id) && progressOf(save, id) !== FRESH);
  const cast = (id: ChronicleId): string => missing(id).map((hero) => getCharacter(hero).name).join(', ').replace(/, ([^,]+)$/, ' y $1');
  const status = (id: ChronicleId): string => {
    const progress = progressOf(save, id);
    if (isCampaign(id) && !isOpen(save, id)) return campaignHint(save, id);
    if (isCampaign(id) && sealed(id)) { const { length } = missing(id); return length === 1 ? 'Te falta abrir a un peleador' : `Te falta abrir a ${length} peleadores`; }
    if (!isCampaign(id) && sealed(id)) { const { have, need } = lockProgress(id, record); return `${LOCKS[id]!.goal} (${have}/${need})`; }
    if (isDone(progress) && !isCampaign(id)) return progress.finished ? `${progress.endings.length} de 3 finales` : `Otra vuelta: ${Math.min(progress.chapter + 1, getChronicle(id).chapters.length)} de ${getChronicle(id).chapters.length}`;
    return progress.finished ? 'Terminada' : progress === FRESH || (progress.chapter === 0 && progress.beat === 'antes') ? 'Sin empezar' : `Capítulo ${Math.min(progress.chapter + 1, getChronicle(id).chapters.length)}`;
  };
  const card = (id: ChronicleId) => {
    const { chapters } = getChronicle(id);
    const progress = progressOf(save, id);
    const campaign = isCampaign(id) ? CAMPAIGN_ART[id] : null;
    const locked = !isOpen(save, id) || sealed(id);
    return (
      <li key={id} className={campaign ? 'chronicle chronicle--marea' : 'chronicle'} data-locked={locked}>
        <button type="button" aria-disabled={locked} data-active={active === id} autoFocus={active === id} style={{ '--aura': auraOf(id) } as React.CSSProperties} onFocus={() => setActive(id)} onMouseEnter={() => setActive(id)} onClick={() => { if (locked) audio.error(); else onPick(id); }}>
          <span className="chronicle__art" style={campaign ? { backgroundImage: backdropLayers(campaign.place).join(', ') } : undefined}>{campaign ? campaign.cast.map((c) => <img key={c} src={poseUrl(c, 'guardia')} alt="" />) : <img src={poseUrl(faceOf(id), 'guardia')} alt="" />}</span>
          <strong>{locked && <Icon name="candado" size={18} />}{chronicleName(id)}</strong>
          <span className="chronicle__row"><small>{status(id)}</small><small className="chronicle__stars"><i />{starsOf(progress)}/{chapters.length * 3}</small></span>
          {!campaign && <EndingDots seen={progress.endings} />}
          <span className="chronicle__bar"><i style={{ width: `${(isDone(progress) ? 1 : progress.chapter / (chapters.length + 1)) * 100}%` }} /></span>
        </button>
      </li>
    );
  };
  return (
    <Screen title="Las crónicas" onBack={onBack} aside={`${Math.round(completion(save) * 100)} % completado`}>
      <ul className="chronicles">{CHRONICLES.map(card)}</ul>
      <footer className="chronicles__foot">
        <p key={active}><b>{chronicleName(active)}.</b> {isCampaign(active) ? (isOpen(save, active) && sealed(active) ? `Aquí se pelea con varios. Te falta abrir a ${cast(active)}.` : CAMPAIGN_MOTTO[active]) : sealed(active) ? `Peleador bloqueado. ${LOCKS[active]!.goal}${LOCKS[active]!.wins === null ? '' : ` o gana ${LOCKS[active]!.wins} peleas en total`}.` : getCharacter(active).motto}</p>
        <Choices label="Dificultad" options={DIFFICULTY_OPTIONS} value={save?.difficulty ?? 'normal'} onChange={onDifficulty} />
      </footer>
    </Screen>
  );
}

/* ───────────── Capítulos ───────────── */

interface ChapterListProps {
  readonly id: ChronicleId;
  readonly progress: ChronicleProgress;
  readonly difficulty: Difficulty;
  readonly onBack: () => void;
  readonly onContinue: () => void;
  readonly onChapter: (chapter: number) => void;
  readonly onEnding: (rank: Rank) => void;
  readonly onOrigin: () => void;
  readonly onRestart: (difficulty: Difficulty) => void;
}
/** Con qué dificultad se busca cada final. */
const ROUTE: readonly Difficulty[] = ['normal', 'dificil', 'experto'];

export function ChapterList({ id, progress, difficulty, onBack, onContinue, onChapter, onEnding, onOrigin, onRestart }: ChapterListProps) {
  const { chapters, origin } = getChronicle(id);
  const [asking, setAsking] = useState<Rank | null>(null);
  const started = progress.chapter > 0 || progress.beat !== 'antes';
  const done = isDone(progress);
  const ranks = ranksOf(id);
  const missing = ranks.filter((rank) => !progress.endings.includes(rank));
  const heading = rankFor(progress.floor ?? difficulty);
  return (
    <Screen title={chronicleName(id)} onBack={onBack} aside={<span className="chronicle__stars"><i />{starsOf(progress)} de {chapters.length * 3}</span>}>
      <div className="chapters" style={{ '--aura': auraOf(id) } as React.CSSProperties}>
        <section className="chapters__hero">
          <img src={poseUrl(faceOf(id), done ? 'victoria' : 'especial')} alt="" />
          {!progress.finished && <SlantButton tone="principal" icon="jugar" autoFocus onClick={onContinue}>{progress.chapter >= chapters.length ? 'Ver el final' : started ? `Continuar: capítulo ${progress.chapter + 1}` : done ? 'Empezar esta vuelta' : 'Empezar'}</SlantButton>}
          {progress.finished && missing[0] !== undefined && <SlantButton tone="principal" icon="jugar" autoFocus onClick={() => setAsking(missing[0]!)}>Buscar otro final</SlantButton>}
          {progress.finished && missing.length === 0 && <SlantButton tone="principal" icon="galeria" autoFocus onClick={() => onEnding(ranks.at(-1)!)}>Ver el final otra vez</SlantButton>}
          {!isCampaign(id) && !progress.finished && <p className="chapters__rumbo">Vas hacia <b>{RANK_NAMES[heading]}</b>. Cuenta la dificultad más baja que uses en esta vuelta.</p>}
        </section>
        <ol className="chapters__list">
          {origin && (
            <li><button type="button" className="chapters__origen" onClick={onOrigin}><i className="chapters__place chapters__place--origen" style={{ backgroundImage: `url("${plateUrl(id as CharacterId, 'origen')}")` }} /><span className="chapters__name"><strong>Origen: {origin.title}</strong><small>{origin.subtitle || 'De dónde viene todo'}</small></span><Icon name="historia" /></button></li>
          )}
          {chapters.map((chapter, i) => {
            const open = i <= progress.chapter || done;
            const now = i === progress.chapter && !progress.finished;
            return (
              <li key={chapter.title}>
                <button type="button" disabled={!open} data-now={now} onClick={() => (now ? onContinue() : onChapter(i))}>
                  <i className="chapters__place" data-mood={chapter.fight.mood} style={{ backgroundImage: backdropLayers(chapter.fight.stage).join(', ') }} />
                  <span className="chapters__name"><strong>{i + 1}. {open ? chapter.title : 'Por descubrir'}</strong><small>{open ? chapter.subtitle : 'Gana el capítulo anterior'}</small></span>
                  {open ? <Rivals fight={chapter.fight} /> : <Icon name="candado" />}
                  {open && <Stars count={progress.stars[i] ?? 0} />}
                </button>
              </li>
            );
          })}
          {ranks.map((rank) => {
            const seen = progress.endings.includes(rank);
            const due = !progress.finished && progress.chapter >= chapters.length && heading === rank;
            const open = seen || due || (progress.finished && !isCampaign(id));
            return (
              <li key={`final-${rank}`}>
                <button type="button" className="chapters__final" data-rango={isCampaign(id) ? 1 : rank} disabled={!open} onClick={() => (seen ? onEnding(rank) : due ? onContinue() : setAsking(rank))}>
                  <i className="chapters__place chapters__place--final" />
                  <span className="chapters__name"><strong>{isCampaign(id) ? 'Final' : `Final ${'I'.repeat(rank + 1)}. ${RANK_NAMES[rank]}`}{seen ? `: ${endingOf(id, rank).title}` : ''}</strong><small>{seen ? 'Ya lo viste. Puedes volver a verlo.' : isCampaign(id) ? 'Cómo termina todo' : `Se llega en ${RANK_NEEDS[rank]}`}</small></span>
                  <Icon name={seen ? 'galeria' : 'candado'} />
                </button>
              </li>
            );
          })}
        </ol>
      </div>
      {asking !== null && (
        <div className="pause" role="dialog" aria-modal="true" aria-label="Otra vuelta">
          <h2>Otra vuelta</h2>
          <p className="pause__nota">«{RANK_NAMES[asking]}» se consigue jugando la crónica entera en <b>{RANK_NEEDS[asking]}</b>. Tus estrellas y los finales que ya viste se quedan contigo.</p>
          <div className="pause__menu">
            {(asking === 2 ? (['experto', 'leyenda'] as const) : [ROUTE[asking]!]).map((d) => <SlantButton key={d} tone="principal" autoFocus={d === ROUTE[asking]} onClick={() => onRestart(d)}>Empezar en {DIFFICULTY_OPTIONS.find((o) => o.value === d)!.label}</SlantButton>)}
            <SlantButton onClick={() => setAsking(null)}>Todavía no</SlantButton>
          </div>
        </div>
      )}
    </Screen>
  );
}

/* ───────────── Cómo se ven las historias ───────────── */

export function ReadingChoice({ onPick, onBack }: { onPick: (reading: Reading) => void; onBack: () => void }) {
  return (
    <Screen title="¿Cómo quieres ver las historias?" onBack={onBack}>
      <div className="lectura">
        <button type="button" autoFocus onClick={() => onPick('auto')}><b>Automático</b><span>Corren solas, como una película. Cada quien termina de hablar antes de que siga el otro.</span></button>
        <button type="button" onClick={() => onPick('clic')}><b>Con clic</b><span>Tú llevas el paso: nada avanza hasta que haces clic o aprietas Espacio.</span></button>
      </div>
      <p className="lectura__nota">Lo puedes cambiar cuando quieras, arriba a la derecha en cualquier escena o en Opciones.</p>
    </Screen>
  );
}

/* ───────────── Antes y después de pelear ───────────── */

/** Lo que está en juego: por qué pelea uno, por qué no se quita el otro y, si las hay, las condiciones. */
export function Briefing({ id, chapter, onFight, onBack }: { id: ChronicleId; chapter: Chapter; onFight: () => void; onBack: () => void }) {
  const { fight, motive } = chapter;
  const rules = [...(fight.rivals.length > 1 ? [RELAY_TEXT] : []), ...fight.rules.map((rule) => RULE_TEXT[rule])];
  const rival = fight.rivals[0]!;
  useEffect(() => {
    let alive = true;
    const timer = window.setTimeout(() => { void audio.line(id, voiceKey('narra', motive.hero)).then((seconds) => { window.setTimeout(() => { if (alive) void audio.line(id, voiceKey('narra', motive.rival)); }, seconds * 1000 + 620); }); }, 420);
    return () => { alive = false; window.clearTimeout(timer); audio.hushLine(); };
  }, [id, motive]);
  return (
    <main className="motivo" data-mood={fight.mood} style={{ backgroundImage: backdropLayers(fight.stage).join(', '), '--a': getCharacter(fight.hero).palette.aura, '--b': getCharacter(rival.id).palette.aura } as React.CSSProperties}>
      <button type="button" className="back" onClick={onBack}><Icon name="volver" /> Capítulos</button>
      <figure className="motivo__lado motivo__lado--izq"><img src={poseUrl(fight.hero, 'guardia')} alt="" /><figcaption><h2>Por qué pelea {getCharacter(fight.hero).name}</h2><p>{motive.hero}</p></figcaption></figure>
      <figure className="motivo__lado motivo__lado--der" data-ink={rival.ink}><img src={poseUrl(rival.id, 'guardia')} alt="" /><figcaption><h2>{rival.ink ? 'Qué quiere la sombra' : `Por qué no se quita ${rivalNames(fight)}`}</h2><p>{motive.rival}</p></figcaption></figure>
      <footer>
        {rules.length > 0 && <ul>{rules.map((rule) => <li key={rule.name}><strong>{rule.name}</strong><span>{rule.detail}</span></li>)}</ul>}
        <SlantButton tone="principal" icon="jugar" autoFocus onClick={onFight}>Pelear</SlantButton>
      </footer>
    </main>
  );
}

const ADVICE = [
  'Bloquea justo antes del golpe: no gastas postura y ganas energía.', 'Si saltas mucho te van a leer. Camina, espera y castiga.', 'Cuando falle un golpe pesado, ese es tu turno.',
  'Dos toques atrás te sacan del apuro y casi nada te alcanza.', 'Guarda una barra de poder para cerrar el combate.', 'El agarre rompe a quien solo se cubre.',
];

export function Retry({ fight, relay, losses, onRetry, onEasier, onLeave }: { fight: StoryFight; relay: number; losses: number; onRetry: () => void; onEasier: (() => void) | null; onLeave: () => void }) {
  const [advice] = useState(() => ADVICE[Math.floor(performance.now()) % ADVICE.length]!);
  const rival = fight.rivals[relay]!;
  // Lo mismo que dirían en una pelea suelta: cayó, pero no se rinde.
  const [line] = useState(() => fallenLine(fight.hero, pickTake(fight.hero)));
  useEffect(() => { const timer = window.setTimeout(() => audio.lastWords(fight.hero, line.clip), 500); return () => window.clearTimeout(timer); }, [fight.hero, line]);
  return (
    <main className="retry">
      <img className="retry__rival" data-ink={rival.ink} src={poseUrl(rival.id, 'victoria')} alt="" />
      <img className="retry__hero" src={poseUrl(fight.hero, 'caido')} alt="" />
      <section>
        <h1>Caíste</h1>
        <q className="retry__line">{line.text}</q>
        <p>{advice}</p>
        <p className="retry__wind">Segundo aire: vuelves con {Math.round(secondWind(losses) * 100)} % más de vida.</p>
        <SlantButton tone="principal" icon="jugar" autoFocus onClick={onRetry}>Levantarse</SlantButton>
        {onEasier && <SlantButton onClick={onEasier}>Bajar la dificultad y seguir</SlantButton>}
        <SlantButton onClick={onLeave}>Dejarlo por ahora</SlantButton>
      </section>
    </main>
  );
}

export function ChapterDone({ id, chapter, stars, next, onNext, onLeave }: { id: ChronicleId; chapter: number; stars: number; next: string; onNext: () => void; onLeave: () => void }) {
  const { title, fight } = getChronicle(id).chapters[chapter]!;
  useEffect(() => { audio.play('victoria'); const timers = Array.from({ length: stars }, (_, i) => window.setTimeout(() => audio.blows.play('perfect-block', { rate: 1 + i * 0.12 }), 500 + i * 340)); return () => timers.forEach((t) => window.clearTimeout(t)); }, [stars]);
  return (
    <main className="done" style={{ '--aura': auraOf(id), backgroundImage: `linear-gradient(90deg, rgba(14, 12, 20, .25), rgba(14, 12, 20, .92) 62%), ${backdropLayers(fight.stage).join(', ')}` } as React.CSSProperties}>
      <img src={poseUrl(fight.hero, 'victoria')} alt="" />
      <section>
        <p>Capítulo {chapter + 1} completo</p>
        <h1>{title}</h1>
        <ul className="done__stars">{STAR_WORDS.map((word, i) => <li key={word} data-on={i < stars}><i /><span>{word}</span></li>)}</ul>
        <SlantButton tone="principal" icon="jugar" autoFocus onClick={onNext}>{next}</SlantButton>
        <SlantButton onClick={onLeave}>Ver los capítulos</SlantButton>
        <NextGoal lead="Sigue" slim />
      </section>
    </main>
  );
}

/** Qué se abrió o qué falta después de un final. */
function newsOf(id: ChronicleId, save: SaveSlot | null): string {
  const finished = finishedCount(save);
  if (id === 'marea') return 'Terminaste La Marea Negra. Lo que falta son los finales que no has visto y las estrellas.';
  if (id === 'alianza') return 'Se abrió la última campaña: La Marea Negra.';
  if (isInfernoOpen()) return 'Ya viste los 33 finales. Algo se abrió debajo de todo: busca «Infierno» en el menú.';
  if (finished === ALLIANCE_NEEDS && progressOf(save, 'alianza') === FRESH) return 'Se cruzaron los caminos: se abrió «Los que rompen, los que guardan».';
  if (finished < ALLIANCE_NEEDS) return 'Termina la crónica de alguien más para que los caminos se crucen.';
  return `Llevas ${endingCount(save)} de ${ROSTER.length * 3} finales en esta partida.`;
}

export function EndingCard({ id, rank, save, onNext }: { id: ChronicleId; rank: Rank; save: SaveSlot | null; onNext: () => void }) {
  const ending = endingOf(id, rank);
  const left = ranksOf(id).filter((r) => !progressOf(save, id).endings.includes(r));
  useEffect(() => { audio.unlockSecret(); }, []);
  return (
    <main className="done done--final" data-rango={rank} style={{ '--aura': auraOf(id) } as React.CSSProperties}>
      <img src={poseUrl(faceOf(id), rank === 0 && !isCampaign(id) ? 'especial' : 'victoria')} alt="" />
      <section>
        <p>{isCampaign(id) ? 'Fin de la campaña' : `Final ${'I'.repeat(rank + 1)} de III: ${RANK_NAMES[rank]}`}</p>
        <h1>{ending.title}</h1>
        {!isCampaign(id) && <figure className="done__mundo">{<img src={rank === 2 ? plateUrl(id, 'verdad') : worldUrl(id)} alt="" />}<figcaption>{rank === 2 ? 'No dejó nada escrito. La hoja sigue en blanco.' : `${rank === 0 ? 'El mundo en el que se quedó' : 'El mundo que escribió y borró'}: ${worldOf(id)}`}</figcaption></figure>}
        <p>{newsOf(id, save)}</p>
        {!isCampaign(id) && left.length > 0 && <p className="done__falta">A {getCharacter(id).name} le {left.length === 1 ? 'falta' : 'faltan'}: {left.map((r) => `${RANK_NAMES[r]} (${RANK_NEEDS[r]})`).join(' y ')}.</p>}
        <SlantButton tone="principal" icon="historia" autoFocus onClick={onNext}>Volver a las crónicas</SlantButton>
      </section>
    </main>
  );
}
