import { useCallback, useEffect, useReducer, useState, type ReactNode } from 'react';
import { audio } from './features/audio/audioEngine';
import type { SongId } from './features/audio/songs';
import { apart, type Tone } from './features/characters/tintes';
import type { CharacterId } from './features/characters/types';
import type { Side } from './features/combat/state';
import { FightScreen } from './features/fight/FightScreen';
import type { PartId } from './features/animation/piezas';
import type { FightConfig, FightResult } from './features/fight/FightSession';
import { paintsBySoftware, prepareGame } from './features/flow/arranque';
import { Intro } from './features/flow/Intro';
import { CardWarning } from './features/flow/Tarjeta';
import { FoundationScreen } from './features/fundacion/FoundationScreen';
import { recordFight } from './features/progreso/desbloqueo';
import { NewFighter } from './features/progreso/NuevoPeleador';
import { TransitionOverlay, useTransition, type TransitionKind } from './features/flow/Transition';
import { VictoryScreen } from './features/flow/VictoryScreen';
import { CharacterSelect, type Selection } from './features/menu/CharacterSelect';
import { ControlsPanel } from './features/menu/ControlsPanel';
import { MainMenu, type MenuTarget } from './features/menu/MainMenu';
import { StageSelect } from './features/menu/StageSelect';
import { OptionsPanel } from './features/menu/OptionsPanel';
import { MoveList } from './features/moveset/MoveList';
import type { StageId } from './features/rendering/stages';
import { StoryMode } from './features/story/StoryMode';
import { TowerMode } from './features/torre/TowerMode';
import { InfernoMode } from './features/torre/InfernoMode';
import { noteFight } from './features/logros/album';
import { FeatNotice } from './features/logros/Aviso';
import { TrophyRoom } from './features/logros/Vitrina';
import { OnlineScreen, RoomLost } from './features/online/OnlineScreen';
import { sala, useSala } from './features/online/sala';
import { getSettings } from './shared/lib/settings';
import { fetchArt, MISSING_ART } from './shared/lib/arte';
import { findPart, hasFirstPart, isOldPart, MISSING_PART, type Part } from './shared/lib/partes';
import { startFeedback } from './shared/ui/feedback';
import { startNavigation } from './shared/lib/navigation';
import { LoadingScreen } from './shared/ui/Carga';
import { Screen } from './shared/ui/controls';

/** Estados globales del juego. Cada variante lleva solo los datos que necesita. */
type GameState =
  | { readonly at: 'inicio' | 'cronicas' | 'torre' | 'infierno' | 'linea' }
  | { readonly at: 'menu'; readonly from: MenuTarget }
  | { readonly at: 'mapa'; readonly mode: 'versus' | 'practica'; readonly selection: Selection }
  | { readonly at: 'movimientos' | 'controles' | 'galeria' | 'opciones' | 'fundacion' | 'creditos' }
  | { readonly at: 'seleccion'; readonly mode: 'versus' | 'practica' }
  | { readonly at: 'combate'; readonly config: FightConfig }
  | { readonly at: 'resultado'; readonly config: FightConfig; readonly winner: Side; readonly fatality: string | null; readonly said: number | null; readonly lost: readonly PartId[] };

const MENU: GameState = { at: 'menu', from: 'historia' };
const START: GameState = { at: 'inicio' };
/** Con qué colores sale cada lado; dos iguales nunca comparten el mismo. */
function dressed(players: readonly [CharacterId, CharacterId], tones: readonly [Tone, Tone]): Pick<FightConfig, 'looks'> {
  const [mine, theirs] = apart(players, tones);
  return mine === 0 && theirs === 0 ? {} : { looks: [{ tone: mine }, { tone: theirs }] };
}

function openMenuTarget(target: MenuTarget): GameState {
  if (target === 'historia') return { at: 'cronicas' };
  if (target === 'versus' || target === 'practica') return { at: 'seleccion', mode: target };
  return { at: target };
}

function enterFight(mode: 'versus' | 'practica', { players, tones, opponent }: Selection, stage: StageId): GameState {
  const { difficulty, roundSeconds } = getSettings();
  return { at: 'combate', config: { mode, players, stage, ...dressed(players, tones), opponent: mode === 'practica' ? 'cpu' : opponent, difficulty, roundSeconds } };
}

function finishFight({ config }: Extract<GameState, { at: 'combate' }>, result: FightResult): GameState {
  const { winner, fatality, said, lost, roundsLost, throws, combo } = result;
  // Entre dos personas en el mismo equipo también cuenta: alguien ganó aquí. En línea, solo si ganó quien está de este lado.
  const mine = config.online ? winner === config.online.net.side : winner === 0 || config.opponent === 'humano';
  if (config.mode !== 'practica') {
    noteFight(config, result, mine);
    recordFight({ won: mine, clean: mine && roundsLost === 0 && (winner === 0 || config.online !== undefined), fatality: fatality !== null && (mine || !config.online), throws, combo });
  }
  return { at: 'resultado', config, winner, fatality, said, lost };
}

