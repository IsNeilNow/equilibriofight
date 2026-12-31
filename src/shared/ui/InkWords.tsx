import { Fragment, useLayoutEffect, useRef } from 'react';

const calm = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Un poco distinto en cada letra, siempre igual en la misma. */
const drift = (i: number, reach: number): number => reach * Math.sin(i * 2.4 + 1);

/** Cómo entra un rótulo: cada letra a golpe de brocha, o cayendo pesada desde arriba. */
export type Entrance = 'golpe' | 'cae';
interface Style { readonly duration: number; readonly frames: (i: number) => Keyframe[]; /** En qué turno entra la letra `i` de `n`. */ readonly turn: (i: number, n: number) => number }
const ENTRANCES: Readonly<Record<Entrance, Style>> = {
  golpe: {
    duration: 300,
    turn: (i) => i,
    frames: (i) => [
      { opacity: 0, scale: 2.7, rotate: `${drift(i, 26)}deg`, easing: 'cubic-bezier(.5, 0, .9, .6)' },
      { opacity: 1, scale: 1.9, rotate: `${drift(i, 16)}deg`, offset: 0.16, easing: 'cubic-bezier(.4, .1, .8, .7)' },
      { scale: 0.86, rotate: `${drift(i, -5)}deg`, offset: 0.52, easing: 'ease-out' },
      { scale: 1.07, rotate: `${drift(i, 2)}deg`, offset: 0.74, easing: 'ease-in-out' },
      { opacity: 1, scale: 1, rotate: '0deg' },
    ],
  },
  cae: {
    duration: 460,
    turn: (i, n) => Math.abs(i - (n - 1) / 2),
    frames: (i) => [
      { opacity: 0, translate: `0 ${-1.6 - (i % 3) * 0.35}em`, rotate: `${drift(i, 14)}deg`, easing: 'cubic-bezier(.55, 0, .95, .7)' },
      { opacity: 1, offset: 0.2 },
      { translate: '0 .05em', rotate: `${drift(i, -4)}deg`, offset: 0.55, easing: 'ease-out' },
      { translate: '0 -.16em', offset: 0.74, easing: 'ease-in' },
      { opacity: 1, translate: '0 0em', rotate: '0deg' },
    ],
  },
};

/** Letra de pincel que entra viva, letra por letra. La mueve el navegador fuera del hilo del juego: no le quita cuadros a la pelea. */
export function InkWords({ text, entrance = 'golpe', pace = 34, wait = 0 }: { text: string; entrance?: Entrance; /** Milisegundos entre una letra y la siguiente. */ pace?: number; /** …y antes de la primera. */ wait?: number }) {
  const line = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    if (calm()) return;
    const letters = [...(line.current?.querySelectorAll('b') ?? [])];
    const { duration, frames, turn } = ENTRANCES[entrance];
    const motions = letters.map((letter, i) => letter.animate(frames(i), { duration, delay: wait + turn(i, letters.length) * pace, fill: 'backwards' }));
    return () => { motions.forEach((motion) => { motion.cancel(); }); };
  }, [text, entrance, pace, wait]);
  // Las letras van sueltas para animarlas, pero el renglón solo se parte entre palabras.
  return <i className="letras" ref={line}>{text.split(' ').map((word, i) => <Fragment key={i}>{i > 0 && ' '}<bdi>{[...word].map((letter, k) => <b key={k}>{letter}</b>)}</bdi></Fragment>)}</i>;
}
