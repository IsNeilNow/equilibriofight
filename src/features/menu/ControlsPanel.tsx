import { useEffect, useState } from 'react';
import { updateSettings, useSettings } from '../../shared/lib/settings';
import { CommandGlyphs, DevicePicker } from '../../shared/ui/CommandGlyphs';
import type { InputToken } from '../characters/types';
import { ACTION_HELP, ACTION_LABELS, ACTIONS, buttonName, DEFAULT_BINDINGS, keyName, type Action, type Bindings } from '../fight/bindings';

interface Listening { readonly player: 0 | 1; readonly action: Action }

/** Espera la siguiente tecla y la asigna. */
function useRebind(listening: Listening | null, onDone: () => void): void {
  const { bindings } = useSettings();
  useEffect(() => {
    if (!listening) return;
    const capture = (event: KeyboardEvent): void => {
      event.preventDefault();
      event.stopPropagation();
      if (event.code !== 'Escape') {
        const next = bindings.map((b, i) => (i === listening.player ? { ...b, [listening.action]: event.code } : b)) as [Bindings, Bindings];
        updateSettings({ bindings: next });
      }
      onDone();
    };
    window.addEventListener('keydown', capture, true);
    return () => window.removeEventListener('keydown', capture, true);
  }, [listening, bindings, onDone]);
}

const KEY_ROWS = [
  ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0'], ['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU', 'KeyI', 'KeyO', 'KeyP'],
  ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon'], ['KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN', 'KeyM', 'Comma', 'Period', 'Slash'],
] as const;
const NUMPAD_ROWS = [['Numpad7', 'Numpad8', 'Numpad9'], ['Numpad4', 'Numpad5', 'Numpad6'], ['Numpad1', 'Numpad2', 'Numpad3']] as const;
const SHORT: Readonly<Record<Action, string>> = { UP: 'Saltar', LEFT: '← Mover', DOWN: 'Agachar', RIGHT: 'Mover →', LP: 'Puño lig.', HP: 'Puño fte.', LK: 'Patada lig.', HK: 'Patada fte.', TH: 'Agarre', BL: 'Bloqueo', SP: 'Especial', TA: 'Burla' };

/** Teclado dibujado: cada tecla asignada lleva escrito lo que hace. */
function KeyboardMap({ bindings, player }: { bindings: Bindings; player: 0 | 1 }) {
  const cell = (code: string) => {
    const action = ACTIONS.find((a) => bindings[a] === code);
    return <li key={code} data-action={action ? (['UP', 'DOWN', 'LEFT', 'RIGHT'].includes(action) ? 'dir' : action.toLowerCase()) : undefined}><b>{keyName(code).replace('Digit', '').replace('Num ', '')}</b>{action && <small>{SHORT[action]}</small>}</li>;
  };
  const pad = player === 1;
  return (
    <div className="keyboard" role="img" aria-label={`Teclado del jugador ${player + 1}`}>
      {pad && <div className="keyboard__arrows"><ol>{cell('ArrowUp')}</ol><ol>{cell('ArrowLeft')}{cell('ArrowDown')}{cell('ArrowRight')}</ol><p>Flechas</p></div>}
      <div>{(pad ? NUMPAD_ROWS : KEY_ROWS).map((row, i) => <ol key={row[0]} style={{ marginLeft: pad ? 0 : i * 14 }}>{row.map(cell)}</ol>)}{pad && <p>Teclado numérico (o la fila 1 a 9)</p>}</div>
    </div>
  );
}

