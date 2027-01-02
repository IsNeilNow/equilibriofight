import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { propUrl } from '../../../shared/lib/assets';
import { getSettings, updateSettings, useSettings, type Reading } from '../../../shared/lib/settings';
import { SlantButton } from '../../../shared/ui/controls';
import { audio } from '../../audio/audioEngine';
import { getCharacter } from '../../characters';
import { useNoInterruptions } from '../../progreso/desbloqueo';
import type { Step } from '../cronicas/tipos';
import { Bust, PersonBust } from './Bust';
import { Director } from './Director';
import { ScenePlayer, voiceRate, type Line, type SceneView } from './ScenePlayer';
import { LastPage, MomentPlate, WorldPlate } from './Hoja';
import { LinePace, paceOf } from './ritmo';
import { Pagina } from './Pagina';
import { Vineta } from './Vineta';

const LETTERS_PER_SECOND = 48;
const BLIP_EVERY = 3;
const TICK_MS = 50;
/** Dos avances seguidos más rápido que esto son un botón atorado, no una decisión. */
const MIN_GAP_MS = 110;
const EMPTY: SceneView = { line: null, prop: null, title: null, page: null, sheet: null, world: null, plate: null, comic: null, waiting: false, covered: true, flash: 0, log: [], done: false };
const noop = (): void => undefined;
const nothing = (): (() => void) => noop;

/** Lo que tarda en irse una página o una lámina: lo mismo que lo nuevo en entrar. */
const PART_MS = 520;
/** Lo que acaba de quitarse, mientras se va. */
function useParting<T>(now: T | null, key: string | number | null): T | null {
  const [old, setOld] = useState<T | null>(null);
  const last = useRef(now);
  // Antes de pintar: si no, habría un cuadro vacío entre una página y la siguiente.
  useLayoutEffect(() => {
    setOld(last.current);
    const timer = window.setTimeout(() => setOld(null), PART_MS);
    return () => window.clearTimeout(timer);
  }, [key]);
  useLayoutEffect(() => { last.current = now; });
  return old;
}

/** Escribe la línea letra a letra, con la voz del animal. */
function useTyping(line: Line | null): { shown: number; complete: () => void } {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    setShown(0);
    if (!line) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setShown(line.text.length); return; }
    const started = performance.now();
    let last = 0;
    // Con voz grabada el texto va a su paso; sin ella, suena un toque por letra.
    const pace = line.seconds > 0 ? paceOf(line.text.length, line.seconds) : LETTERS_PER_SECOND;
    const timer = window.setInterval(() => {
      const count = Math.min(line.text.length, Math.floor(((performance.now() - started) / 1000) * pace));
      if (line.seconds === 0 && Math.floor(count / BLIP_EVERY) !== Math.floor(last / BLIP_EVERY) && line.speaker && /\p{L}/u.test(line.text[count - 1] ?? '')) audio.effect('mover', { gain: 0.32, rate: 0.6 + voiceRate(line.speaker) * 0.55 });
      last = count;
      // `complete` pudo adelantarse: nunca se borra texto ya mostrado.
      setShown((old) => Math.max(old, count));
      if (count >= line.text.length) window.clearInterval(timer);
    }, 33);
    return () => window.clearInterval(timer);
    // La misma línea puede recibir su voz tarde: eso no borra lo escrito.
  }, [line?.id]);
  return { shown, complete: () => setShown(line?.text.length ?? 0) };
}

function Log({ lines, onClose }: { lines: readonly Line[]; onClose: () => void }) {
  const end = useRef<HTMLDivElement>(null);
  // Con llaves: algunos navegadores devuelven una promesa y React la tomaría por la limpieza.
  useEffect(() => { void end.current?.scrollIntoView(); }, []);
  return (
    <div className="pause scene__log" role="dialog" aria-modal="true" aria-label="Lo que ya se dijo">
      <h2>Lo que ya se dijo</h2>
      <div className="scene__lines" tabIndex={0}>
        {lines.map((line) => <p key={line.id} data-narration={line.name === null}>{line.name && <b>{line.name}</b>}{line.text}</p>)}
        <div ref={end} />
      </div>
      <SlantButton icon="volver" tone="principal" autoFocus onClick={onClose}>Volver a la escena</SlantButton>
    </div>
  );
}

