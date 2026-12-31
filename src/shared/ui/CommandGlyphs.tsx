import type { Command, InputToken } from '../../features/characters/types';
import { ACTION_LABELS, buttonName, keyName, type Action } from '../../features/fight/bindings';
import { updateSettings, useSettings, type InputDevice, type Settings } from '../lib/settings';

const ARROWS: Readonly<Partial<Record<InputToken, string>>> = { F: '→', B: '←', D: '↓', U: '↑' };
/** Los comandos se explican mirando a la derecha; del otro lado se invierten. */
const DIRECTIONS: Readonly<Partial<Record<InputToken, { readonly action: Action; readonly word: string }>>> = {
  F: { action: 'RIGHT', word: 'Adelante' }, B: { action: 'LEFT', word: 'Atrás' }, D: { action: 'DOWN', word: 'Abajo' }, U: { action: 'UP', word: 'Arriba' },
};
export const DEVICES: readonly { readonly id: InputDevice; readonly label: string }[] = [
  { id: 'teclado1', label: 'Teclado J1' }, { id: 'teclado2', label: 'Teclado J2' }, { id: 'xbox', label: 'Control Xbox' }, { id: 'playstation', label: 'Control PlayStation' },
];

const actionOf = (token: InputToken): Action => DIRECTIONS[token]?.action ?? (token as Action);
export const wordOf = (token: InputToken): string => DIRECTIONS[token]?.word ?? ACTION_LABELS[token as Action];

/** Lo que hay que pulsar de verdad en el dispositivo elegido: «I», «Num 2», «Y», «△»… */
function physical(token: InputToken, { device, bindings }: Settings): string {
  const action = actionOf(token);
  if (device === 'teclado1') return keyName(bindings[0][action]);
  if (device === 'teclado2') return keyName(bindings[1][action]);
  return ARROWS[token] ?? buttonName(action, device);
}

function Glyph({ token, wordy = false }: { token: InputToken; wordy?: boolean }) {
  const settings = useSettings();
  const arrow = ARROWS[token];
  const text = physical(token, settings);
  return (
    <span className="glyph" title={`${wordOf(token)}: ${text}`}>
      <kbd className={`glyph__key glyph__key--${arrow ? 'dir' : token.toLowerCase()}`} data-pad={settings.device === 'xbox' || settings.device === 'playstation'}>{text}</kbd>
      <small>{wordy ? wordOf(token) : arrow && arrow !== text ? arrow : wordy ? '' : arrow ? '' : token}</small>
    </span>
  );
}

const describe = (commands: readonly Command[]): string => commands.map((c) => c.map((s) => s.map(wordOf).join(' más ')).join(', ')).join('; luego ');

/** Versión corta para las filas: solo las teclas, en orden. */
export function CommandGlyphs({ commands }: { commands: readonly Command[] }) {
  if (commands.length === 0) return <span className="command command--none">Automático</span>;
  return (
    <span className="command" role="img" aria-label={describe(commands)}>
      {commands.flatMap((command, c) => command.map((step, s) => (
        <span className="command__step" key={`${c}-${s}-${step.join('+')}`}>{step.map((token) => <Glyph key={token} token={token} />)}</span>
      )))}
    </span>
  );
}

/** Versión explicada: qué tecla es, qué hace y en qué orden va. */
export function CommandSteps({ commands }: { commands: readonly Command[] }) {
  const settings = useSettings();
  if (commands.length === 0) return null;
  const steps = commands.flat();
  const spoken = steps.map((step) => step.map((t) => `${physical(t, settings)} (${wordOf(t).toLowerCase()})`).join(' + ')).join(', luego ');
  return (
    <div className="howto">
      <ol>
        {steps.map((step, i) => <li key={`${i}-${step.join('+')}`}>{step.map((token, k) => <span key={token}>{k > 0 && <b>+</b>}<Glyph token={token} wordy /></span>)}</li>)}
      </ol>
      <p>{steps.some((s) => s.length > 1) ? 'Pulsa: ' : steps.length > 1 ? 'Pulsa una tras otra: ' : 'Pulsa '}{spoken}.{commands.flat(2).some((t) => t === 'F' || t === 'B') && ' Si miras a la izquierda, adelante y atrás se invierten.'}</p>
    </div>
  );
}

export function DevicePicker() {
  const { device } = useSettings();
  return (
    <div className="devices" role="group" aria-label="Mostrar las teclas de">
      {DEVICES.map((d) => <button key={d.id} type="button" aria-pressed={d.id === device} onClick={() => updateSettings({ device: d.id })}>{d.label}</button>)}
    </div>
  );
}
