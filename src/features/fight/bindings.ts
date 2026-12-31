import { BIT, type InputMask } from '../combat/input';

export const ACTIONS = ['UP', 'LEFT', 'DOWN', 'RIGHT', 'LP', 'HP', 'LK', 'HK', 'TH', 'BL', 'SP', 'TA'] as const;
export type Action = (typeof ACTIONS)[number];
/** Tecla (KeyboardEvent.code) asignada a cada acción. */
export type Bindings = Readonly<Record<Action, string>>;

export const ACTION_LABELS: Readonly<Record<Action, string>> = {
  UP: 'Saltar', LEFT: 'Izquierda', DOWN: 'Agacharse', RIGHT: 'Derecha', LP: 'Puño ligero', HP: 'Puño fuerte',
  LK: 'Patada ligera', HK: 'Patada fuerte', TH: 'Agarre', BL: 'Bloqueo', SP: 'Especial', TA: 'Burla',
};

export const DEFAULT_BINDINGS: readonly [Bindings, Bindings] = [
  { UP: 'KeyW', LEFT: 'KeyA', DOWN: 'KeyS', RIGHT: 'KeyD', LP: 'KeyU', HP: 'KeyI', LK: 'KeyO', HK: 'KeyP', TH: 'KeyJ', BL: 'KeyK', SP: 'KeyL', TA: 'KeyH' },
  { UP: 'ArrowUp', LEFT: 'ArrowLeft', DOWN: 'ArrowDown', RIGHT: 'ArrowRight', LP: 'Numpad1', HP: 'Numpad2', LK: 'Numpad4', HK: 'Numpad5', TH: 'Numpad7', BL: 'Numpad8', SP: 'Numpad9', TA: 'Numpad3' },
];

const KEY_NAMES: Readonly<Record<string, string>> = {
  ArrowUp: '↑', ArrowLeft: '←', ArrowDown: '↓', ArrowRight: '→', Space: 'Espacio', Semicolon: 'Ñ', Comma: ',', Period: '.', Slash: '-', Enter: 'Enter', Backspace: 'Borrar', ShiftLeft: 'Shift izq', ShiftRight: 'Shift der',
};
export const keyName = (code: string): string => KEY_NAMES[code] ?? code.replace(/^Key|^Digit/, '').replace('Numpad', 'Num ');

/** Sin teclado numérico: la fila de números 1-9 funciona igual para el jugador 2. */
const digitAlias = (code: string): string | null => (code.startsWith('Digit') ? code.replace('Digit', 'Numpad') : null);

/** Botón estándar del Gamepad API para cada acción y cómo se llama en cada control. */
export const GAMEPAD_BUTTONS: Readonly<Record<Action, { readonly index: number; readonly xbox: string; readonly playstation: string }>> = {
  UP: { index: 12, xbox: '↑', playstation: '↑' }, DOWN: { index: 13, xbox: '↓', playstation: '↓' }, LEFT: { index: 14, xbox: '←', playstation: '←' }, RIGHT: { index: 15, xbox: '→', playstation: '→' },
  LP: { index: 2, xbox: 'X', playstation: '□' }, HP: { index: 3, xbox: 'Y', playstation: '△' }, LK: { index: 0, xbox: 'A', playstation: '✕' }, HK: { index: 1, xbox: 'B', playstation: '○' },
  BL: { index: 4, xbox: 'LB', playstation: 'L1' }, TH: { index: 5, xbox: 'RB', playstation: 'R1' }, TA: { index: 6, xbox: 'LT', playstation: 'L2' }, SP: { index: 7, xbox: 'RT', playstation: 'R2' },
};
export const buttonName = (action: Action, device: 'xbox' | 'playstation'): string => GAMEPAD_BUTTONS[action][device];

/** Qué hace cada acción, en una frase. */
export const ACTION_HELP: Readonly<Record<Action, string>> = {
  UP: 'Salta. Hacia atrás te repliegas, cada quien a su manera.', LEFT: 'Camina. Dos toques: carrera corta.', DOWN: 'Se agacha y esquiva golpes altos.', RIGHT: 'Camina. Dos toques: carrera corta.',
  LP: 'Golpe rápido, abre los combos.', HP: 'Golpe lento que quita más vida.', LK: 'Patada rápida de media distancia.', HK: 'Patada larga y potente.',
  TH: 'Sujeta y lanza; no se puede bloquear.', BL: 'Cubre los golpes mientras lo mantengas.', SP: 'Técnica propia; cambia con la dirección.', TA: 'Provoca y carga energía.',
};
const START_BUTTON = 9;
const STICK_DEADZONE = 0.45;

/** Lee teclado y mandos. Es la única frontera entre el navegador y la simulación. */
export class InputReader {
  private readonly down = new Set<string>();
  private startHeld = false;

  constructor(private readonly bindings: readonly [Bindings, Bindings], private readonly onPause: () => void) {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.clear);
  }

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (event.code === 'Escape') {
      event.preventDefault();
      if (!event.repeat) this.onPause();
      return;
    }
    const code = digitAlias(event.code) ?? event.code;
    if (!this.bindings.some((b) => Object.values(b).includes(code))) return;
    event.preventDefault();
    this.down.add(code);
  };
  private readonly onKeyUp = (event: KeyboardEvent): void => {
    this.down.delete(digitAlias(event.code) ?? event.code);
  };
  readonly clear = (): void => this.down.clear();

  read(player: 0 | 1): InputMask {
    let mask = 0;
    for (const action of ACTIONS) if (this.down.has(this.bindings[player][action])) mask |= BIT[action];
    return mask | this.readGamepad(player);
  }

  private readGamepad(player: 0 | 1): InputMask {
    const pad = navigator.getGamepads?.().filter((p) => p?.connected)[player];
    if (!pad) return 0;
    let mask = 0;
    for (const action of ACTIONS) if (pad.buttons[GAMEPAD_BUTTONS[action].index]?.pressed) mask |= BIT[action];
    const [x = 0, y = 0] = pad.axes;
    if (x < -STICK_DEADZONE) mask |= BIT.LEFT;
    if (x > STICK_DEADZONE) mask |= BIT.RIGHT;
    if (y < -STICK_DEADZONE) mask |= BIT.UP;
    if (y > STICK_DEADZONE) mask |= BIT.DOWN;
    const start = pad.buttons[START_BUTTON]?.pressed ?? false;
    if (start && !this.startHeld && player === 0) this.onPause();
    if (player === 0) this.startHeld = start;
    return mask;
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.clear);
  }
}
