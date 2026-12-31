import { audio } from '../../features/audio/audioEngine';

type Move = 'arriba' | 'abajo' | 'izquierda' | 'derecha';
const ARROWS: Readonly<Record<string, Move>> = { ArrowUp: 'arriba', ArrowDown: 'abajo', ArrowLeft: 'izquierda', ArrowRight: 'derecha' };
const POLL_MS = 50;
const REPEAT_TICKS = 5;

const isFighting = (): boolean => document.querySelector('.fight') !== null && document.querySelector('.pause') === null;
const visible = (el: HTMLElement): boolean => el.offsetParent !== null && !el.hasAttribute('disabled');

/** Lleva el foco al botón más cercano en la dirección pedida. */
function moveFocus(move: Move): void {
  const scope = document.querySelector<HTMLElement>('.pause') ?? document.body;
  const buttons = [...scope.querySelectorAll<HTMLElement>('button, input')].filter(visible);
  const from = document.activeElement instanceof HTMLElement && buttons.includes(document.activeElement) ? document.activeElement : null;
  if (!from) { buttons[0]?.focus(); return; }
  const a = from.getBoundingClientRect();
  const [ax, ay] = [a.left + a.width / 2, a.top + a.height / 2];
  let best: { el: HTMLElement; score: number } | null = null;
  for (const el of buttons) {
    if (el === from) continue;
    const b = el.getBoundingClientRect();
    const [dx, dy] = [b.left + b.width / 2 - ax, b.top + b.height / 2 - ay];
    const [along, across] = move === 'arriba' ? [-dy, dx] : move === 'abajo' ? [dy, dx] : move === 'izquierda' ? [-dx, dy] : [dx, dy];
    if (along < 6) continue;
    const score = along + Math.abs(across) * 2.2;
    if (!best || score < best.score) best = { el, score };
  }
  if (!best) return;
  best.el.focus();
  best.el.scrollIntoView({ block: 'nearest' });
  audio.tick();
}

/** Menús con flechas o con control: cruceta o palanca para moverse, A/✕ acepta, B/○ vuelve, Y/△ cambia de color. Devuelve la limpieza. */
export function startNavigation(): () => void {
  const onKey = (event: KeyboardEvent): void => {
    // Esc vuelve en cualquier menú; en las escenas y las peleas abre la pausa, y al cambiar una tecla la cancela.
    if (event.code === 'Escape' && !event.repeat && !isFighting() && !document.querySelector('.scene, .pause, [data-waiting="true"]')) { document.querySelector<HTMLElement>('.back')?.click(); return; }
    const move = ARROWS[event.code];
    if (!move || isFighting() || document.querySelector('[data-waiting="true"]')) return;
    if (document.activeElement instanceof HTMLInputElement && (move === 'izquierda' || move === 'derecha')) return;
    event.preventDefault();
    moveFocus(move);
  };
  let held = '';
  let ticks = 0;
  const poll = window.setInterval(() => {
    if (isFighting()) { held = 'pelea'; return; }
    const pad = navigator.getGamepads?.().find((p) => p?.connected);
    if (!pad) return;
    const on = (i: number): boolean => pad.buttons[i]?.pressed ?? false;
    const [x = 0, y = 0] = pad.axes;
    const now = on(0) ? 'aceptar' : on(1) ? 'volver' : on(3) ? 'color' : on(12) || y < -0.6 ? 'arriba' : on(13) || y > 0.6 ? 'abajo' : on(14) || x < -0.6 ? 'izquierda' : on(15) || x > 0.6 ? 'derecha' : '';
    ticks = now === held ? ticks + 1 : 0;
    const fresh = now !== held && held !== 'pelea';
    held = now;
    if (!now) return;
    if (now === 'aceptar') { if (fresh && document.activeElement instanceof HTMLElement) document.activeElement.click(); return; }
    if (now === 'volver') { if (fresh) document.querySelector<HTMLElement>('.back, .pause__back')?.click(); return; }
    if (now === 'color') { if (fresh) document.querySelector<HTMLElement>('[data-pad="color"]')?.click(); return; }
    if (fresh || (ticks > 7 && ticks % REPEAT_TICKS === 0)) moveFocus(now as Move);
  }, POLL_MS);
  window.addEventListener('keydown', onKey);
  return () => {
    window.clearInterval(poll);
    window.removeEventListener('keydown', onKey);
  };
}
