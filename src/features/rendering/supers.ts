import * as THREE from 'three';
import { seeded } from '../../shared/lib/math';
import { drawing, framesOf } from '../animation/dibujos';
import type { CharacterId } from '../characters/types';
import type { Shelf } from './carrete';
import type { View } from './energia';
import { objectSheet, objectTexture, type ObjectId, type ObjectMesh } from './objetos';
import { Ink, spectral, stamp } from './estampa';
import { quad } from './sombreado';
import { inkShape, paintTexture } from './textures';
import { liveInk, stokeInk, type InkColors, type InkMesh, type LiveInk } from './tintaViva';
import { Strokes } from './trazos';

/**
 * Lo que llena la pantalla durante un súper: cada luchador trae el suyo.
 * Todo se mide en «pantallas»: 4.2 de alto por unas 7.5 de ancho, con el centro en (0, 0) y el ataque hacia +x.
 */
const H = 4.2;
const W = 7.6;
const BACK = 8.4;
const FRONT = 23;

type Move<T> = (mesh: T, t: number) => void;
const out = (t: number, frames: number): number => 1 - (1 - Math.min(1, Math.max(0, t / frames))) ** 3;
const bell = (t: number, from: number, to: number): number => Math.sin(Math.min(1, Math.max(0, (t - from) / (to - from))) * Math.PI);
const loop = (t: number, every: number): number => ((t % every) + every) % every;

class Stage {
  readonly back = new THREE.Group();
  readonly front = new THREE.Group();
  private readonly moves: ((t: number) => void)[] = [];
  put<T extends THREE.Object3D>(mesh: T, near: boolean, move: Move<T>): void {
    (near ? this.front : this.back).add(mesh);
    this.moves.push((t) => move(mesh, t));
  }
  ink(kind: LiveInk, w: number, h: number, colors: InkColors, near: boolean, seed: number, move: (mesh: InkMesh, t: number) => number): void {
    this.put(liveInk(kind, w, h, colors, near ? FRONT : BACK, seed), near, (mesh, t) => {
      const power = move(mesh, t);
      mesh.visible = power > 0.02;
      if (mesh.visible) stokeInk(mesh, t, Math.min(1, power));
    });
  }
  thing(id: ObjectId, size: number, near: boolean, move: Move<ObjectMesh>, nudge = 0): void {
    const mesh = objectSheet(id, (near ? FRONT : BACK) + 0.3 + nudge, size);
    // Lo de atrás se hunde en penumbra azul para que los luchadores resalten.
    if (!near) mesh.material.color.set('#8d86b8');
    this.put(mesh, near, move);
  }
  play(t: number): void { for (const move of this.moves) move(t); }
}

