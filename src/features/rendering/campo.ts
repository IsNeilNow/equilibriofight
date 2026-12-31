import * as THREE from 'three';
import { graphics } from '../../shared/lib/equipo';
import { withNoir } from './noir';
import { dice, Strokes, type Ink } from './trazos';
import { quad, Shaded } from './sombreado';

/** `lines` = líneas de píxeles que tiene el lienzo: con eso los trazos saben cuánto mide un punto. */
export interface View { readonly x: number; readonly y: number; readonly height: number; readonly aspect: number; readonly lines: number }

const VERTEX = /* glsl */ `
uniform vec2 uCenter;
uniform vec3 uDeep, uGlow;
varying vec3 vInk;
varying vec3 vAt;
void main(){
  float r = length(position.xy - uCenter) * .5;
  vInk = mix(uDeep, uGlow, exp(-r * 2.1)) + uGlow * .14 * smoothstep(.5, 0., abs(position.y - uCenter.y) * .5);
  vAt = vec3(position.xy, r);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position.xy, 0., 1.);
}`;
/** El color ya viene mezclado de los vértices; aquí solo se agrega la trama de cartel de las esquinas. */
const FRAGMENT = withNoir(/* glsl */ `
uniform float uFade;
varying vec3 vInk;
varying vec3 vAt;
void main(){
  vec3 c = vInk;
#ifndef CORTO
  vec2 g = vAt.xy * 23.; float soft = fwidth(g.y) * .7; g.x += mod(floor(g.y), 2.) * .5;
  float away = length(fract(g) - .5), size = .42 * smoothstep(.35, 1.1, vAt.z);
  c *= 1. - .45 * (1. - smoothstep(size - soft, size + soft, away)) * step(.01, size);
#endif
  gl_FragColor = vec4(c, uFade);
}`);

const flat = (color: string): THREE.Color => new THREE.Color(color).convertLinearToSRGB();
const WHITE: Ink = [1, 1, 1];
const NIGHT: Ink = [0, 0.005, 0.03];
const ICE: Ink = [0.92, 1, 1];
/** Brochazos que corren hacia el centro, en toda la vuelta. */
const LANES = 144;
/** Lo que sobra alrededor de la pantalla. */
const OVER = 1.12;
/** Lo más que se ladea la cámara en un remate, contando su vaivén. */
const LEAN = Math.sin(0.3);
const smooth = (t: number): number => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };

/** Qué está pasando con la energía en este cuadro. */
export interface Surge {
  readonly time: number;
  /** Opacidad de todo el fondo. */
  readonly fade: number;
  /** Cuánto se junta (0..1) y, después de soltarla, cuánto se abrió (0..1). */
  readonly pull: number;
  readonly burst?: number;
  /** Destello blanco que lo cubre todo. */
  readonly white?: number;
  /** De dónde sale, en medias pantallas desde el centro. */
  readonly center?: readonly [x: number, y: number];
  readonly roll?: number;
}

/**
 * Fondo de energía vivo: color encendido al centro, brochazos que corren, relámpagos y la onda al soltarla.
 * Son trazos y degradados de verdad: se ve nítido en cualquier pantalla y casi no cuesta.
 */
export class EnergyField {
  readonly group = new THREE.Group();
  private readonly field: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private readonly strokes: Strokes;
  private readonly accent = flat('#ffffff');
  private readonly glow: THREE.Color;
  private width = 0;

  /** `arcade` = con relámpagos, onda y destello en cruz: la pantalla de los súper. */
  constructor(deep: string, glow: string, order: number, private readonly arcade: boolean) {
    this.glow = flat(glow);
    const uniforms = { uCenter: { value: new THREE.Vector2() }, uDeep: { value: flat(deep) }, uGlow: { value: this.glow }, uFade: { value: 0 } };
    this.field = new THREE.Mesh(quad(2, 2, 34, 28), new Shaded({ vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms, transparent: true, depthTest: false, depthWrite: false, ...(graphics().lite && { defines: { CORTO: '' } }) }));
    this.field.renderOrder = order;
    this.field.frustumCulled = false;
    this.strokes = new Strokes(700, order + 0.01);
    this.group.add(this.field, this.strokes.mesh);
    this.group.visible = false;
  }

