import { ArtName } from '../../shared/ui/ArtName';
import { DISCIPLINES } from '../combat/disciplines';
import { LEAPS } from '../combat/saltos';
import { useEffect, useRef, useState } from 'react';
import { poseUrl } from '../../shared/lib/assets';
import { getSettings, updateSettings } from '../../shared/lib/settings';
import { Icon } from '../../shared/ui/Icon';
import { goalsOf, isUnlocked, LOCKS, lockProgress, SECRET_CODE, unlockAll, useRecord } from '../progreso/desbloqueo';
import { NextGoal } from '../progreso/NextGoal';
import { mark } from '../logros/album';
import { Screen, SlantButton } from '../../shared/ui/controls';
import { SelectIcon } from '../../shared/ui/Portrait';
import { announcer } from '../audio/announcer';
import { audio } from '../audio/audioEngine';
import { clipDuration, getCharacter, ROSTER } from '../characters';
import { apart, auraOf, nextTone, type Tone } from '../characters/tintes';
import type { Character, CharacterId } from '../characters/types';
import { HOME_STAGE, type StageId } from '../rendering/stages';
import { usePreview } from '../rendering/usePreview';
import { ToneRow } from './ToneRow';
import './seleccion.css';

export interface Selection {
  readonly players: readonly [CharacterId, CharacterId];
  /** Con qué color sale cada uno. */
  readonly tones: readonly [Tone, Tone];
  readonly stage: StageId;
  readonly opponent: 'cpu' | 'humano';
}

type SelectMode = 'torre' | 'infierno' | 'versus' | 'practica';
/** Al elegirlo cae en escena, provoca y luego enseña sus golpes. */
const SHOWCASE = ['intro', 'taunt', 'idle', 'end1', 'sp3', 'idle', 'end3', 'victory'];
const SHOWCASE_FRAMES = 84;

function FighterStage({ id, tone, facing }: { id: CharacterId; tone: Tone; facing: 1 | -1 }) {
  const container = usePreview({
    id, tone, facing, restartKey: id,
    sample: (time) => {
      const clip = SHOWCASE[Math.floor(time / SHOWCASE_FRAMES) % SHOWCASE.length]!;
      const frame = time % SHOWCASE_FRAMES;
      return frame < clipDuration(id, clip) || clip === 'idle' ? { clip, frame } : { clip: 'idle', frame };
    },
  });
  return <div className="select__stage"><div className="select__burst" key={id} style={{ '--aura': auraOf(id, tone) } as React.CSSProperties} aria-hidden="true" /><ArtName key={`arte-${id}`} id={id} className="select__arte" /><div className="select__canvas" ref={container} /></div>;
}

const STAT_ROWS: readonly { label: string; read: (c: Character) => number }[] = [
  { label: 'Vida', read: (c) => c.stats.health / 1200 },
  { label: 'Fuerza', read: (c) => (c.stats.power - 0.7) / 0.42 },
  { label: 'Velocidad', read: (c) => c.stats.walkSpeed / 0.056 },
  { label: 'Salto', read: (c) => (LEAPS[c.id].height - 0.8) / 1.35 },
  { label: 'Guardia', read: (c) => c.stats.guardRecovery / 0.25 },
];

/** Ficha de alguien que todavía no se puede elegir: silueta, candado y qué falta. */
function LockedCard({ id, tag, facing }: { id: CharacterId; tag: string; facing: 1 | -1 }) {
  const record = useRecord();
  const lock = LOCKS[id]!;
  const { have, need } = lockProgress(id, record);
  const ready = goalsOf(record).some((goal) => goal.id === id && goal.ready);
  return (
    <section className="select__card select__card--locked" data-side={facing === 1 ? 'izq' : 'der'} aria-label={`${tag}: peleador bloqueado`}>
      <div className="select__stage"><img className="select__shade" src={poseUrl(id, 'guardia')} alt="" /><span className="select__padlock"><Icon name="candado" size={92} /></span></div>
      <div className="select__info" key={id}>
        <span className="tag">Bloqueado</span>
        <h2 style={{ '--letras': getCharacter(id).name.length } as React.CSSProperties}>{getCharacter(id).name}</h2>
        <p>{ready ? '¡Logrado! Sale tras tu próxima pelea.' : lock.goal}</p>
        <div className="lockbar" role="progressbar" aria-valuemin={0} aria-valuemax={need} aria-valuenow={have}><i style={{ width: `${(have / need) * 100}%` }} /><b>{have} / {need}</b></div>
        {!ready && lock.wins !== null && lock.counter !== 'wins' && <p className="trait">También se abre al ganar {lock.wins} peleas en total. Llevas {record.wins}.</p>}
      </div>
    </section>
  );
}