/** Lucy: cinco patadas en estrella que cortan la pantalla y el sello girando detrás. */
function starKick(s: Stage): void {
  const RED: InkColors = ['#ff2f55', '#5a0630', '#fff4e4'];
  s.thing('yinyang', 3.0, false, (m, t) => { m.scale.setScalar(0.001 + out(t + 20, 26) * (1 + Math.sin(t * 0.12) * 0.03)); m.rotation.z = -t * 0.05; m.material.opacity = 0.9; });
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2 + 0.3;
    s.ink('tajo', 6.4, 6.4, RED, i % 2 === 1, i * 3.7, (m, t) => {
      const age = loop(t - i * 7, 42);
      m.rotation.z = angle + age * 0.055;
      m.position.set(Math.cos(angle) * 0.7, Math.sin(angle) * 0.5, 0);
      m.scale.setScalar(0.55 + out(age, 16) * 0.75);
      return t < i * 7 ? 0 : 1 - Math.max(0, age - 8) / 14;
    });
  }
}
/** Carriles de arriba y de abajo: lo que pasa por delante deja libre la franja donde se pelea. */
const edgeLane = (i: number, spread: number): number => (i % 3 === 2 ? -H * (0.47 + spread * 0.05) : H * (0.33 + spread * 0.15));
/** Kure: la bandada entera cruza la pantalla en tres ríos. */
function crowStorm(s: Stage): void {
  const frames = [objectTexture('cuervo0'), objectTexture('cuervo1')] as const;
  const rnd = seeded(9);
  for (let i = 0; i < 44; i++) {
    const near = i % 4 === 0;
    const size = near ? 1.3 + rnd() * 1.1 : 0.55 + rnd() * 0.8;
    const lane = near ? edgeLane(i / 4, rnd()) : (rnd() - 0.5) * H * 1.05;
    const speed = 0.13 + rnd() * 0.13;
    const phase = rnd() * 12;
    s.thing('cuervo0', size, near, (m, t) => {
      const x = loop((t + 16) * speed + phase, 12.5) - 6.4;
      m.position.set(x, lane + Math.sin(t * 0.08 + phase) * 0.35 + x * (near ? 0.03 : 0.10), 0);
      m.rotation.z = Math.sin(t * 0.11 + phase) * 0.22 + 0.08;
      m.material.picture = frames[Math.floor(t / 4 + i) & 1]!;
      m.visible = t > -12 && (!near || t > 4);
    });
  }
  s.ink('cometa', 9.5, 3.4, ['#7a6bff', '#170f5c', '#efeaff'], false, 4, (m, t) => { m.position.set(-3 + out(t, 40) * 4.4, 0.1, 0); return bell(t, -4, 60) * 1.1; });
}
/** Pam Pam: el gran círculo empuja la pantalla y el bosque brota de lado a lado. */
function greatCircle(s: Stage): void {
  const GREEN: InkColors = ['#7dff4a', '#0c5a34', '#fbffe0'];
  s.thing('yinyang', 3.3, false, (m, t) => { m.scale.setScalar(0.001 + out(t + 22, 30)); m.rotation.z = t * 0.035; });
  const rnd = seeded(21);
  for (let i = 0; i < 15; i++) {
    const near = i % 5 === 0;
    const x = -W * 0.56 + (i / 14) * W * 1.12 + (rnd() - 0.5) * 0.3;
    const tall = 1.1 + rnd() * 0.6;
    const lean = (rnd() - 0.5) * 0.3;
    if (near && Math.abs(x) < 2.6) continue;
    s.thing('bambu', tall, near, (m, t) => { m.position.set(x, -H * 0.56, 0); m.rotation.z = lean + Math.sin(t * 0.07 + i) * 0.03; m.scale.y = 0.001 + out(t - i * 1.6, 12); });
  }
  for (let i = 0; i < 3; i++) s.ink('onda', 7.2, 4.6, GREEN, i === 2, i * 5, (m, t) => { const age = loop(t - i * 12, 36); m.position.x = -1.2 + age * 0.085; m.scale.setScalar(0.7 + age * 0.014); return t < i * 12 ? 0 : bell(age, 0, 34); });
}
/** Tatti: la estampida pasa por encima de todo. */
function stampede(s: Stage, shelf: Shelf): void {
  const reel = shelf.get('caballo');
  reel.warm('run');
  const gallop = framesOf('caballo', 'run');
  for (let i = 0; i < 12; i++) {
    const near = i % 4 === 3;
    const size = near ? 1.7 : 1.0 + (i % 3) * 0.22;
    const color = ['#ffd23c', '#ff5a7a', '#ff9a3c'][i % 3]!;
    const mesh = stamp(1, 1, { color: spectral(color), opacity: near ? 0.62 : 0.94, glow: true }, near ? FRONT : BACK);
    s.put(mesh, near, (m, t) => {
      const pose = gallop[Math.floor(t / 5 + i) % gallop.length] ?? 0;
      // Si esa tira todavía no llega (o ya se soltó), mejor nada que un cuadro de otro dibujo.
      m.material.picture = reel.get(pose)?.map ?? null;
      const d = drawing('caballo', pose);
      m.visible = m.material.picture !== null && t > -6;
      m.scale.set(d.w * size, -d.h * size, 1);
      m.position.set(loop((t + 6) * (near ? 0.26 : 0.17) + i * 1.9, 14) - 7, -H * 0.5 + (d.h * size) / 2 + (i % 3) * 0.55 + Math.abs(Math.sin(t * 0.22 + i)) * 0.28, 0);
      m.rotation.z = Math.sin(t * 0.22 + i) * 0.08 - 0.08;
    });
  }
  s.ink('fuego', W * 1.25, 2.4, ['#ffb03a', '#7a1030', '#fff6d8'], false, 2, (m, t) => { m.position.y = -H * 0.5 + 1.1; return out(t, 14) * 0.95; });
}
/** Zac: lluvia de guantes gigantes; la campana del último asalto cuelga detrás. */
function gloveRain(s: Stage): void {
  const GOLD: InkColors = ['#ffe33d', '#a01232', '#fffde8'];
  s.thing('campana', 1.05, false, (m, t) => { m.position.set(1.6, -1.4 + (1 - out(t + 14, 22)) * 4, 0); m.rotation.z = Math.sin(t * 0.21) * 0.14 * out(t, 10); });
  const rnd = seeded(5);
  for (let i = 0; i < 11; i++) {
    const near = i % 3 === 0;
    const y = near ? edgeLane(i / 3, rnd()) : (rnd() - 0.5) * H * 0.85;
    const size = near ? 2.7 : 1.7 + rnd() * 0.9;
    const tilt = (rnd() - 0.5) * 0.5;
    const delay = i * 5;
    const at = (t: number): number => loop(t - delay, 55);
    s.ink('cometa', size * 2.3, size * 0.95, GOLD, near, i * 2.3, (m, t) => { const age = at(t); m.position.set(-W * 0.7 + age * 0.36 - size * 0.5, y + age * tilt * 0.05, 0); m.rotation.z = tilt * 0.14; return t < delay || age > 34 ? 0 : 1; });
    s.thing('guante', size, near, (m, t) => { const age = at(t); m.visible = t >= delay && age < 34; m.position.set(-W * 0.7 + age * 0.36, y + age * tilt * 0.05, 0); m.rotation.z = tilt * 0.14; });
  }
}
/** Adán: el templo se viene abajo. */
function templeFall(s: Stage): void {
  for (let i = 0; i < 7; i++) {
    const near = i === 0 || i === 6;
    const x = -W * 0.5 + (i / 6) * W;
    const order = Math.abs(i - 3);
    s.thing('columna', near ? 1.05 : 0.86, near, (m, t) => {
      const fall = Math.min(1, Math.max(0, (t - order * 5 + 6) / 18)) ** 2.4;
      m.position.set(x, 5.2 - fall * (5.2 + H * 0.56), 0);
      m.rotation.z = (i - 3) * -0.045 * fall + (fall >= 1 ? Math.sin(t * 0.9 + i) * 0.012 : 0);
    });
  }
  const rnd = seeded(31);
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI;
    const near = Math.abs(Math.cos(a)) > 0.88 && i % 2 === 0;
    const force = 0.09 + rnd() * 0.10;
    const size = (near ? 1.5 : 0.6) + rnd() * 0.9;
    s.thing(i % 2 ? 'roca0' : 'roca1', size, near, (m, t) => { const age = loop(t - 12 - (i % 6) * 3, 62); m.visible = t > 12 + (i % 6) * 3; m.position.set(Math.cos(a) * (force * age + (near ? 2.3 : 0)), -H * 0.45 + Math.sin(a) * force * age * 1.5 - age * age * 0.0011, 0); m.rotation.z = a * 4 + age * 0.12; });
  }
  s.ink('fuego', W * 1.25, 3.4, ['#4fa8ff', '#0e2c7a', '#f0f8ff'], false, 7, (m, t) => { m.position.y = -H * 0.5 + 1.6; return out(t - 6, 14); });
}
/** Marc: torbellino de la roda, con el berimbau sonando detrás. */
function rodaSpin(s: Stage): void {
  const SUN: InkColors[] = [['#ffe14a', '#0f7a3a', '#fffde0'], ['#4ae07a', '#0a4a5a', '#fbffe0']];
  s.thing('berimbau0', 1.15, false, (m, t) => { m.position.set(2.3, -0.1, 0); m.rotation.z = -0.25 + Math.sin(t * 0.5) * 0.02; m.scale.setScalar(0.001 + out(t + 16, 20)); });
  for (let i = 0; i < 7; i++) {
    s.ink('tajo', 5.2 + i * 0.5, 5.2 + i * 0.5, SUN[i % 2]!, false, i * 1.9, (m, t) => { const age = loop(t - i * 5, 50); m.rotation.z = i * 0.9 - t * 0.19; m.scale.set(1, 0.62, 1); return t < i * 5 - 6 ? 0 : 0.95 * bell(age, -8, 40); });
  }
  const rnd = seeded(3);
  for (let i = 0; i < 9; i++) { const a = rnd() * 6.28; const near = i % 3 === 0; const size = near ? 2 : 0.9 + rnd() * 0.6; s.thing('coco', size, near, (m, t) => { const r = (near ? 2.5 : 0.5) + loop(t * 0.07 + i, near ? 3.5 : 5.5); m.visible = t > 2; m.position.set(Math.cos(a + t * 0.09) * r * 1.25, Math.sin(a + t * 0.09) * r * 0.72, 0); m.rotation.z = -t * 0.24; }); }
}
/** Ryder: tres garras rajan la pantalla de lado a lado, una y otra vez. */
function tigerRend(s: Stage): void {
  const CLAW: InkColors = ['#ff2436', '#3a0210', '#fff3d8'];
  s.ink('fuego', W * 1.3, H * 1.25, ['#ff8a1c', '#4a0418', '#fff0c0'], false, 5, (m, t) => { m.position.y = 0.3; return out(t + 6, 18) * 0.85; });
  for (let pass = 0; pass < 3; pass++) {
    const flip = pass % 2 ? -1 : 1;
    for (let i = 0; i < 3; i++) s.ink('tajo', 6.6, 6.6, CLAW, false, pass * 7 + i * 4, (m, t) => {
      const age = loop(t - pass * 16 - i * 2, 54);
      m.position.set((i - 1) * 1.25 * flip - 0.7 * flip, (i - 1) * 0.22, 0);
      m.rotation.z = flip > 0 ? -0.5 : Math.PI + 0.5;
      m.scale.setScalar(0.8 + out(age, 9) * 0.35);
      return t < pass * 16 + i * 2 ? 0 : out(age, 5) * (1 - Math.max(0, age - 12) / 12);
    });
  }
}
/** Pétalo de rosa con filo de tinta. */
const petal = (light: string, dark: string): THREE.CanvasTexture => paintTexture(`petalo-${light}`, 128, 128, (ctx) => {
  ctx.beginPath();
  ctx.moveTo(64, 120);
  ctx.bezierCurveTo(4, 88, 10, 18, 52, 14);
  ctx.quadraticCurveTo(64, 26, 76, 14);
  ctx.bezierCurveTo(118, 18, 124, 88, 64, 120);
  const g = ctx.createLinearGradient(20, 10, 100, 120);
  g.addColorStop(0, light);
  g.addColorStop(1, dark);
  inkShape(ctx, g, 6);
  ctx.beginPath();
  ctx.moveTo(64, 108);
  ctx.quadraticCurveTo(54, 66, 62, 34);
  ctx.lineWidth = 3;
  ctx.strokeStyle = dark;
  ctx.stroke();
});
/** La Muerte Rosa: tormenta de pétalos y espinas; su máscara mira desde el fondo. */
function roseStorm(s: Stage): void {
  const PINK: InkColors = ['#ff58c8', '#5a0f6a', '#fff0fa'];
  s.thing('mascara', 1.75, false, (m, t) => { const p = out(t + 24, 30); m.position.set(0.7, 0.05 + (1 - p) * 3.4, 0); m.scale.setScalar(1 + Math.sin(t * 0.16) * 0.03); m.rotation.z = Math.sin(t * 0.05) * 0.05; });
  s.ink('fuego', W * 1.25, 3.2, PINK, false, 3, (m, t) => { m.position.y = -H * 0.5 + 1.5; return out(t, 16); });
  const maps = [petal('#ffd0ea', '#ff3f9a'), petal('#ff8ac0', '#c01464'), petal('#ffffff', '#ff9ad0')];
  const rnd = seeded(17);
  for (let i = 0; i < 60; i++) {
    const near = i % 5 === 0;
    const size = near ? 0.75 + rnd() * 0.6 : 0.22 + rnd() * 0.32;
    const [px, py, speed] = [rnd() * 9, rnd() * 5.4, 0.05 + rnd() * 0.09];
    const mesh = stamp(size, size, { picture: maps[i % 3]! }, near ? FRONT : BACK + 0.5);
    s.put(mesh, near, (m, t) => { m.visible = t > -10; m.position.set(loop(px + (t + 10) * speed, 9) - 4.5, near ? edgeLane(i / 5, (px % 1)) + Math.sin(t * 0.06 + i) * 0.18 : 2.7 - loop(py + t * speed * 0.42 + Math.sin(t * 0.05 + i) * 0.3, 5.4), 0); m.rotation.z = t * (0.05 + speed * 0.4) + i; m.scale.x = Math.cos(t * 0.09 + i); });
  }
  for (let i = 0; i < 4; i++) s.ink('tajo', 5.4, 5.4, PINK, false, i * 6, (m, t) => { const age = loop(t - i * 10, 44); m.rotation.z = i * 1.7 + age * 0.05; m.scale.setScalar(0.7 + age * 0.014); return t < i * 10 ? 0 : bell(age, -3, 22); });
}
/** Neil: la gran rana tomate se levanta detrás del agua y la sal cae como nieve. */
function saltToad(s: Stage): void {
  const POND: InkColors = ['#4fd8a0', '#0c4a48', '#f0fff0'];
  s.thing('sapo', 1.35, false, (m, t) => { const rise = out(t + 22, 30); const stomp = Math.exp(-loop(t, 34) * 0.14) * (t > 0 ? 0.10 : 0); m.position.set(0.9, -H * 0.55 - (1 - rise) * 3, 0); m.scale.set(1 + stomp, 1 - stomp, 1); });
  for (let i = 0; i < 3; i++) s.ink('onda', 8.6, 3.0, POND, false, i * 4, (m, t) => { const age = loop(t - i * 11, 34); m.position.set(-1.4 + age * 0.08, -H * 0.36, 0); m.scale.set(0.8 + age * 0.012, 0.75, 1); return t < i * 11 ? 0 : bell(age, -2, 32); });
  const rnd = seeded(8);
  for (let i = 0; i < 16; i++) {
    const near = i % 8 === 0;
    const [x, speed, phase] = [near ? (i % 16 === 0 ? -1 : 1) * W * 0.42 : (rnd() - 0.5) * W * 1.1, 0.07 + rnd() * 0.06, rnd() * 6];
    s.thing('sal', near ? 2.6 : 1.1 + rnd() * 0.8, near, (m, t) => { m.visible = t > 0; m.position.set(x + Math.sin(t * 0.05 + i) * 0.2, 3 - loop(t * speed + phase, 6), 0); m.rotation.z = -1.35 + Math.sin(t * 0.06 + i) * 0.3; m.material.opacity = near ? 0.75 : 1; });
  }
}
/** Maestro Andre: el fondo del mar entra al cuadro con todo y brazos, y detrás se levanta el que espera soñando. */
function abyss(s: Stage): void {
  const DEEP: InkColors = ['#7a4aff', '#170a4a', '#ece0ff'];
  s.ink('ola', 6.4, 5.2, DEEP, false, 3, (m, t) => { m.position.set(-1.5 + out(t + 10, 60) * 1.5, -0.1, 0); return out(t + 14, 20); });
  s.ink('ola', 4.8, 3.6, ['#3dffa8', '#06302e', '#e8ffee'], true, 9, (m, t) => { m.position.set(-W * 0.62 + loop(t * 0.11, 11), -H * 0.62, 0); return t > 4 ? 0.95 : 0; });
  // Asoma del lado de quien recibe y lo mira desde arriba.
  s.thing('primigenio', 2.9, false, (m, t) => { const rise = out(t + 20, 64); m.material.color.set('#dfeee6'); m.scale.x = -1; m.position.set(2.5 - Math.sin(t * 0.021) * 0.06, -4.15 - (1 - rise) * 3.4 + Math.sin(t * 0.035) * 0.07, 0); m.rotation.z = 0.05 + Math.sin(t * 0.021) * 0.02; }, 0.1);
  const skin = objectTexture('tentaculo');
  const SEGMENTS = 24;
  for (let i = 0; i < 9; i++) {
    const near = i === 0 || i === 8;
    const base = -W * 0.5 + (i / 8) * W;
    const top = (i % 2 ? 1 : -1) > 0 && !near;
    const geometry = quad(1, 1, SEGMENTS, 1);
    const mesh = new THREE.Mesh(geometry, new Ink({ picture: skin }));
    mesh.renderOrder = near ? FRONT + 0.4 : BACK + 0.6;
    mesh.frustumCulled = false;
    s.put(mesh, near, (_, t) => {
      const open = out(t - i * 1.5 + 8, 24);
      const position = geometry.getAttribute('position');
      let [x, y, angle] = [base, top ? H * 0.58 : -H * 0.58, (top ? -1 : 1) * (Math.PI / 2) + (base > 0 ? 0.2 : -0.2) * (top ? -1 : 1)];
      const step = (near ? 0.12 : 0.15) * open;
      for (let k = 0; k <= SEGMENTS; k++) {
        const width = (near ? 0.52 : 0.36) * (1 - (k / SEGMENTS) * 0.86) * Math.min(1, open * 1.5);
        const [nx, ny] = [-Math.sin(angle) * width, Math.cos(angle) * width];
        position.setXYZ(k, x + nx, y + ny, 0);
        position.setXYZ(k + SEGMENTS + 1, x - nx, y - ny, 0);
        angle += Math.sin(t * 0.10 + i * 1.7 - k * 0.32) * 0.11 + (k > 14 ? 0.10 * (i % 2 ? 1 : -1) : 0);
        x += Math.cos(angle) * step;
        y += Math.sin(angle) * step;
      }
      position.needsUpdate = true;
    });
  }
}
const SHOWS: Readonly<Record<CharacterId, (stage: Stage, shelf: Shelf) => void>> = {
  gato: starKick, cuervo: crowStorm, panda: greatCircle, caballo: stampede, perro: gloveRain, oso: templeFall, mono: rodaSpin, tigre: tigerRend, ajolote: roseStorm, rana: saltToad, pulpo: abyss,
};

