import { useCallback, useEffect, useState } from 'react';
import { backdropLayers, poseUrl } from '../../shared/lib/assets';
import { getSettings, updateSettings } from '../../shared/lib/settings';
import { Choices, Screen, SlantButton } from '../../shared/ui/controls';
import { LeaveDialog } from '../../shared/ui/LeaveDialog';
import { Icon } from '../../shared/ui/Icon';
import { Portrait, SelectIcon } from '../../shared/ui/Portrait';
import { audio } from '../audio/audioEngine';
import { getCharacter } from '../characters';
import type { Tone } from '../characters/tintes';
import type { CharacterId } from '../characters/types';
import { CHOICES, DIFFICULTIES, type Difficulty } from '../combat/ai';
import { FightScreen } from '../fight/FightScreen';
import type { FightConfig, FightResult } from '../fight/FightSession';
import { TransitionOverlay, useTransition, type TransitionKind } from '../flow/Transition';
import { clearTower, hasTower, noteFight, useAlbum } from '../logros/album';
import { CharacterSelect } from '../menu/CharacterSelect';
import { recordFight } from '../progreso/desbloqueo';
import { NextGoal } from '../progreso/NextGoal';
import { getStage } from '../rendering/stages';
import { towerTale } from '../story/cronicas';
import { TOWER_SIZES, type TowerSize } from '../story/cronicas/tipos';
import { SceneScreen } from '../story/escena/SceneScreen';
import { floorConfig, floorsOf, isSummit, TOWERS, TWISTS } from './pisos';
import './torre.css';

interface Climb { readonly hero: CharacterId; readonly tone: Tone; readonly size: TowerSize; readonly difficulty: Difficulty; readonly floor: number; /** Caídas que le quedan; null = las que hagan falta. */ readonly wakes: number | null; readonly fell: boolean }
type View =
  | { readonly at: 'eleccion' }
  | { readonly at: 'torres'; readonly hero: CharacterId; readonly tone: Tone }
  | { readonly at: 'sueno'; readonly part: 'intro' | 'cima' | 'final'; readonly climb: Climb }
  | { readonly at: 'pelea'; readonly climb: Climb; readonly config: FightConfig }
  | { readonly at: 'mapa' | 'despierta' | 'cae'; readonly climb: Climb };

const packOf = (hero: CharacterId): string => `torre-${hero}`;
const transitionTo = (next: View): TransitionKind => (next.at === 'sueno' ? 'puertas' : next.at === 'pelea' ? 'choque' : next.at === 'mapa' ? 'tinta' : 'mancha');

/** Las torres: crónicas aparte que se sueñan. Lo que pasa aquí no cambia la historia de nadie. */
export function TowerMode({ onExit }: { onExit: () => void }) {
  const [view, setView] = useState<View>({ at: 'eleccion' });
  const { overlay, run } = useTransition();
  const go = useCallback((next: View): void => run(transitionTo(next), () => setView(next)), [run]);
  useEffect(() => {
    if (view.at === 'pelea' || view.at === 'sueno') return;
    audio.setFury(false);
    void audio.ambience(null);
    audio.play(view.at === 'despierta' ? 'esperanza' : view.at === 'eleccion' ? 'seleccion' : view.at === 'cae' ? 'recuerdo' : 'menu');
  }, [view.at]);
  return <><TowerView view={view} go={go} onExit={onExit} />{overlay && <TransitionOverlay {...overlay} />}</>;
}

const fightOn = (climb: Climb): View => ({ at: 'pelea', climb, config: floorConfig(climb.hero, climb.tone, climb.size, climb.floor, climb.difficulty, getSettings().roundSeconds) });
/** Antes del último piso se habla. */
const enter = (climb: Climb): View => (climb.floor === climb.size - 1 && !climb.fell ? { at: 'sueno', part: 'cima', climb } : fightOn(climb));

