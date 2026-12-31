import { ArtName } from '../../shared/ui/ArtName';
import { InkWords } from '../../shared/ui/InkWords';
import { Fragment, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react';
import { auraOf, toneName } from '../characters/tintes';
import './marcador.css';
import { Portrait } from '../../shared/ui/Portrait';
import { BodyMap } from './BodyMap';
import type { FighterHud, FightSession, HudState, MoveReport } from './FightSession';

const percent = (value: number): string => `${Math.max(0, Math.min(1, value)) * 100}%`;

/** Un lado del marcador: retrato dentro de un ensō, vida como asta del emblema, guardia y nombre. */
function LifeBar({ fighter, side, rounds, twins }: { fighter: FighterHud; side: 'izq' | 'der'; rounds: number; /** Los dos son el mismo: su color también los nombra. */ twins: boolean }) {
  const low = fighter.hp < 0.25;
  return (
    <section className={`duelo duelo--${side}`} style={{ '--aura': auraOf(fighter.id, fighter.tone) } as CSSProperties} data-tier={fighter.tier} data-max={fighter.max > 0} data-ink={fighter.ink}>
      <div className="duelo__cara">
        <i className="duelo__tinta" />
        <span className="duelo__foto"><Portrait id={fighter.id} tone={fighter.tone} tier={fighter.tier} flipped={side === 'der'} /></span>
        <i className="duelo__aro" />
        <div className="duelo__cuerpo" data-sano={!/[hrp]/.test(fighter.body)}><BodyMap body={fighter.body} /></div>
      </div>
      <div className="duelo__trazos">
        <div className="asta" data-danger={low} role="meter" aria-label={`Vida de ${fighter.name}`} aria-valuenow={Math.round(fighter.hp * 100)} aria-valuemin={0} aria-valuemax={100}>
          <div className="asta__pintura">
            <i className="asta__lag" style={{ width: percent(fighter.hp) }} />
            <i className="asta__roja" style={{ width: percent(fighter.recoverable) }} />
            <i className={`asta__viva${low ? ' asta__viva--baja' : ''}`} style={{ width: percent(fighter.hp) }} />
          </div>
        </div>
        <div className="duelo__pie">
          {fighter.player && <em className="duelo__quien">{fighter.player}</em>}
          <strong>{fighter.name}{twins && !fighter.ink && <small>{toneName(fighter.id, fighter.tone)}</small>}</strong>
          <span className="lunas" aria-label={`${fighter.wins} combates ganados`}>{Array.from({ length: rounds }, (_, i) => <i key={i} data-on={i < fighter.wins} />)}</span>
          <div className="asta-fina" aria-hidden="true"><i data-low={fighter.guard < 0.35} style={{ width: percent(fighter.guard) }} /></div>
        </div>
        {fighter.note && <p className="aviso" key={fighter.note} role="status">{fighter.note}</p>}
      </div>
    </section>
  );
}

/** Energía: tres tajos de pincel del color del luchador. */
function MeterBar({ fighter, side }: { fighter: FighterHud; side: 'izq' | 'der' }) {
  const level = Math.floor(fighter.meter / 100);
  return (
    <div className={`energia energia--${side}`} style={{ '--aura': auraOf(fighter.id, fighter.tone) } as CSSProperties} data-full={level === 3} data-max={fighter.max > 0} role="meter" aria-label={`Energía de ${fighter.name}`} aria-valuenow={level} aria-valuemin={0} aria-valuemax={3}>
      <b key={level}>{level}</b>
      {fighter.max > 0 && <em className="energia__max"><strong>MAX</strong><i style={{ width: percent(fighter.max) }} /></em>}
      {fighter.awake && <span className="energia__secreto" aria-hidden="true">¿…?</span>}
      <div>{[0, 1, 2].map((i) => <span key={i} data-lleno={fighter.meter >= (i + 1) * 100}><i style={{ width: percent((fighter.meter - i * 100) / 100) }} /></span>)}</div>
    </div>
  );
}

function ComboCounter({ fighter, side }: { fighter: FighterHud; side: 'izq' | 'der' }) {
  if (!fighter.combo) return null;
  return (
    <div className={`combo combo--${side}`} key={fighter.combo.hits}>
      <strong>{fighter.combo.hits}</strong><span>golpes</span><em>{fighter.combo.damage} de daño</em>
    </div>
  );
}

function Report({ report, inputs }: { report: MoveReport | null; inputs: readonly string[] }) {
  return (
    <aside className="report">
      <h3>{report?.name ?? 'Conecta un golpe'}</h3>
      {report && (
        <dl>
          <div><dt>Inicio</dt><dd>{report.startup}</dd></div><div><dt>Activo</dt><dd>{report.active}</dd></div><div><dt>Recup.</dt><dd>{report.recovery}</dd></div>
          <div><dt>En bloqueo</dt><dd data-sign={Math.sign(report.onBlock)}>{report.onBlock > 0 ? '+' : ''}{report.onBlock}</dd></div>
          <div><dt>Al golpear</dt><dd data-sign={Math.sign(report.onHit)}>{report.onHit > 0 ? '+' : ''}{report.onHit}</dd></div>
          <div><dt>Daño</dt><dd>{report.damage}</dd></div>
        </dl>
      )}
      <ol aria-label="Entradas recientes">{inputs.map((text, i) => <li key={`${i}-${text}`}>{text}</li>)}</ol>
    </aside>
  );
}

/** Las últimas palabras: el vencido, desde el piso, y no se rinde. */
function LastWordsCard({ words }: { words: NonNullable<HudState['words']> }) {
  return (
    <blockquote className={`palabras palabras--${words.side === 0 ? 'izq' : 'der'}`} data-caido={words.fallen} role="status">
      <cite>{words.name}</cite>
      <p>{words.text}</p>
    </blockquote>
  );
}

function BannerText({ banner }: { banner: NonNullable<HudState['banner']> }) {
  return (
    <Fragment key={banner.id}>
      {banner.artist && <div className={`hud__arte hud__arte--${banner.artist.side === 0 ? 'izq' : 'der'}`}><ArtName id={banner.artist.id} /></div>}
      <div className={`banner banner--${banner.tone}`} role="status" aria-label={banner.text}>
        <span style={{ fontSize: `min(${Math.min(11, 126 / banner.text.length)}vw, 19vh)` }} data-han={banner.han ?? ''}><InkWords text={banner.text} entrance={banner.tone === 'sangre' ? 'cae' : 'golpe'} pace={Math.min(38, 420 / banner.text.length)} /></span>
        {banner.detail && <small>{banner.detail}</small>}
      </div>
    </Fragment>
  );
}

export function Hud({ session, training, filming }: { session: FightSession; /** Los controles de la práctica; `null` fuera de ella. */ training: ReactNode; /** Manda la sentencia: fuera barras y botones hasta que acabe. */ filming: boolean }) {
  const hud = useSyncExternalStore(session.subscribe, session.getHud);
  const [left, right] = hud.fighters;
  return (
    <div className={`hud${hud.cinematic || filming ? ' hud--cinematic' : ''}${hud.words ? ' hud--palabras' : ''}`}>
      <div className="hud__blood" style={{ opacity: Math.max(hud.bloodRush, hud.fighters[hud.side].tier === 'critico' && !hud.cinematic ? 0.32 : 0) }} />
      <div className="hud__bars-cine" aria-hidden="true" />
      <div className="hud__top">
        <LifeBar fighter={left} side="izq" rounds={hud.rounds} twins={left.id === right.id} />
        <div className="reloj" role="timer" data-tarde={hud.seconds !== null && hud.seconds <= 10}><i /><span>{hud.seconds ?? '∞'}</span>{hud.label && <small>{hud.label}</small>}</div>
        <LifeBar fighter={right} side="der" rounds={hud.rounds} twins={left.id === right.id} />
      </div>
      <ComboCounter fighter={left} side="izq" />
      <ComboCounter fighter={right} side="der" />
      {hud.banner && !hud.words && <BannerText banner={hud.banner} />}
      {hud.words && <LastWordsCard key={hud.words.text} words={hud.words} />}
      {hud.net && (hud.net.waiting ? <p className="red-aviso" role="status"><i />Esperando a {hud.net.rival}…</p> : hud.net.ping !== null && <p className="red-pulso" data-lento={hud.net.ping > 140} title="Lo que tarda un botón en ir y volver">{hud.net.ping} ms</p>)}
      {hud.finish && <p className="hint">Haz tu comando de sentencia, o dale un golpe y termina la pelea</p>}
      {/* En las escenas no hay botones encima: ni estorban ni se tocan sin querer. */}
      {training && !hud.cinematic && !filming && <><Report report={hud.report} inputs={hud.inputs} />{training}</>}
      <div className="hud__bottom"><MeterBar fighter={left} side="izq" /><MeterBar fighter={right} side="der" /></div>
    </div>
  );
}

/** Todo lo que el marcador puede llegar a enseñar, a la vez. */
const EVERYTHING = { player: null, hp: 0.6, recoverable: 0.7, guard: 0.3, meter: 250, wins: 1, max: 0.5, awake: true, tier: 'alto', body: 'hrpshrpshrpshrps', combo: { hits: 8, damage: 120 }, note: 'Torso ya herido: duele más' } as const;
/**
 * El marcador completo, para el ensayo general (`flow/Ensayo.tsx`): así el primer combo, el primer aviso y el primer súper no
 * detienen la pelea mientras la tarjeta aprende a pintarlos.
 */
export function HudRehearsal({ players }: { players: readonly [FighterHud['id'], FighterHud['id']] }) {
  const [left, right] = players.map((id, i): FighterHud => ({ ...EVERYTHING, id, tone: 0, name: 'Ensayo', ink: false, hp: i ? 0.2 : 0.6 })) as [FighterHud, FighterHud];
  // Una barra llena, una a medias y una casi vacía se pintan de tres maneras distintas.
  const whole = { hp: 1, recoverable: 1, guard: 1, meter: 40, max: 0, awake: false, tier: 'ileso', body: 's'.repeat(16) } as const;
  return (
    <>
      {(['', 'fight--noir'] as const).map((look) => (
        <div key={look} className={look}>
          <div className="hud">
            <div className="hud__blood" style={{ opacity: 0.32 }} />
            <div className="hud__top"><LifeBar fighter={{ ...left, ...whole }} side="izq" rounds={2} twins={false} /><div className="reloj"><i /><span>60</span></div><LifeBar fighter={{ ...right, ...whole, hp: 0.93 }} side="der" rounds={2} twins={false} /></div>
            <div className="hud__top"><LifeBar fighter={left} side="izq" rounds={2} twins={false} /><div className="reloj" data-tarde><i /><span>99</span></div><LifeBar fighter={right} side="der" rounds={2} twins={false} /></div>
            <ComboCounter fighter={left} side="izq" /><ComboCounter fighter={right} side="der" />
            <BannerText banner={{ id: 0, text: '¡Pelea!', tone: 'neutro' }} /><BannerText banner={{ id: 1, text: 'K.O.', tone: 'sangre', detail: 'Ensayo' }} />
            <div className="hud__bottom"><MeterBar fighter={left} side="izq" /><MeterBar fighter={{ ...right, meter: 300, max: 0 }} side="der" /></div>
            <div className="hud__bottom"><MeterBar fighter={{ ...left, ...whole }} side="izq" /><MeterBar fighter={{ ...right, ...whole, meter: 100 }} side="der" /></div>
          </div>
        </div>
      ))}
    </>
  );
}
