import { useEffect, useRef, useState } from 'react';
import { closeUpUrl, coverUrl, silhouetteUrl, uiUrl } from '../../shared/lib/assets';
import { seeded } from '../../shared/lib/math';
import { Seal } from '../../shared/ui/Seal';
import { announcer } from '../audio/announcer';
import { audio } from '../audio/audioEngine';
import { getCharacter } from '../characters';
import type { CharacterId } from '../characters/types';

/** Franjas que abren la portada: una mirada por tira. */
const EYES: readonly CharacterId[] = ['oso', 'cuervo', 'gato', 'ajolote', 'tigre', 'pulpo'];
const PANEL_MS = 210;
const REVEAL_MS = EYES.length * PANEL_MS + 520;
const READY_MS = REVEAL_MS + 1900;
/** Lo que tardan en encenderse todos antes de pasar al menú. */
const LEAVE_MS = 560;
const SPARKS = 90;

/** Formación: centro de los pies y altura en porcentaje del cuadro; `depth` = cuánto se mueve con el ratón. */
interface Post { readonly id: CharacterId; readonly x: number; readonly y: number; readonly tall: number; readonly flip?: boolean; readonly depth: number }
const CREW: readonly Post[] = [
  { id: 'pulpo', x: 50, y: 33, tall: 58, depth: 0.55 },
  { id: 'tigre', x: 20, y: 33, tall: 45, depth: 0.65 }, { id: 'rana', x: 83, y: 34, tall: 46, flip: true, depth: 0.65 },
  { id: 'oso', x: 35, y: 20, tall: 66, depth: 0.8 }, { id: 'panda', x: 67, y: 27, tall: 50, flip: true, depth: 0.8 },
  { id: 'caballo', x: 42.5, y: 5, tall: 64, depth: 1.15 }, { id: 'mono', x: 58.5, y: 11, tall: 56, flip: true, depth: 1.15 },
  { id: 'gato', x: 27, y: -9, tall: 72, depth: 1.5 }, { id: 'ajolote', x: 73.5, y: -9, tall: 74, flip: true, depth: 1.5 },
  { id: 'cuervo', x: 10.5, y: -13, tall: 76, depth: 1.9 }, { id: 'perro', x: 91, y: -13, tall: 76, flip: true, depth: 1.9 },
];

function Panel({ id, index }: { id: CharacterId; index: number }) {
  return (
    <div className="cover__panel" style={{ '--aura': getCharacter(id).palette.aura, '--espera': `${index * PANEL_MS}ms` } as React.CSSProperties}>
      <img src={closeUpUrl(id, 'mirada')} alt="" />
    </div>
  );
}

function Figure({ post, index }: { post: Post; index: number }) {
  const { id, x, y, tall, flip, depth } = post;
  return (
    <figure className="cover__figure" style={{ '--x': `${x}%`, '--y': `${y}%`, '--alto': `${tall}%`, '--fondo': depth, '--giro': flip ? -1 : 1, '--espera': `${index * 85}ms` } as React.CSSProperties}>
      <div><img src={silhouetteUrl(id)} alt="" /><img className="cover__lit" src={silhouetteUrl(id, true)} alt="" /></div>
    </figure>
  );
}

/** Chispas y pétalos que suben entre los planos. */
function Embers() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const node = canvas.current;
    const ctx = node?.getContext('2d');
    if (!node || !ctx || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rnd = seeded(77);
    const bits = Array.from({ length: SPARKS }, (_, i) => ({ x: rnd(), y: rnd(), v: 0.0006 + rnd() * 0.0016, size: i % 6 === 0 ? 9 + rnd() * 12 : 2 + rnd() * 4, spin: rnd() * 6, hue: i % 3 }));
    let frame = 0;
    let last = performance.now();
    const draw = (now: number): void => {
      frame = requestAnimationFrame(draw);
      const dt = Math.min(50, now - last) / 16.67;
      last = now;
      if (node.width !== node.clientWidth || node.height !== node.clientHeight) [node.width, node.height] = [node.clientWidth, node.clientHeight];
      ctx.clearRect(0, 0, node.width, node.height);
      for (const b of bits) {
        b.y -= b.v * dt;
        b.x += Math.sin(now * 0.0007 + b.spin) * 0.0006 * dt;
        if (b.y < -0.05) { b.y = 1.05; b.x = rnd(); }
        const petal = b.size > 8;
        ctx.save();
        ctx.translate(b.x * node.width, b.y * node.height);
        ctx.rotate(b.spin + now * 0.0012);
        ctx.scale(petal ? Math.cos(now * 0.002 + b.spin) : 1, 1);
        ctx.fillStyle = petal ? '#ff8ac4' : ['#fff4c8', '#ffd23c', '#8ad4ff'][b.hue]!;
        ctx.beginPath();
        if (petal) ctx.ellipse(0, 0, b.size, b.size * 0.5, 0, 0, 7); else ctx.rect(-b.size / 2, -b.size / 2, b.size, b.size);
        ctx.fill();
        if (petal) { ctx.lineWidth = 2.5; ctx.strokeStyle = '#2a0a24'; ctx.stroke(); }
        ctx.restore();
      }
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, []);
  return <canvas className="cover__embers" ref={canvas} aria-hidden="true" />;
}

