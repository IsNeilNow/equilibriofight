import * as THREE from 'three';
import { seeded } from '../../../shared/lib/math';
import { withNoir } from '../noir';
import { paintTexture } from '../textures';
import { AIR_GLSL, NOISE_GLSL, SHEET, toX, toY, type Air } from './aire';
import CUTOUTS from './capas.json';
import type { Rack } from './archivo';
import { quad, Shaded } from '../sombreado';

/** Cosas del lugar que se mueven por su cuenta. Las medidas van en píxeles de la lámina, como todo lo pintado. */
export interface Extra { readonly mesh: THREE.Mesh; dispose(): void }
/** `rack` = las láminas del lugar, por si toma un trozo de alguna. */
export type Recipe = (air: Air, rack: Rack) => Extra;
interface Common {
  /** Cercanía: 1 en el plano de pelea, 0 en el infinito. */
  readonly near: number;
  /** Entre qué capas va: 0.5 detrás de las paredes, 1.5 delante. */
  readonly order: number;
}

const HEAD = /* glsl */ `varying vec2 vUv; varying float vFade; ${AIR_GLSL}`;
const paint = (hex: string): THREE.Color => new THREE.Color(hex).convertLinearToSRGB();

/** Cómo se pinta cada cosa viva. Quedan en lista para que la tarjeta las aprenda todas de una vez, antes de jugar. */
interface Kind { readonly vertex: string; readonly fragment: string; readonly glow: boolean }
const KINDS: Kind[] = [];
function kind(vertex: string, fragment: string, glow = false): Kind {
  const made: Kind = { vertex: `${HEAD}\nuniform float uNear;\n${vertex}`, fragment: withNoir(`varying vec2 vUv; varying float vFade; uniform float uTime; uniform vec3 uTint;\n${fragment}`), glow };
  KINDS.push(made);
  return made;
}
const materialOf = ({ vertex, fragment, glow }: Kind, uniforms: Record<string, THREE.IUniform>): THREE.ShaderMaterial => new Shaded({
  vertexShader: vertex, fragmentShader: fragment, uniforms, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: glow ? THREE.AdditiveBlending : THREE.NormalBlending,
});
/** Una muestra vacía de cada cosa viva. */
export const everyLiving = (): THREE.Object3D[] => KINDS.map((each) => new THREE.Mesh(quad(), materialOf(each, {})));

function build(air: Air, geometry: THREE.BufferGeometry, { near, order }: Common, look: Kind, uniforms: Record<string, THREE.IUniform>): Extra {
  const material = materialOf(look, { ...air, ...uniforms, uNear: { value: near } });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.renderOrder = order;
  mesh.frustumCulled = false;
  const dispose = (): void => {
    geometry.dispose();
    material.dispose();
  };
  return { mesh, dispose };
}
/** Muchas copias de un cuadro; cada una con sus cuatro datos. */
function copies(count: number, data: (i: number, rnd: () => number) => readonly [number, number, number, number], seed: number): THREE.InstancedBufferGeometry {
  const card = quad();
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setIndex(card.getIndex());
  geometry.setAttribute('position', card.getAttribute('position'));
  geometry.setAttribute('uv', card.getAttribute('uv'));
  const rnd = seeded(seed);
  geometry.setAttribute('aData', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: count }, (_, i) => data(i, rnd)).flat()), 4));
  geometry.instanceCount = count;
  return geometry;
}

/* ───────────── Pájaros y peces ───────────── */

