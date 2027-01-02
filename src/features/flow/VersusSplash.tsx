import { useEffect, useRef, useState } from 'react';
import { backdropLayers } from '../../shared/lib/assets';
import { Dyed } from '../../shared/ui/Dyed';
import { HEROIC, POSE_METRICS, SHEET_PIXELS_PER_UNIT } from '../animation/laminas';
import { ArtName } from '../../shared/ui/ArtName';
import { audio } from '../audio/audioEngine';
import { getCharacter } from '../characters';
import { auraOf, swatchOf, toneName, type Tone } from '../characters/tintes';
import type { CharacterId } from '../characters/types';
import type { Look } from '../rendering/FightRenderer';
import { getStage, type StageId } from '../rendering/stages';
import { meet, sideOf, type Exchange } from './encuentros';

const MIN_MS = 2600;
const LEAVE_MS = 420;
const hue = (hex: string): number => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number]; return Math.atan2(Math.sqrt(3) * (g - b), 2 * r - g - b) * 180 / Math.PI; };
/** Dos rojos juntos no se distinguen: si los colores se parecen, el rival toma el de su aura. */
function rivalColor(mine: { primary: string }, rival: { primary: string; aura: string }): string {
  const gap = Math.abs(((hue(mine.primary) - hue(rival.primary) + 540) % 360) - 180);
  return gap < 34 ? `color-mix(in srgb, ${rival.aura} 72%, #17131f)` : rival.primary;
}

/** Color del lado: el del luchador, o el de la ropa de su variación. */
const sideColors = (id: CharacterId, tone: Tone): { primary: string; aura: string } => ({ primary: tone === 0 ? getCharacter(id).palette.primary : swatchOf(id, tone)[1], aura: auraOf(id, tone) });

const TIPS = [
  'Bloqueo + Agarre enciende el modo MAX: pegas más fuerte y encadenas especiales.',
  'Con poca vida y el modo MAX encendido despierta un golpe que no está en la lista.',
  'Bloquear justo antes del impacto no gasta postura y te da energía.',
  'Después de un bloqueo perfecto, puño fuerte: contraatacas antes de que se recupere.',
  'Pégale cuando arranca su ataque: el contragolpe hace 20 % más de daño.',
  'Dos toques atrás te sacan de peligro. Dos toques adelante te meten en él.',
  'Agáchate: el puño ligero y casi todas las patadas fuertes te pasan por encima.',
  'Contra quien se agacha: golpe de arriba con adelante y puño fuerte, o una barrida.',
  'El agarre rompe a quien solo se cubre.',
  'Guarda dos barras: si te están golpeando, bloqueo y adelante te sacan del combo.',
];

/** Lo que tarda en leerse una frase cuando no hay voz. */
const readingMs = (text: string): number => 1100 + text.length * 42;
const BEFORE_TALK_MS = 900;
/** El respiro entre una frase y otra: nadie le pisa la última palabra al otro. */
const BETWEEN_MS = 620;

/** Va diciendo el intercambio, frase por frase. Devuelve la que suena y si ya acabaron. */
function useBanter(talk: Exchange, live: boolean): { readonly now: number; readonly over: boolean } {
  const [now, setNow] = useState(-1);
  const [over, setOver] = useState(talk.length === 0);
  useEffect(() => {
    if (talk.length === 0) return;
    audio.warmStory('dichos');
    let alive = true;
    let timer = window.setTimeout(() => say(0), BEFORE_TALK_MS);
    const say = (i: number): void => {
      if (!alive) return;
      const quip = talk[i];
      if (!quip) { setOver(true); return; }
      setNow(i);
      void Promise.race([audio.line('dichos', quip.key), new Promise<number>((resolve) => { window.setTimeout(() => resolve(0), 1600); })]).then((seconds) => {
        if (alive) timer = window.setTimeout(() => say(i + 1), (seconds > 0 ? seconds * 1000 : readingMs(quip.text)) + BETWEEN_MS);
      });
    };
    return () => { alive = false; window.clearTimeout(timer); };
  }, [talk]);
  useEffect(() => { if (!live) audio.hushLine(); }, [live]);
  return { now, over };
}

/** Tamaño de una unidad del cuerpo y sitio de la cabeza: así todos salen igual de grandes y nadie queda cortado. */
const UNIT_VH = 47;
const HEAD = { x: 24, y: 33 } as const;
function placeByHead(id: CharacterId, edge: 'left' | 'right'): React.CSSProperties {
  const { h, head } = POSE_METRICS[id][HEROIC[id]];
  const k = UNIT_VH / SHEET_PIXELS_PER_UNIT;
  return { height: `${h * k}vh`, top: `${HEAD.y - head[1] * k}vh`, [edge]: `calc(${HEAD.x}vw - ${head[0] * k}vh)` };
}

