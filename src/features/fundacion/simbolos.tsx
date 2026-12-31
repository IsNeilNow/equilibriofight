import { useEffect, useRef, useState } from 'react';
import { coverUrl } from '../../shared/lib/assets';

const INK = '#17121c';

/** La cobra: escudo del sistema VIPER. */
export function Cobra() {
  return (
    <svg viewBox="0 0 240 260" role="img" aria-label="Cobra erguida, lista para agarrar y golpear">
      <path d="M54 236c40 14 118 14 142-4 16-14-8-30-60-30-46 0-74-10-70-34 4-22 40-24 62-34 14-7 16-18 14-30" fill="none" stroke={INK} strokeWidth="42" strokeLinecap="round" />
      <path d="M54 236c40 14 118 14 142-4 16-14-8-30-60-30-46 0-74-10-70-34 4-22 40-24 62-34 14-7 16-18 14-30" fill="none" stroke="#2f9a5a" strokeWidth="29" strokeLinecap="round" />
      <path d="M58 229c40 12 106 12 128-2M74 168c4-14 36-18 56-28" fill="none" stroke="#9be08a" strokeWidth="6" strokeLinecap="round" opacity=".8" />
      <path d="M136 14c30 2 62 30 62 62 0 30-28 48-48 52h-26c-20-4-46-22-46-52 0-32 30-60 58-62z" fill="#2f9a5a" stroke={INK} strokeWidth="8" strokeLinejoin="round" />
      <path d="M137 42c16 6 26 22 24 44-2 18-12 32-22 40h-6c-10-8-20-22-22-40-2-22 8-38 26-44z" fill="#f4e6a0" stroke={INK} strokeWidth="4" />
      <path d="M116 78h40M117 92h38M121 106h31M127 118h20" stroke="#b08a3a" strokeWidth="4" strokeLinecap="round" />
      <path d="M112 38c4-20 46-20 50 0 3 16-10 30-25 30s-28-14-25-30z" fill="#46b86c" stroke={INK} strokeWidth="6" />
      <path d="m118 34 14 6-13 5zM156 34l-14 6 13 5z" fill="#ffd23a" stroke={INK} strokeWidth="2.500" strokeLinejoin="round" />
      <path d="M137 62v20m0 0-7 9m7-9 7 9" fill="none" stroke="#e0304a" strokeWidth="4.500" strokeLinecap="round" />
    </svg>
  );
}

const ring = (count: number, turn: number): readonly number[] => Array.from({ length: count }, (_, i) => (i / count) * 360 + turn);
/** 강인함: pétalos suaves y espinas que nadie le quitó. */
export function Rosa() {
  const petals = [[ring(7, 0), 46, 30, 37, '#a81c4a'], [ring(6, 28), 32, 25, 31, '#d8305e'], [ring(5, 10), 19, 20, 24, '#f0588a'], [ring(3, 40), 8, 13, 16, '#ffa0c0']] as const;
  return (
    <svg viewBox="0 0 240 260" role="img" aria-label="Rosa con todas sus espinas">
      <path d="M120 250c-14-36 4-66-2-122" fill="none" stroke={INK} strokeWidth="17" strokeLinecap="round" />
      <path d="M120 250c-14-36 4-66-2-122" fill="none" stroke="#2f8a48" strokeWidth="9" strokeLinecap="round" />
      {([[112, 226, -1], [122, 206, 1], [114, 182, -1], [124, 160, 1]] as const).map(([x, y, side]) => <path key={y} d={`M${x} ${y - 8}L${x + 18 * side} ${y - 14}L${x} ${y + 6}z`} fill="#7ac45a" stroke={INK} strokeWidth="4" strokeLinejoin="round" />)}
      <path d="M118 214c26-34 60-28 84-18-14 28-50 38-84 18z" fill="#3a9a4a" stroke={INK} strokeWidth="6" strokeLinejoin="round" /><path d="M126 210c22-8 44-12 66-12" stroke="#a8e08a" strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M114 190c-22-32-54-30-76-22 12 28 44 38 76 22z" fill="#3a9a4a" stroke={INK} strokeWidth="6" strokeLinejoin="round" /><path d="M106 188c-20-10-38-14-58-16" stroke="#a8e08a" strokeWidth="4" fill="none" strokeLinecap="round" />
      {petals.map(([angles, r, rx, ry, color]) => angles.map((a) => <ellipse key={`${r}-${a}`} cx="120" cy={82 - r} rx={rx} ry={ry * 0.72} fill={color} stroke={INK} strokeWidth="4.500" transform={`rotate(${a} 120 82)`} />))}
      <path d="M112 84c0-10 16-10 16 0s-12 10-12 2" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

/** 조화: al girar rápido, el blanco y el negro se funden en gris. */
export function YinYang() {
  const wheel = useRef<SVGGElement>(null);
  const [fast, setFast] = useState(false);
  const [blend, setBlend] = useState(0);
  const pushing = useRef(false);
  useEffect(() => { pushing.current = fast; }, [fast]);
  useEffect(() => {
    let [angle, speed, last, frame] = [0, 0.4, performance.now(), 0];
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const step = (now: number): void => {
      frame = requestAnimationFrame(step);
      const dt = Math.min(50, now - last) / 16.67;
      last = now;
      speed += ((pushing.current ? 34 : 0.4) - speed) * 0.022 * dt;
      if (!calm) { angle = (angle + speed * dt) % 360; wheel.current?.setAttribute('transform', `rotate(${angle} 130 130)`); }
      setBlend(Math.round(Math.max(0, Math.min(1, (speed - 5) / 22)) * 50) / 50);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <button type="button" className="spin" aria-pressed={fast} aria-label="Girar el símbolo" onClick={() => setFast(!fast)}>
      <svg viewBox="0 0 260 260" aria-hidden="true">
        <g ref={wheel}>
          <image href={coverUrl('emblema')} width="260" height="260" />
        </g>
        <circle cx="130" cy="130" r="117" fill="#8c8a94" opacity={blend} />
      </svg>
      <span>{blend > 0.6 ? 'Gris: ya no se ve dónde termina uno' : fast ? 'Girando…' : 'Toca para girarlo'}</span>
    </button>
  );
}