type Fauna = 'gaviota' | 'cuervo' | 'grulla' | 'golondrina' | 'murcielago' | 'libelula' | 'pez' | 'aguila';
const FRAMES = 4;
const CELL = 128;
const INK = '#120c18';
/** Un ala vista de lado: sale del hombro, se dobla en el codo y se afila hacia la punta. `angle` en grados, 90 = hacia arriba. */
function wing(ctx: CanvasRenderingContext2D, angle: number, length: number, chord: number, fill: string, x = 2): void {
  const a = (-angle * Math.PI) / 180;
  const at = (along: number, across: number): [number, number] => [x + Math.cos(a) * along - Math.sin(a) * across, -4 + Math.sin(a) * along + Math.cos(a) * across];
  // El borde de ataque mira hacia la cabeza; las plumas, hacia la cola.
  const back = Math.cos(a) * 0 + (angle > 0 && angle < 180 ? -1 : 1);
  ctx.beginPath();
  ctx.moveTo(...at(-2, -7));
  ctx.quadraticCurveTo(...at(length * 0.42, -11 * -back), ...at(length * 0.62, -5 * -back));
  ctx.quadraticCurveTo(...at(length * 0.86, 0), ...at(length, chord * 0.32 * back));
  ctx.quadraticCurveTo(...at(length * 0.72, chord * 0.62 * back), ...at(length * 0.55, chord * 0.86 * back));
  ctx.quadraticCurveTo(...at(length * 0.3, chord * 1.12 * back), ...at(0, chord * 0.9 * back));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.stroke();
}
/** Las dos alas en cada cuadro del aleteo: [lejana, cercana], ángulo y largo. */
const STROKES = [[[72, 0.94], [104, 1]], [[34, 0.8], [158, 0.92]], [[-52, 0.72], [-112, 0.86]], [[28, 0.84], [168, 0.9]]] as const;
function drawFauna(ctx: CanvasRenderingContext2D, kind: Fauna, frame: number): void {
  ctx.lineWidth = 3.4;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  if (kind === 'pez') {
    const bend = [7, 0, -7, 0][frame]!;
    ctx.beginPath();
    ctx.moveTo(44, 0);
    ctx.bezierCurveTo(26, -21, -10, -19, -28, bend * 0.4);
    ctx.lineTo(-52, -15 + bend);
    ctx.quadraticCurveTo(-42, bend * 0.9, -52, 15 + bend);
    ctx.lineTo(-28, bend * 0.4);
    ctx.bezierCurveTo(-10, 19, 26, 21, 44, 0);
    ctx.closePath();
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(14, 0, 13, -0.9, 0.9); ctx.stroke();
    ctx.beginPath(); ctx.arc(28, -4, 3.6, 0, 7); ctx.fillStyle = INK; ctx.fill();
    return;
  }
  if (kind === 'libelula') {
    ctx.globalAlpha = frame % 2 ? 0.55 : 0.85;
    for (const [a, w] of [[-0.5, 40], [0.35, 36], [Math.PI + 0.5, 40], [Math.PI - 0.35, 36]] as const) { ctx.save(); ctx.translate(6, -2); ctx.rotate(a + (frame % 2 ? 0.16 : -0.1)); ctx.beginPath(); ctx.ellipse(w * 0.6, 0, w * 0.6, 7, 0, 0, 7); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.lineWidth = 2.2; ctx.stroke(); ctx.restore(); }
    ctx.globalAlpha = 1;
    ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(18, -2); ctx.quadraticCurveTo(-14, -4, -44, 7); ctx.stroke();
    ctx.beginPath(); ctx.arc(21, -3, 7, 0, 7); ctx.fillStyle = INK; ctx.fill();
    return;
  }
  const looks: Readonly<Record<Exclude<Fauna, 'pez' | 'libelula'>, { span: number; chord: number; far: string; near: string; body: string; tip?: string }>> = {
    gaviota: { span: 54, chord: 15, far: '#b9c4d6', near: '#f4f7fb', body: '#ffffff' }, cuervo: { span: 52, chord: 24, far: '#120d1a', near: '#241b30', body: '#1b1426' },
    grulla: { span: 58, chord: 19, far: '#bccac8', near: '#f6faf8', body: '#ffffff' }, golondrina: { span: 52, chord: 11, far: '#1e2640', near: '#33406a', body: '#2b3554' },
    murcielago: { span: 50, chord: 30, far: '#150e22', near: '#2a1c3e', body: '#1f1530' }, aguila: { span: 60, chord: 26, far: '#2e1e12', near: '#5c3c22', body: '#47301e' },
  };
  const { span, chord, far, near, body } = looks[kind];
  const [back, front] = STROKES[frame]!;
  wing(ctx, back[0], span * back[1], chord, far, 6);
  ctx.beginPath();
  if (kind === 'grulla') {
    // Cuello estirado al frente y patas hacia atrás.
    ctx.moveTo(56, -11); ctx.lineTo(43, -14); ctx.quadraticCurveTo(26, -11, 14, -8); ctx.quadraticCurveTo(-8, -11, -22, -1); ctx.lineTo(-58, 3); ctx.lineTo(-24, 5); ctx.quadraticCurveTo(-2, 10, 14, 0); ctx.quadraticCurveTo(28, -6, 44, -8);
  } else {
    ctx.moveTo(38, -5); ctx.lineTo(29, -10); ctx.quadraticCurveTo(18, -15, 6, -10); ctx.quadraticCurveTo(-14, -8, -26, -2);
    if (kind === 'golondrina') { ctx.lineTo(-54, -10); ctx.lineTo(-36, 0); ctx.lineTo(-52, 8); } else if (kind === 'murcielago') ctx.lineTo(-30, 2);
    else { ctx.lineTo(-46, -7); ctx.lineTo(-48, 5); }
    ctx.lineTo(-24, 5); ctx.quadraticCurveTo(2, 10, 20, 2); ctx.quadraticCurveTo(28, 0, 38, -5);
  }
  ctx.closePath();
  ctx.fillStyle = body;
  ctx.fill();
  ctx.stroke();
  if (kind === 'murcielago') { ctx.beginPath(); ctx.moveTo(20, -12); ctx.lineTo(23, -23); ctx.lineTo(29, -10); ctx.fill(); ctx.stroke(); }
  ctx.beginPath(); ctx.arc(kind === 'grulla' ? 45 : 25, kind === 'grulla' ? -11.5 : -7.5, 1.9, 0, 7); ctx.fillStyle = kind === 'cuervo' || kind === 'murcielago' ? '#ffd84a' : INK; ctx.fill();
  wing(ctx, front[0], span * front[1], chord, near, -2);
}
export function faunaTexture(kind: Fauna): THREE.CanvasTexture {
  return paintTexture(`fauna-${kind}`, CELL * FRAMES, CELL, (ctx) => {
    for (let i = 0; i < FRAMES; i++) { ctx.save(); ctx.translate(CELL * (i + 0.5), CELL / 2); drawFauna(ctx, kind, i); ctx.restore(); }
  });
}