/** Quien teclee la palabra secreta en esta pantalla abre a todos. */
function useSecretCode(): void {
  const typed = useRef('');
  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      typed.current = (typed.current + event.key.toLowerCase()).slice(-SECRET_CODE.length);
      if (typed.current === SECRET_CODE) { unlockAll(); mark('viper'); audio.unlockSecret(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}

export interface CardProps { readonly id: CharacterId; readonly tag: string; readonly facing: 1 | -1; readonly tone: Tone; readonly taken: Tone | null; readonly active: boolean; readonly onTone: (tone: Tone) => void; readonly onNext: () => void; /** Ya eligió y no va a cambiar. */ readonly ready?: boolean }

export function FighterCard({ id, tag, facing, tone, taken, active, onTone, onNext, ready = false }: CardProps) {
  const character = getCharacter(id);
  const aura = auraOf(id, tone);
  return (
    <section className="select__card" style={{ '--aura': aura } as React.CSSProperties} data-side={facing === 1 ? 'izq' : 'der'} data-ready={ready} aria-label={`${tag}: ${character.name}`}>
      <FighterStage id={id} tone={tone} facing={facing} />
      <div className="select__info" key={id}>
        <span className="tag">{tag}</span>
        <h2 style={{ '--letras': character.name.length } as React.CSSProperties}>{character.name}</h2>
        <ToneRow id={id} tone={tone} taken={taken} active={active} onPick={onTone} onNext={onNext} />
        <p>{character.style} <b className="role">{DISCIPLINES[character.id].role}</b></p>
        <p className="trait">{DISCIPLINES[character.id].trait}</p>
        <q>{character.motto}</q>
        <ul className="stats">{STAT_ROWS.map((row) => <li key={row.label}><span>{row.label}</span><i style={{ width: `${Math.min(1, row.read(character)) * 100}%`, background: aura }} /></li>)}</ul>
      </div>
    </section>
  );
}

const TITLES: Readonly<Record<SelectMode, string>> = { torre: '¿Quién va a soñar?', infierno: '¿Quién baja?', versus: 'Versus local', practica: 'Modo práctica' };

export function Slot(card: CardProps) {
  const record = useRecord();
  return isUnlocked(card.id, record) ? <FighterCard {...card} /> : <LockedCard id={card.id} tag={card.tag} facing={card.facing} />;
}

export function CharacterSelect({ mode, onBack, onConfirm }: { mode: SelectMode; onBack: () => void; onConfirm: (selection: Selection) => void }) {
  const [players, setPlayers] = useState<readonly [CharacterId, CharacterId]>(['gato', 'cuervo']);
  const [tones, setTones] = useState<readonly [Tone, Tone]>(() => [getSettings().colors.gato ?? 0, 0]);
  const [active, setActive] = useState<0 | 1>(0);
  const [stage, setStage] = useState<StageId>('dojang');
  const [opponent, setOpponent] = useState<'cpu' | 'humano'>('cpu');
  const solo = mode === 'torre' || mode === 'infierno';
  const record = useRecord();
  useSecretCode();
  const blocked = !isUnlocked(players[0], record) || (!solo && !isUnlocked(players[1], record));

  const pick = (id: CharacterId): void => {
    if (isUnlocked(id, record)) {
      audio.chooseFighter(id);
      // Si ya se cambió de opinión, solo se dice el último.
      announcer.hush();
      announcer.say(`nombre-${id}`, { wait: 90 });
    } else audio.error();
    const next: readonly [CharacterId, CharacterId] = active === 0 ? [id, players[1]] : [players[0], id];
    const worn = players[active] === id ? tones[active] : active === 0 ? getSettings().colors[id] ?? 0 : 0;
    setPlayers(next);
    setTones(solo ? [worn, 0] : apart(next, active === 0 ? [worn, tones[1]] : [tones[0], worn]));
    if (active === 1 || solo) setStage(HOME_STAGE[id]);
  };
  const twins = !solo && players[0] === players[1];
  const wear = (side: 0 | 1, tone: Tone): void => {
    if (twins && tone === tones[side === 0 ? 1 : 0]) { audio.error(); return; }
    audio.tick();
    setTones(side === 0 ? [tone, tones[1]] : [tones[0], tone]);
  };
  /** El siguiente color libre: se salta el que ya lleva su gemelo. */
  const cycle = (side: 0 | 1, step: 1 | -1 = 1): void => {
    const next = nextTone(tones[side], step);
    wear(side, twins && next === tones[side === 0 ? 1 : 0] ? nextTone(next, step) : next);
  };
  const turn = useRef(cycle);
  useEffect(() => { turn.current = cycle; });
  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => { if (event.code === 'KeyC' && !event.repeat && !event.ctrlKey && !event.metaKey) turn.current(active, event.shiftKey ? -1 : 1); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active]);
  const confirm = (): void => {
    updateSettings({ colors: { ...getSettings().colors, [players[0]]: tones[0] } });
    onConfirm({ players, tones, stage, opponent });
  };
  const card = (side: 0 | 1): Omit<CardProps, 'tag'> => ({
    id: players[side], tone: tones[side], taken: twins ? tones[side === 0 ? 1 : 0] : null, active: active === side, facing: side === 0 ? 1 : -1,
    onTone: (tone) => wear(side, tone), onNext: () => cycle(side),
  });
  /** El aro de quien está elegido brilla como su color; si los dos eligieron al mismo, mitad y mitad. */
  const ring = (id: CharacterId): Record<string, string> => ({ '--aura': auraOf(id, players[0] === id ? tones[0] : !solo && players[1] === id ? tones[1] : 0), ...(twins && players[0] === id && { '--aura-2': auraOf(id, tones[1]) }) });
  return (
    <Screen title={TITLES[mode]} onBack={onBack}>
      <div className={`select${solo ? ' select--solo' : ''}`}>
        <Slot {...card(0)} tag={solo ? 'Campeón' : 'Jugador 1'} />
        <div className="select__center">
          {!solo && (
            <div className="pair" role="group" aria-label="Quién elige">
              {([0, 1] as const).map((i) => <button key={i} type="button" aria-pressed={active === i} onClick={() => setActive(i)}>{i === 0 ? 'Jugador 1' : mode === 'practica' ? 'Maniquí' : 'Jugador 2'}</button>)}
            </div>
          )}
          <div className="roster" role="group" aria-label="Luchadores">
            {ROSTER.map((c, i) => (
              <button key={c.id} type="button" style={{ '--i': i, ...ring(c.id) } as React.CSSProperties} data-sound="propio" aria-label={isUnlocked(c.id, record) ? c.name : `${c.name}, bloqueado: ${LOCKS[c.id]!.goal}`} data-locked={!isUnlocked(c.id, record)} aria-pressed={players[active] === c.id} data-p1={players[0] === c.id} data-p2={!solo && players[1] === c.id} onClick={() => pick(c.id)}><SelectIcon id={c.id} />{!isUnlocked(c.id, record) && <span className="roster__lock" aria-hidden="true"><Icon name="candado" size={30} /></span>}<b className="quien" aria-hidden="true" /></button>
            ))}
          </div>
          <NextGoal lead="Sigue" slim />
          {mode === 'versus' && (
            <div className="pair" role="group" aria-label="Rival">
              <button type="button" aria-pressed={opponent === 'cpu'} onClick={() => setOpponent('cpu')}>Contra CPU</button>
              <button type="button" aria-pressed={opponent === 'humano'} onClick={() => setOpponent('humano')}>2 jugadores</button>
            </div>
          )}
          <SlantButton icon={blocked ? 'candado' : 'jugar'} tone="principal" disabled={blocked} onClick={confirm}>{blocked ? 'Peleador bloqueado' : mode === 'torre' ? 'Elegir torre' : mode === 'infierno' ? 'Bajar' : 'Elegir mapa'}</SlantButton>
        </div>
        {!solo && <Slot {...card(1)} tag={mode === 'practica' ? 'Maniquí' : 'Jugador 2'} />}
      </div>
    </Screen>
  );
}