/** Cómo avanzan las historias. Se guarda: la próxima escena ya sale así. */
export function ReadingSwitch({ value, onPick }: { readonly value: Reading; readonly onPick: (reading: Reading) => void }) {
  return (
    <span className="scene__modo" role="group" aria-label="Cómo avanza la historia">
      {([['auto', 'Automático'], ['clic', 'Con clic']] as const).map(([id, label]) => <button key={id} type="button" aria-pressed={value === id} onClick={() => onPick(id)}>{label}</button>)}
    </span>
  );
}

interface SceneScreenProps { /** De qué paquete salen las voces: una crónica, `torre-gato`, `infierno`… */ readonly chronicle?: string; readonly steps: readonly Step[]; readonly label: string; /** `skipped` = se saltó alguna parte. */ readonly onDone: (skipped: boolean) => void; readonly onExit: () => void }

/** Escena animada de la historia, con su caja de diálogo, modo automático, historial y pausa. */
export function SceneScreen({ chronicle, steps, label, onDone, onExit }: SceneScreenProps) {
  useNoInterruptions();
  const container = useRef<HTMLDivElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const finish = useRef(onDone);
  const lastPress = useRef(0);
  const [player, setPlayer] = useState<ScenePlayer | null>(null);
  const skipped = useRef(false);
  const skip = (): void => { skipped.current = true; player?.skip(); };
  const reading = useSettings().reading ?? 'auto';
  const auto = reading === 'auto';
  const [panel, setPanel] = useState<'historial' | 'pausa' | null>(null);
  useEffect(() => { finish.current = onDone; });
  useEffect(() => {
    if (!container.current) return;
    const director = new Director(container.current);
    const created = new ScenePlayer(director, steps, () => finish.current(skipped.current), chronicle ?? null, () => getSettings().reading === 'clic');
    setPlayer(created);
    void created.play();
    return () => { created.dispose(); director.dispose(); };
  }, [steps, chronicle]);
  const view = useSyncExternalStore(player?.subscribe ?? nothing, player?.getView ?? (() => EMPTY));
  const { line, prop, comic, plate } = view;
  const plateKey = plate && plate.id + plate.moment;
  const pastComic = useParting(comic, comic?.id ?? null);
  const pastPlate = useParting(plate, plateKey);
  // En una sola lista: la página que se va sigue siendo el mismo elemento y no vuelve a empezar su movimiento.
  const comics = [...(pastComic && pastComic.id !== comic?.id ? [pastComic] : []), ...(comic ? [comic] : [])];
  const plates = [...(pastPlate && pastPlate.id + pastPlate.moment !== plateKey ? [pastPlate] : []), ...(plate ? [plate] : [])];
  const { shown, complete } = useTyping(line);
  const typed = line !== null && shown >= line.text.length;

  const pace = useRef<LinePace | null>(null);
  const [heard, setHeard] = useState(false);

  const press = (): void => {
    const now = performance.now();
    if (now - lastPress.current < MIN_GAP_MS) return;
    lastPress.current = now;
    if (line && !typed) complete();
    else if (!line || (pace.current?.ask(audio.lineLeft) ?? true)) player?.advance();
  };
  useEffect(() => {
    setHeard(false);
    pace.current = line && new LinePace(line.text.length, line.seconds);
  }, [line]);
  useEffect(() => {
    if (panel || !line) return;
    const timer = window.setInterval(() => {
      if (document.hidden || !pace.current) return;
      const go = pace.current.tick(TICK_MS, audio.lineLeft, typed, auto);
      setHeard(pace.current.over);
      if (go) { window.clearInterval(timer); player?.advance(); }
    }, TICK_MS);
    return () => window.clearInterval(timer);
  }, [auto, panel, line, typed, player]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.code === 'Escape') setPanel((p) => (p ? null : 'pausa'));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  useEffect(() => { if (!panel) next.current?.focus(); }, [panel]);
  useEffect(() => player?.hold(panel !== null), [player, panel]);

  // Los secundarios que hablan desde fuera van a la derecha: del otro lado de quien protagoniza.
  const side = line?.speaker ? (line.speaker.x > 0 ? 'der' : 'izq') : line?.person ? 'der' : 'izq';
  const color = line?.speaker ? getCharacter(line.speaker.id).palette.aura : '#ffd12b';
  return (
    <main className="scene" aria-label={label}>
      <div className="scene__canvas" ref={container} aria-hidden="true" />
      <div className="scene__bars" aria-hidden="true" />
      {view.page && <Vineta panels={view.page.panels} text={view.page.text} />}
      {view.flash > 0 && <div className="scene__flash" key={view.flash} aria-hidden="true" />}
      <div className="scene__cover" data-on={view.covered} aria-hidden="true" />
      {comics.map((page) => <Pagina key={page.id} page={page} parting={page === comic ? undefined : comic || plate ? 'tapa' : 'funde'} />)}
      {plates.map((one) => <MomentPlate key={one.id + one.moment} {...one} parting={one === plate ? undefined : plate ? 'tapa' : 'funde'} />)}
      {prop && <figure className="scene__prop"><img src={propUrl(prop.id)} alt="" />{prop.text && <figcaption>{prop.text}</figcaption>}</figure>}
      {view.sheet && <LastPage key={view.sheet.text} id={view.sheet.id} text={view.sheet.text} />}
      {view.world && <WorldPlate key={view.world.id} id={view.world.id} title={view.world.title} />}
      {view.title && <h1 className="scene__title" key={view.title}>{view.title}</h1>}
      <button ref={next} type="button" className="scene__next" data-tinta="no" autoFocus aria-label="Seguir" onClick={press} />
      {line && (
        <section className="scene__box" key={line.name ?? 'narra'} data-narration={line.name === null} data-tone={line.tone} data-side={side} data-bust={line.portrait} style={{ '--voz': color } as React.CSSProperties} aria-live="polite">
          {line.person && <PersonBust key={line.person} person={line.person} emotion={line.emotion} tone={line.tone} side={side} sign={line.sign} />}
          {line.portrait && line.speaker && !line.person && <Bust key={line.speaker.slot} cast={line.speaker} emotion={line.emotion} tone={line.tone} sign={line.sign} letter={line.text[shown - 1] ?? ''} talking={!typed} />}
          {line.name && <h2>{line.name}</h2>}
          {/* El texto completo ocupa su sitio desde el principio: las líneas no saltan al escribirse. */}
          <p aria-label={line.text}><span aria-hidden="true">{line.text.slice(0, shown)}</span><i aria-hidden="true">{line.text.slice(shown)}</i></p>
          {typed && heard && !auto && <b className="scene__more" aria-hidden="true" />}
        </section>
      )}
      {(view.waiting || (typed && heard && !auto)) && !panel && <p className="scene__hint" aria-hidden="true">Clic, <kbd>Espacio</kbd> o <kbd>Enter</kbd> para seguir</p>}
      <nav className="scene__tools" aria-label="Escena">
        <ReadingSwitch value={reading} onPick={(picked) => { updateSettings({ reading: picked }); if (picked === 'auto' && view.waiting) player?.advance(); next.current?.focus(); }} />
        <button type="button" onClick={() => setPanel('historial')}>Historial</button>
        <button type="button" onClick={skip}>Saltar</button>
        <button type="button" onClick={() => setPanel('pausa')}>Pausa <kbd>Esc</kbd></button>
      </nav>
      {panel === 'historial' && <Log lines={view.log} onClose={() => setPanel(null)} />}
      {panel === 'pausa' && (
        <div className="pause" role="dialog" aria-modal="true" aria-label="Pausa">
          <h2>Pausa</h2>
          <div className="pause__menu">
            <SlantButton tone="principal" autoFocus onClick={() => setPanel(null)}>Seguir viendo</SlantButton>
            <SlantButton onClick={skip}>Saltar la escena</SlantButton>
            <SlantButton onClick={onExit}>Salir</SlantButton>
          </div>
        </div>
      )}
    </main>
  );
}