  tint(deep: string, glow: string): void {
    (this.field.material.uniforms.uDeep!.value as THREE.Color).copy(flat(deep));
    this.glow.copy(flat(glow));
  }
  /** Color de quien suelta el súper. */
  mark(color: string): void { this.accent.copy(flat(color)); }

  update({ time, fade, pull, burst = 0, white = 0, center = [0, 0], roll = 0 }: Surge, view: View): void {
    this.group.visible = fade > 0.004;
    if (!this.group.visible) return;
    this.group.position.set(view.x, view.y, 0);
    this.group.rotation.z = roll;
    this.group.scale.setScalar(view.height / 2);
    // Con la cámara ladeada, las esquinas de la pantalla quedan más lejos: el color tiene que llegar hasta ellas.
    const [w, h] = [(view.aspect + LEAN) * OVER, (1 + view.aspect * LEAN) * OVER];
    if (this.width !== w) this.stretch(w, h);
    const { uniforms: u } = this.field.material;
    u.uFade!.value = fade;
    (u.uCenter!.value as THREE.Vector2).set(center[0], center[1]);
    this.strokes.begin(2 / view.lines);
    this.streaks(center, time, burst, Math.max(pull, burst) * 0.9 * fade, Math.hypot(view.aspect, 1) * OVER + Math.hypot(center[0], center[1]));
    if (this.arcade) {
      for (let i = 0; i < 4; i++) this.bolt(center, i, time, fade);
      if (burst > 0 && burst < 1) this.wave(center, burst, fade);
      this.flare(center, pull * fade);
    }
    if (white > 0) this.strokes.sheet(w * 1.2, h * 1.2, WHITE, Math.min(1, white) * fade);
    this.strokes.end();
  }

  /** La malla cubre justo la pantalla, sea del ancho que sea. */
  private stretch(w: number, h: number): void {
    this.width = w;
    const position = this.field.geometry.getAttribute('position') as THREE.BufferAttribute;
    const uv = this.field.geometry.getAttribute('uv') as THREE.BufferAttribute;
    for (let i = 0; i < position.count; i++) position.setXY(i, (uv.getX(i) * 2 - 1) * w, (uv.getY(i) * 2 - 1) * h);
    position.needsUpdate = true;
  }

  /** Brochazos radiales, angostos hacia el centro y cargados hacia afuera: entran durante la carga y salen al soltar. */
  private streaks([cx, cy]: readonly [number, number], time: number, burst: number, alpha: number, reach: number): void {
    const flow = time * (burst > 0.01 ? -0.05 : 0.035);
    const { r, g, b } = this.glow;
    const bright: Ink = [Math.min(1, r * 1.5), Math.min(1, g * 1.5), Math.min(1, b * 1.5)];
    const seen = (at: number): number => smooth((at - 0.2) / 0.48) * alpha;
    for (let id = 0; id < LANES; id++) {
      if (dice(id, 3) < 0.42) continue;
      const often = 0.45 + 0.45 * dice(id, 2);
      const phase = flow * (1 + dice(id, 5)) + dice(id, 9);
      const angle = ((id + 0.5 + (dice(id, 4) - 0.5) * 0.7) / LANES) * Math.PI * 2;
      const [c, s] = [Math.cos(angle), Math.sin(angle)];
      const pick = dice(id, 7);
      const lane = ((Math.PI * 2) / LANES) * (0.42 + 0.3 * dice(id, 11));
      for (let turn = Math.floor(0.2 * often + phase); turn <= reach * often + phase; turn++) {
        const [tail, head] = [Math.max(0.2, (turn - phase) / often), Math.min(reach, (turn + 0.54 - phase) / often)];
        if (head > tail) this.strokes.line(cx + c * tail, cy + s * tail, cx + c * head, cy + s * head, 0, head * lane, pick < 0.45 ? NIGHT : pick < 0.8 ? bright : WHITE, seen(tail), seen(head));
      }
    }
  }

