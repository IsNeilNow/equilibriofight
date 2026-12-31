import { useEffect, useRef } from 'react';
import type { PartId } from '../animation/piezas';
import { brushUrl } from '../../shared/lib/assets';
import { getSettings, goreLook } from '../../shared/lib/settings';
import { SlantButton } from '../../shared/ui/controls';
import { ArtName } from '../../shared/ui/ArtName';
import { InkWords } from '../../shared/ui/InkWords';
import { Seal } from '../../shared/ui/Seal';
import { getCharacter } from '../characters';
import { fallenLine } from '../characters/caidos';
import { ART_SCRIPTS } from '../characters/escritura';
import { auraOf, toneName, type Tone } from '../characters/tintes';
import type { CharacterId, FatalityProp } from '../characters/types';
import { NextGoal } from '../progreso/NextGoal';
import { CELEBRATION, FALLEN } from '../rendering/podio';
import { sequence, StageScene, type SceneScript } from '../rendering/StageScene';
import type { StageId } from '../rendering/stages';

interface Staging {
  readonly prop: FatalityProp;
  readonly title: string;
  /** Dónde queda el derrotado respecto al ganador. */
  readonly loserX: number;
  readonly camera: { readonly x: number; readonly y: number; readonly height: number; readonly roll: number };
}
/** Una puesta en escena propia por campeón. */
const STAGING: Readonly<Record<CharacterId, Staging>> = {
  gato: { prop: 'yinyang', title: 'Equilibrio absoluto', loserX: 0.95, camera: { x: 0.6, y: 1.25, height: 3.5, roll: -0.035 } },
  cuervo: { prop: 'cuervos', title: 'La noche cobró', loserX: 1.0, camera: { x: 0.7, y: 1.45, height: 3.9, roll: 0.045 } },
  panda: { prop: 'bambu', title: 'El bosque respira', loserX: 1.15, camera: { x: 0.75, y: 1.3, height: 3.7, roll: 0 } },
  caballo: { prop: 'estampida', title: 'Tembló la estepa', loserX: 1.05, camera: { x: 0.7, y: 1.35, height: 3.8, roll: -0.05 } },
  perro: { prop: 'campana', title: 'Fuera de combate', loserX: 1.0, camera: { x: 0.65, y: 1.3, height: 3.6, roll: 0.03 } },
  oso: { prop: 'columna', title: 'Espaldas al suelo', loserX: 1.2, camera: { x: 0.75, y: 1.35, height: 3.9, roll: 0.03 } },
  mono: { prop: 'berimbau', title: 'La roda se cerró', loserX: 1.05, camera: { x: 0.7, y: 1.35, height: 3.8, roll: -0.05 } },
  tigre: { prop: 'zarpas', title: 'Nadie lo escuchó llegar', loserX: 1.1, camera: { x: 0.7, y: 1.3, height: 3.7, roll: 0.05 } },
  ajolote: { prop: 'mascara', title: '¡Uno, dos, tres!', loserX: 1.05, camera: { x: 0.7, y: 1.4, height: 3.8, roll: -0.03 } },
  rana: { prop: 'sapo', title: 'Gran campeón del pantano', loserX: 1.25, camera: { x: 0.8, y: 1.4, height: 4.0, roll: -0.02 } },
  pulpo: { prop: 'tentaculos', title: 'Lección terminada', loserX: 1.3, camera: { x: 0.85, y: 1.45, height: 4.0, roll: 0.02 } },
};

function buildScene(winner: CharacterId, loser: CharacterId, stage: StageId, lost: readonly PartId[], [won, fell]: readonly [Tone, Tone]): SceneScript {
  const s = STAGING[winner];
  const celebrate = sequence(winner, CELEBRATION[winner], 70);
  return {
    stage, loop: 900,
    prop: { kind: s.prop, at: 46, x: -0.35, victimX: s.loserX },
    // Arranca pegada al vencido y se abre hasta descubrir al campeón: tres planos de profundidad en un solo movimiento.
    camera: (t) => {
      const p = 1 - (1 - Math.min(1, t / 110)) ** 3;
      const mix = (from: number, to: number): number => from + (to - from) * p;
      return { x: mix(s.loserX + 0.1, s.camera.x - 1.35) + Math.sin(t * 0.006) * 0.12, y: mix(0.55, s.camera.y) + Math.sin(t * 0.008) * 0.03, height: mix(1.7, s.camera.height * 0.94) + Math.sin(t * 0.005) * 0.07, roll: mix(0.14, s.camera.roll) };
    },
    actors: [
      // Su sombra se levanta detrás, gigante, del lado del vencido.
      { id: winner, shadow: true, scale: 1.9, crown: 2.3, play: (t) => ({ clip: 'idle', frame: t, x: 0.72 + Math.sin(t * 0.004) * 0.12, facing: 1 }) },
      { id: loser, tone: fell, damage: 0.97, lost, depth: 0, play: (t) => ({ clip: FALLEN, frame: Math.min(60, t + 10), x: s.loserX, y: -0.03 + Math.max(0, Math.sin(t * 0.045)) * 0.008, facing: -1 }) },
      { id: winner, tone: won, aura: 0.9, damage: 0.34, depth: 3, scale: 1.18, play: (t) => ({ ...(t < 40 ? { clip: 'idle', frame: t } : celebrate(t - 40)), x: -0.35, facing: 1 }) },
    ],
    cues: [
      { at: 8, run: (fx) => { fx.dust(s.loserX, 14); fx.splat(s.loserX, 0.05, 1.5); fx.splat(s.loserX + 0.4, 0.16, 1.0); fx.pool(1, s.loserX, 1.05); } },
      { at: 46, run: (fx) => { fx.focusLines(1); fx.ring(-0.35, 1, auraOf(winner, won)); fx.dust(-0.35, 10); } },
    ],
  };
}