const FLOCK = kind(/* glsl */ `
attribute vec4 aData;
uniform vec4 uRun;   // tamaño, velocidad, aleteos por segundo, planeo
uniform vec2 uRange; // altura mínima y máxima
varying float vWho;
void main(){
  float dir = sign(uRun.y), own = .8 + aData.z * .4, t = uTime + aData.w * 60.;
  float x = mod(aData.x * 24. + uTime * abs(uRun.y) * own, 24.) - 12.;
  float y = mix(uRange.x, uRange.y, aData.y) + sin(t * .6) * .16 + sin(t * 1.7) * .05;
  // Aletea a ratos y a ratos planea.
  float glide = step(uRun.w, .5 + .5 * sin(t * .55 + aData.w * 9.));
  float beat = mix(1., mod(floor(t * uRun.z * 4.), 4.), glide);
  vWho = aData.z;
  vUv = vec2((uv.x + beat) / 4., uv.y);
  vFade = smoothstep(-12., -10.5, x) * (1. - smoothstep(10.5, 12., x));
  float size = uRun.x * (.72 + aData.z * .5), tip = cos(t * .6) * .10;
  vec2 q = position.xy * size; q = vec2(q.x * cos(tip) - q.y * sin(tip), q.x * sin(tip) + q.y * cos(tip)); q.x *= dir;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(place(vec2(x * dir, y) + q, uNear), 1.);
}`, /* glsl */ `
uniform sampler2D uMap; uniform vec3 uPaint[3]; varying float vWho;
void main(){ vec4 c = texture2D(uMap, vUv); float a = c.a * vFade; if (a < .02) discard; vec3 dye = vWho < .5 ? uPaint[0] : vWho < .8 ? uPaint[1] : uPaint[2]; gl_FragColor = vec4(c.rgb * dye * uTint, a); }`);
export interface FlockOptions extends Common { readonly kind: Fauna; readonly count: number; readonly top: number; readonly bottom: number; readonly size: number; readonly speed: number; readonly flaps?: number; readonly glide?: number; readonly colors?: readonly string[] }
/** Bandada que cruza el lugar; `speed` negativa vuela hacia la izquierda. */
export const bandada = (o: FlockOptions): Recipe => (air) => build(air, copies(o.count, (i, rnd) => [(i + rnd() * 0.8) / o.count, rnd(), rnd(), rnd()], o.count * 7 + o.top), o, FLOCK, {
  uMap: { value: faunaTexture(o.kind) }, uRun: { value: new THREE.Vector4(o.size / SHEET.scale, o.speed, o.flaps ?? 2.2, o.glide ?? 0.4) }, uRange: { value: new THREE.Vector2(toY(o.bottom), toY(o.top)) },
  uPaint: { value: [0, 1, 2].map((i) => paint(o.colors?.[i % (o.colors.length || 1)] ?? '#ffffff')) },
});