const PAD_SPOTS: readonly { readonly action: Action; readonly x: number; readonly y: number; readonly side: 'izq' | 'der' }[] = [
  { action: 'TA', x: 132, y: 34, side: 'izq' }, { action: 'BL', x: 132, y: 66, side: 'izq' }, { action: 'UP', x: 142, y: 128, side: 'izq' }, { action: 'LEFT', x: 118, y: 152, side: 'izq' }, { action: 'RIGHT', x: 166, y: 152, side: 'izq' }, { action: 'DOWN', x: 142, y: 176, side: 'izq' },
  { action: 'SP', x: 368, y: 34, side: 'der' }, { action: 'TH', x: 368, y: 66, side: 'der' }, { action: 'HP', x: 358, y: 122, side: 'der' }, { action: 'LP', x: 328, y: 152, side: 'der' }, { action: 'HK', x: 388, y: 152, side: 'der' }, { action: 'LK', x: 358, y: 182, side: 'der' },
];
/** Control dibujado con el nombre de cada botón. */
function GamepadMap({ device }: { device: 'xbox' | 'playstation' }) {
  const list = (side: 'izq' | 'der') => (
    <ul className={`pad__list pad__list--${side}`}>
      {PAD_SPOTS.filter((s) => s.side === side).map(({ action }) => <li key={action}><kbd className={`glyph__key glyph__key--${['UP', 'DOWN', 'LEFT', 'RIGHT'].includes(action) ? 'dir' : action.toLowerCase()}`} data-pad="true">{buttonName(action, device)}</kbd><span>{ACTION_LABELS[action]}</span></li>)}
    </ul>
  );
  return (
    <div className="pad">
      {list('izq')}
      <svg viewBox="0 0 500 300" role="img" aria-label="Control con sus botones">
        <path className="pad__body" d="M120 92c40-14 220-14 260 0 42 12 74 92 82 146 5 36-34 48-60 20l-44-48H142l-44 48c-26 28-65 16-60-20 8-54 40-134 82-146z" />
        <circle className="pad__stick" cx="196" cy="214" r="25" /><circle className="pad__stick" cx="304" cy="214" r="25" /><rect className="pad__mid" x="222" y="120" width="56" height="26" rx="8" /><text x="250" y="138" className="pad__start">PAUSA</text>
        {PAD_SPOTS.map(({ action, x, y }) => {
          const dir = ['UP', 'DOWN', 'LEFT', 'RIGHT'].includes(action);
          const wide = y < 80;
          return <g key={action} className={`pad__btn pad__btn--${dir ? 'dir' : action.toLowerCase()}`}>{wide ? <rect x={x - 38} y={y - 14} width="76" height="28" rx="9" /> : <circle cx={x} cy={y} r={dir ? 14 : 17} />}<text x={x} y={y + 6}>{buttonName(action, device)}</text></g>;
        })}
      </svg>
      {list('der')}
    </div>
  );
}

const TIPS: readonly { readonly name: string; readonly text: string; readonly steps: readonly (readonly InputToken[])[] }[] = [
  { name: 'Especial fácil', text: 'Son seis distintos: solo, adelante, atrás, abajo, abajo y adelante, abajo y atrás.', steps: [['SP']] },
  { name: 'Especial EX', text: 'Mantén el bloqueo al lanzarlo. Cuesta 1 barra.', steps: [['BL', 'SP']] },
  { name: 'Modo MAX', text: 'A la vez. Cuesta 1 barra y dura 9 segundos.', steps: [['BL', 'TH']] },
  { name: 'Definitivo', text: 'A la vez, con las 3 barras llenas.', steps: [['HP', 'HK']] },
  { name: 'Cortar un combo', text: 'Mientras te golpean. Cuesta 2 barras.', steps: [['F', 'BL']] },
  { name: 'Pega donde duele', text: 'Una parte herida recibe hasta 40 % más. Si golpeas con un brazo o una pierna herida, pegas hasta 40 % menos.', steps: [] },
  { name: 'Carrera', text: 'Dos toques seguidos, también hacia atrás.', steps: [['F'], ['F']] },
];

export function ControlsPanel() {
  const { bindings, device } = useSettings();
  const [listening, setListening] = useState<Listening | null>(null);
  useRebind(listening, () => setListening(null));
  const pad = device === 'xbox' || device === 'playstation';
  const player: 0 | 1 = device === 'teclado2' ? 1 : 0;
  return (
    <div className="controls">
      <DevicePicker />
      {pad ? <GamepadMap device={device} /> : <KeyboardMap bindings={bindings[player]} player={player} />}
      <div className="controls__grid">
        <ul className="controls__keys">
          {ACTIONS.map((action) => {
            const waiting = listening?.player === player && listening.action === action;
            return (
              <li key={action}>
                {pad ? <kbd className="keycap">{buttonName(action, device)}</kbd> : <button type="button" className="keycap" data-waiting={waiting} title="Cambiar esta tecla" onClick={() => setListening({ player, action })}>{waiting ? 'Pulsa…' : keyName(bindings[player][action])}</button>}
                <span><strong>{ACTION_LABELS[action]}</strong>{ACTION_HELP[action]}</span>
              </li>
            );
          })}
        </ul>
        <div className="controls__tips">
          <h2>Técnicas que usan varias teclas</h2>
          <ul>{TIPS.map((tip) => <li key={tip.name}><CommandGlyphs commands={[tip.steps]} /><span><strong>{tip.name}</strong>{tip.text}</span></li>)}</ul>
          {pad ? <p>Conecta el control y pulsa un botón: el juego lo detecta solo. El primero es del jugador 1 y el segundo, del jugador 2.</p>
            : <p>Haz clic en una tecla de la izquierda para cambiarla. <button type="button" className="tool" onClick={() => updateSettings({ bindings: DEFAULT_BINDINGS })}>Restaurar teclas</button></p>}
        </div>
      </div>
    </div>
  );
}
