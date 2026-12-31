import { useCallback, useEffect, useState } from 'react';
import { backdropLayers, poseUrl } from '../../shared/lib/assets';
import { Screen, SlantButton } from '../../shared/ui/controls';
import { LeaveDialog } from '../../shared/ui/LeaveDialog';
import { Icon } from '../../shared/ui/Icon';
import { SelectIcon } from '../../shared/ui/Portrait';
import { audio } from '../audio/audioEngine';
import { getCharacter } from '../characters';
import type { Tone } from '../characters/tintes';
import type { CharacterId } from '../characters/types';
import { FightScreen } from '../fight/FightScreen';
import type { FightConfig, FightResult } from '../fight/FightSession';
import { TransitionOverlay, useTransition, type TransitionKind } from '../flow/Transition';
import { ALL_ENDINGS, descend, isInfernoOpen, leaveInferno, noteFight, seenEndings, useAlbum } from '../logros/album';
import { CharacterSelect } from '../menu/CharacterSelect';
import { recordFight } from '../progreso/desbloqueo';
import { infernoTale } from '../story/cronicas';
import { SceneScreen } from '../story/escena/SceneScreen';
import { CIRCLE_COUNT, circleConfig, circlesOf, lifeAfter } from './circulos';
import './torre.css';

interface Descent { readonly hero: CharacterId; readonly tone: Tone; readonly circle: number; readonly life: number }
type View =
  | { readonly at: 'puerta' | 'eleccion' }
  | { readonly at: 'escena'; readonly part: 'intro' | 'summit' | 'end'; readonly descent: Descent }
  | { readonly at: 'pelea'; readonly descent: Descent; readonly config: FightConfig }
  | { readonly at: 'mapa' | 'cae' | 'sale'; readonly descent: Descent };
const fightOn = (descent: Descent): View => ({ at: 'pelea', descent, config: circleConfig(descent.hero, descent.tone, descent.circle, descent.life) });
const transitionTo = (next: View): TransitionKind => (next.at === 'escena' ? 'puertas' : next.at === 'pelea' ? 'choque' : 'mancha');

/** El Infierno: once sombras, una sola vida y nadie que guarde la partida. Se abre con los 33 finales. */
export function InfernoMode({ onExit }: { onExit: () => void }) {
  const [view, setView] = useState<View>({ at: 'puerta' });
  const { overlay, run } = useTransition();
  const go = useCallback((next: View): void => run(transitionTo(next), () => setView(next)), [run]);
  useEffect(() => {
    if (view.at === 'pelea' || view.at === 'escena') return;
    audio.setFury(false);
    void audio.ambience(null);
    audio.play(view.at === 'sale' ? 'victoria' : 'abismo');
  }, [view.at]);
  return <><InfernoView view={view} go={go} onExit={onExit} />{overlay && <TransitionOverlay {...overlay} />}</>;
}

function InfernoView({ view, go, onExit }: { view: View; go: (next: View) => void; onExit: () => void }) {
  switch (view.at) {
    case 'puerta': return <Gate onEnter={() => go({ at: 'eleccion' })} onExit={onExit} />;
    case 'eleccion': return <CharacterSelect mode="infierno" onBack={() => go({ at: 'puerta' })} onConfirm={({ players: [hero], tones: [tone] }) => go({ at: 'escena', part: 'intro', descent: { hero, tone, circle: 0, life: 1 } })} />;
    case 'escena': {
      const { descent, part } = view;
      const next: View = part === 'intro' ? { at: 'mapa', descent } : part === 'summit' ? fightOn(descent) : { at: 'sale', descent };
      return <SceneScreen key={part} chronicle="infierno" steps={infernoTale(descent.hero)[part]} label="Infierno" onDone={() => go(next)} onExit={() => go(part === 'intro' ? { at: 'puerta' } : part === 'summit' ? { at: 'mapa', descent } : next)} />;
    }
    case 'mapa': return <Pit descent={view.descent} onFight={() => go(view.descent.circle === CIRCLE_COUNT - 1 ? { at: 'escena', part: 'summit', descent: view.descent } : fightOn(view.descent))} onExit={() => go({ at: 'puerta' })} />;
    case 'pelea': {
      const { config } = view;
      return <FightScreen config={config} exitLabel="Rendirse y subir" onExit={() => go({ at: 'puerta' })} onFinish={(result) => go(afterCircle(view.descent, config, result))} />;
    }
    case 'cae': return (
      <main className="retry" data-infierno>
        <img className="retry__hero" src={poseUrl(view.descent.hero, 'caido')} alt="" />
        <section>
          <h1>Aquí te quedaste</h1>
          <p>Círculo {view.descent.circle + 1} de {CIRCLE_COUNT}: {circlesOf(view.descent.hero)[view.descent.circle]!.name.toLowerCase()}. Allá abajo no se guarda la partida.</p>
          <SlantButton tone="principal" icon="jugar" autoFocus onClick={() => go({ at: 'mapa', descent: { ...view.descent, circle: 0, life: 1 } })}>Bajar otra vez</SlantButton>
          <SlantButton onClick={onExit}>Volver a la luz</SlantButton>
        </section>
      </main>
    );
    case 'sale': return (
      <main className="done done--final" style={{ '--aura': '#ff5a2a' } as React.CSSProperties}>
        <img src={poseUrl(view.descent.hero, 'victoria')} alt="" />
        <section>
          <p>Los once círculos, sin caer</p>
          <h1>Subir cuesta más</h1>
          <p>{getCharacter(view.descent.hero).name} salió del Infierno. Casi nadie puede decir eso.</p>
          <SlantButton tone="principal" autoFocus onClick={onExit}>Volver a la luz</SlantButton>
        </section>
      </main>
    );
  }
}

