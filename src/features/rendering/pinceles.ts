import type * as THREE from 'three';
import { paintTexture } from './textures';

type Rnd = () => number;
const INK = '#07060c';

/** Pincelada en punta con cerdas sueltas: del centro hacia fuera. */
function stroke(ctx: CanvasRenderingContext2D, x: number, y: number, a: number, from: number, to: number, width: number, bend: number, rnd: Rnd): void {
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  const at = (d: number, side: number): [number, number] => {
    const k = (d - from) / (to - from || 1);
    const curve = Math.sin(k * Math.PI * 0.5) * bend;
    return [x + cos * d - sin * (side + curve), y + sin * d + cos * (side + curve)];
  };
  ctx.beginPath();
  const n = 9;
  for (let i = 0; i <= n; i++) { const k = i / n; ctx.lineTo(...at(from + (to - from) * k, width * (0.35 + 0.65 * Math.sin(Math.min(1, k * 1.9) * Math.PI * 0.5)) * (1 - k) ** 0.75 * (0.82 + rnd() * 0.36))); }
  for (let i = n; i >= 0; i--) { const k = i / n; ctx.lineTo(...at(from + (to - from) * k, -width * (0.35 + 0.65 * Math.sin(Math.min(1, k * 1.9) * Math.PI * 0.5)) * (1 - k) ** 0.75 * (0.82 + rnd() * 0.36))); }
  ctx.fill();
}
function blots(ctx: CanvasRenderingContext2D, x: number, y: number, near: number, far: number, count: number, size: number, rnd: Rnd): void {
  for (let i = 0; i < count; i++) {
    const a = rnd() * 6.283;
    const r = near + (far - near) * rnd() ** 0.7;
    ctx.beginPath();
    ctx.ellipse(x + Math.cos(a) * r, y + Math.sin(a) * r, size * (0.3 + rnd() ** 2 * 1.6), size * (0.2 + rnd() ** 2 * 0.8), a, 0, 7);
    ctx.fill();
  }
}
/** Cerdas secas: rayas finas que dejan ver el papel. */
function dry(ctx: CanvasRenderingContext2D, x: number, y: number, near: number, far: number, count: number, rnd: Rnd): void {
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const a = rnd() * 6.283;
    const r = near + (far - near) * rnd();
    ctx.lineWidth = 0.8 + rnd() * 2.4;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    ctx.lineTo(x + Math.cos(a + 0.02) * (r + 18 + rnd() * 46), y + Math.sin(a + 0.02) * (r + 18 + rnd() * 46));
    ctx.stroke();
  }
  ctx.restore();
}
function bolt(ctx: CanvasRenderingContext2D, x: number, y: number, a: number, from: number, to: number, light: string, rnd: Rnd): void {
  const points: [number, number][] = [];
  const n = 6;
  for (let i = 0; i <= n; i++) {
    const r = from + ((to - from) * i) / n;
    const off = i === 0 || i === n ? 0 : (rnd() - 0.5) * 42;
    points.push([x + Math.cos(a) * r - Math.sin(a) * off, y + Math.sin(a) * r + Math.cos(a) * off]);
  }
  ctx.lineJoin = 'miter';
  for (const [w, color] of [[13, INK], [6.5, light], [2.6, '#ffffff']] as const) {
    ctx.strokeStyle = color;
    for (let i = 0; i < n; i++) {
      ctx.lineWidth = Math.max(1, w * (1 - (i / n) * 0.75));
      ctx.beginPath();
      ctx.moveTo(...points[i]!);
      ctx.lineTo(...points[i + 1]!);
      ctx.stroke();
    }
  }
}

/**
 * Impacto de portada en tres dibujos: primero núcleo blanco apretado, luego estallido abierto con rayos
 * y al final solo tinta que se desprende.
 */
export const inkBurst = (seed: number, light: string, mid: string, deep: string, jagged = true, only?: number): readonly THREE.CanvasTexture[] => (only === undefined ? [0, 1, 2] : [only]).map((stage) =>
  paintTexture(`estallido-${seed}-${stage}`, 512, 512, (ctx, w, _h, rnd) => {
    const c = w / 2;
    const rays = Array.from({ length: 21 }, (_, i) => ({ a: (i / 21) * 6.283 + (rnd() - 0.5) * 0.24, r: 118 + rnd() ** 1.6 * 126, w: 12 + rnd() * 17, b: (rnd() - 0.5) * 34 }));
    const grow = [0.62, 1, 1.12][stage]!;
    const layer = (color: string, reach: number, width: number, from = 0): void => {
      ctx.fillStyle = color;
      for (const ray of rays) stroke(ctx, c, c, ray.a, from, ray.r * grow * reach, ray.w * width, ray.b, rnd);
    };
    ctx.fillStyle = INK;
    layer(INK, 1.05, 1.5, stage === 2 ? 118 : 0);
    blots(ctx, c, c, 120 * grow, 250, stage === 2 ? 74 : 40, 7, rnd);
    if (stage < 2) {
      layer(deep, 0.92, 1.12);
      layer(mid, 0.78, 0.9);
      layer(light, 0.56, 0.72);
      ctx.fillStyle = mid;
      blots(ctx, c, c, 110 * grow, 215 * grow, 24, 6, rnd);
      layer('#ffffff', 0.36, 0.62);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(c, c, 34 * (stage === 0 ? 1.35 : 0.85), 0, 7);
      ctx.fill();
      // Destello en cruz.
      for (const a of [0.12, 1.69, 3.26, 4.83]) stroke(ctx, c, c, a, 0, stage === 0 ? 190 : 235, 9, 0, rnd);
      if (jagged && stage === 1) for (let i = 0; i < 4; i++) bolt(ctx, c, c, rnd() * 6.283, 66, 236, light, rnd);
    } else {
      ctx.fillStyle = mid;
      for (const ray of rays) if (rnd() < 0.6) stroke(ctx, c, c, ray.a + 0.05, 150, ray.r * 1.02, ray.w * 0.6, ray.b, rnd);
    }
    dry(ctx, c, c, 70, 215, stage === 2 ? 190 : 90, rnd);
  }, seed + stage * 7));

/** Franja diagonal de tinta que sostiene el retrato de los súper. */
export const bandTexture = (color: string, deep: string): THREE.CanvasTexture =>
  paintTexture(`franja-${color}-${deep}`, 1024, 512, (ctx, w, h, rnd) => {
    const rough = (top: number, bottom: number, fill: string, jag: number): void => {
      ctx.fillStyle = fill;
      ctx.beginPath();
      for (let x = -20; x <= w + 20; x += 22) ctx.lineTo(x, top + (rnd() - 0.5) * jag);
      for (let x = w + 20; x >= -20; x -= 22) ctx.lineTo(x, bottom + (rnd() - 0.5) * jag);
      ctx.fill();
    };
    rough(38, h - 38, INK, 54);
    rough(66, h - 66, deep, 34);
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = rnd() < 0.5 ? color : rnd() < 0.5 ? INK : '#ffffff';
      ctx.globalAlpha = 0.25 + rnd() * 0.6;
      const y = 74 + rnd() * (h - 148);
      const len = 90 + rnd() * 460;
      const x = rnd() * w - 120;
      const t = 1 + rnd() ** 2 * 11;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + len, y - t);
      ctx.lineTo(x + len * 0.93, y + t);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = INK;
    for (let i = 0; i < 40; i++) { ctx.beginPath(); ctx.arc(rnd() * w, rnd() < 0.5 ? 14 + rnd() * 40 : h - 14 - rnd() * 40, 1 + rnd() ** 2 * 9, 0, 7); ctx.fill(); }
  }, 33);
