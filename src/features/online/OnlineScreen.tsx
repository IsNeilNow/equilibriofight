import { useEffect, useRef, useState } from 'react';
import { RELEASE } from '../../shared/lib/partes';
import { getSettings, updateSettings, useSettings } from '../../shared/lib/settings';
import { Icon } from '../../shared/ui/Icon';
import { SelectIcon } from '../../shared/ui/Portrait';
import { Screen, SlantButton } from '../../shared/ui/controls';
import { announcer } from '../audio/announcer';
import { audio } from '../audio/audioEngine';
import { ROSTER } from '../characters';
import { apart, auraOf, nextTone, type Tone } from '../characters/tintes';
import type { CharacterId } from '../characters/types';
import { FighterCard, Slot } from '../menu/CharacterSelect';
import { StageSelect } from '../menu/StageSelect';
import { isUnlocked, LOCKS, useRecord } from '../progreso/desbloqueo';
import { HOME_STAGE } from '../rendering/stages';
import { CodeField, CodeTiles } from './TableroCodigo';
import { isCode } from './codigo';
import { sala, useSala, type Room } from './sala';
import './linea.css';

/** La puerta: abrir una sala o entrar a la de alguien. */
function FrontDoor({ room, onBack }: { room: Room; onBack: () => void }) {
  const { player } = useSettings();
  const [code, setCode] = useState('');
  const enter = (): void => { if (isCode(code)) sala.join(code); else audio.error(); };
  return (
    <Screen title="Jugar en línea" onBack={onBack}>
      <div className="linea">
        {room.trouble && <p className="linea__aviso" role="alert">{room.trouble}</p>}
        <label className="linea__nombre"><span>Tu nombre</span><input value={player} maxLength={14} placeholder="Jugador" spellCheck={false} autoComplete="off" onChange={(e) => sala.rename(e.target.value)} /></label>
        <div className="linea__puertas">
          <section className="puerta">
            <h2>Abre una sala</h2>
            <p>Te toca un código corto. Mándaselo a quien quieras retar.</p>
            <SlantButton tone="principal" icon="enlace" autoFocus onClick={() => sala.create()}>Crear sala</SlantButton>
          </section>
          <form className="puerta" onSubmit={(e) => { e.preventDefault(); enter(); }}>
            <h2>Entra a una sala</h2>
            <p>Escribe o pega el código que te mandaron.</p>
            <CodeField code={code} onChange={setCode} />
            <SlantButton icon="jugar" disabled={!isCode(code)} onClick={enter}>Entrar</SlantButton>
          </form>
        </div>
        <p className="linea__nota">Los dos necesitan internet y esta misma versión del juego, la {RELEASE}. Cada quien pelea en su pantalla con los controles del jugador 1.</p>
      </div>
    </Screen>
  );
}

/** Copia sin pedir permisos raros: si el navegador no deja, el código sigue ahí, grande, para dictarlo. */
function CopyCode({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => { if (!copied) return; const timer = window.setTimeout(() => setCopied(false), 1800); return () => window.clearTimeout(timer); }, [copied]);
  const copy = (): void => {
    const old = (): void => { const box = document.createElement('textarea'); box.value = code; document.body.append(box); box.select(); if (document.execCommand('copy')) setCopied(true); box.remove(); };
    if (navigator.clipboard) navigator.clipboard.writeText(code).then(() => setCopied(true), old); else old();
  };
  return <SlantButton tone="principal" icon="copiar" autoFocus onClick={copy}>{copied ? '¡Copiado!' : 'Copiar código'}</SlantButton>;
}

/** La sala con uno solo: el que la abrió esperando, o el que tecleó el código buscándola. */
function Lobby({ room }: { room: Room }) {
  const host = room.phase === 'esperando';
  return (
    <Screen title={host ? 'Tu sala' : 'Entrando a la sala'} onBack={() => sala.leave()}>
      <div className="linea linea--espera">
        <p className="linea__lema">{host ? 'Pásale este código a tu rival' : 'Buscando a quien abrió esta sala'}</p>
        <p className="linea__codigo" aria-label={`Código: ${[...room.code].join(' ')}`}><CodeTiles code={room.code} /></p>
        {host && <CopyCode code={room.code} />}
        <p className="linea__espera" role="status"><i />{host ? 'Esperando a que entre…' : 'Tocando la puerta…'}</p>
        {room.offline && <p className="linea__aviso" role="alert">Todavía no encuentro por dónde salir a internet. Revisa tu conexión; yo sigo intentando.</p>}
        {host && <p className="linea__nota">Tu rival abre el juego, entra a «Jugar en línea» y escribe el código. Dáselo solo a quien conozcas: las dos computadoras se conectan directo.</p>}
      </div>
    </Screen>
  );
}