function afterCircle(descent: Descent, config: FightConfig, result: FightResult): View {
  const won = result.winner === 0;
  noteFight(config, result, won);
  recordFight({ won, clean: result.roundsLost === 0, fatality: result.fatality !== null, throws: result.throws, combo: result.combo });
  if (!won) return { at: 'cae', descent };
  descend(descent.circle + 1);
  if (descent.circle + 1 >= CIRCLE_COUNT) { leaveInferno(descent.hero); return { at: 'escena', part: 'end', descent }; }
  return { at: 'mapa', descent: { ...descent, circle: descent.circle + 1, life: lifeAfter(result.life) } };
}

function Gate({ onEnter, onExit }: { onEnter: () => void; onExit: () => void }) {
  const album = useAlbum();
  const open = isInfernoOpen(album);
  const seen = seenEndings(album);
  return (
    <Screen title="Infierno" onBack={onExit} aside={album.inferno.length > 0 ? `${album.inferno.length} de 11 han salido` : album.depth > 0 ? `Lo más hondo: círculo ${album.depth}` : ''}>
      <div className="infierno" data-open={open} style={{ '--fondo': backdropLayers('boveda').join(', ') } as React.CSSProperties}>
        <span className="infierno__sello" aria-hidden="true">{!open && <Icon name="candado" size={120} />}</span>
        <h2>{open ? 'La puerta de abajo está abierta' : 'Debajo de todos los finales hay una puerta'}</h2>
        <p>{open ? 'Once círculos, uno tras otro. Un solo combate en cada uno, la vida casi no regresa y, si caes, empiezas desde arriba.' : `Se abre cuando hayas visto los tres finales de los once peleadores. Llevas ${seen} de ${ALL_ENDINGS}.`}</p>
        {!open && <div className="lockbar" role="progressbar" aria-valuemin={0} aria-valuemax={ALL_ENDINGS} aria-valuenow={seen}><i style={{ width: `${(seen / ALL_ENDINGS) * 100}%` }} /><b>{seen} / {ALL_ENDINGS}</b></div>}
        {open ? <SlantButton tone="principal" icon="jugar" autoFocus onClick={onEnter}>Bajar</SlantButton> : <SlantButton autoFocus onClick={onExit}>Todavía no</SlantButton>}
      </div>
    </Screen>
  );
}

function Pit({ descent, onFight, onExit }: { descent: Descent; onFight: () => void; onExit: () => void }) {
  const circles = circlesOf(descent.hero);
  const now = circles[descent.circle]!;
  const [leaving, setLeaving] = useState(false);
  const stay = useCallback(() => setLeaving(false), []);
  return (
    <Screen title="Infierno" onBack={() => { if (descent.circle > 0) setLeaving(true); else onExit(); }} aside={`Círculo ${descent.circle + 1} de ${CIRCLE_COUNT}`}>
      <div className="pozo" style={{ '--fondo': backdropLayers(now.stage).join(', ') } as React.CSSProperties}>
        <ol className="pozo__circulos">
          {circles.map((c, i) => <li key={c.name} data-state={i < descent.circle ? 'vencido' : i === descent.circle ? 'actual' : 'pendiente'}><SelectIcon id={c.rival} /><span>{i <= descent.circle ? c.name : '…'}</span></li>)}
        </ol>
        <section>
          <img src={poseUrl(now.rival, 'especial')} alt="" />
          <h2>{now.name}</h2>
          <p>{now.rule}</p>
          <div className="lockbar pozo__vida" aria-label={`Bajas con ${Math.round(descent.life * 100)} % de vida`}><i style={{ width: `${descent.life * 100}%` }} /><b>Te queda {Math.round(descent.life * 100)} % de vida</b></div>
          <SlantButton tone="principal" icon="jugar" autoFocus onClick={onFight}>Seguir bajando</SlantButton>
        </section>
      </div>
      {leaving && <LeaveDialog title="¿Subir ya?" stay="Seguir aquí abajo" leave="Rendirme y subir" onStay={stay} onLeave={onExit}>Vas en el círculo {descent.circle + 1} de {CIRCLE_COUNT}. Aquí no se guarda la partida: si subes, empiezas otra vez desde el primero.</LeaveDialog>}
    </Screen>
  );
}