/* ───────────── Humo, niebla y rocío ───────────── */

const puffTexture = (): THREE.CanvasTexture => paintTexture('vapor', 96, 96, (ctx) => {
  const g = ctx.createRadialGradient(44, 42, 4, 48, 48, 46);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.62, 'rgba(255,255,255,.82)'); g.addColorStop(0.8, 'rgba(255,255,255,.34)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 96, 96);
});
const PUFFS = kind(/* glsl */ `
attribute vec4 aData;
uniform vec4 uPlume; // x, y, cuánto sube, cuánto se abre
uniform vec3 uPace;  // vidas por segundo, deriva, tamaño
void main(){
  float life = fract(uTime * uPace.x + aData.x), wob = sin(uTime * .8 + aData.w * 6.28 + life * 5.);
  vec2 at = uPlume.xy + vec2((uPace.y + uWind * .6) * life * life + wob * .10 * life * uPlume.w + (aData.y - .5) * .16 * uPlume.w, uPlume.z * life);
  float size = uPace.z * (.35 + life * 1.15) * (.8 + aData.z * .45), a = aData.w * 6.28 + life * 1.4;
  vec2 q = position.xy * size; q = vec2(q.x * cos(a) - q.y * sin(a), q.x * sin(a) + q.y * cos(a));
  vUv = uv;
  vFade = smoothstep(0., .14, life) * (1. - smoothstep(.45, 1., life));
  gl_Position = projectionMatrix * modelViewMatrix * vec4(place(at + q, uNear), 1.);
}`, /* glsl */ `
uniform sampler2D uMap; uniform vec4 uPaint;
void main(){ float a = texture2D(uMap, vUv).a * vFade * uPaint.a; if (a < .01) discard; gl_FragColor = vec4(uPaint.rgb * uTint, a); }`);
export interface SmokeOptions extends Common { readonly x: number; readonly y: number; readonly rise: number; readonly size: number; readonly color: string; readonly alpha?: number; readonly count?: number; readonly pace?: number; readonly drift?: number; readonly spread?: number }
/** Columna de humo, vapor o rocío. */
export const humo = (o: SmokeOptions): Recipe => (air) => build(air, copies(o.count ?? 9, (i, rnd) => [(i + rnd() * 0.4) / (o.count ?? 9), rnd(), rnd(), rnd()], Math.round(o.x)), o, PUFFS, {
  uMap: { value: puffTexture() }, uPlume: { value: new THREE.Vector4(toX(o.x), toY(o.y), o.rise / SHEET.scale, o.spread ?? 1) }, uPace: { value: new THREE.Vector3(o.pace ?? 0.12, (o.drift ?? 0) / SHEET.scale, o.size / SHEET.scale) },
  uPaint: { value: new THREE.Vector4(...paint(o.color).toArray(), o.alpha ?? 0.5) },
});

const MIST = kind(/* glsl */ `
uniform vec4 uBox;
varying vec2 vPlace;
void main(){ vUv = uv; vFade = 1.; vec2 p = uBox.xy + position.xy * uBox.zw; vPlace = p; gl_Position = projectionMatrix * modelViewMatrix * vec4(place(p, uNear), 1.); }`, /* glsl */ `
uniform vec4 uPaint; uniform float uSpeed; varying vec2 vPlace;
${NOISE_GLSL}
void main(){
  float v = vUv.y, x = vPlace.x + uTime * uSpeed;
#ifdef CORTO
  float m = .5 + .24 * sin(x * 1.3 + vPlace.y * 2.6) + .18 * sin(x * 2.9 - vPlace.y * 4.1 + 1.7);
#else
  float m = noise(vec2(x * .42, vPlace.y * 1.6 + 3.)) * .58 + noise(vec2(x * .95 + 4., vPlace.y * 3.1)) * .28 + noise(vec2(x * 2.1, vPlace.y * 6.)) * .14;
#endif
  float a = smoothstep(.34, .74, m) * smoothstep(0., .34, v) * (1. - smoothstep(.42, 1., v)) * uPaint.a;
  if (a < .008) discard;
  gl_FragColor = vec4(uPaint.rgb * uTint, a);
}`);
export interface MistOptions extends Common { readonly top: number; readonly bottom: number; readonly color: string; readonly alpha: number; readonly speed?: number }
/** Bancos de niebla que cruzan despacio. */
export const niebla = (o: MistOptions): Recipe => (air) => build(air, quad(), o, MIST, { uBox: { value: new THREE.Vector4(0, (toY(o.top) + toY(o.bottom)) / 2, 24, (o.bottom - o.top) / SHEET.scale) }, uPaint: { value: new THREE.Vector4(...paint(o.color).toArray(), o.alpha) }, uSpeed: { value: o.speed ?? 0.18 } });