const CRACK_FRAMES = 34;
const GLASS = { ink: [0.024, 0.02, 0.055], light: [1, 1, 1], cold: [0.47, 0.745, 1] } as const;
/** Dónde se quiebra: rayos desde el centro y anillos que los unen. Siempre igual, así que se calcula una vez. */
const CRACKS = ((): { readonly rays: readonly number[]; readonly levels: readonly number[] } => {
  const rnd = seeded(12);
  return { rays: Array.from({ length: 17 }, (_, i) => (i / 17) * Math.PI * 2 + rnd() * 0.24), levels: [0.07, 0.17, 0.32, 0.55, 0.95] };
})();
/** El vidrio de la pantalla estalla con el último golpe. Son trazos: se ve igual de filoso en cualquier tamaño. */
function drawCrack(strokes: Strokes, wide: number, tall: number, seen: number): void {
  const { rays, levels } = CRACKS;
  const at = (a: number, k: number): readonly [number, number] => { const wobble = Math.sin(a * 7 + k * 9) * 0.05; return [Math.cos(a + wobble) * wide * 0.62 * k, Math.sin(a + wobble) * tall * 0.78 * k]; };
  const next = (i: number): number => rays[(i + 1) % rays.length]! + (i === rays.length - 1 ? Math.PI * 2 : 0);
  // Astillas que reflejan la luz.
  rays.forEach((a, i) => {
    const k = levels[i % 4]!;
    const [p, q, r] = [at(a, k), at(next(i), k), at(a, k * 1.75)];
    strokes.fill([p, q, r, r], i % 2 ? GLASS.light : GLASS.cold, [0.34 * seen, 0.34 * seen, 0.34 * seen, 0.34 * seen]);
  });
  for (const [width, ink, alpha] of [[0.0125, GLASS.ink, 0.92], [0.0047, GLASS.light, 0.98]] as const) {
    const line = (from: readonly [number, number], to: readonly [number, number], thick: number): void => strokes.line(from[0], from[1], to[0], to[1], thick, thick, ink, alpha * seen);
    for (const a of rays) [0, ...levels].forEach((k, j, all) => line(at(a, k), at(a, all[j + 1] ?? 1.15), width * tall));
    levels.forEach((k, j) => rays.forEach((a, i) => { if ((i * 7 + j * 3) % 4 !== 0) line(at(a, k), at(next(i), k * (0.93 + ((i * 5 + j) % 3) * 0.06)), width * tall * 0.75); }));
  }
}

