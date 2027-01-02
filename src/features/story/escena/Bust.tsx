import { useEffect, useRef, useState } from 'react';
import { poseUrl } from '../../../shared/lib/assets';
import { BLINK, loadFaces, MOUTHS, type Faces } from '../../../shared/lib/caras';
import { audio } from '../../audio/audioEngine';
import { POSE_METRICS, type PoseId } from '../../animation/laminas';
import type { Casting } from '../cronicas/tipos';
import type { Emotion, SignId, Volume } from '../emociones';
import { panelUrl } from '../../../shared/lib/historietas';
import { faceOf } from '../gente';
import { SIGNS_SVG } from '../signos';

/** Lado de las caras dibujadas, en píxeles. */
const SIDE = 440;
/** A partir de qué volumen se abre cada boca. */
const OPENINGS = [0.1, 0.34, 0.66] as const;
const VOWELS = /[aeiouáéíóúü]/i;
const HOLD_MS = 62;

/** Cambia de boca con la voz (o con las letras, si no hay grabación) y parpadea cuando calla. */
function useMouth(faces: Faces | null, emotion: Emotion, letter: string, talking: boolean): React.RefObject<HTMLDivElement | null> {
  const stack = useRef<HTMLDivElement>(null);
  const now = useRef({ letter, talking });
  now.current = { letter, talking };
  useEffect(() => {
    if (!faces) return;
    let frame = 0;
    let [mouth, changed, blinkAt, smooth] = [-1, 0, performance.now() + 900 + Math.random() * 1800, 0];
    const show = (next: number, t: number): void => {
      if (next === mouth || !stack.current) return;
      mouth = next;
      changed = t;
      Array.from(stack.current.children).forEach((img, i) => { (img as HTMLElement).style.opacity = i === next ? '1' : '0'; });
    };
    const step = (t: number): void => {
      frame = requestAnimationFrame(step);
      const { letter: said, talking: writing } = now.current;
      const heard = audio.mouth;
      const target = heard ?? (writing && VOWELS.test(said) ? 0.75 : 0);
      smooth += (target - smooth) * (target > smooth ? 0.7 : 0.35);
      if (smooth < OPENINGS[0]) {
        if (t > blinkAt) { show(BLINK, t); if (t > blinkAt + 130) blinkAt = t + 1600 + Math.random() * 3200; else return; }
        if (t - changed > HOLD_MS) show(0, t);
        return;
      }
      if (t - changed < HOLD_MS) return;
      show(smooth > OPENINGS[2] ? 3 : smooth > OPENINGS[1] ? 2 : 1, t);
    };
    show(0, performance.now());
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [faces, emotion]);
  return stack;
}

interface BustProps { readonly cast: Casting; readonly emotion: Emotion; readonly tone: Volume; readonly sign: SignId | null; readonly letter: string; readonly talking: boolean }

/** Retrato de quien habla: dieciséis caras dibujadas, la boca al compás de la voz y su signo de historieta. */
export function Bust({ cast, emotion, tone, sign, letter, talking }: BustProps) {
  const [faces, setFaces] = useState<Faces | null>(null);
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    let alive = true;
    void loadFaces(cast.id).then((found) => { if (alive) { setFaces(found); setMissing(!found); } });
    return () => { alive = false; };
  }, [cast.id]);
  const stack = useMouth(faces, emotion, letter, talking);
  const filter = cast.ink ? 'grayscale(1) brightness(.5) contrast(1.35) sepia(1) hue-rotate(218deg) saturate(2.6)' : cast.gray ? `${cast.hue ? `hue-rotate(${cast.hue}deg) ` : ''}saturate(.24) brightness(1.14)` : cast.hue ? `hue-rotate(${cast.hue}deg)` : undefined;
  const head = faces?.marks(emotion).head ?? [SIDE / 2, SIDE / 2];
  return (
    <figure className="bust" data-side={cast.x > 0 ? 'der' : 'izq'} data-tone={tone} data-cara={emotion} aria-hidden="true">
      <div className="bust__frame">
        <div className="bust__art" key={emotion} ref={stack} style={{ filter }}>
          {faces && Array.from({ length: MOUTHS }, (_, i) => <img key={i} src={faces.url(emotion, i)} alt="" draggable={false} style={{ opacity: i === 0 ? 1 : 0 }} />)}
        </div>
        {missing && <Still cast={cast} tone={tone} filter={filter} />}
      </div>
      {sign && <i key={`${sign}-${emotion}`} className="bust__sign" style={{ left: `${(head[0] / SIDE) * 100 + 30}%`, top: `${(head[1] / SIDE) * 100 - 44}%` }} dangerouslySetInnerHTML={{ __html: SIGNS_SVG[sign] }} />}
    </figure>
  );
}

/** Retrato de un personaje secundario: cinco caras, con la boca abierta y cerrada. */
export function PersonBust({ person, emotion, tone, side, sign }: { readonly person: string; readonly emotion: Emotion; readonly tone: Volume; readonly side: 'izq' | 'der'; readonly sign: SignId | null }) {
  const [urls, setUrls] = useState<readonly (string | null)[]>([]);
  const open = useRef<HTMLImageElement>(null);
  const face = faceOf(emotion);
  useEffect(() => {
    let alive = true;
    void Promise.all([0, 1].map((mouth) => panelUrl(`gente/${person}-${face}-${mouth}`))).then((found) => { if (alive) setUrls(found); });
    return () => { alive = false; };
  }, [person, face]);
  useEffect(() => {
    let frame = 0;
    let [level, since, wide] = [0, 0, false];
    const step = (t: number): void => {
      frame = requestAnimationFrame(step);
      level += ((audio.mouth ?? 0) - level) * 0.5;
      const next = level > (wide ? 0.16 : 0.3);
      if (next === wide || t - since < HOLD_MS || !open.current) return;
      wide = next;
      since = t;
      open.current.style.opacity = wide ? '1' : '0';
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [urls]);
  return (
    <figure className="bust" data-side={side} data-tone={tone} data-cara={emotion} aria-hidden="true">
      <div className="bust__frame"><div className="bust__art bust__art--gente" key={face}>{urls[0] && <img src={urls[0]} alt="" draggable={false} />}{urls[1] && <img ref={open} src={urls[1]} alt="" draggable={false} style={{ opacity: 0 }} />}</div></div>
      {sign && <i key={`${sign}-${emotion}`} className="bust__sign" style={{ left: '78%', top: '-2%' }} dangerouslySetInnerHTML={{ __html: SIGNS_SVG[sign] }} />}
    </figure>
  );
}

const SPAN = 560;
const POSE: Readonly<Record<Volume, PoseId>> = { normal: 'guardia', grita: 'especial', triste: 'herido', rie: 'victoria' };
/** Si faltan las caras, queda el recorte de su lámina. */
function Still({ cast, tone, filter }: { readonly cast: Casting; readonly tone: Volume; readonly filter: string | undefined }) {
  const { w, head } = POSE_METRICS[cast.id][POSE[tone]];
  return <img src={poseUrl(cast.id, POSE[tone])} alt="" draggable={false} style={{ width: `${(w / SPAN) * 100}%`, left: `${50 - (head[0] / SPAN) * 100}%`, top: `${52 - (head[1] / SPAN) * 100}%`, filter }} />;
}