/* ───────────── Haces de luz y destellos ───────────── */

export interface BeamOptions extends Common { readonly from: readonly [x: number, y: number, w: number]; readonly to: readonly [x: number, y: number, w: number]; readonly color: string; readonly power: number; /** Cuánto barre de lado a lado, en píxeles, y a qué ritmo. */ readonly sweep?: number; readonly pace?: number; readonly shimmer?: number }
const BEAM = kind(/* glsl */ `
uniform vec3 uFrom, uTo; uniform vec3 uSweep;
varying vec2 vPlace;
void main(){
  float v = 1. - uv.y, go = sin(uTime * uSweep.y + uSweep.z) * uSweep.x;
  vec2 c = mix(uFrom.xy, uTo.xy + vec2(go, 0.), v); float w = mix(uFrom.z, uTo.z, v);
  vUv = vec2(uv.x, v); vFade = 1.; vPlace = c + vec2((uv.x - .5) * w, 0.);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(place(vPlace, uNear), 1.);
}`, /* glsl */ `
uniform vec3 uPaint; uniform vec2 uGive; varying vec2 vPlace;
${NOISE_GLSL}
void main(){
  float side = 1. - abs(vUv.x * 2. - 1.);
#ifdef CORTO
  float ray = .78 + .16 * sin(vUv.x * 19. + uTime * .5), dust = 0.;
#else
  float ray = .55 + .45 * noise(vec2(vUv.x * 7. + uTime * .16, uTime * .11));
  float dust = smoothstep(.70, .92, noise(vPlace * 11. + vec2(uTime * .22, uTime * -.13)) ) * .7;
#endif
  float a = smoothstep(0., .5, side) * smoothstep(0., .08, vUv.y) * (1. - smoothstep(.35, 1., vUv.y)) * mix(1., ray, uGive.y) * uGive.x;
  gl_FragColor = vec4(uPaint * uTint * a * (1. + dust), 1.);
}`, true);
/** Haz de luz con polvo dentro: sol por la ventana, luna entre árboles, reflectores. */
export const haz = (o: BeamOptions): Recipe => (air) => build(air, quad(1, 1, 1, 12), o, BEAM, {
  uFrom: { value: new THREE.Vector3(toX(o.from[0]), toY(o.from[1]), o.from[2] / SHEET.scale) }, uTo: { value: new THREE.Vector3(toX(o.to[0]), toY(o.to[1]), o.to[2] / SHEET.scale) },
  uSweep: { value: new THREE.Vector3((o.sweep ?? 0) / SHEET.scale, o.pace ?? 0.5, (o.from[0] * 0.013) % 6.28) }, uPaint: { value: paint(o.color) }, uGive: { value: new THREE.Vector2(o.power, o.shimmer ?? 0.7) },
});