/** Pantalla de carga: los dos luchadores chocan mientras se prepara el combate debajo. */
export function VersusSplash({ players, stage, looks, label, load, ready, quiet = false, onDone }: { /** Sin plática: en la historia ya se dijo todo antes. */ quiet?: boolean; players: readonly [CharacterId, CharacterId]; stage: StageId; looks?: readonly [Look, Look] | undefined; label?: string | undefined; /** Avance de la preparación, de 0 a 1, y qué se está haciendo. */ load: { readonly part: number; readonly what: string }; ready: boolean; onDone: () => void }) {
  const [seen, setSeen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [tip] = useState(() => TIPS[Math.floor(Date.now() / 1000) % TIPS.length]!);
  const [talk] = useState<Exchange>(() => (quiet || looks?.[1].ink ? [] : meet(players[0], players[1])));
  const [hurried, setHurried] = useState(false);
  const { now, over } = useBanter(talk, !leaving);
  const finish = useRef(onDone);
  useEffect(() => { finish.current = onDone; });
  useEffect(() => {
    const slam = window.setTimeout(() => audio.slam(), 480);
    return () => window.clearTimeout(slam);
  }, []);
  // Aunque cargue al instante, los dos alcanzan a presentarse.
  useEffect(() => {
    const timer = window.setTimeout(() => setSeen(true), MIN_MS);
    return () => window.clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (!ready || !seen || !(over || hurried)) return;
    setLeaving(true);
    const timer = window.setTimeout(() => finish.current(), LEAVE_MS);
    return () => window.clearTimeout(timer);
  }, [ready, seen, over, hurried]);
  // Cualquier tecla o clic se salta la plática en cuanto la pelea está lista.
  useEffect(() => {
    const skip = (): void => setHurried(true);
    window.addEventListener('keydown', skip);
    window.addEventListener('pointerdown', skip);
    return () => { window.removeEventListener('keydown', skip); window.removeEventListener('pointerdown', skip); };
  }, []);
  const [left, right] = players.map((id) => getCharacter(id));
  const tones: readonly [Tone, Tone] = [looks?.[0].tone ?? 0, looks?.[1].tone ?? 0];
  const [mine, rival] = players.map((id, i) => sideColors(id, tones[i]!));
  /** Dos iguales se presentan por su color. */
  const twins = left!.id === right!.id && !looks?.[1].ink;
  return (
    <div className="versus" data-leaving={leaving} role="status" aria-label={`Cargando: ${left!.name} contra ${right!.name}`} style={{ '--a': mine!.primary, '--b': rivalColor(mine!, rival!) } as React.CSSProperties}>
      <div className="versus__map" style={{ backgroundImage: backdropLayers(stage).join(', ') }} />
      <section className="versus__side versus__side--izq"><ArtName id={left!.id} className="versus__arte" /><Dyed id={left!.id} tone={tones[0]} art={`laminas/${HEROIC[left!.id]}`} style={placeByHead(left!.id, 'left')} /></section>
      <section className="versus__side versus__side--der" data-ink={looks?.[1].ink ?? false}><ArtName id={right!.id} className="versus__arte" /><Dyed id={right!.id} tone={tones[1]} art={`laminas/${HEROIC[right!.id]}`} style={placeByHead(right!.id, 'right')} /></section>
      <h2 className="versus__name versus__name--izq">{left!.name}<small>{twins ? toneName(left!.id, tones[0]) : left!.style}</small></h2>
      <h2 className="versus__name versus__name--der">{looks?.[1].ink ? 'Su sombra' : right!.name}<small>{twins ? toneName(right!.id, tones[1]) : label ?? right!.style}</small></h2>
      <strong className="versus__vs" data-mudo={now >= 0 && !over}>VS</strong>
      {talk[now] && !over && <blockquote key={now} className="versus__dicho" data-lado={sideOf(talk[now]!, players) === 0 ? 'izq' : 'der'} aria-live="polite">{talk[now]!.text}</blockquote>}
      <footer><b>{getStage(stage).name}</b><div className="versus__load"><i style={{ transform: `scaleX(${ready ? 1 : load.part * 0.98})` }} /></div><p className="versus__que">{ready ? 'Listo' : load.what}</p><p>{ready && !over ? 'Cualquier tecla para pelear' : tip}</p></footer>
    </div>
  );
}