export function VictoryScreen({ winner, loser, won, fell, stage, fatality, said, lost, online, onRematch, onChange, onMenu }: { winner: CharacterId; loser: CharacterId; /** Color con que peleó el ganador. */ won: Tone; /** Y el vencido. */ fell: Tone; stage: StageId; fatality: string | null; /** Cuál de sus frases dijo el vencido, si pudo hablar. */ said: number | null; lost: readonly PartId[]; /** En línea: qué se sabe del otro, y si ya pediste la revancha. */ online?: { readonly news: string; readonly asked: boolean } | undefined; onRematch: () => void; onChange: () => void; onMenu: () => void }) {
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!container.current) return;
    const scene = new StageScene(container.current, goreLook(getSettings()));
    void scene.load(buildScene(winner, loser, stage, lost, [won, fell]));
    return () => scene.dispose();
  }, [winner, loser, stage, lost, won, fell]);
  const champion = getCharacter(winner);
  // Los nombres cortos y los artículos no gastan renglón: «Pam Pam»; «La Muerte» arriba, «Rosa» abajo.
  const words = champion.name.split(' ').reduce<string[]>((lines, word) => {
    const line = lines.at(-1);
    return line && (line.length <= 2 || line.length + word.length < 8) ? [...lines.slice(0, -1), `${line} ${word}`] : [...lines, word];
  }, []);
  /** El mismo luchador de los dos lados: manda el nombre de su color. */
  const twins = winner === loser;
  const script = ART_SCRIPTS[winner];
  return (
    <main className="victory" style={{ '--aura': auraOf(winner, won) } as React.CSSProperties}>
      <div className="victory__scene" ref={container} aria-hidden="true" />
      <div className="victory__shade" aria-hidden="true" />
      <Seal className="victory__seal" />
      <div className="victory__text">
        {fatality && <p className="victory__fatality pincelada"><b>Sentencia</b> {fatality}</p>}
        <p className="victory__title">{STAGING[winner].title}</p>
        <p className="victory__wins pincelada">Gana{twins && ` ${toneName(winner, won)}`}</p>
        <h1 style={{ '--largo': Math.max(2.9, ...words.map((word) => word.length * 0.53 + 1)), '--renglones': words.length } as React.CSSProperties}>{words.map((word, i) => <b key={word}><InkWords text={word} pace={58} wait={1080 + i * 240} /></b>)}</h1>
        {said === null && <q>{champion.motto}</q>}
        <p className="victory__loser">Derrotado <s>{twins ? toneName(loser, fell) : getCharacter(loser).name}</s></p>
        {said !== null && <q className="victory__caido">{fallenLine(loser, said).text}</q>}
        <div className="victory__actions">
          <SlantButton tone="principal" icon="jugar" autoFocus disabled={online?.asked ?? false} onClick={onRematch}>{online?.asked ? 'Revancha pedida' : 'Revancha'}</SlantButton>
          <SlantButton onClick={onChange}>Cambiar luchadores</SlantButton>
          <SlantButton onClick={onMenu}>{online ? 'Salir de la sala' : 'Menú principal'}</SlantButton>
        </div>
        {online && <p className="victory__espera" role="status">{online.news}</p>}
      </div>
      <NextGoal lead="Sigue" slim />
      <figure className="scroll" data-upright={script.upright} title={script.note}>
        <ArtName id={winner} />
        <img src={brushUrl('sello-rojo')} alt="" />
      </figure>
    </main>
  );
}