const SPARKS = kind(/* glsl */ `
attribute vec4 aData;
uniform vec4 uBox; uniform vec2 uPop;
void main(){
  float slot = floor(uTime * uPop.y + aData.w * 7.), t = fract(uTime * uPop.y + aData.w * 7.);
  vec2 at = uBox.xy + (vec2(hash1(slot + aData.x * 31.), hash1(slot * 1.7 + aData.y * 17.)) - .5) * uBox.zw;
  float on = step(.62, hash1(slot * 3.1 + aData.z * 5.));
  vUv = uv; vFade = on * (1. - smoothstep(.0, .16, t));
  gl_Position = projectionMatrix * modelViewMatrix * vec4(place(at + position.xy * uPop.x * (.7 + aData.z * .6), uNear), 1.);
}`, /* glsl */ `
uniform vec3 uPaint;
void main(){ vec2 p = abs(vUv * 2. - 1.); float s = exp(-p.x * 22.) * exp(-p.y * 3.2) + exp(-p.y * 22.) * exp(-p.x * 3.2) + exp(-dot(p, p) * 26.); gl_FragColor = vec4(uPaint * s * vFade * 1.6, 1.); }`, true);
export interface FlashOptions extends Common { readonly box: readonly [number, number, number, number]; readonly count: number; readonly size: number; readonly pace?: number; readonly color?: string }
const boxOf = ([x0, y0, x1, y1]: readonly [number, number, number, number]): THREE.Vector4 => new THREE.Vector4(toX((x0 + x1) / 2), toY((y0 + y1) / 2), (x1 - x0) / SHEET.scale, (y1 - y0) / SHEET.scale);
/** Destellos en cruz que saltan al azar: cámaras del público, sol sobre las olas. */
export const destellos = (o: FlashOptions): Recipe => (air) => build(air, copies(o.count, (_, rnd) => [rnd(), rnd(), rnd(), rnd()], o.count + 3), o, SPARKS, { uBox: { value: boxOf(o.box) }, uPop: { value: new THREE.Vector2(o.size / SHEET.scale, o.pace ?? 1.3) }, uPaint: { value: paint(o.color ?? '#eaf4ff') } });

const DRIPS = kind(/* glsl */ `
attribute vec4 aData;
uniform vec4 uBox; uniform vec2 uPop;
varying float vLife;
void main(){
  float slot = floor(uTime * uPop.y + aData.w * 7.); vLife = fract(uTime * uPop.y + aData.w * 7.);
  float v = hash1(slot * 1.7 + aData.y * 17.); vec2 at = uBox.xy + (vec2(hash1(slot + aData.x * 31.), v) - .5) * uBox.zw;
  vUv = uv; vFade = 1. - vLife;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(place(at + position.xy * vec2(1., .30) * uPop.x * (1.5 - v * .8) * (.3 + vLife), mix(uNear, uNear * .8, v)), 1.);
}`, /* glsl */ `
uniform vec3 uPaint; varying float vLife;
void main(){ float r = length(vUv * 2. - 1.), ring = smoothstep(.20, .0, abs(r - .78)) + smoothstep(.13, .0, abs(r - .42)) * .5; float a = ring * vFade * vFade * .55; if (a < .01) discard; gl_FragColor = vec4(uPaint * uTint, a); }`);
/** Gotas que caen sobre el piso mojado y abren un anillo. */
export const gotas = (o: FlashOptions): Recipe => (air) => build(air, copies(o.count, (_, rnd) => [rnd(), rnd(), rnd(), rnd()], o.count + 11), o, DRIPS, { uBox: { value: boxOf(o.box) }, uPop: { value: new THREE.Vector2(o.size / SHEET.scale, o.pace ?? 1.6) }, uPaint: { value: paint(o.color ?? '#dcecff') } });

/* ───────────── Agua que corre, discos que giran y nieve ───────────── */

/** Ancho de esa pieza en la lámina. */
function widthOf({ stage, piece }: { readonly stage: string; readonly piece: string }): number {
  const [x0, , x1] = (CUTOUTS as unknown as Record<string, Record<string, [number, number, number, number]>>)[stage]![piece]!;
  return x1 - x0;
}
/** Centro y radio de un disco dentro de su recorte, en coordenadas de textura. */
function cutOf({ stage, piece, x, y, radius }: { readonly stage: string; readonly piece: string; readonly x: number; readonly y: number; readonly radius: number }): THREE.Vector4 {
  const [x0, y0, x1, y1] = (CUTOUTS as unknown as Record<string, Record<string, [number, number, number, number]>>)[stage]![piece]!;
  return new THREE.Vector4((x - x0) / (x1 - x0), 1 - (y - y0) / (y1 - y0), radius / (x1 - x0), radius / (y1 - y0));
}