/** Los dos adentro: cada quien mueve lo suyo y ve en vivo lo que elige el otro. */
function OnlineSelect({ room }: { room: Room }) {
  const record = useRecord();
  const { side, names, picks, ping } = room;
  const rival = side === 0 ? 1 : 0;
  const mine = picks[side];
  const theirs = picks[rival];
  const players = [picks[0].id, picks[1].id] as const;
  const tones = apart(players, [picks[0].tone, picks[1].tone]);
  const twins = players[0] === players[1];
  const blocked = !isUnlocked(mine.id, record);
  const locked = mine.ready;

  const pick = (id: CharacterId): void => {
    if (locked) { audio.error(); return; }
    if (isUnlocked(id, record)) { audio.chooseFighter(id); announcer.hush(); announcer.say(`nombre-${id}`, { wait: 90 }); } else audio.error();
    sala.pick(id, id === mine.id ? mine.tone : getSettings().colors[id] ?? 0);
  };
  const wear = (tone: Tone): void => {
    if (locked || (twins && tone === tones[rival])) { audio.error(); return; }
    audio.tick();
    sala.pick(mine.id, tone);
  };
  const cycle = (step: 1 | -1 = 1): void => { const next = nextTone(tones[side], step); wear(twins && next === tones[rival] ? nextTone(next, step) : next); };
  const turn = useRef(cycle);
  useEffect(() => { turn.current = cycle; });
  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => { if (event.code === 'KeyC' && !event.repeat && !event.ctrlKey && !event.metaKey) turn.current(event.shiftKey ? -1 : 1); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  /** El otro cambió de luchador o ya está listo: se oye, aunque uno esté mirando lo suyo. */
  const news = `${theirs.id}/${theirs.ready}`;
  const heard = useRef(news);
  useEffect(() => { if (heard.current === news) return; heard.current = news; audio.tick(); }, [news]);

  const ready = (): void => {
    if (locked) { sala.pick(mine.id, mine.tone); return; }
    updateSettings({ colors: { ...getSettings().colors, [mine.id]: tones[side] } });
    sala.pick(mine.id, tones[side], true);
  };
  const ring = (id: CharacterId): Record<string, string> => ({ '--aura': auraOf(id, players[0] === id ? tones[0] : players[1] === id ? tones[1] : 0), ...(twins && players[0] === id && { '--aura-2': auraOf(id, tones[1]) }) });
  const card = (at: 0 | 1) => {
    const own = at === side;
    const shared = { id: players[at], tone: tones[at], taken: twins ? tones[at === 0 ? 1 : 0] : null, facing: at === 0 ? 1 as const : -1 as const, active: own, ready: picks[at].ready, tag: own ? `${names[at]} (tú)` : names[at], onTone: own ? wear : () => undefined, onNext: own ? () => cycle() : () => undefined };
    // El del otro se ve completo aunque aquí siga bajo llave: él ya lo abrió en su casa.
    return own ? <Slot {...shared} /> : <FighterCard {...shared} />;
  };
  const both = mine.ready && theirs.ready;
  return (
    <Screen title="Elige a tu peleador" onBack={() => sala.leave()} aside={<span className="linea__sala"><Icon name="enlace" /> {room.code}{ping !== null && <small data-lento={ping > 140}>{ping} ms</small>}</span>}>
      <div className="select select--linea" data-lado={side === 0 ? 'izq' : 'der'}>
        {card(0)}
        <div className="select__center">
          <div className="roster" role="group" aria-label="Luchadores">
            {ROSTER.map((c, i) => (
              <button key={c.id} type="button" style={{ '--i': i, ...ring(c.id) } as React.CSSProperties} data-sound="propio" aria-label={isUnlocked(c.id, record) ? c.name : `${c.name}, bloqueado: ${LOCKS[c.id]!.goal}`} data-locked={!isUnlocked(c.id, record) && players[rival] !== c.id} aria-pressed={mine.id === c.id} data-p1={players[0] === c.id} data-p2={players[1] === c.id} onClick={() => pick(c.id)}><SelectIcon id={c.id} />{!isUnlocked(c.id, record) && players[rival] !== c.id && <span className="roster__lock" aria-hidden="true"><Icon name="candado" size={30} /></span>}<b className="quien" aria-hidden="true" /></button>
            ))}
          </div>
          <p className="linea__estado" role="status">{both ? `${names[0]} está eligiendo el mapa…` : theirs.ready ? `${names[rival]} ya está listo` : mine.ready ? `Falta ${names[rival]}…` : `${names[rival]} está eligiendo`}</p>
          <SlantButton icon={blocked ? 'candado' : locked ? 'volver' : 'jugar'} tone={locked ? 'normal' : 'principal'} disabled={blocked} onClick={ready}>{blocked ? 'Peleador bloqueado' : locked ? 'Cambiar' : '¡Listo!'}</SlantButton>
        </div>
        {card(1)}
      </div>
    </Screen>
  );
}

export function OnlineScreen({ onExit }: { onExit: () => void }) {
  const room = useSala();
  const { phase, side, picks } = room;
  if (phase === 'puerta') return <FrontDoor room={room} onBack={() => { sala.forget(); onExit(); }} />;
  if (phase === 'esperando' || phase === 'buscando') return <Lobby room={room} />;
  // Con los dos listos, quien abrió la sala escoge dónde.
  if (side === 0 && picks[0].ready && picks[1].ready) {
    const players = [picks[0].id, picks[1].id] as const;
    return <StageSelect players={players} tones={apart(players, [picks[0].tone, picks[1].tone])} initial={HOME_STAGE[picks[1].id]} onBack={() => sala.pick(picks[0].id, picks[0].tone)} onConfirm={(stage) => sala.start(stage)} />;
  }
  return <OnlineSelect room={room} />;
}

/** La sala se acabó con el otro adentro: se avisa encima de lo que haya. */
export function RoomLost({ onLeave }: { onLeave: () => void }) {
  const { broken, trouble } = useSala();
  if (!broken || !trouble) return null;
  return (
    <div className="sala-rota" role="alertdialog" aria-modal="true" aria-label="Se acabó la sala">
      <div>
        <h2>Se acabó la sala</h2>
        <p>{trouble}</p>
        <SlantButton tone="principal" icon="volver" autoFocus onClick={() => { sala.forget(); onLeave(); }}>Volver a «Jugar en línea»</SlantButton>
      </div>
    </div>
  );
}