function TowerView({ view, go, onExit }: { view: View; go: (next: View) => void; onExit: () => void }) {
  switch (view.at) {
    case 'eleccion': return <CharacterSelect mode="torre" onBack={onExit} onConfirm={({ players: [hero], tones: [tone] }) => go({ at: 'torres', hero, tone })} />;
    case 'torres': {
      const { hero, tone } = view;
      return <TowerPick hero={hero} onBack={() => go({ at: 'eleccion' })} onPick={(size, difficulty) => go({ at: 'sueno', part: 'intro', climb: { hero, tone, size, difficulty, floor: 0, wakes: TOWERS[size].wakes, fell: false } })} />;
    }
    case 'sueno': {
      const { climb, part } = view;
      const tale = towerTale(climb.hero, climb.size);
      const steps = part === 'intro' ? tale.intro : part === 'cima' ? tale.summit : tale.end;
      const next: View = part === 'intro' ? { at: 'mapa', climb } : part === 'cima' ? fightOn(climb) : { at: 'despierta', climb };
      return <SceneScreen key={part} chronicle={packOf(climb.hero)} steps={steps} label={`${TOWERS[climb.size].name}: ${tale.title}`} onDone={() => go(next)} onExit={() => go(part === 'intro' ? { at: 'torres', hero: climb.hero, tone: climb.tone } : part === 'cima' ? { at: 'mapa', climb } : next)} />;
    }
    case 'mapa': return <TowerMap climb={view.climb} onFight={() => go(enter(view.climb))} onExit={() => go({ at: 'torres', hero: view.climb.hero, tone: view.climb.tone })} />;
    case 'pelea': {
      const { climb, config } = view;
      return <FightScreen config={config} exitLabel={climb.wakes === null ? 'Salir a la torre' : 'Rendirse: cuenta como caída'} onExit={() => go(climb.wakes === null ? { at: 'mapa', climb } : fall(climb))} onFinish={(result) => go(afterFloor(climb, config, result))} />;
    }
    case 'cae': return <Fallen climb={view.climb} onAgain={() => go({ at: 'mapa', climb: { ...view.climb, floor: 0, wakes: TOWERS[view.climb.size].wakes, fell: false } })} onExit={() => go({ at: 'torres', hero: view.climb.hero, tone: view.climb.tone })} />;
    case 'despierta': return <Awake climb={view.climb} onNext={() => go({ at: 'torres', hero: view.climb.hero, tone: view.climb.tone })} onExit={onExit} />;
  }
}

/** Una caída menos; con la última, se despierta. */
function fall(climb: Climb): View {
  const { wakes } = climb;
  if (wakes !== null && wakes <= 1) return { at: 'cae', climb };
  return { at: 'mapa', climb: { ...climb, wakes: wakes === null ? null : wakes - 1, fell: true } };
}

function afterFloor(climb: Climb, config: FightConfig, result: FightResult): View {
  const { hero, size, floor, difficulty } = climb;
  const won = result.winner === 0;
  const cleared = won && floor + 1 >= size;
  noteFight(config, result, won);
  recordFight({ won, clean: result.roundsLost === 0, fatality: result.fatality !== null, throws: result.throws, combo: result.combo, tower: cleared, summit: cleared && isSummit(size, difficulty) });
  if (cleared) { clearTower(hero, size); return { at: 'sueno', part: 'final', climb }; }
  if (won) return { at: 'mapa', climb: { ...climb, floor: floor + 1, fell: false } };
  return fall(climb);
}

const DIFFICULTY = CHOICES.map((value) => ({ value, label: DIFFICULTIES[value].label }));

function TowerPick({ hero, onPick, onBack }: { hero: CharacterId; onPick: (size: TowerSize, difficulty: Difficulty) => void; onBack: () => void }) {
  const album = useAlbum();
  const [difficulty, setDifficulty] = useState<Difficulty>(() => { const saved = getSettings().difficulty; return saved === 'infierno' ? 'normal' : saved; });
  const { name, palette } = getCharacter(hero);
  return (
    <Screen title="Las torres" onBack={onBack} aside={`${TOWER_SIZES.filter((size) => hasTower(hero, size, album)).length} de 3 con ${name}`}>
      <p className="torres__lema">No están en ningún mapa. Se sueñan. Cada una hace una pregunta, y al despertar solo queda la respuesta.</p>
      <ul className="torres" style={{ '--aura': palette.aura } as React.CSSProperties}>
        {TOWER_SIZES.map((size) => {
          const tale = towerTale(hero, size);
          const done = hasTower(hero, size, album);
          return (
            <li key={size}>
              <button type="button" data-done={done} data-size={size} autoFocus={size === 5} onClick={() => { updateSettings({ difficulty }); onPick(size, difficulty); }}>
                <span className="torres__pisos" aria-hidden="true">{Array.from({ length: size }, (_, i) => <i key={i} />)}</span>
                <b className="torres__numero">{size}</b>
                <strong>{TOWERS[size].name}</strong>
                <q>{tale.question}</q>
                <small>{TOWERS[size].note}</small>
                <em>{done ? `Completa: ${tale.title}` : 'Sin contestar'}</em>
              </button>
            </li>
          );
        })}
      </ul>
      <footer className="chronicles__foot"><p>{hasTower(hero, 11, album) ? '' : 'La de once pisos, en Difícil o más, guarda algo que no se consigue en otro lado.'}</p><Choices label="Dificultad" options={DIFFICULTY} value={difficulty} onChange={setDifficulty} /></footer>
    </Screen>
  );
}