const SPOUT = kind(/* glsl */ `void main(){ vUv = uv; vFade = 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(place(position.xy, uNear), 1.); }`, /* glsl */ `
uniform float uFlow;
${NOISE_GLSL}
void main(){
  float run = vUv.y * 2.1 - uTime * uFlow, x = vUv.x;
  float w = noise(vec2(x * 9., run * 1.6)) * .55 + noise(vec2(x * 21. + 5., run * 3.7)) * .45;
  float edge = smoothstep(.0, .12, x) * (1. - smoothstep(.88, 1., x));
  vec3 c = mix(vec3(.24, .60, .80), vec3(.70, .93, 1.), smoothstep(.30, .56, w));
  c = mix(c, vec3(1.), smoothstep(.56, .68, w));
  c = mix(vec3(.06, .22, .36), c, smoothstep(.0, .10, x) * (1. - smoothstep(.90, 1., x)));
  gl_FragColor = vec4(c * uTint, edge * .94);
}`);
/** Chorro que sigue un camino: el agua corre de verdad a lo largo de él. */
export const chorro = (o: Common & { readonly path: readonly (readonly [number, number])[]; readonly width: number; readonly speed?: number }): Recipe => (air) => {
  const curve = new THREE.CatmullRomCurve3(o.path.map(([x, y]) => new THREE.Vector3(toX(x), toY(y), 0)), false, 'catmullrom', 0.35);
  const steps = 36;
  const total = curve.getLength();
  const position: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const at = curve.getPointAt(i / steps);
    const dir = curve.getTangentAt(i / steps);
    const half = (o.width / SHEET.scale) * (0.46 + 0.16 * (i / steps));
    position.push(at.x - dir.y * half, at.y + dir.x * half, 0, at.x + dir.y * half, at.y - dir.x * half, 0);
    uv.push(0, (i / steps) * total, 1, (i / steps) * total);
    if (i < steps) { const a = i * 2; index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  return build(air, geometry, o, SPOUT, { uFlow: { value: o.speed ?? 3.4 } });
};

const DISC = kind(/* glsl */ `
uniform vec3 uDisc;
void main(){ vUv = uv * 2. - 1.; vFade = 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(place(uDisc.xy + position.xy * 2. * uDisc.z, uNear), 1.); }`, /* glsl */ `
uniform sampler2D uMap; uniform vec4 uCut; uniform float uSpin;
void main(){
  float r = length(vUv); if (r > 1.) discard;
  float a = uTime * uSpin; vec2 q = vec2(vUv.x * cos(a) - vUv.y * sin(a), vUv.x * sin(a) + vUv.y * cos(a));
  vec2 at = uCut.xy + q * uCut.zw;
  vec4 c = texture2D(uMap, vec2(at.x, 1. - at.y));
  gl_FragColor = vec4(c.rgb * uTint, c.a * (1. - smoothstep(.97, 1., r)));
}`);
/** Toma un disco de una pieza recortada y lo hace girar. */
export const giro = (o: Common & { readonly stage: string; readonly piece: string; readonly x: number; readonly y: number; readonly radius: number; readonly speed: number }): Recipe => (air, rack) => {
  const map = rack.take(`${o.stage}~${o.piece}`, widthOf(o));
  const made = build(air, quad(), o, DISC, { uMap: { value: map }, uDisc: { value: new THREE.Vector3(toX(o.x), toY(o.y), o.radius / SHEET.scale) }, uCut: { value: cutOf(o) }, uSpin: { value: o.speed } });
  return { mesh: made.mesh, dispose: () => { made.dispose(); rack.give(map); } };
};

const FLAKES = kind(/* glsl */ `
attribute vec4 aData; uniform vec3 uFall;
void main(){
  float own = .6 + aData.z * .8, y = 5.6 - mod(aData.y * 6.6 + uTime * uFall.x * own, 6.6);
  float x = mod(aData.x * 22. + uTime * (uFall.y + uWind * .35) * own + sin(uTime * .9 + aData.w * 6.28) * .22 + 22., 22.) - 11.;
  vUv = uv; vFade = 1.;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(place(vec2(x, y) + position.xy * uFall.z * own, uNear), 1.);
}`, /* glsl */ `
uniform vec3 uPaint;
void main(){ float a = 1. - smoothstep(.6, 1., length(vUv * 2. - 1.)); if (a < .02) discard; gl_FragColor = vec4(uPaint * uTint, a * .9); }`);
/** Copos (o ceniza) que caen detrás de una ventana o a lo lejos. */
export const copos = (o: Common & { readonly count: number; readonly size: number; readonly fall: number; readonly color: string; readonly drift?: number }): Recipe => (air) => build(air, copies(o.count, (_, rnd) => [rnd(), rnd(), rnd(), rnd()], o.count), o, FLAKES, { uFall: { value: new THREE.Vector3(o.fall, o.drift ?? 0, o.size / SHEET.scale) }, uPaint: { value: paint(o.color) } });
