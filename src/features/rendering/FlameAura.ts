import * as THREE from 'three';
import { graphics } from '../../shared/lib/equipo';
import { FLAME_STEPS, flameRamp, type AuraIntensity } from '../characters/auras';
import { grainTexture } from './luzCuerpo';
import { withNoir } from './noir';
import { quad, Shaded } from './sombreado';
import { BODY_VERTEX } from './tintaShader';

/**
 * Fuego de verdad alrededor de un luchador. No es un contorno: hay un lienzo chico de puro calor donde, cuadro por cuadro, el calor sube, se
 * enrosca, se enfría y se apaga. La leña es la silueta del dibujo de ese instante. Todo pasa en el sitio del escenario y no en el del cuerpo:
 * si gira en el aire, salta hacia atrás o cambia de lado, la llama no da la vuelta con él, se queda atrás y sigue subiendo.
 */

/** Lo que mide el lienzo de calor alrededor del cuerpo, y cuánto queda por debajo de los pies. */
const ROOM = { width: 3.7, height: 4.2, below: 0.45 } as const;
/** Puntos por unidad. */
const FINE = { fine: 40, lite: 28 } as const;

interface Burn {
  /** Unidades que sube por cuadro, calor que pierde y cuánto se enrosca. */
  readonly rise: number; readonly cool: number; readonly swirl: number;
  readonly fuel: number;
  /** Cuánto se nota. */
  readonly gain: number;
  /** Hasta dónde llega por encima de la cabeza. */
  readonly reach: number;
  /** Brasas por segundo. */
  readonly embers: number;
}
const BURNS: Readonly<Record<AuraIntensity, Burn>> = {
  idle: { rise: 0.031, cool: 0.033, swirl: 0.013, fuel: 0.68, gain: 0.88, reach: 0.9, embers: 4 },
  charged: { rise: 0.046, cool: 0.0245, swirl: 0.020, fuel: 0.88, gain: 1, reach: 1.35, embers: 20 },
  sentence: { rise: 0.056, cool: 0.0190, swirl: 0.023, fuel: 0.94, gain: 1.05, reach: 1.65, embers: 30 },
};
/** Si de un cuadro a otro apareció en otra parte, el fuego empieza de nuevo ahí. */
const LEAP = 1.4;
/** Cuadros que tarda en apagarse lo que queda cuando se acaba la leña. */
const DYING = 46;
const EMBERS = { fine: 34, lite: 18 } as const;