function TowerMap({ climb, onFight, onExit }: { climb: Climb; onFight: () => void; onExit: () => void }) {
  const { hero, size, floor, wakes, fell } = climb;
  const floors = floorsOf(hero, size);
  const now = floors[floor]!;
  const rival = getCharacter(now.rival);
  const [leaving, setLeaving] = useState(false);
  const stay = useCallback(() => setLeaving(false), []);
  return (
    <Screen title={TOWERS[size].name} onBack={() => { if (floor > 0) setLeaving(true); else onExit(); }} aside={wakes === null ? `Piso ${floor + 1} de ${size}` : `Te ${wakes === 1 ? 'queda' : 'quedan'} ${wakes} ${wakes === 1 ? 'caída' : 'caídas'}`}>
      <div className="tower torre" data-size={size} style={{ '--cielo': backdropLayers(now.stage).join(', ') } as React.CSSProperties}>
        <ol className="tower__steps torre__pisos">
          {floors.map((f, i) => (
            <li key={i} data-state={i < floor ? 'vencido' : i === floor ? 'actual' : 'pendiente'} data-ink={f.ink}>
              <span className="tower__face">{i < floor ? <Portrait id={f.rival} tier="critico" /> : <SelectIcon id={f.rival} />}</span>
              <span>{i + 1}</span><strong>{f.ink ? 'Tú' : getCharacter(f.rival).name}</strong>
              {f.twist && <small>{TWISTS[f.twist].name}</small>}
            </li>
          ))}
        </ol>
        <section className="tower__next">
          <img src={poseUrl(rival.id, 'especial')} data-ink={now.ink} alt="" />
          <div>
            <h2>{fell ? 'Levántate. Otra vez.' : now.ink ? 'Aquí arriba solo quedas tú' : `Sigue ${rival.name}`}</h2>
            <p>{getStage(now.stage).name}. {now.ink ? 'Sabe todo lo que sabes.' : `${rival.style}.`}</p>
            {now.twist && <p className="torre__condicion"><b>{TWISTS[now.twist].name}.</b> {TWISTS[now.twist].detail}</p>}
            <SlantButton tone="principal" icon="jugar" autoFocus onClick={onFight}>{fell ? 'Revancha' : `Pelear como ${getCharacter(hero).name}`}</SlantButton>
          </div>
        </section>
      </div>
      {leaving && <LeaveDialog title="¿Despertar ya?" stay="Seguir subiendo" leave="Dejar la torre" onStay={stay} onLeave={onExit}>Vas en el piso {floor + 1} de {size}. Si te vas, la próxima vez empiezas desde abajo.</LeaveDialog>}
    </Screen>
  );
}

function Fallen({ climb, onAgain, onExit }: { climb: Climb; onAgain: () => void; onExit: () => void }) {
  return (
    <main className="retry">
      <img className="retry__hero" src={poseUrl(climb.hero, 'caido')} alt="" />
      <section>
        <h1>Despertaste</h1>
        <p>Llegaste al piso {climb.floor + 1} de {climb.size}. La torre se deshizo con la mañana y la pregunta sigue ahí.</p>
        <SlantButton tone="principal" icon="jugar" autoFocus onClick={onAgain}>Volver a dormir</SlantButton>
        <SlantButton onClick={onExit}>Dejarlo por hoy</SlantButton>
      </section>
    </main>
  );
}

function Awake({ climb, onNext, onExit }: { climb: Climb; onNext: () => void; onExit: () => void }) {
  const tale = towerTale(climb.hero, climb.size);
  useEffect(() => { audio.unlockSecret(); }, []);
  return (
    <main className="done done--final" style={{ '--aura': getCharacter(climb.hero).palette.aura } as React.CSSProperties}>
      <img src={poseUrl(climb.hero, 'victoria')} alt="" />
      <section>
        <p>{TOWERS[climb.size].name}, completa</p>
        <h1>{tale.title}</h1>
        <p><Icon name="historia" size={20} /> {tale.question}</p>
        <p>Esta crónica ya quedó en tu Sala de logros.</p>
        <SlantButton tone="principal" icon="jugar" autoFocus onClick={onNext}>Ver las otras torres</SlantButton>
        <SlantButton onClick={onExit}>Volver al menú</SlantButton>
        <NextGoal lead="Sigue" slim />
      </section>
    </main>
  );
}