  /** Relámpago de trazo recto: grueso al nacer, afilado en la punta y con su resplandor. */
  private bolt([cx, cy]: readonly [number, number], i: number, time: number, fade: number): void {
    const age = time * 0.16 + i * 1.7;
    const [beat, life] = [Math.floor(age), age - Math.floor(age)];
    const angle = dice(beat, i) * Math.PI * 2;
    const [c, s] = [Math.cos(angle), Math.sin(angle)];
    const reach = (0.45 + dice(i, beat) * 0.7) * 2;
    const steps = 11;
    const kink = (n: number, seed: number): number => dice(n + beat * 31, i * 7 + seed) - 0.5;
    const at = (n: number): readonly [number, number, number] => {
      const x = 0.24 + ((reach - 0.24) * n) / steps;
      const zig = n === steps ? 0 : (kink(Math.floor(n / 2.5), 1) * 0.26 + kink(n, 2) * 0.13) * Math.min(1, x / 0.5);
      return [cx + c * x - s * zig, cy + s * x + c * zig, (1 - n / steps) * (1 - life * 0.7)];
    };
    const { r, g, b: blue } = this.glow;
    for (const [width, color, alpha] of [[0.12, [r, g, blue] as Ink, 0.32], [0.046, NIGHT, 1], [0.025, ICE, 1]] as const) {
      for (let n = 0; n < steps; n++) {
        const [a, b] = [at(n), at(n + 1)];
        this.strokes.line(a[0], a[1], b[0], b[1], width * a[2], width * b[2], color, alpha * fade, alpha * fade, n > 0 && n < steps - 1);
      }
    }
  }

  /** Onda al soltar. */
  private wave([cx, cy]: readonly [number, number], burst: number, fade: number): void {
    const sides = 72;
    const { r, g, b: blue } = this.accent;
    const beat = Math.floor(burst * 9);
    const at = (n: number): readonly [number, number] => {
      const k = n % sides;
      const reach = (burst * 1.7 + (dice(k, beat) - 0.5) * 0.05 + Math.sin((k / sides) * Math.PI * 14 + burst * 9) * 0.025) * 2;
      const a = (k / sides) * Math.PI * 2;
      return [cx + Math.cos(a) * reach, cy + Math.sin(a) * reach];
    };
    for (const [width, color] of [[0.4, NIGHT], [0.26, [(r + 1) / 2, (g + 1) / 2, (blue + 1) / 2] as Ink]] as const) for (let n = 0; n < sides; n++) {
      const [a, b] = [at(n), at(n + 1)];
      this.strokes.line(a[0], a[1], b[0], b[1], width * burst, width * burst, color, (1 - burst) * fade, (1 - burst) * fade, true);
    }
  }

  /** Destello en cruz. */
  private flare([cx, cy]: readonly [number, number], alpha: number): void {
    if (alpha <= 0) return;
    const { r, g, b } = this.accent;
    const light: Ink = [r * 0.3 + 0.7, g * 0.3 + 0.7, b * 0.3 + 0.7];
    const seen = Math.min(1, alpha);
    this.strokes.glow(cx, cy, 0.5, light, seen);
    for (const [dx, dy, wide] of [[0, 1.5, 0.07], [0, -1.5, 0.07], [2, 0, 0.06], [-2, 0, 0.06]] as const) this.strokes.line(cx, cy, cx + dx, cy + dy, wide, 0, light, seen, 0);
  }

  dispose(): void {
    this.field.geometry.dispose();
    this.field.material.dispose();
    this.strokes.dispose();
  }
}
