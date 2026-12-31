import { useEffect, useRef, useState, type RefObject } from 'react';
import { getSettings, goreLook } from '../../shared/lib/settings';
import { Choices } from '../../shared/ui/controls';
import { VersusSplash } from '../flow/VersusSplash';
import type { Report } from '../rendering/FightRenderer';
import { FightSession, type DummyBehavior, type FightConfig, type FightResult, type TrainingOptions } from './FightSession';
import { Hud } from './Hud';
import { PauseMenu } from './PauseMenu';
import { SentenceOverlay } from './SentenceOverlay';
import { useSentenceSequence } from './useSentenceSequence';
import type { Blow } from '../combat/sentencia';
import { useNoInterruptions } from '../progreso/desbloqueo';
import { useAnnouncer } from '../audio/useAnnouncer';

declare global {
  interface Window { __fight?: FightSession }
}

/** Crea la sesión al montar y la destruye al salir. Los callbacks siempre apuntan a la última versión. */
function useFightSession(container: RefObject<HTMLDivElement | null>, config: FightConfig, onPause: () => void, onFinish: (result: FightResult) => void, onReady: () => void, onProgress: Report): FightSession | null {
  const [session, setSession] = useState<FightSession | null>(null);
  const callbacks = useRef({ onPause, onFinish, onReady, onProgress });
  useEffect(() => { callbacks.current = { onPause, onFinish, onReady, onProgress }; });
  useEffect(() => {
    if (!container.current) return;
    const settings = getSettings();
    const { bindings, dismember } = settings;
    const created = new FightSession({
      container: container.current, config, bindings, dismember, gore: goreLook(settings), fatalities: settings.fatalities, cinematics: settings.cinematics,
      onPause: () => callbacks.current.onPause(), onFinish: (result) => callbacks.current.onFinish(result),
      onReady: () => callbacks.current.onReady(), onProgress: (part, what) => callbacks.current.onProgress(part, what),
    });
    window.__fight = created;
    setSession(created);
    return () => {
      created.dispose();
      setSession(null);
      delete window.__fight;
    };
  }, [container, config]);
  return session;
}

const DUMMIES: readonly { value: DummyBehavior; label: string }[] = [
  { value: 'quieto', label: 'Quieto' }, { value: 'agachado', label: 'Agachado' }, { value: 'saltar', label: 'Salta' },
  { value: 'bloquear', label: 'Bloquea' }, { value: 'bloquear-tras-golpe', label: 'Bloquea tras golpe' }, { value: 'cpu', label: 'Pelea' },
];
const ON_OFF = [{ value: 'si', label: 'Sí' }, { value: 'no', label: 'No' }] as const;

function TrainingPanel({ options, onChange }: { options: TrainingOptions; onChange: (options: TrainingOptions) => void }) {
  return (
    // Al soltar el botón se le quita el foco: si no, la siguiente tecla de la pelea lo vuelve a apretar.
    <aside className="training" onClick={() => (document.activeElement as HTMLElement | null)?.blur()}>
      <Choices label="Rival" options={DUMMIES} value={options.dummy} onChange={(dummy) => onChange({ ...options, dummy })} />
      <Choices label="Ver cajas" options={ON_OFF} value={options.boxes ? 'si' : 'no'} onChange={(v) => onChange({ ...options, boxes: v === 'si' })} />
      <Choices label="Vida infinita" options={ON_OFF} value={options.infiniteHealth ? 'si' : 'no'} onChange={(v) => onChange({ ...options, infiniteHealth: v === 'si' })} />
    </aside>
  );
}

/** Con qué se sacude el cuadro: mayúscula si el golpe fue de los fuertes, y otra letra que la del anterior. */
const shakeOf = (blow: Blow | null): string | undefined => { const letter = blow ? (blow.id % 2 ? 'a' : 'b') : undefined; return blow?.strong ? letter?.toUpperCase() : letter; };

export function FightScreen({ config, onFinish, onExit, exitLabel = 'Salir al menú' }: { config: FightConfig; exitLabel?: string; onFinish: (result: FightResult) => void; onExit: () => void }) {
  useNoInterruptions();
  const container = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const [training, setTraining] = useState<TrainingOptions>({ dummy: 'quieto', boxes: true, infiniteHealth: true });
  const [ready, setReady] = useState(false);
  const [splash, setSplash] = useState(true);
  const [load, setLoad] = useState<{ readonly part: number; readonly what: string }>({ part: 0, what: 'Trayendo los dibujos' });
  const session = useFightSession(container, config, () => { if (!splash) setPaused((p) => !p); }, onFinish, () => setReady(true), (part, what) => setLoad({ part, what }));
  const me = config.online?.net.side ?? 0;
  const isTraining = config.mode === 'practica';
  const sentence = useSentenceSequence(session);
  useAnnouncer(session, sentence, config);

  useEffect(() => session?.setPaused(paused), [session, paused]);
  useEffect(() => { if (isTraining) session?.setTraining(training); }, [session, training, isTraining]);

  useEffect(() => { setReady(false); setSplash(true); setLoad((now) => ({ ...now, part: 0 })); }, [config]);
  useEffect(() => { if (!splash) session?.begin(); }, [splash, session]);

  const restart = (): void => {
    session?.restart();
    setPaused(false);
  };
  return (
    <main className="fight">
      <div className="fight__canvas" ref={container} data-sacude={shakeOf(sentence.blow)} />
      {splash && <VersusSplash quiet={config.mode === 'practica' || config.online !== undefined || config.rules?.merciful === true} players={config.players} stage={config.stage} looks={config.looks} label={config.label} load={load} ready={ready} onDone={() => setSplash(false)} />}
      {session && !paused && !splash && <Hud session={session} training={isTraining ? <TrainingPanel options={training} onChange={setTraining} /> : null} filming={sentence.phase !== 'idle'} />}
      {!paused && !splash && <SentenceOverlay sentence={sentence} config={config} />}
      {!paused && !splash && <button type="button" className="fight__pause" onClick={() => setPaused(true)}>{config.online ? 'Menú' : 'Pausa'} <kbd>Esc</kbd></button>}
      {paused && <PauseMenu character={config.players[me]} tone={config.looks?.[me].tone} onResume={() => setPaused(false)} onRestart={config.oneTake ? undefined : restart} onExit={onExit} exitLabel={config.online ? 'Abandonar la pelea' : exitLabel} online={!!config.online} />}
    </main>
  );
}