/** Cómo entra cada pantalla: el modo elegido decide el tipo de transición. */
function transitionTo(next: GameState): TransitionKind {
  switch (next.at) {
    case 'seleccion': return next.mode === 'versus' ? 'choque' : 'mancha';
    case 'mapa': case 'movimientos': case 'controles': case 'fundacion': return 'tinta';
    case 'linea': return 'choque';
    case 'cronicas': case 'torre': case 'infierno': return 'puertas';
    case 'combate': return 'choque';
    case 'resultado': case 'galeria': return 'mancha';
    default: return 'tinta';
  }
}

/** Música de cada pantalla; durante la pelea manda el combate. */
function songFor(state: GameState): SongId | null {
  switch (state.at) {
    case 'combate': case 'cronicas': case 'torre': case 'infierno': return null;
    case 'seleccion': case 'mapa': case 'movimientos': case 'linea': return 'seleccion';
    case 'fundacion': return 'esperanza';
    case 'resultado': return 'victoria';
    case 'inicio': return 'portada';
    default: return 'menu';
  }
}

/** Luchadores que van a hacer falta enseguida, con su color: sus dibujos se piden mientras el jugador elige. */
function upcoming(state: GameState): readonly (readonly [CharacterId, Tone])[] {
  if (state.at === 'mapa') { const { players, tones } = state.selection; return [[players[0], tones[0]], [players[1], tones[1]]]; }
  return [];
}

/** Qué le falta a la carpeta y cómo se arregla. */
type Trouble = 'dibujos' | Part;
const SAME_PLACE = <>Hazlo en el mismo lugar que el primero. Si pregunta, acepta combinar las carpetas y reemplazar los archivos.</>;
const AGAIN = <>Vuelve a abrir <b>JUGAR.html</b>.</>;
function remedyFor(trouble: Trouble): { readonly title: string; readonly steps: readonly ReactNode[] } {
  if (trouble === 'dibujos') return { title: 'Faltan los dibujos', steps: [<>Descomprime el .zip completo; no basta con abrirlo.</>, <>Abre <b>JUGAR.html</b> desde la carpeta que se crea, sin sacarlo de ahí: a su lado va la carpeta <b>public</b>.</>] };
  const file = <b>EquilibrioFight-{trouble}.zip</b>;
  if (isOldPart(trouble)) return { title: `Esa parte ${trouble} es de otra entrega`, steps: [<>Descomprime el {file} que llegó junto con este juego.</>, SAME_PLACE, AGAIN] };
  return { title: `Falta la parte ${trouble}`, steps: [<>El juego viene en tres archivos. Descomprime también {file}{trouble === 3 && ': son las voces de la historia y de las torres'}.</>, SAME_PLACE, AGAIN] };
}

/** Solo aparece si a la carpeta del juego le falta algo: JUGAR.html se abrió suelto o falta alguno de los otros .zip. */
function MissingArt() {
  const [missing, setMissing] = useState<Trouble | null>(null);
  useEffect(() => {
    const art = (): void => setMissing((now) => now ?? 'dibujos');
    // Lo más grave se dice primero: sin dibujos no hay juego; sin la 2 faltan peleadores; sin la 3, solo voces.
    const lack = (part: Part): void => setMissing((now) => (!hasFirstPart() ? 'dibujos' : now === 'dibujos' || now === 2 ? now : part));
    const part = (event: Event): void => lack((event as CustomEvent<Part>).detail);
    window.addEventListener(MISSING_ART, art);
    window.addEventListener(MISSING_PART, part);
    for (const n of [2, 3] as const) void findPart(n).then((folder) => { if (!folder) lack(n); });
    return () => { window.removeEventListener(MISSING_ART, art); window.removeEventListener(MISSING_PART, part); };
  }, []);
  if (!missing) return null;
  const { title, steps } = remedyFor(missing);
  return (
    <div className="missing" role="alert">
      <h2>{title}</h2>
      <ol>{steps.map((step, i) => <li key={i}>{step}</li>)}</ol>
      <button type="button" className="slant" onClick={() => location.reload()}>Volver a intentar</button>
      {missing === 3 && <button type="button" className="slant" onClick={() => setMissing(null)}>Jugar sin esas voces</button>}
    </div>
  );
}

const reducer = (_state: GameState, next: GameState): GameState => next;

/** `fuera` = la portada ya está debajo y la pantalla de carga se está desvaneciendo. */
type Boot = 'cargando' | 'aviso' | 'fuera' | 'listo';
const BOOT_FADE_MS = 460;
/** La carga ocurre una sola vez por visita, aunque React monte dos veces. */
let booting: Promise<void> | null = null;

