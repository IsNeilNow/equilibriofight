import { useEffect, useRef, useState } from 'react';
import { useSettings } from '../../shared/lib/settings';
import { audio } from '../audio/audioEngine';
import { usePerforming, useRecord } from '../progreso/desbloqueo';
import { useSlots } from '../story/partidas';
import { greeted, greetAll, useAlbum } from './album';
import { featById, review } from './logros';
import './logros.css';

const SHOW_MS = 4600;
const LEAVE_MS = 380;
/** Con más de estos de golpe (una partida vieja que se pone al día, por ejemplo) se avisa una sola vez. */
const CROWD = 3;

/** Revisa si se cumplió algo cada vez que cambia lo guardado, y lo anuncia de uno en uno cuando no estorba. */
export function FeatNotice() {
  const album = useAlbum();
  const record = useRecord();
  const settings = useSettings();
  const slots = useSlots();
  const performing = usePerforming();
  useEffect(review, [album, record, settings, slots]);
  const id = album.fresh[0];
  const feat = id === undefined ? undefined : featById(id);
  // Un logro que ya no existe no debe atorar la fila.
  useEffect(() => { if (id !== undefined && !feat) greeted(id); }, [id, feat]);
  const [crowd, setCrowd] = useState(0);
  useEffect(() => { if (!performing && album.fresh.length > CROWD) setCrowd((now) => Math.max(now, album.fresh.length)); }, [performing, album.fresh.length]);
  if (performing || !feat) return null;
  if (crowd > 0) return <Notice key="varios" name={`${crowd} logros de un jalón`} how="Están en la Sala de logros" hidden={false} onDone={() => { greetAll(); setCrowd(0); }} />;
  return <Notice key={feat.id} name={feat.name} how={feat.how} hidden={feat.group === 'oculto'} onDone={() => greeted(feat.id)} />;
}

function Notice({ name, how, hidden, onDone }: { name: string; how: string; hidden: boolean; onDone: () => void }) {
  const [leaving, setLeaving] = useState(false);
  const finish = useRef(onDone);
  useEffect(() => { finish.current = onDone; });
  useEffect(() => {
    audio.blows.play('perfect-block', { rate: 1.1 });
    const leave = window.setTimeout(() => setLeaving(true), SHOW_MS);
    const done = window.setTimeout(() => finish.current(), SHOW_MS + LEAVE_MS);
    return () => { window.clearTimeout(leave); window.clearTimeout(done); };
  }, []);
  return (
    <aside className="aviso" data-leaving={leaving} data-oculto={hidden} role="status">
      <i className="medalla" aria-hidden="true" />
      <div><small>{hidden ? 'Logro oculto' : 'Logro conseguido'}</small><strong>{name}</strong><span>{how}</span></div>
    </aside>
  );
}
