import { useEffect, useState } from 'react';
import { poseUrl } from '../../shared/lib/assets';
import { SlantButton } from '../../shared/ui/controls';
import { ArtName } from '../../shared/ui/ArtName';
import { Icon } from '../../shared/ui/Icon';
import { InkWords } from '../../shared/ui/InkWords';
import { announcer } from '../audio/announcer';
import { audio } from '../audio/audioEngine';
import { getCharacter } from '../characters';
import type { CharacterId } from '../characters/types';
import { featOf, usePerforming, useRecord, welcome } from './desbloqueo';
import { NextGoal } from './NextGoal';
import './progreso.css';

/** Los tres tiempos de la presentación: se rompe el candado, alguien se levanta en la sombra y se enciende la luz. */
type Beat = 'candado' | 'sombra' | 'luz';
/** Con su técnica, salvo quien la hace volando acostada: en la sombra hay que reconocerla de pie. */
const ENTRANCE: Readonly<Partial<Record<CharacterId, 'guardia'>>> = { ajolote: 'guardia' };
const SHADOW_AT = 1150;
const LIGHT_AT = 2500;
const calm = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Presenta de uno en uno a cada peleador recién abierto, cuando no hay una pelea ni una escena en pantalla. */
export function NewFighter() {
  const { fresh } = useRecord();
  const performing = usePerforming();
  const id = fresh[0];
  return id && !performing ? <Arrival key={id} id={id} /> : null;
}

function Arrival({ id }: { id: CharacterId }) {
  const [beat, setBeat] = useState<Beat>(() => (calm() ? 'luz' : 'candado'));
  useEffect(() => {
    if (beat !== 'candado') return;
    audio.unlockSecret();
    const crack = window.setTimeout(() => audio.blows.play('guard-break', { gain: 0.9 }), 720);
    const next = window.setTimeout(() => setBeat('sombra'), SHADOW_AT);
    return () => { window.clearTimeout(crack); window.clearTimeout(next); };
  }, [beat]);
  useEffect(() => {
    if (beat !== 'sombra') return;
    announcer.say('nuevo-peleador');
    const next = window.setTimeout(() => setBeat('luz'), LIGHT_AT - SHADOW_AT);
    return () => window.clearTimeout(next);
  }, [beat]);
  useEffect(() => {
    if (beat !== 'luz') return;
    audio.slam();
    announcer.say(`nombre-${id}`, { wait: 260 });
  }, [beat, id]);
  useEffect(() => () => announcer.hush(), []);
  const { name, style, motto, palette } = getCharacter(id);
  return (
    <div className="arrival" data-beat={beat} role="dialog" aria-modal="true" aria-label={`Nuevo peleador: ${name}`} style={{ '--aura': palette.aura, '--tinta': palette.primary } as React.CSSProperties} onPointerDown={() => { if (beat !== 'luz') setBeat('luz'); }}>
      <div className="arrival__rays" aria-hidden="true" />
      <ArtName id={id} className="arrival__arte" />
      <img className="arrival__fighter" src={poseUrl(id, ENTRANCE[id] ?? 'especial')} alt="" />
      {beat === 'candado' && (
        <div className="arrival__feat">
          <span className="arrival__lock"><Icon name="candado" size={150} /><Icon name="candado" size={150} /></span>
          <p>¡Lo lograste!</p>
          <h2><InkWords text={featOf(id)} pace={16} wait={120} /></h2>
        </div>
      )}
      {beat === 'luz' && (
        <section className="arrival__card">
          <p className="pincelada">Nuevo peleador</p>
          <h2><InkWords text={name} entrance="cae" pace={46} /></h2>
          <p>{style}</p>
          <q>{motto}</q>
          <SlantButton tone="principal" icon="jugar" autoFocus onClick={() => welcome(id)}>¡A pelear!</SlantButton>
          <NextGoal lead="Sigue" />
        </section>
      )}
      {beat === 'luz' && <i className="arrival__flash" aria-hidden="true" />}
    </div>
  );
}