function useBoot(): { boot: Boot; load: { part: number; what: string } } {
  const [boot, setBoot] = useState<Boot>('cargando');
  const [load, setLoad] = useState({ part: 0, what: 'Preparando el dojang' });
  useEffect(() => {
    document.getElementById('antesala')?.remove();
    let alive = true;
    const watch = (part: number, what: string): void => { if (alive) setLoad({ part, what }); };
    booting ??= prepareGame((part, what) => window.dispatchEvent(new CustomEvent('equilibrio:carga', { detail: { part, what } })));
    const listener = (event: Event): void => { const { part, what } = (event as CustomEvent<{ part: number; what: string }>).detail; watch(part, what); };
    window.addEventListener('equilibrio:carga', listener);
    void booting.then(() => { if (alive) setBoot(paintsBySoftware() ? 'aviso' : 'fuera'); });
    return () => { alive = false; window.removeEventListener('equilibrio:carga', listener); };
  }, []);
  useEffect(() => {
    if (boot === 'aviso') {
      const go = (): void => setBoot('fuera');
      window.addEventListener('keydown', go);
      window.addEventListener('pointerdown', go);
      return () => { window.removeEventListener('keydown', go); window.removeEventListener('pointerdown', go); };
    }
    if (boot !== 'fuera') return;
    const timer = window.setTimeout(() => setBoot('listo'), BOOT_FADE_MS);
    return () => window.clearTimeout(timer);
  }, [boot]);
  return { boot, load };
}

export function App() {
  const { boot, load } = useBoot();
  const [state, dispatch] = useReducer(reducer, START);
  const [origin, setOrigin] = useState<MenuTarget>('historia');
  const { overlay, run } = useTransition();
  const go = useCallback((next: GameState): void => run(transitionTo(next), () => dispatch(next), next.at === 'resultado' || (next.at === 'combate' && next.config.online !== undefined)), [run]);
  useEffect(startNavigation, []);
  useEffect(startFeedback, []);
  useEffect(() => {
    for (const [id, tone] of upcoming(state)) {
      // Primero lo que se ve siempre; luego sus golpes.
      fetchArt(id, tone === 0 ? [0] : [0, 'tintes']).then(() => fetchArt(id, [1])).catch(() => undefined);
    }
  }, [state]);
  useEffect(() => { const song = songFor(state); if (song) audio.play(song); }, [state]);
  // En línea la pelea empieza cuando las dos computadoras tienen lo mismo, estén en la pantalla que estén.
  useEffect(() => sala.onBout(({ players, tones: [mine, theirs], stage, seed, roundSeconds, rules }, net) => {
    go({ at: 'combate', config: { mode: 'versus', players, stage, looks: [{ tone: mine }, { tone: theirs }], opponent: 'humano', difficulty: 'normal', roundSeconds, rules, online: { seed, net } } });
  }), [go]);
  return (
    <>
      {(boot === 'fuera' || boot === 'listo') && <Route state={state} go={go} origin={origin} setOrigin={setOrigin} />}
      {boot !== 'listo' && <LoadingScreen {...load} leaving={boot === 'fuera'}>{boot === 'aviso' && <CardWarning />}</LoadingScreen>}
      {overlay && <TransitionOverlay {...overlay} />}
      {boot === 'listo' && state.at !== 'combate' && !overlay && <NewFighter />}
      {boot === 'listo' && state.at !== 'combate' && <FeatNotice />}
      <RoomLost onLeave={() => go({ at: 'linea' })} />
      <MissingArt />
    </>
  );
}

/** El final de una pelea en línea: la revancha la piden los dos; con que uno quiera cambiar de peleador, vuelven a elegir. */
function OnlineResult({ state, go, onMenu }: { state: Extract<GameState, { at: 'resultado' }>; go: (next: GameState) => void; onMenu: () => void }) {
  const { phase, side, names, votes } = useSala();
  const rival = side === 0 ? 1 : 0;
  useEffect(() => { if (phase === 'eleccion') go({ at: 'linea' }); }, [phase, go]);
  const { config, winner, fatality, said, lost } = state;
  const asked = votes[side] === 'revancha';
  const news = votes[rival] === 'revancha' ? `${names[rival]} quiere la revancha` : asked ? `Esperando a ${names[rival]}…` : `Ganó ${names[winner]}`;
  return (
    <VictoryScreen winner={config.players[winner]} loser={config.players[winner === 0 ? 1 : 0]} won={config.looks?.[winner].tone ?? 0} fell={config.looks?.[winner === 0 ? 1 : 0].tone ?? 0} stage={config.stage} fatality={fatality} said={said} lost={lost}
      online={{ news, asked }} onRematch={() => sala.vote('revancha')} onChange={() => sala.vote('cambio')} onMenu={() => { sala.leave(); onMenu(); }} />
  );
}