const FLAT = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position.xy * 2., 0., 1.); }`;

/** El calor de hace un instante, corrido hacia arriba, revuelto y un poco más frío. */
const RISE = /* glsl */ `
uniform sampler2D uOld, uGrain;
/** Centro y tamaño del lienzo en el escenario, y cuánto se movió desde la última vez. */
uniform vec4 uWindow;
uniform vec2 uMoved, uDot;
/** Subida, enfriado, remolino y viento. */
uniform vec4 uBurn;
uniform float uDelta, uTime, uSeed;
varying vec2 vUv;
void main(){
  vec2 at = uWindow.xy + (vUv - .5) * uWindow.zw;
  // Un remolino ancho arma las lenguas y otro chico las rompe; los dos suben con el fuego.
  float wide = texture2D(uGrain, vec2(at.x * .115 + uSeed, at.y * .080 - uTime * .0042)).r - .5;
  float fine = texture2D(uGrain, vec2(at.x * .330 - uSeed, at.y * .200 - uTime * .0100)).r - .5;
  float cut = texture2D(uGrain, vec2(at.x * .170 + uSeed * 2., at.y * .070 - uTime * .0088)).g;
  vec2 go = vec2((wide * 2.6 + fine * 1.5) * uBurn.z + uBurn.w, uBurn.x * (1. + wide * 1.3 + fine * .9)) * uDelta;
  vec2 from = vUv + (uMoved - go) / uWindow.zw;
  float heat = texture2D(uOld, from).r * .64 + (texture2D(uOld, from + vec2(uDot.x, 0.)).r + texture2D(uOld, from - vec2(uDot.x, 0.)).r) * .18;
  heat -= uBurn.y * uDelta * (.58 + .90 * cut);
  vec2 inside = step(abs(from - .5), vec2(.5)), edge = smoothstep(vec2(.5), vec2(.42), abs(vUv - .5));
  gl_FragColor = vec4(max(0., heat) * inside.x * inside.y * min(1., edge.x * edge.y * 1.4), 0., 0., 1.);
}`;

/** Cuánto se asoma la leña fuera del dibujo, en unidades. */
const BARK = 0.2;
/** La leña: el cuerpo tal como está dibujado y un poco más ancho, sin lo que ya perdió, prendido a parches. */
const FUEL = /* glsl */ `
uniform sampler2D uMap, uPieces, uGrain;
uniform float uGone, uFuel, uTime, uSeed;
uniform vec2 uSize;
varying vec2 vUv, vWorld;
void main(){
  vec2 near = clamp(vUv, 0., 1.), away = (vUv - near) * uSize;
  float a = smoothstep(.06, .42, textureLod(uMap, near, 5.2).a * exp(-dot(away, away) * 90.));
  if (uGone > 0.) {
    float piece = floor((floor(texture2D(uPieces, near).r * 255. + .5) + .5) / 16.) - 1.;
    if (piece >= 0. && mod(floor(uGone / exp2(piece)), 2.) > .5) a = 0.;
  }
  if (a < .02) discard;
  float patchy = texture2D(uGrain, vec2(vWorld.x * .33 + uSeed, vWorld.y * .21 - uTime * .0075)).r * .6 + texture2D(uGrain, vec2(vWorld.x * .80 - uSeed, vWorld.y * .48 - uTime * .0160)).r * .4;
  gl_FragColor = vec4(uFuel * a * (.62 + .46 * smoothstep(.36, .60, patchy)), 0., 0., 1.);
}`;

const SHOW_VERTEX = /* glsl */ `
/** El lienzo de calor, y el pedazo que hace falta pintar: centro y tamaño. */
uniform vec4 uWindow, uFrame;
varying vec2 vUv, vAt;
void main(){
  vAt = uFrame.xy + position.xy * uFrame.zw;
  vUv = (vAt - uWindow.xy) / uWindow.zw + .5;
  gl_Position = projectionMatrix * viewMatrix * vec4(vAt, -.12, 1.);
}`;
const SHOW = withNoir(/* glsl */ `
uniform sampler2D uHeat, uGrain, uRamp;
uniform vec4 uWindow, uFrame;
uniform float uTime, uSeed, uGain;
varying vec2 vUv, vAt;
void main(){
  // Las hebras suben más aprisa que las lenguas: ahí está lo vivo de la llama.
  float strand = texture2D(uGrain, vec2(vAt.x * .235 + uSeed, vAt.y * .062 - uTime * .0083)).g - .5;
  float curl = texture2D(uGrain, vec2(vAt.x * .300 - uSeed, vAt.y * .220 - uTime * .0125)).r - .5;
  float heat = texture2D(uHeat, vUv + vec2(curl * .20 + strand * .04, strand * .22 - curl * .16) / uWindow.zw).r;
  // En un salto rápido queda calor hasta la orilla de lo que se pinta: ahí se deshace en lenguas, nunca en línea recta.
  vec2 half_ = uFrame.zw * .5, low = vAt - uFrame.xy + half_, high = uFrame.xy + half_ - vAt, ragged = vec2(curl, strand) * .34;
  vec2 rim = smoothstep(vec2(0.), vec2(.26, .18), low + ragged * vec2(1., .5)) * smoothstep(vec2(0.), vec2(.26, .34), high + ragged);
  heat *= rim.x * rim.y;
  // Contraste: donde apenas hay calor se abre el hueco, y donde sobra se junta la llama.
  heat = heat * (.94 + strand * .85) + curl * .16 * smoothstep(.02, .25, heat);
  heat = smoothstep(.045, .98, heat);
  if (heat < .03) discard;
  vec4 fire = texture2D(uRamp, vec2(heat, .5));
  gl_FragColor = vec4(fire.rgb * uGain, fire.a * min(1., uGain));
}`);

const EMBER_VERTEX = /* glsl */ `
attribute vec4 aEmber;
attribute vec2 aGlow;
varying vec2 vSpot, vGlow;
void main(){
  vSpot = position.xy * 2.;
  vGlow = aGlow;
  gl_Position = projectionMatrix * viewMatrix * vec4(aEmber.xyz + vec3(position.xy * vec2(aEmber.w, aEmber.w * 1.35), 0.), 1.);
}`;
const EMBER = withNoir(/* glsl */ `
uniform sampler2D uRamp;
varying vec2 vSpot, vGlow;
void main(){
  float spot = 1. - dot(vSpot, vSpot);
  if (spot <= 0. || vGlow.x <= 0.) discard;
  float core = smoothstep(.45, .85, spot);
  vec3 c = texture2D(uRamp, vec2(mix(.20, .95, vGlow.x * vGlow.y), .5)).rgb;
  float a = mix(spot * spot * .35, 1., core) * min(1., vGlow.x * 2.);
  gl_FragColor = vec4(c * a * 1.15, a * .5);
}`);

type Uniforms = Record<string, THREE.IUniform>;
type Pane = THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
/** La luz se suma y a la vez tapa un poco lo de atrás: así se ve fuego también contra un cielo claro. Por los dos lados: quien mira a la izquierda está en espejo. */
const LIT = { side: THREE.DoubleSide, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor } as const;
const riser = (uniforms: Uniforms): THREE.ShaderMaterial => new Shaded({ vertexShader: FLAT, fragmentShader: RISE, uniforms, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending });
const log = (uniforms: Uniforms): THREE.ShaderMaterial => new Shaded({ vertexShader: BODY_VERTEX, fragmentShader: FUEL, uniforms, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
const shown = (uniforms: Uniforms): THREE.ShaderMaterial => new Shaded({ vertexShader: SHOW_VERTEX, fragmentShader: SHOW, uniforms, ...LIT });
const spark = (uniforms: Uniforms): THREE.ShaderMaterial => new Shaded({ vertexShader: EMBER_VERTEX, fragmentShader: EMBER, uniforms, ...LIT });
/** Una muestra de cada sombreado, para traducirlos antes de empezar. */
export const everyFlame = (): THREE.Object3D[] => [riser({}), log({}), shown({}), spark({})].map((material) => new THREE.Mesh(quad(), material));

const eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
interface Ember { x: number; y: number; z: number; vx: number; vy: number; life: number; span: number; size: number; heat: number }
/** Hasta dónde llega el dibujo de este cuadro, en el escenario. */
export interface Extent { readonly left: number; readonly right: number; readonly bottom: number; readonly top: number }

export class FlameAura {
  /** Las llamas y las brasas: van detrás del cuerpo. No heredan su giro ni su espejo. */
  readonly meshes: readonly [Pane, Pane];
  private targets: [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget];
  private readonly step: Pane;
  private readonly wood: Pane;
  private readonly camera = new THREE.OrthographicCamera(-ROOM.width / 2, ROOM.width / 2, ROOM.height / 2, -ROOM.height / 2, 0, 20);
  private readonly ramp: THREE.DataTexture;
  private readonly window = new THREE.Vector4(0, 1.6, ROOM.width, ROOM.height);
  private readonly frame = new THREE.Vector4(0, 1, 1, 1);
  private readonly embers: Ember[];
  private readonly spots: THREE.InstancedBufferAttribute;
  private readonly glows: THREE.InstancedBufferAttribute;
  private readonly time = { value: 0 };
  private intensity: AuraIntensity = 'idle';
  private amount = 0;
  /** Cuadros sin leña. */
  private cold = DYING;
  /** Lo que falta por avanzar la próxima vez que se pinte. */
  private due = 0;
  private fresh = true;
  private carry = 0;
  private cursor = 0;
  private roll = 1;
  private readonly moved = new THREE.Vector2();
  /** Medidas del dibujo de ahora, y la orilla de más que lleva la leña. */
  private readonly size: THREE.Vector2;
  private readonly bark: { readonly pad: THREE.Vector2; readonly span: readonly THREE.Vector2[] };

  /**
   * `body` = la postura de este instante, compartida con el cuerpo; `root` = dónde está puesto en el escenario.
   * `seed` hace que dos fuegos juntos no bailen igual.
   */
  constructor(geometry: THREE.BufferGeometry, body: Uniforms, private readonly root: THREE.Object3D, auraColor: string, seed: number) {
    const { lite } = graphics();
    const dots = lite ? FINE.lite : FINE.fine;
    const [width, height] = [Math.round(ROOM.width * dots), Math.round(ROOM.height * dots)];
    const canvas = (): THREE.WebGLRenderTarget => new THREE.WebGLRenderTarget(width, height, { format: THREE.RGFormat, depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    this.targets = [canvas(), canvas()];
    this.ramp = new THREE.DataTexture(flameRamp(auraColor), FLAME_STEPS, 1, THREE.RGBAFormat);
    this.ramp.colorSpace = THREE.NoColorSpace;
    this.ramp.magFilter = this.ramp.minFilter = THREE.LinearFilter;
    this.ramp.needsUpdate = true;
    const common = { uGrain: { value: grainTexture() }, uWindow: { value: this.window }, uTime: this.time, uSeed: { value: seed } };
    this.step = new THREE.Mesh(quad(), riser({ ...common, uOld: { value: null }, uMoved: { value: this.moved }, uDot: { value: new THREE.Vector2(1.15 / width, 1.15 / height) }, uBurn: { value: new THREE.Vector4() }, uDelta: { value: 0 } }));
    // Comparte la postura con el cuerpo, pero no su recorte: la leña sale un poco del dibujo.
    this.size = body.uSize!.value as THREE.Vector2;
    const knots = (body.uSpan!.value as readonly THREE.Vector2[]).map(() => new THREE.Vector2(0, 1));
    this.bark = { pad: new THREE.Vector2(), span: knots };
    this.wood = new THREE.Mesh(geometry, log({ ...body, uPad: { value: this.bark.pad }, uSpan: { value: knots }, uGrain: common.uGrain, uFuel: { value: 0 }, uTime: this.time, uSeed: common.uSeed }));
    this.wood.matrixAutoUpdate = this.wood.matrixWorldAutoUpdate = false;
    for (const mesh of [this.step, this.wood]) mesh.frustumCulled = false;
    this.camera.position.z = 10;
    const flames = new THREE.Mesh(quad(), shown({ ...common, uHeat: { value: null }, uRamp: { value: this.ramp }, uGain: { value: 1 }, uFrame: { value: this.frame } }));
    const total = lite ? EMBERS.lite : EMBERS.fine;
    this.embers = Array.from({ length: total }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, life: 0, span: 1, size: 0, heat: 1 }));
    const points = new THREE.InstancedBufferGeometry();
    const spot = quad();
    points.index = spot.index;
    points.setAttribute('position', spot.getAttribute('position'));
    points.setAttribute('aEmber', (this.spots = new THREE.InstancedBufferAttribute(new Float32Array(total * 4), 4)));
    points.setAttribute('aGlow', (this.glows = new THREE.InstancedBufferAttribute(new Float32Array(total * 2), 2)));
    points.instanceCount = total;
    const embers = new THREE.Mesh(points, spark({ uRamp: { value: this.ramp } }));
    this.meshes = [flames, embers];
    for (const mesh of this.meshes) { mesh.visible = false; mesh.frustumCulled = false; }
    flames.onBeforeRender = (renderer) => this.burn(renderer);
  }

  /** Cuánto arde (0 = se acaba la leña y se apaga solo) y con qué fuerza. */
  set(amount: number, intensity: AuraIntensity): void { this.amount = amount; this.intensity = intensity; }
  get glow(): number { return this.amount; }
  get strength(): AuraIntensity { return this.intensity; }
  recolor(auraColor: string): void { (this.ramp.image.data as Uint8Array).set(flameRamp(auraColor)); this.ramp.needsUpdate = true; }
  /** Detrás de quién va cada cosa. */
  layer(order: number): void { this.meshes[0].renderOrder = order; this.meshes[1].renderOrder = order + 0.1; }
  /** Apagado de golpe. */
  clear(): void {
    this.amount = this.carry = this.due = 0;
    this.cold = DYING;
    this.fresh = true;
    for (const ember of this.embers) ember.life = 0;
    for (const mesh of this.meshes) mesh.visible = false;
  }

  /** Avanza `delta` cuadros. `extent` = lo que ocupa el dibujo; `wind` = hacia dónde sopla en el lugar. */
  update(delta: number, extent: Extent, wind: number, gone: boolean): void {
    const [flames, embers] = this.meshes;
    const burning = this.amount > 0.02 && !gone;
    this.cold = burning ? 0 : this.cold + delta;
    if (this.cold >= DYING && this.embers.every(({ life }) => life <= 0)) { if (flames.visible) this.clear(); return; }
    const waking = !flames.visible;
    const { rise, cool, swirl, fuel, gain, reach, embers: rate } = BURNS[this.intensity];
    const { window, moved } = this;
    // Un cuerpo más grande o más lejano arde a su tamaño.
    const size = Math.abs(this.root.scale.y) || 1;
    window.z = ROOM.width * size;
    window.w = ROOM.height * size;
    // El lienzo sigue al cuerpo, pero el calor que ya soltó se queda donde estaba.
    const [x, y] = [this.root.position.x, this.root.position.y + (ROOM.height / 2 - ROOM.below) * size];
    if (waking || Math.abs(x - window.x - moved.x) > LEAP || Math.abs(y - window.y - moved.y) > LEAP) { this.fresh = true; moved.set(0, 0); } else moved.set(moved.x + x - window.x, moved.y + y - window.y);
    window.x = x;
    window.y = y;
    this.time.value += delta;
    const { pad, span } = this.bark;
    pad.set(BARK / Math.max(0.1, this.size.x), BARK / Math.max(0.1, this.size.y));
    for (const knot of span) knot.set(-pad.x, 1 + pad.x);
    this.due = Math.min(4, this.due + delta);
    (this.step.material.uniforms.uBurn!.value as THREE.Vector4).set(rise * size, cool, swirl * size, wind * 0.006 * size);
    this.wood.material.uniforms.uFuel!.value = burning ? fuel * Math.min(1, 0.35 + this.amount * 0.75) : 0;
    flames.material.uniforms.uGain!.value = gain;
    this.fit(extent, reach * size, waking ? 1 : Math.min(1, delta * 0.045));
    flames.visible = true;
    embers.visible = true;
    this.fly(delta, extent, burning ? rate * Math.min(1, this.amount * 1.1) : 0, wind);
  }

  /** El pedazo que hace falta pintar: crece de inmediato y se encoge despacio, porque el fuego tarda en irse. */
  private fit({ left, right, bottom, top }: Extent, reach: number, ease: number): void {
    const { frame, window } = this;
    const [halfW, halfH] = [window.z / 2, window.w / 2];
    const grow = (now: number, goal: number, out: 1 | -1): number => (out * (goal - now) > 0 ? goal : now + (goal - now) * ease);
    const l = Math.max(window.x - halfW, grow(frame.x - frame.z / 2, left - 0.42, -1));
    const r = Math.min(window.x + halfW, grow(frame.x + frame.z / 2, right + 0.42, 1));
    const b = Math.max(window.y - halfH, grow(frame.y - frame.w / 2, bottom - 0.2, -1));
    const t = Math.min(window.y + halfH, grow(frame.y + frame.w / 2, top + reach, 1));
    frame.set((l + r) / 2, (b + t) / 2, Math.max(0.1, r - l), Math.max(0.1, t - b));
  }

  private random(): number { this.roll = (this.roll * 16807) % 2147483647; return this.roll / 2147483647; }
  /** Brasas: saltan del cuerpo, suben a tirones, se encogen y se apagan. */
  private fly(delta: number, { left, right, bottom, top }: Extent, rate: number, wind: number): void {
    this.carry = Math.min(3, this.carry + (rate / 60) * delta);
    for (; this.carry >= 1; this.carry--) {
      const ember = this.embers[this.cursor++ % this.embers.length]!;
      const [middle, half] = [(left + right) / 2, Math.min(0.75, (right - left) / 2)];
      Object.assign(ember, {
        x: middle + (this.random() * 2 - 1) * half, y: bottom + (0.12 + this.random() * 0.75) * (top - bottom), z: this.random() * 0.5 - 0.3, vx: (this.random() - 0.5) * 0.022, vy: 0.018 + this.random() * 0.03,
        life: 1, span: 34 + this.random() * 46, size: 0.034 + this.random() ** 2 * 0.062, heat: 0.7 + this.random() * 0.3,
      });
    }
    const time = this.time.value;
    this.embers.forEach((ember, i) => {
      if (ember.life > 0) {
        ember.life = Math.max(0, ember.life - delta / ember.span);
        ember.vx += (Math.sin(time * 0.13 + i * 2.1 + ember.y * 3) * 0.0011 + wind * 0.0004) * delta;
        ember.vx *= 0.985 ** delta;
        ember.x += ember.vx * delta;
        ember.y += ember.vy * delta;
      }
      this.spots.setXYZW(i, ember.x, ember.y, ember.z, ember.size * (0.35 + 0.65 * Math.min(1, ember.life * 1.6)));
      this.glows.setXY(i, ember.life, ember.heat * (0.82 + 0.18 * Math.sin(time * 0.7 + i * 5)));
    });
    this.spots.needsUpdate = this.glows.needsUpdate = true;
  }

  /** Un paso del fuego, justo antes de pintarlo. */
  private burn(renderer: THREE.WebGLRenderer): void {
    if (this.due <= 0 && !this.fresh) return;
    const { step, wood, camera, window, targets: [old, next] } = this;
    const { uniforms } = step.material;
    const [target, clearing] = [renderer.getRenderTarget(), renderer.autoClear];
    renderer.autoClear = false;
    if (this.fresh) { renderer.setRenderTarget(old); renderer.clearColor(); }
    this.fresh = false;
    uniforms.uOld!.value = old.texture;
    uniforms.uDelta!.value = this.due;
    this.due = 0;
    renderer.setRenderTarget(next);
    renderer.render(step, eye);
    if ((wood.material.uniforms.uFuel!.value as number) > 0) {
      wood.matrixWorld.copy(this.root.matrixWorld);
      camera.position.set(window.x, window.y, 10);
      camera.zoom = ROOM.height / window.w;
      camera.updateProjectionMatrix();
      renderer.render(wood, camera);
    }
    renderer.setRenderTarget(target);
    renderer.autoClear = clearing;
    this.moved.set(0, 0);
    this.targets = [next, old];
    const { material } = this.meshes[0];
    material.uniforms.uHeat!.value = next.texture;
    material.uniformsNeedUpdate = true;
  }

  dispose(): void {
    this.targets.forEach((target) => target.dispose());
    this.ramp.dispose();
    this.step.geometry.dispose();
    for (const mesh of this.meshes) mesh.geometry.dispose();
    for (const { material } of [this.step, this.wood, ...this.meshes]) material.dispose();
  }
}
