import { audio } from '../../features/audio/audioEngine';

const SPLATS = 5;
const SPLAT_MS = 620;
let turn = 0;

/** Salpicadura de tinta donde se pulsó y golpe elástico del botón. */
function stamp(target: HTMLElement, x: number, y: number): void {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = target.getBoundingClientRect();
  const blot = document.createElement('i');
  blot.className = 'ink-tap';
  // Con teclado o control no hay puntero: la tinta cae en el centro.
  blot.style.left = `${x || box.left + box.width / 2}px`;
  blot.style.top = `${y || box.top + box.height / 2}px`;
  blot.style.setProperty('--giro', `${(turn++ * 137) % 360}deg`);
  for (let i = 0; i < SPLATS; i++) {
    const drop = document.createElement('b');
    const angle = (i / SPLATS) * Math.PI * 2 + turn;
    const reach = 46 + ((turn * 31 + i * 17) % 40);
    drop.style.setProperty('--dx', `${Math.cos(angle) * reach}px`);
    drop.style.setProperty('--dy', `${Math.sin(angle) * reach}px`);
    blot.append(drop);
  }
  document.body.append(blot);
  window.setTimeout(() => blot.remove(), SPLAT_MS);
  target.classList.remove('is-tapped');
  void target.offsetWidth;
  target.classList.add('is-tapped');
}

/** Sonido y tinta para todos los botones del juego, desde un solo sitio. Devuelve la limpieza. */
export function startFeedback(): () => void {
  const buttonOf = (event: Event): HTMLElement | null => (event.target instanceof Element ? event.target.closest<HTMLElement>('button') : null);
  let hovered: HTMLElement | null = null;
  const onOver = (event: PointerEvent): void => {
    const button = buttonOf(event);
    if (button === hovered) return;
    hovered = button;
    if (button && !button.hasAttribute('disabled')) audio.tick();
  };
  const onClick = (event: MouseEvent): void => {
    const button = buttonOf(event);
    if (!button) return;
    audio.unlock();
    // `data-tinta="no"`: zonas grandes que solo sirven para avanzar.
    if (button.dataset.tinta === 'no') return;
    stamp(button, event.detail === 0 ? 0 : event.clientX, event.detail === 0 ? 0 : event.clientY);
    // `data-sound="propio"`: la pantalla pone su sonido.
    if (button.dataset.sound === 'propio') return;
    if (button.classList.contains('back')) audio.back();
    else if (button.matches('.slant, .choice')) audio.click();
    else audio.toggle();
  };
  document.addEventListener('pointerover', onOver);
  document.addEventListener('click', onClick, true);
  return () => {
    document.removeEventListener('pointerover', onOver);
    document.removeEventListener('click', onClick, true);
  };
}