function Route({ state, go, origin, setOrigin }: { state: GameState; go: (next: GameState) => void; origin: MenuTarget; setOrigin: (target: MenuTarget) => void }) {
  const toMenu = (): void => {
    audio.setFury(false);
    void audio.ambience(null);
    go({ at: 'menu', from: origin });
  };
  const enter = useCallback(() => go(MENU), [go]);
  switch (state.at) {
    case 'inicio': return <Intro onDone={enter} />;
    case 'menu': return <MainMenu initial={state.from} onSelect={(target) => { setOrigin(target); go(openMenuTarget(target)); }} />;
    case 'cronicas': return <StoryMode onExit={toMenu} />;
    case 'torre': return <TowerMode onExit={toMenu} />;
    case 'infierno': return <InfernoMode onExit={toMenu} />;
    case 'linea': return <OnlineScreen onExit={toMenu} />;
    case 'mapa': return <StageSelect players={state.selection.players} tones={state.selection.tones} initial={state.selection.stage} onBack={() => go({ at: 'seleccion', mode: state.mode })} onConfirm={(stage) => go(enterFight(state.mode, state.selection, stage))} />;
    case 'seleccion': return <CharacterSelect key={state.mode} mode={state.mode} onBack={toMenu} onConfirm={(selection) => go({ at: 'mapa', mode: state.mode, selection })} />;
    case 'combate': return <FightScreen config={state.config} onExit={() => { if (state.config.online) sala.leave(); toMenu(); }} onFinish={(result) => { go(finishFight(state, result)); }} />;
    case 'resultado': return state.config.online ? <OnlineResult state={state} go={go} onMenu={toMenu} /> : (
      <VictoryScreen winner={state.config.players[state.winner]} loser={state.config.players[state.winner === 0 ? 1 : 0]} won={state.config.looks?.[state.winner].tone ?? 0} fell={state.config.looks?.[state.winner === 0 ? 1 : 0].tone ?? 0} stage={state.config.stage} fatality={state.fatality} said={state.said} lost={state.lost}
        onRematch={() => go({ at: 'combate', config: { ...state.config } })} onChange={() => go({ at: 'seleccion', mode: 'versus' })} onMenu={toMenu} />
    );
    case 'movimientos': return <Screen title="Lista de movimientos" onBack={toMenu}><MoveList initial="gato" /></Screen>;
    case 'controles': return <Screen title="Controles" onBack={toMenu}><ControlsPanel /></Screen>;
    case 'opciones': return <Screen title="Opciones" onBack={toMenu}><OptionsPanel /></Screen>;
    case 'fundacion': return <FoundationScreen onBack={toMenu} />;
    case 'galeria': return <TrophyRoom onBack={toMenu} />;
    case 'creditos': return (
      <Screen title="Créditos" onBack={toMenu}>
        <div className="credits">
          <p>Idea original, historia, diseño de personajes y dibujos: el autor de EquilibrioFight.</p>
          <p>Animación, entintado, efectos, música y código: hechos para este proyecto con React, TypeScript y Three.js.</p>
          <p>Inspirado en la Fundación Deportiva Equilibrio, de Colombia: el sistema VIPER, sus símbolos y su lema.</p>
          <p>Juego en línea: PeerJS y Trystero, con sus librerías (MIT).</p>
          <p>Voces: Supertonic 3, de Supertone (código MIT, modelo OpenRAIL-M). Instrumentos: MuseScore General y FluidR3 (MIT).</p>
          <p>Gritos: grabaciones de personas de verdad. Tim Kahn y dersuperanton (CC BY 3.0); Cici Fyre, Brandon Song y los demás actores reunidos por AnyRPG, Warfork, pandaplague y UncleSigmund (CC0); NeoPhyTe (dominio público).</p>
          <p>Animales grabados de verdad: InspectorJ, GoodListener, videog y -sihiL (CC BY 3.0); Ian Fairley (CC BY); Félix Blume, foxen10, schots, straget, dauser, Bidone, frasbr, ibm5155, JoelAudio, SmallQuadruped, J0ck0, ketamineface, killyourpepe, Jordan Irwin y MediaCollege (CC0); U.S. Fish &amp; Wildlife Service, Lisa Redfern e Info-farmer (dominio público). Todas se recortaron, se afinaron y se mezclaron para el juego; la lista con enlaces está en scripts/sonido/CREDITOS.md.</p>
          <p>La letra de pincel es propia del juego. Textos en Barlow Condensed; el tailandés parte de Charm, el jawi de Rakkas y los carteles de Anton y Londrina Solid (SIL Open Font). Los trazos chinos y japoneses siguen los datos de Make Me a Hanzi (Arphic Public License).</p>
        </div>
      </Screen>
    );
  }
}