/** Lleva el espectáculo de cada luchador pegado a la cámara. */
export class SuperShows {
  readonly group = new THREE.Group();
  private readonly shows = new Map<CharacterId, Stage>();
  private readonly crack = new Strokes(420, 46);
  private current: Stage | null = null;
  private t = 0;
  private leaving = 0;
  private dir = 1;
  private broken = 0;
  /** Delante de los luchadores solo cuando el golpe manda. */
  veil = true;

  constructor(players: readonly CharacterId[], shelf: Shelf) {
    for (const id of new Set(players)) {
      const stage = new Stage();
      SHOWS[id](stage, shelf);
      this.shows.set(id, stage);
      this.group.add(stage.back, stage.front);
      stage.back.visible = stage.front.visible = false;
    }
    this.group.add(this.crack.mesh);
    this.group.traverse((mesh) => { mesh.frustumCulled = false; });
  }
  /** `freeze` = frames de pose antes de soltar el golpe. */
  start(id: CharacterId, dir: 1 | -1, freeze: number): void {
    this.hide();
    this.current = this.shows.get(id) ?? null;
    this.t = -freeze;
    this.leaving = 0;
    this.dir = dir;
  }
  get playing(): boolean { return this.current !== null && this.leaving === 0; }
  finish(): void { if (this.current && this.leaving === 0) this.leaving = 1e-3; }
  shatter(frames = CRACK_FRAMES): void { this.broken = frames; }
  wipe(): void { this.hide(); this.broken = 0; this.crack.clear(); }
  private hide(): void {
    if (this.current) this.current.back.visible = this.current.front.visible = false;
    this.current = null;
  }
  update(delta: number, view: View): void {
    const unit = view.height / H;
    this.group.position.set(view.x, view.y, 0);
    this.group.scale.set(unit, unit, 1);
    this.broken = Math.max(0, this.broken - delta);
    if (this.broken > 0) {
      const size = H * (1.04 + (CRACK_FRAMES - this.broken) * 0.003);
      this.crack.begin(H / view.lines);
      drawCrack(this.crack, size * view.aspect, size, Math.min(1, this.broken / 16));
      this.crack.end();
    } else this.crack.clear();
    const show = this.current;
    if (!show) return;
    this.t += delta;
    if (this.leaving > 0) this.leaving += delta / 14;
    if (this.leaving >= 1) { this.hide(); return; }
    const { back, front } = show;
    back.visible = this.t > -24;
    front.visible = this.veil && this.t > 0 && this.leaving === 0;
    // Al irse, todo sale disparado hacia delante.
    const go = this.leaving ** 2;
    const wide = Math.max(1, view.aspect / (W / H));
    for (const layer of [back, front]) { layer.scale.set(this.dir * wide * (1 + go * 0.8), 1 + go * 0.8, 1); layer.position.x = this.dir * go * W; }
    show.play(this.t);
  }
  dispose(): void {
    this.group.traverse((mesh) => { if (mesh instanceof THREE.Mesh) { (mesh.geometry as THREE.BufferGeometry).dispose(); (mesh.material as THREE.Material).dispose(); } });
  }
}
