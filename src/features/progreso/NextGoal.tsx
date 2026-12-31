import { poseUrl } from '../../shared/lib/assets';
import { POSE_METRICS } from '../animation/laminas';
import { getCharacter } from '../characters';
import type { CharacterId } from '../characters/types';
import { goalsOf, useRecord } from './desbloqueo';
import './progreso.css';

/** Cabeza y hombros a contraluz: se le adivina, no se le ve. */
const SHADE = { width: 78, height: 82, zoom: 0.2 };
function Shade({ id }: { id: CharacterId }) {
  const { w, head: [x, y] } = POSE_METRICS[id].guardia;
  const { width, height, zoom } = SHADE;
  // Se mide en partes del recuadro: así sirve para el grande y para el chico.
  const part = (value: number, whole: number): string => `${(value / whole) * 100}%`;
  return <span className="nextgoal__shade" aria-hidden="true"><img src={poseUrl(id, 'guardia')} alt="" style={{ width: part(w * zoom, width), left: part(width / 2 - x * zoom, width), top: part(height * 0.5 - y * zoom, height) }} /></span>;
}

/** La siguiente meta: quién espera en la sombra, qué hay que hacer y cuánto falta. No se ve cuando ya están todos. */
export function NextGoal({ lead = 'Siguiente peleador', slim = false }: { lead?: string; /** En un solo renglón, para donde hay poco sitio. */ slim?: boolean }) {
  const goal = goalsOf(useRecord())[0];
  if (!goal) return null;
  const { id, text, brief, have, need, ready } = goal;
  const { name } = getCharacter(id);
  return (
    <div className={`nextgoal${slim ? ' nextgoal--slim' : ''}`} data-ready={ready} role="group" aria-label={`${lead}: ${name}. ${text}. ${have} de ${need}`}>
      <Shade id={id} />
      <span className="nextgoal__text">
        <small>{lead}</small>
        <b>{name}</b>
        <span>{ready ? (slim ? '¡Logrado! Pelea otra vez' : '¡Logrado! Sale tras tu próxima pelea.') : slim ? brief : text}</span>
        <em>{have}/{need}</em>
        <span className="lockbar" role="progressbar" aria-valuemin={0} aria-valuemax={need} aria-valuenow={have}><i style={{ width: `${(have / need) * 100}%` }} /></span>
      </span>
    </div>
  );
}