/** Mueve cada plano según su profundidad: con el ratón, y solo un poco cuando nadie lo toca. */
function useParallax(scene: React.RefObject<HTMLDivElement | null>): void {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let [tx, ty, x, y, frame] = [0, 0, 0, 0, 0];
    const onMove = (event: PointerEvent): void => { tx = event.clientX / window.innerWidth - 0.5; ty = event.clientY / window.innerHeight - 0.5; };
    const step = (now: number): void => {
      frame = requestAnimationFrame(step);
      x += (tx + Math.sin(now * 0.00035) * 0.32 - x) * 0.05;
      y += (ty + Math.cos(now * 0.00027) * 0.18 - y) * 0.05;
      scene.current?.style.setProperty('--px', `${(-x * 2.1).toFixed(3)}vw`);
      scene.current?.style.setProperty('--py', `${(-y * 1.5).toFixed(3)}vh`);
    };
    window.addEventListener('pointermove', onMove);
    frame = requestAnimationFrame(step);
    return () => { cancelAnimationFrame(frame); window.removeEventListener('pointermove', onMove); };
  }, [scene]);
}

/** Portada: seis miradas en franjas, un destello, el sello girando y once siluetas que solo se ven a la luz de los relámpagos. */
export function Intro({ onDone }: { onDone: () => void }) {
  const scene = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const leaving = useRef(false);
  const [lit, setLit] = useState(false);
  useParallax(scene);
  useEffect(() => {
    const timer = window.setTimeout(() => setReady(true), READY_MS);
    return () => window.clearTimeout(timer);
  }, []);
  useEffect(() => {
    const start = (event: Event): void => {
      if (event instanceof KeyboardEvent && (event.repeat || ['Tab', 'F5', 'F11', 'F12'].includes(event.key))) return;
      if (leaving.current) return;
      leaving.current = true;
      audio.unlock();
      audio.slam();
      announcer.say('titulo', { wait: 100 });
      setLit(true);
      window.setTimeout(onDone, LEAVE_MS);
    };
    // Con control: cualquier botón también entra.
    const pads = window.setInterval(() => { if (navigator.getGamepads?.().some((pad) => pad?.buttons.some((b) => b.pressed))) start(new Event('control')); }, 80);
    window.addEventListener('keydown', start);
    window.addEventListener('pointerdown', start);
    return () => { window.clearInterval(pads); window.removeEventListener('keydown', start); window.removeEventListener('pointerdown', start); };
  }, [onDone]);
  return (
    <main className="cover" ref={scene} data-lit={lit} style={{ '--revela': `${REVEAL_MS}ms` } as React.CSSProperties}>
      <div className="cover__stage" aria-hidden="true">
        <div className="cover__layer cover__layer--cielo" style={{ '--fondo': 0.25 } as React.CSSProperties}><img src={coverUrl('cielo')} alt="" /></div>
        <div className="cover__storm" />
        <div className="cover__layer cover__layer--sello" style={{ '--fondo': 0.4 } as React.CSSProperties}><Seal /></div>
        <div className="cover__layer cover__crew" style={{ '--fondo': 0 } as React.CSSProperties}>{CREW.map((post, i) => <Figure key={post.id} post={post} index={i} />)}</div>
        <div className="cover__mist" />
        <Embers />
      </div>
      <div className="cover__panels" aria-hidden="true">{EYES.map((id, i) => <Panel key={id} id={id} index={i} />)}</div>
      <div className="cover__flash" aria-hidden="true" />
      <div className="cover__ring" aria-hidden="true" />
      <h1 className="cover__logo"><img src={uiUrl('logo')} alt="EquilibrioFight" /></h1>
      <p className="cover__press pincelada" data-ready={ready}>Pulsa cualquier tecla o botón</p>
    </main>
  );
}
