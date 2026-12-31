import * as THREE from 'three';
import { graphics } from '../../shared/lib/equipo';
import { degToRad, lerp } from '../../shared/lib/math';
import { BANDS, CENTER, STORY_CLIPS, clipIds, cutsOf, drawing, hasDrawnClip, lowest, partCenter, sampleDrawn } from '../animation/dibujos';
import { CUT_PARTS, PART_IDS, type PartId } from '../animation/piezas';
import { NEUTRAL, type SpriteState } from '../animation/pose';
import { foreshorten } from '../combat/llaves';
import { poseAt } from '../characters';
import type { AuraIntensity } from '../characters/auras';
import { auraOf, darkTones, RAMP, rampOf, type Tone } from '../characters/tintes';
import type { CharacterId } from '../characters/types';
import type { ZoneId } from '../combat/anatomy';
import { DAMAGE_TIERS } from '../combat/damage';
import type { Part, Reel, Shelf, Strip } from './carrete';
import { carvedGrid, uDeep, type Orbit } from './hondura';
import { hug, KNOTS, spread, type Reach } from './franjas';
import type { StageInfo } from './stages';
import { CAST_LAYER, lampUniforms, setLamps, type Footing, type Lamp } from './sombras';
import { grainTexture, keyOf, spotsTexture, stuffTexture, type KeyLight } from './luzCuerpo';
import { Mold } from './molde';
import { bloodSheet } from './sangre';
import { BODY_FRAGMENT, BODY_VERTEX, CAST_FRAGMENT, FALL_FRAGMENT, GHOST_FRAGMENT, MIRROR_FRAGMENT, MOLD_VERTEX } from './tintaShader';
import { FlameAura, type Extent } from './FlameAura';
import { quad, Shaded } from './sombreado';

const GHOST_FRAMES = 9;
/** Estelas a la vez y cada cuántos cuadros nace una. */
const TRAIL = { fine: { ghosts: 4, every: 3 }, lite: { ghosts: 2, every: 5 } } as const;
const MAX_WOUNDS = 6;
/** Pieza que sostiene a cada una. */
const HOLDER: Readonly<Partial<Record<PartId, PartId>>> = { 'antebrazo-a': 'brazo-a', 'mano-a': 'antebrazo-a', 'antebrazo-b': 'brazo-b', 'mano-b': 'antebrazo-b', 'pierna-a': 'muslo-a', 'pie-a': 'pierna-a', 'pierna-b': 'muslo-b', 'pie-b': 'pierna-b' };
/** Ellas pelean igual de duro pero conservan la cara limpia. */
const FAIR: ReadonlySet<CharacterId> = new Set(['gato', 'caballo', 'ajolote']);

/** Lo que siente el luchador mientras espera; en los golpes la cara va dibujada en cada fotograma. */
export const MOODS = ['cansado', 'furia', 'miedo', 'burla', 'alegria'] as const;
export type Mood = (typeof MOODS)[number];
const MOOD_CLIPS: Readonly<Record<Mood, string>> = { cansado: 'idle-c', furia: 'idle-f', miedo: 'idle-m', burla: 'idle-a', alegria: 'idle-a' };

/** `reveal` = opacidad del esqueleto; con `lens` solo se ve alrededor de esa pieza. */
export interface Radiography { readonly reveal: number; readonly lens?: { readonly part: PartId; readonly radius: number } }

interface DamageLook { blood: number; bruises: number; tears: number; fatigue: number }
/** Interpola entre niveles para que la sangre avance de forma continua. */
function damageLook(ratio: number): DamageLook {
  const next = DAMAGE_TIERS.findIndex((tier) => tier.minDamage > ratio);
  if (next === -1) return DAMAGE_TIERS[DAMAGE_TIERS.length - 1]!;
  const a = DAMAGE_TIERS[next - 1]!;
  const b = DAMAGE_TIERS[next]!;
  const t = (ratio - a.minDamage) / (b.minDamage - a.minDamage);
  return { blood: lerp(a.blood, b.blood, t), bruises: lerp(a.bruises, b.bruises, t), tears: lerp(a.tears, b.tears, t), fatigue: lerp(a.fatigue, b.fatigue, t) };
}

/** Más de esto y el dibujo se deformaría. */
const clampSway = (value: number): number => Math.max(-0.032, Math.min(0.032, value));

type Sheet = THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
interface Uniforms { [name: string]: THREE.IUniform }

/** Ojos de los gigantes del menú, medidos en su guardia desde el centro de la cabeza: x, y del cercano; x, y del lejano. */
const GIANT_EYES: Readonly<Partial<Record<CharacterId, readonly number[]>>> = {
  gato: [0.173, -0.011, 0.076, -0.006], caballo: [0.182, 0.001, 0.082, -0.006], perro: [0.11, 0.043, 0.016, 0.042], cuervo: [0.138, 0.077, 0.017, 0.074], oso: [0.155, 0.039, 0.039, 0.037], rana: [0.131, 0.136, -0.05, 0.132],
  ajolote: [0.186, -0.031, 0.082, -0.026], panda: [0.161, 0.019, 0.045, 0.016], mono: [0.149, -0.046, 0.066, -0.055], tigre: [0.156, 0.041, 0.051, 0.04], pulpo: [0.151, -0.032, 0.034, -0.034],
};

/** Lo primero que cualquiera intenta: se trae antes que lo demás. */
const FIRST_MOVES = ['lp', 'hp', 'lk', 'hk', 'throw-f', 'sp1', 'dlk', 'dhk'];

/** Para un dibujo sin mapa de volumen: todo mira de frente y a plena luz. */
const FLAT = new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1, THREE.RGBAFormat);
FLAT.needsUpdate = true;
function rampTexture(id: CharacterId, tone: Tone): THREE.DataTexture {
  const texture = new THREE.DataTexture(rampOf(id, tone), RAMP.width, RAMP.height, THREE.RGBAFormat);
  texture.colorSpace = THREE.NoColorSpace;
  texture.magFilter = texture.minFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

/** El cuerpo en manos de otro. Al dar vueltas alrededor de quien lo carga se ve cada vez más angosto y luego del otro lado. */
const carried = (state: SpriteState, { rot, spin, dy }: { readonly rot: number; readonly spin: number; readonly dy: number }): SpriteState => ({ ...state, rot: state.rot + rot, y: state.y + dy, yaw: foreshorten(spin) });

/** Cuánto se asoma fuera del dibujo: la piel nada, la tela lo que se mece. */
const SKIN: Reach = { side: 0.008, up: 0, down: 0 };
const CLOTH: Reach = { side: 0.09, up: 0.06, down: 0.06 };

type SkinPart = Readonly<Record<string, string>>;
/** Lo que se suma al dibujo según cómo va la pelea: heridas, cortes o la radiografía. */
const [WHOLE, WOUNDED, SEVERED, SKELETON]: readonly [SkinPart, SkinPart, SkinPart, SkinPart] = [{}, { HERIDAS: '' }, { HERIDAS: '', CORTES: '' }, { HUESOS: '' }];
/** Teñido o no, con luz de escena, con volumen y en su versión corta. */
interface Skin { readonly dyed: boolean; readonly light: boolean; readonly shaped: boolean; readonly lite: boolean }
function skinMaterial(fragment: string, { dyed, light, shaped, lite }: Skin, parts: SkinPart, uniforms: Uniforms): THREE.ShaderMaterial {
  const lit = shaped && fragment === BODY_FRAGMENT;
  const defines = { ...(dyed && { TINTE: '' }), ...(lit && { VOLUMEN: '' }), ...(lit && light && { LUZ: '' }), ...(lite && { CORTO: '' }), ...parts };
  return new Shaded({ vertexShader: BODY_VERTEX, fragmentShader: fragment, uniforms, defines, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide });
}
const harmMold = (uniforms: Uniforms): THREE.ShaderMaterial => new Shaded({ vertexShader: MOLD_VERTEX, fragmentShader: BODY_FRAGMENT, uniforms, defines: { ...SEVERED, MOLDE: '' }, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending });
/** Cada cuántos cuadros avanzan los hilos de sangre cuando se calculan en chico. */
const TRICKLE = 6;
/** Lo que el cuerpo deja en el piso: su reflejo y, sin mapa de siluetas, su sombra tendida. */
const floorMaterial = (kind: 'reflejo' | 'sombra', uniforms: Uniforms): THREE.ShaderMaterial => new Shaded({
  vertexShader: BODY_VERTEX, fragmentShader: kind === 'sombra' ? FALL_FRAGMENT : MIRROR_FRAGMENT, uniforms, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
  defines: { ...(kind === 'sombra' && { SOMBRA: '' }), ...(graphics().lite && { CORTO: '' }) },
});
const castMaterial = (uniforms: Uniforms): THREE.ShaderMaterial => new Shaded({
  vertexShader: BODY_VERTEX, fragmentShader: CAST_FRAGMENT, uniforms, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
  blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
});
/** Una muestra de cada piel posible: con sus colores o teñido, con la luz de la pelea o la de los menús, sano, herido, cortado y en huesos. */
export function everySkin(): THREE.Object3D[] {
  const { volume: shaped, lite, light: lamps } = graphics();
  const samples: THREE.Object3D[] = [];
  const add = (material: THREE.Material): void => { samples.push(new THREE.Mesh(quad(), material)); };
  for (const dyed of [false, true]) {
    for (const light of lamps ? [true, false] : [false]) for (const parts of [WHOLE, WOUNDED, SEVERED, SKELETON]) add(skinMaterial(BODY_FRAGMENT, { dyed, light, shaped, lite }, parts, {}));
    add(skinMaterial(GHOST_FRAGMENT, { dyed, light: false, shaped, lite }, WHOLE, {}));
  }
  if (lite) { add(harmMold({})); add(floorMaterial('sombra', {})); }
  add(floorMaterial('reflejo', {}));
  return samples;
}

/** Luchador 2D: enseña el dibujo que toca en cada instante y le pone encima heridas, sangre, cortes y energía. No conoce las reglas del combate. */
export class SpriteFighter {
  readonly root = new THREE.Group();
  readonly ready: Promise<void>;
  private readonly reel: Reel;
  private readonly body: Sheet;
  /** Tres versiones del mismo sombreado, con los mismos datos: ileso, herido y con piezas de menos. Las dos últimas cuestan más. */
  private readonly skins: readonly THREE.ShaderMaterial[];
  /** El cuadro liso de siempre; con la cámara girando se cambia por una malla fina que toma el relieve. */
  private readonly plain: THREE.PlaneGeometry;
  private readonly bones: Sheet;
  private readonly flames: FlameAura;
  /** Su silueta en el mapa de sombras, y el color que le tocó en él. */
  private readonly cast: Sheet | null;
  private readonly channel: THREE.Vector3 | null;
  private readonly lamps = lampUniforms();
  private readonly behind = { value: new THREE.Vector3() };
  private readonly ghosts: readonly { mesh: Sheet; life: number; strip: Strip | null }[];
  private readonly wounds: THREE.Vector4[] = Array.from({ length: MAX_WOUNDS }, () => new THREE.Vector4());
  private readonly centers: THREE.Vector2[] = PART_IDS.map(() => new THREE.Vector2());
  private readonly cuts: THREE.Vector4[] = CUT_PARTS.map(() => new THREE.Vector4());
  private readonly hurt: number[] = PART_IDS.map(() => 0);
  private readonly breaks: number[] = PART_IDS.map(() => 0);
  /** Radiografía: cuánto se ve y por qué lente. */
  private radio: Radiography | null = null;
  /** Dónde vive cada herida: pieza, desfase respecto a su centro y tamaño. */
  private readonly woundSpots: { part: PartId; dx: number; dy: number; size: number }[] = [];
  /** Muelles: aplastamiento al caer y vaivén del cuerpo al acelerar o frenar. */
  private readonly springs = { squash: 0, squashV: 0, lean: 0, leanV: 0, lastX: 0, speed: 0, lastY: 0, rise: 0 };
  /** Tela, pelo y colas: péndulo que se retrasa cuando el cuerpo arranca, frena, salta o cae. */
  private readonly sway = { x: 0, y: 0, vx: 0, vy: 0 };
  private gone = 0;
  /** Con el daño visible apagado no hay heridas, moretones ni desgarros. */
  showDamage = true;
  showBlood = true;
  mood: Mood | null = null;
  /** Mueve la boca mientras habla. */
  talking = false;
  /** Estela continua: dash, especiales y embestidas. */
  trail = false;
  /** Viento del escenario: + hacia la derecha del cuadro. */
  wind = 0;
  private clip = '';
  private state: SpriteState = NEUTRAL;
  private strip: Strip | null = null;
  private ghostCursor = 0;
  private woundCursor = 0;
  private trailClock = 0;
  private readonly wake: { readonly ghosts: number; readonly every: number };
  /** Aspecto de reposo: 0 dibujo normal, 3 copia de tinta. */
  private skin: 0 | 3 = 0;
  private readonly light = new THREE.Vector3(1, 1, 1);
  private readonly rim = new THREE.Vector3(0.5, 0.6, 0.8);
  /** De dónde viene la luz principal y de qué color. */
  private readonly key: KeyLight = { from: new THREE.Vector3(-0.42, 0.62, 0.66).normalize(), tint: new THREE.Vector3(1, 0.97, 0.9) };
  /** Filos de neón, en el orden de la hoja (se cruzan cuando el dibujo va en espejo). */
  private readonly neon = [new THREE.Vector3(), new THREE.Vector3()] as const;
  private neons: readonly [THREE.Color, THREE.Color] | null = null;
  private readonly puddle: Sheet;
  /** Su sombra tendida en el piso, donde no hay mapa de siluetas. */
  private readonly fall: Sheet | null;
  /** Cuánto refleja el piso y qué tan áspero es. */
  private readonly floor = new THREE.Vector2(0, 1);
  /** El brazo o la pierna con que sujeta, otra vez, por delante de quien tiene agarrado. */
  private readonly grasp: Sheet;
  private grasping = 0;
  /** Tabla con los tonos de su variación. */
  private ramp: THREE.DataTexture | null = null;
  private look: DamageLook = DAMAGE_TIERS[0]!;
  private clock = 0;

  /** `tone` = con cuál de sus colores sale; 0 son los originales. `part` = su papel, si solo va a salir en una escena. */
  constructor(readonly id: CharacterId, private readonly shelf: Shelf, order = 10, readonly tone: Tone = 0, part?: Part) {
    this.reel = shelf.get(id);
    const basics = part ? this.reel.perform(part) : shelf.lean ? this.reel.greet() : this.reel.settle();
    this.ready = tone === 0 ? basics : this.reel.dye(basics);
    const geometry = this.plain = quad(1, 1, 1, BANDS);
    this.wake = shelf.lite ? TRAIL.lite : TRAIL.fine;
    const whole = this.createMaterial(BODY_FRAGMENT);
    this.skins = [whole, this.createMaterial(BODY_FRAGMENT, WOUNDED, whole.uniforms), this.createMaterial(BODY_FRAGMENT, SEVERED, whole.uniforms)];
    this.body = new THREE.Mesh(geometry, whole);
    this.bones = new THREE.Mesh(geometry, this.createMaterial(BODY_FRAGMENT, SKELETON));
    // El reflejo y la sombra comparten con el cuerpo su dibujo y su postura.
    this.puddle = new THREE.Mesh(geometry, floorMaterial('reflejo', { ...whole.uniforms, uFloor: { value: this.floor } }));
    this.puddle.renderOrder = 4.5;
    this.fall = shelf.lite ? new THREE.Mesh(geometry, floorMaterial('sombra', { ...whole.uniforms, uFall: { value: new THREE.Vector4() }, uInk: { value: new THREE.Color(0.08, 0.03, 0.1) } })) : null;
    if (this.fall) this.fall.renderOrder = 4.8;
    for (const mesh of [this.puddle, ...(this.fall ? [this.fall] : [])]) {
      mesh.visible = false;
      mesh.frustumCulled = false;
      this.root.add(mesh);
    }
    this.grasp = new THREE.Mesh(geometry, this.body.material);
    const only = (mask: number): void => { const { material } = this.body; material.uniforms.uOnly!.value = mask; material.uniformsNeedUpdate = true; };
    this.grasp.onBeforeRender = () => only(this.grasping);
    this.grasp.onAfterRender = () => only(0);
    this.grasp.visible = false;
    this.grasp.frustumCulled = false;
    this.root.add(this.grasp);
    // El fuego toma del cuerpo solo la silueta y la postura; lo demás lo lleva por su cuenta.
    this.flames = new FlameAura(geometry, whole.uniforms, this.root, auraOf(id, tone), 0.13 + id.length * 0.19 + id.charCodeAt(0) * 0.07 + order * 0.031);
    if (shelf.lite) this.castHarm();
    this.channel = shelf.light?.shade.channel() ?? null;
    this.cast = this.channel && this.createCast(geometry, this.channel);
    if (this.cast) this.root.add(this.cast);
    this.ghosts = Array.from({ length: this.wake.ghosts }, () => ({ mesh: new THREE.Mesh(geometry, this.createMaterial(GHOST_FRAGMENT)), life: 0, strip: null }));
    // Se traducen antes de la pelea: el primer golpe no puede detenerse a hacerlo.
    this.root.add(...this.skins.slice(1).map((skin) => { const spare = new THREE.Mesh(geometry, skin); spare.visible = false; return spare; }));
    this.layer(order);
    this.root.add(...this.flames.meshes);
    for (const mesh of [...this.ghosts.map((g) => g.mesh), this.body, this.bones]) {
      mesh.visible = false;
      mesh.frustumCulled = false;
      this.root.add(mesh);
    }
  }

  /** Sin tarjeta gráfica, las heridas se calculan en chico cuando cambia el dibujo o avanza la sangre, y al cuerpo solo le queda recortar la orilla. */
  private castHarm(): void {
    const { uniforms } = this.skins[0];
    const mold = new Mold(harmMold(uniforms), 168, 224, THREE.RGBAFormat);
    uniforms.uField = { value: mold.texture };
    const turn = Math.floor(Math.random() * TRICKLE);
    this.body.onBeforeRender = (renderer) => {
      if (this.body.material === this.skins[0]) return;
      const level = (name: string): number => Math.round((uniforms[name]!.value as number) * 40);
      mold.pour(renderer, `${(uniforms.uMap!.value as THREE.Texture | null)?.id}/${this.woundCursor}/${this.gone}/${Math.floor((this.clock + turn) / TRICKLE)}/${level('uBlood')}/${level('uTear')}/${level('uBruise')}`);
    };
    this.skins[0].addEventListener('dispose', () => mold.dispose());
  }

  private createCast(geometry: THREE.PlaneGeometry, channel: THREE.Vector3): Sheet {
    const mesh = new THREE.Mesh(geometry, castMaterial({ ...this.body.material.uniforms, uChannel: { value: channel } }));
    mesh.layers.set(CAST_LAYER);
    mesh.frustumCulled = false;
    mesh.visible = false;
    return mesh;
  }
  /** Luces en movimiento que lo alcanzan. */
  lightBy(lamps: readonly Lamp[]): void { setLamps(this.lamps, lamps); }
  /** Quién va delante de él: le quita algo de luz donde se enciman. */
  coveredBy(other: SpriteFighter | null): void { if (other?.channel) this.behind.value.copy(other.channel); else this.behind.value.set(0, 0, 0); }

  private createMaterial(fragment: string, parts: SkinPart = {}, shared?: Uniforms): THREE.ShaderMaterial {
    const { light, shaped, lite } = this.shelf;
    return skinMaterial(fragment, { dyed: this.tone !== 0, light: light !== null, shaped, lite }, parts, shared ?? this.createUniforms(fragment));
  }
  private createUniforms(fragment: string): Uniforms {
    const aura = new THREE.Color(auraOf(this.id, this.tone)).convertLinearToSRGB();
    const uniforms: Uniforms = {
      uMap: { value: null }, uRelief: { value: FLAT }, uCarved: { value: 0 }, uDeep, uPieces: { value: null }, uSway: { value: new THREE.Vector2() }, uGale: { value: 1 }, uUnder: { value: null }, uHasUnder: { value: 0 }, uWreck: { value: null }, uBreak: { value: this.breaks }, uReveal: { value: 1 }, uLens: { value: new THREE.Vector3() }, uSize: { value: new THREE.Vector2(1, 1) }, uAnchor: { value: new THREE.Vector2() }, uTexel: { value: new THREE.Vector2() },
      uPad: { value: new THREE.Vector2() }, uSpan: { value: Array.from({ length: KNOTS }, () => new THREE.Vector2(0, 1)) }, uShift: { value: new THREE.Vector2() }, uScale: { value: new THREE.Vector2(1, 1) }, uTime: { value: 0 }, uTilt: { value: 0 }, uRot: { value: 0 }, uBend: { value: 0 }, uYaw: { value: 1 },
      uBlood: { value: 0 }, uBruise: { value: 0 }, uTear: { value: 0 }, uFlash: { value: 0 }, uXray: { value: 0 }, uGhost: { value: 0 }, uSilhouette: { value: 0 }, uHue: { value: 0 }, uGray: { value: 0 }, uGone: { value: 0 }, uOnly: { value: 0 },
      uAura: { value: 0 }, uAuraColor: { value: aura },
      uLight: { value: this.light }, uRim: { value: this.rim }, uRimL: { value: this.neon[0] }, uRimR: { value: this.neon[1] }, uNeon: { value: 0 }, uHurt: { value: this.hurt }, uCenters: { value: this.centers }, uEyes: { value: new THREE.Vector4() }, uCuts: { value: this.cuts }, uWounds: { value: this.wounds }, uSeed: { value: this.id.length * 4.7 + this.id.charCodeAt(1) * 0.37 },
    };
    const { light, shaped, lite } = this.shelf;
    if (fragment === BODY_FRAGMENT) Object.assign(uniforms, { uSpots: { value: spotsTexture(!lite) }, uStuff: { value: stuffTexture(this.id, lite) }, uSection: { value: bloodSheet('corte') } });
    const lit = shaped && fragment === BODY_FRAGMENT;
    if (lit) Object.assign(uniforms, { uVolume: { value: null }, uTurn: { value: new THREE.Vector3(1, 0, 1) }, uGrain: { value: grainTexture() }, uKey: { value: this.key.from }, uKeyTint: { value: this.key.tint }, ...(light && { ...light.uniforms, ...this.lamps, uBehind: this.behind }) });
    if (this.tone !== 0) Object.assign(uniforms, { uTones: { value: null }, uLuz: { value: null }, uRamp: { value: (this.ramp ??= rampTexture(this.id, this.tone)) }, uDark: { value: darkTones(this.id) } });
    return uniforms;
  }
  /** Le da relieve mientras la cámara gira a su alrededor. El lado que queda más cerca se pinta al final, para que tape a lo de atrás. */
  carve(orbit: Orbit | null): void {
    const side = Math.sign(this.root.scale.x) || 1;
    const shape = orbit && orbit.deep > 0 ? carvedGrid(orbit.yaw * side >= 0, orbit.pitch >= 0) : this.plain;
    if (this.body.geometry === shape) return;
    for (const mesh of [this.body, this.bones, this.grasp, this.puddle]) mesh.geometry = shape;
  }
  /** Plano en el que se dibuja: quien ataca o sujeta va delante de quien recibe. La energía puede quedarse más atrás para no tapar a nadie. */
  layer(order: number, glow = order - 0.5): void {
    this.flames.layer(glow);
    this.ghosts.forEach(({ mesh }) => { mesh.renderOrder = order; });
    this.body.renderOrder = order + 1;
    this.bones.renderOrder = order + 2;
    this.grasp.renderOrder = order + 4.5;
  }
  /** Piezas suyas que pasan por delante del cuerpo que tiene agarrado. */
  clutch(parts: readonly PartId[]): void { this.grasping = parts.reduce((mask, part) => mask + 2 ** PART_IDS.indexOf(part), 0); }
  private set(name: string, value: number): void { this.body.material.uniforms[name]!.value = value; }

  /** Trae en segundo plano los golpes que quizá use en la pelea. */
  prepare(): Promise<void> { return this.reel.stock([...FIRST_MOVES, ...clipIds(this.id).filter((clip) => !STORY_CLIPS.has(clip))]); }
  /** Trae de una vez lo que puede pasarle contra este rival. */
  expect(clips: readonly string[]): Promise<void> { return this.reel.expect(clips, FIRST_MOVES); }
  /** Deja lista una animación concreta. */
  warm(clip: string): void { this.reel.warm(clip); }

  setDamage(ratio: number): void {
    // Con la vida llena (nuevo round o práctica) las heridas se cierran.
    if (ratio === 0 && this.woundCursor > 0) this.clearWounds();
    this.look = damageLook(ratio);
    const fair = FAIR.has(this.id);
    this.set('uBlood', this.showDamage && this.showBlood ? this.look.blood * (fair ? 0.72 : 1) : 0);
    this.set('uBruise', this.showDamage ? this.look.bruises * (fair ? 0.3 : 1) : 0);
    this.set('uTear', this.showDamage ? this.look.tears * (fair ? 0.6 : 1) : 0);
  }
  /** Abre una herida en la zona golpeada: se queda en ese miembro aunque el cuerpo cambie de postura. */
  wound(zone: ZoneId, damage: number): void {
    if (!this.showDamage || !this.showBlood) return;
    const part: PartId = zone === 'cuello' || zone === 'abdomen' ? 'torso' : zone;
    const spread = ((this.woundCursor * 0.37) % 1) - 0.5;
    // Como mucho dos heridas por zona: la cara se tiene que seguir leyendo.
    const same = this.woundSpots.flatMap((spot, i) => (spot?.part === part ? [i] : []));
    const slot = same.length >= 2 ? same[this.woundCursor % 2]! : this.woundCursor % MAX_WOUNDS;
    this.woundCursor++;
    const limb = part !== 'cabeza' && part !== 'torso';
    const size = Math.min(limb ? 0.1 : part === 'cabeza' ? 0.12 : 0.17, 0.055 + damage / 950);
    this.woundSpots[slot] = { part, dx: spread * (limb ? 0.07 : 0.32), dy: (zone === 'cuello' ? 0.24 : zone === 'abdomen' ? -0.18 : 0) + (this.woundCursor % 2 ? 0.08 : -0.06) * (limb ? 0.3 : 1), size: size + this.woundCursor * 1e-5 };
    this.wounds[slot]!.set(0, 0, size, 0);
  }
  /** Castigo acumulado por pieza (0..1). */
  setZones(level: (part: PartId) => number): void {
    PART_IDS.forEach((part, i) => { this.hurt[i] = this.showDamage ? Math.min(1, level(part)) * (FAIR.has(this.id) ? 0.55 : 1) : 0; });
  }
  /** Cuánto se rompió cada pieza por dentro (0..1); se ve en las radiografías. */
  setBreaks(level: (part: PartId) => number): void { PART_IDS.forEach((part, i) => { this.breaks[i] = Math.min(1, level(part)); }); }
  /** Lleva heridas, centros y cortes al dibujo que se ve. */
  private placeMarks(frame: number): void {
    PART_IDS.forEach((part, i) => {
      const center = partCenter(this.id, frame, part);
      if (center) this.centers[i]!.set(center[0], center[1]);
    });
    this.woundSpots.forEach((spot, i) => {
      if (!spot) return;
      const center = partCenter(this.id, frame, spot.part);
      const wound = this.wounds[i]!;
      wound.z = center && !this.isGone(spot.part) ? spot.size : 0;
      if (center) { wound.x = center[0] + spot.dx; wound.y = center[1] + spot.dy; }
    });
    if (!this.gone) return;
    cutsOf(this.id, frame).forEach(([x, y, r, angle], i) => {
      const part = CUT_PARTS[i]!;
      const open = this.isGone(part) && this.isStumpEdge(part) && !this.isGone('torso');
      this.cuts[i]!.set(x, y, open ? r : 0, degToRad(angle));
    });
  }
  /** Punto del escenario donde está una pieza. */
  partPosition(part: PartId): { x: number; y: number } {
    const [x, y] = partCenter(this.id, this.state.frame, part) ?? [0, 0.9];
    const at = this.placement;
    return { x: at.x + x * at.facing, y: at.y + y };
  }
  clearWounds(): void {
    this.woundCursor = 0;
    this.woundSpots.length = 0;
    this.wounds.forEach((w) => w.set(0, 0, 0, 0));
  }
  /** Cuadro de impacto: silueta negra plana. */
  silhouette(active: boolean): void { this.set('uSilhouette', active ? 1 : this.skin); }
  /** Dónde pisa ahora mismo, en el escenario: sirve para ponerle la sombra. */
  get footing(): Footing {
    const { frame, x, y, rot } = this.state;
    const { w, ax, ay } = drawing(this.id, frame);
    const size = Math.abs(this.root.scale.y);
    const side = Math.sign(this.root.scale.x) || 1;
    // Girado, lo más bajo ya no es el borde del dibujo: puede ser una mano o la cabeza.
    const low = Math.abs(rot) > 25 ? y + CENTER + lowest(this.id, frame, rot) : y - ay;
    return { x: this.root.position.x + (x + (w / 2 - ax) * 0.55) * side * size, half: (w / 2) * 0.86 * size, lift: this.root.position.y + low * size + 0.05 };
  }
  /** Altura del centro de la cabeza en el dibujo actual; 0 si todavía no hay dibujo. */
  get headHeight(): number { return this.centers[0]!.y; }
  /** Gigante en sombra: negro, con los ojos encendidos si se sabe dónde los tiene. */
  shade(): void {
    this.set('uSilhouette', 2);
    // Un gigante del fondo no hace sombra sobre el piso.
    this.cast?.layers.disableAll();
    (this.body.material.uniforms.uEyes!.value as THREE.Vector4).fromArray(GIANT_EYES[this.id] ?? [0, 0, 0, 0]);
  }
  /** Copia viva hecha de tinta. */
  becomeInk(): void {
    this.skin = 3;
    this.set('uSilhouette', this.skin);
    this.recolor('#b04cff');
    this.aura(0.55);
  }
  /** Sombra de práctica: la misma tinta, sin energía alrededor. */
  becomeShadow(): void {
    this.becomeInk();
    this.aura(0);
  }
  /** Cambia el color de su energía. */
  recolor(color: string): void {
    const aura = new THREE.Color(color).convertLinearToSRGB();
    this.flames.recolor(color);
    for (const { material } of [this.body, ...this.ghosts.map((g) => g.mesh)]) (material.uniforms.uAuraColor!.value as THREE.Color).copy(aura);
  }
  /** Variante de color: grados de giro del tono. */
  tint(degrees: number): void { this.set('uHue', degToRad(degrees)); }
  /** Los años encima: el pelo pierde color y se aclara. */
  age(amount: number): void { this.set('uGray', amount); }
  /** Luz ambiente del escenario; el contorno recoge su tono más claro. */
  illuminate(color: THREE.Color): void {
    this.light.set(color.r, color.g, color.b);
    this.rim.set(0.35 + color.r * 0.3, 0.4 + color.g * 0.35, 0.55 + color.b * 0.45);
  }
  /** Luz principal del lugar y las de color a sus lados: izquierda y derecha de la pantalla. Sin `mirror`, el piso no refleja ni recibe su sombra. */
  neonize(place: Pick<StageInfo, 'neon' | 'glow' | 'floor' | 'sun' | 'light' | 'night'>, { strength = 1, mirror = true }: { readonly strength?: number; readonly mirror?: boolean } = {}): void {
    const { neon, glow, sun, floor = { gloss: 0, rough: 1 } } = place;
    const key = keyOf(place);
    this.key.from.copy(key.from);
    this.key.tint.copy(key.tint);
    const amount = Math.min(1, glow * strength);
    this.neons = amount > 0 ? [new THREE.Color(neon[0]).convertLinearToSRGB(), new THREE.Color(neon[1]).convertLinearToSRGB()] : null;
    this.set('uNeon', amount);
    this.floor.set(mirror ? floor.gloss : 0, floor.rough);
    if (this.fall) {
      (this.fall.material.uniforms.uFall!.value as THREE.Vector4).set(sun.side, sun.toward, sun.soft, mirror ? sun.dense * 0.92 : 0);
      (this.fall.material.uniforms.uInk!.value as THREE.Color).set(sun.ink).convertLinearToSRGB().multiplyScalar(0.7);
    }
  }
  /** El reflejo repite el dibujo de este cuadro, boca abajo y desde la línea del suelo. */
  private reflect(): void {
    const { puddle, body, fall } = this;
    if (fall) fall.visible = body.visible && (fall.material.uniforms.uFall!.value as THREE.Vector4).w > 0;
    puddle.visible = this.floor.x > 0.02 && body.visible && this.root.position.y < 1.4;
    if (!puddle.visible) return;
    puddle.position.y = -2 * this.root.position.y / (Math.abs(this.root.scale.y) || 1) - 0.05;
    puddle.scale.y = -1;
  }
  /** Ya tiene un dibujo que enseñar. */
  get shown(): boolean { return this.strip !== null; }
  flash(amount: number): void { this.set('uFlash', amount); }
  /** Fuego alrededor: cuánto (0 = se apaga) y con qué fuerza. */
  aura(amount: number, intensity: AuraIntensity = 'idle'): void { this.flames.set(amount, intensity); this.set('uAura', Math.min(1, amount)); }
  /** Cuánta energía suelta ahora mismo. */
  get glow(): number { return this.flames.glow; }
  /** Arde con todo. */
  get blazing(): boolean { return this.flames.strength !== 'idle'; }
  /** La radiografía solo se ve cuando su esqueleto ya está cargado: el cuerpo nunca queda en sombra. */
  xray(radio: Radiography | null): void { this.radio = radio; }
  anticipate(part: Part, soon = false): void { this.reel.anticipate(part, soon ? 1 : 2); }
  /** Va a salir en la pantalla de victoria con estos movimientos. */
  carry(clips: readonly string[]): void { this.reel.carry(clips, this.gone !== 0); }
  /** Trae los esqueletos de los golpes recibidos: algo está a punto de romperse. */
  braceBones(): void { this.reel.warmBonesOf(['hit-high', 'hit-mid', 'hit-low', 'hit-arm', 'hit-leg', 'hit-belly', 'held']); }
  /** Empujón vertical: positivo aplasta (aterrizaje), negativo estira. */
  bump(force: number): void { this.springs.squashV += force; }
  /** Ráfaga sobre la ropa, el pelo y la cola: hacia delante (+) o hacia atrás (−) de quien los lleva. */
  gust(along: number, up = 0): void { this.sway.vx += along; this.sway.vy += up; }

  /** Quita piezas del cuerpo en todas las posturas y deja el muñón a la vista. */
  sever(parts: readonly PartId[]): void {
    for (const part of parts) this.gone |= 1 << PART_IDS.indexOf(part);
    this.set('uGone', this.gone);
    this.ghosts.forEach((g) => { g.life = 0; g.mesh.visible = false; });
  }
  get missing(): boolean { return this.gone !== 0; }
  isGone(part: PartId): boolean { return (this.gone & (1 << PART_IDS.indexOf(part))) !== 0; }
  /** Vuelve a armar el cuerpo. */
  restore(): void {
    this.gone = 0;
    this.set('uGone', 0);
  }
  /** Como recién salido del vestidor. */
  wipe(): void {
    this.restore();
    this.clearWounds();
    this.radio = null;
    this.mood = null;
    this.trail = false;
    this.trailClock = 0;
    this.flash(0);
    this.aura(0);
    this.flames.clear();
    this.hurt.fill(0);
    this.breaks.fill(0);
    Object.assign(this.springs, { squash: 0, squashV: 0, lean: 0, leanV: 0, lastX: 0, speed: 0, lastY: 0, rise: 0 });
    Object.assign(this.sway, { x: 0, y: 0, vx: 0, vy: 0 });
    for (const ghost of this.ghosts) { ghost.life = 0; ghost.mesh.visible = false; }
  }
  /** Solo se ve el corte más alto de cada miembro. */
  private isStumpEdge(part: PartId): boolean { return !this.isGone(HOLDER[part] ?? 'torso'); }
  /** Lugar y orientación actuales, para que las piezas salgan de donde estaban. */
  get placement(): { x: number; y: number; facing: number; rot: number } {
    return { x: this.root.position.x + this.state.x * Math.sign(this.root.scale.x), y: this.root.position.y + this.state.y, facing: Math.sign(this.root.scale.x) || 1, rot: this.state.rot + this.state.tilt };
  }

  private stepSprings(delta: number): void {
    const s = this.springs;
    const speed = delta > 0 ? (this.root.position.x - s.lastX) / delta : 0;
    s.lastX = this.root.position.x;
    if (delta <= 0) return;
    const change = Math.max(-0.12, Math.min(0.12, speed - s.speed));
    s.speed = speed;
    const facing = Math.sign(this.root.scale.x) || 1;
    if (Math.abs(change) < 0.11) s.leanV -= change * 14 * facing;
    const height = this.root.position.y + this.state.y;
    const rise = (height - s.lastY) / delta;
    const lift = Math.max(-0.12, Math.min(0.12, rise - s.rise));
    s.lastY = height;
    s.rise = rise;
    const { sway } = this;
    sway.vx -= change * 0.085 * facing;
    sway.vy -= lift * 0.075;
    for (let left = Math.min(delta, 4); left > 0; left -= 1) {
      const dt = Math.min(1, left);
      s.squashV += (-s.squash * 0.16 - s.squashV * 0.26) * dt;
      s.squash += s.squashV * dt;
      s.leanV += (-s.lean * 0.09 - s.leanV * 0.24) * dt;
      s.lean += s.leanV * dt;
      sway.vx += (-sway.x * 0.05 - sway.vx * 0.10) * dt;
      sway.x += sway.vx * dt;
      sway.vy += (-sway.y * 0.06 - sway.vy * 0.14) * dt;
      sway.y += sway.vy * dt;
    }
  }
  /** Ya hay un dibujo suyo en pantalla. */
  get drawn(): boolean { return this.strip !== null; }
  private withSprings(state: SpriteState): SpriteState {
    const squash = Math.max(-0.12, Math.min(0.18, this.springs.squash));
    const lean = Math.max(-6, Math.min(6, this.springs.lean));
    const lame = (this.isGone('pierna-a') || this.isGone('pierna-b')) && this.clip !== 'down' && state.rot === 0;
    const hop = lame ? Math.abs(Math.sin(this.clock * 0.13)) * Math.min(0.07, 0.012 + Math.abs(this.springs.speed) * 2) : 0;
    return { ...state, y: state.y + hop, sy: state.sy * (1 - squash), sx: state.sx * (1 + squash * 0.7), tilt: state.tilt + lean + (lame ? (this.isGone('pierna-a') ? 6 : -6) : 0), bend: state.bend + lean * 0.006 };
  }

  /** Dibujo que toca, contando el cansancio, el ánimo, el parpadeo y si queda cuerpo que se sostenga. */
  private choose(clip: string, frame: number): SpriteState {
    if (this.gone && (this.isGone('torso') || (this.isGone('muslo-a') && this.isGone('muslo-b'))) && !['down', 'launched', 'folded', 'whirl'].includes(clip)) return sampleDrawn(this.id, 'down', 1);
    if (clip !== 'idle') return poseAt(this.id, clip, frame);
    const mood = this.mood ? MOOD_CLIPS[this.mood] : this.look.fatigue > 0.55 ? 'idle-c' : 'idle';
    if (this.talking && Math.sin(this.clock * 0.55) + Math.sin(this.clock * 0.23) > 0.1) return poseAt(this.id, 'idle-f', frame);
    if (mood !== 'idle' && hasDrawnClip(this.id, mood)) return poseAt(this.id, mood, frame);
    return poseAt(this.id, this.blinking() ? 'idle-b' : 'idle', frame);
  }
  /** Parpadeo irregular; de vez en cuando, doble. */
  private blinking(): boolean {
    const period = 170 + this.id.length * 13;
    const beat = (this.clock + this.id.charCodeAt(0) * 7) % period;
    return beat < 7 || (Math.floor(this.clock / period) % 3 === 0 && beat > 14 && beat < 20);
  }

  /** `delta` = frames transcurridos (puede ser fraccionario). */
  update({ clip, frame, delta, held }: { clip: string; frame: number; delta: number; /** Cómo lo lleva quien lo sujeta: giro, vueltas y cuánto baja. */ held?: { readonly rot: number; readonly spin: number; readonly dy: number } | undefined }): void {
    this.clock += delta;
    if (clip !== this.clip) {
      this.clip = clip;
      this.reel.warm(clip);
    }
    const next = held ? carried(this.choose(clip, frame), held) : this.choose(clip, frame);
    const strip = this.reel.get(next.frame, this.tone !== 0);
    if (strip && next.frame !== this.state.frame && delta > 0 && this.trail) this.leaveGhost();
    // Mientras un dibujo termina de llegar se sostiene el anterior, ya en su nuevo sitio.
    this.state = strip ? next : { ...next, frame: this.state.frame };
    if (strip) this.strip = strip;
    this.stepSprings(delta);
    this.advanceEffects(delta);
    if (!this.strip) return;
    this.reel.hold(this.strip);
    const shown = this.withSprings(this.state);
    this.placeMarks(shown.frame);
    this.body.visible = true;
    if (this.cast) this.cast.visible = true;
    this.dress();
    this.apply(this.body, shown, this.strip);
    this.trimTo(this.body, shown.frame, this.shelf.lite ? SKIN : CLOTH);
    this.grasp.visible = this.grasping > 0;
    this.reflect();
    if (this.neons) { const flip = this.root.scale.x < 0; [0, 1].forEach((i) => { const c = this.neons![flip ? 1 - i : i]!; this.neon[i]!.set(c.r, c.g, c.b); }); }
    const { uniforms } = this.body.material;
    const gusts = this.wind * (Math.sign(this.root.scale.x) || 1) * (0.010 + 0.006 * Math.sin(this.clock * 0.023) + 0.004 * Math.sin(this.clock * 0.061 + 1.7));
    (uniforms.uSway!.value as THREE.Vector2).set(clampSway(this.sway.x + gusts), clampSway(this.sway.y) || 1e-4);
    uniforms.uGale!.value = 1 + Math.abs(this.wind) * 1.5;
    const under = this.gone ? this.reel.under(shown.frame) : null;
    uniforms.uUnder!.value = under;
    uniforms.uHasUnder!.value = under ? 1 : 0;
    this.showBones(shown, this.strip);
    this.flames.update(delta, this.extentOf(shown), this.wind, this.isGone('torso'));
  }

  /** Lo que ocupa el dibujo en el escenario, con todo y su giro. */
  private extentOf({ frame, sx, sy, tilt, rot, yaw, x, y }: SpriteState): Extent {
    const { w, h, ax, ay } = drawing(this.id, frame);
    const { position, scale, rotation } = this.root;
    const turn = ([px, py]: readonly [number, number], angle: number): [number, number] => [px * Math.cos(angle) + py * Math.sin(angle), py * Math.cos(angle) - px * Math.sin(angle)];
    const box = { left: Infinity, right: -Infinity, bottom: Infinity, top: -Infinity };
    for (const u of [0, w]) for (const v of [0, h]) {
      const leaned = turn([(u - ax) * sx, (v - ay) * sy], degToRad(tilt));
      const turned = turn([leaned[0], leaned[1] - 0.98], degToRad(-rot));
      const [qx, qy] = turn([(turned[0] * yaw + x) * scale.x, (turned[1] + 0.98 + y) * scale.y], -rotation.z);
      box.left = Math.min(box.left, position.x + qx);
      box.right = Math.max(box.right, position.x + qx);
      box.bottom = Math.min(box.bottom, position.y + qy);
      box.top = Math.max(box.top, position.y + qy);
    }
    return box;
  }

  /** El sombreado más corto que alcance para cómo está el cuerpo. */
  private dress(): void {
    const { uBlood, uBruise, uTear } = this.body.material.uniforms;
    const marked = [uBlood, uBruise, uTear].some((level) => (level!.value as number) > 0.01) || this.woundCursor > 0 || this.hurt.some((level) => level > 0);
    const skin = this.skins[this.gone ? 2 : marked ? 1 : 0]!;
    if (this.body.material !== skin) { this.body.material = skin; this.grasp.material = skin; }
  }

  private showBones(shown: SpriteState, strip: Strip): void {
    const { radio } = this;
    const skeleton = radio ? this.reel.bone(shown.frame) : null;
    this.bones.visible = skeleton !== null;
    this.set('uXray', skeleton && !radio?.lens ? 1 : 0);
    if (!skeleton || !radio) return;
    this.apply(this.bones, shown, { ...strip, map: skeleton });
    const { uWreck, uReveal, uLens, uTime } = this.bones.material.uniforms;
    uWreck!.value = this.reel.wreck(shown.frame) ?? skeleton;
    uReveal!.value = radio.reveal;
    uTime!.value = performance.now() / 16;
    // La lente es un círculo entero aunque se salga del dibujo.
    const { w, h } = drawing(this.id, shown.frame);
    const room = radio.lens ? radio.lens.radius + 0.06 : 0;
    (this.bones.material.uniforms.uPad!.value as THREE.Vector2).set(room / w, room / h);
    this.trimTo(this.bones, shown.frame, null, room);
    const lens = uLens!.value as THREE.Vector3;
    if (!radio.lens) { lens.set(0, 0, 0); return; }
    const at = partCenter(this.id, shown.frame, radio.lens.part) ?? [0, 1];
    lens.set(at[0], at[1], radio.lens.radius);
  }

  private advanceEffects(delta: number): void {
    for (const wound of this.wounds) if (wound.z > 0) wound.w += delta;
    this.trailClock += delta;
    if (this.trail && this.trailClock >= this.wake.every) {
      this.trailClock = 0;
      this.leaveGhost();
    }
    const facing = Math.sign(this.root.scale.x) || 1;
    for (const ghost of this.ghosts) {
      if (!ghost.mesh.visible) continue;
      if (ghost.strip) this.reel.hold(ghost.strip);
      // Compensa el avance del luchador para que la estela no lo siga.
      const left: unknown = ghost.mesh.userData.worldX;
      ghost.mesh.position.x = typeof left === 'number' ? (left - this.root.position.x) * facing / Math.abs(this.root.scale.x || 1) : 0;
      ghost.life -= delta / GHOST_FRAMES;
      ghost.mesh.visible = ghost.life > 0;
      ghost.mesh.material.uniforms.uGhost!.value = Math.max(0, ghost.life) * 0.5;
    }
  }

  /** Coloca una animación al instante y espera su dibujo: para iconos y láminas. */
  async snap(clip: string, frame: number): Promise<void> {
    this.clip = clip;
    this.clock = 40;
    this.ghosts.forEach((g) => { g.mesh.visible = false; });
    const target = this.choose(clip, frame).frame;
    for (let i = 0; i < 400 && !this.reel.get(target, this.tone !== 0); i++) await new Promise((resolve) => { setTimeout(resolve, 5); });
    this.update({ clip, frame, delta: 0 });
  }

  /** Estela del dibujo actual: queda clavada en el escenario mientras el luchador avanza. */
  private leaveGhost(): void {
    if (this.gone || !this.strip) return;
    const ghost = this.ghosts[this.ghostCursor++ % this.ghosts.length]!;
    ghost.life = 1;
    ghost.strip = this.strip;
    ghost.mesh.visible = true;
    this.apply(ghost.mesh, this.state, this.strip);
    this.trimTo(ghost.mesh, this.state.frame, SKIN);
    ghost.mesh.userData.worldX = this.root.position.x;
  }

  /** Ciñe el cuadro a la figura de ese dibujo, más lo que se le asoma alrededor; sin `reach`, se pinta entero. */
  private trimTo({ material }: Sheet, frame: number, reach: Reach | null, pad = 0): void {
    const { w, h } = drawing(this.id, frame);
    const knots = material.uniforms.uSpan!.value as readonly THREE.Vector2[];
    if (reach) hug(knots, this.id, frame, { w, h, padX: pad / w, padY: pad / h }, reach); else spread(knots, pad / w);
  }
  private apply(mesh: Sheet, s: SpriteState, strip: Strip): void {
    const { w, h, ax, ay } = drawing(this.id, s.frame);
    const { uniforms: u } = mesh.material;
    u.uMap!.value = strip.map;
    u.uPieces!.value = strip.zones;
    u.uRelief!.value = strip.relief ?? FLAT;
    // En el cuadro liso no hay puntos de dónde levantar nada.
    u.uCarved!.value = strip.relief && mesh.geometry !== this.plain ? 1 : 0;
    if (u.uVolume) {
      u.uVolume.value = strip.volume ?? FLAT;
      const turn = degToRad(s.rot - s.tilt) + this.root.rotation.z * (Math.sign(this.root.scale.x) || 1);
      (u.uTurn!.value as THREE.Vector3).set(Math.cos(turn), Math.sin(turn), (Math.sign(this.root.scale.x) || 1) * (s.yaw < 0 ? -1 : 1));
    }
    if (strip.dye && u.uTones) { u.uTones.value = strip.dye.tones; u.uLuz!.value = strip.dye.light; }
    (u.uSize!.value as THREE.Vector2).set(w, h);
    (u.uAnchor!.value as THREE.Vector2).set(ax, ay);
    (u.uTexel!.value as THREE.Vector2).set(1 / (w * 290), 1 / (h * 290));
    (u.uShift!.value as THREE.Vector2).set(s.x, s.y);
    (u.uScale!.value as THREE.Vector2).set(s.sx, s.sy);
    u.uTime!.value = this.clock;
    u.uTilt!.value = degToRad(s.tilt);
    u.uRot!.value = degToRad(s.rot);
    u.uBend!.value = s.bend;
    u.uYaw!.value = s.yaw;
  }

  /** Centro de la cabeza en coordenadas del escenario. */
  headPosition(out: THREE.Vector3): THREE.Vector3 {
    const [x, y] = drawing(this.id, this.state.frame).head;
    const scale = this.root.scale;
    return out.set(this.root.position.x + scale.x * (x + this.state.x), this.root.position.y + scale.y * (y + this.state.y), 0);
  }

  dispose(): void {
    this.shelf.release(this.reel);
    this.flames.dispose();
    this.plain.dispose();
    this.ramp?.dispose();
    for (const material of [...this.skins, ...[this.bones, this.puddle, ...(this.fall ? [this.fall] : []), ...(this.cast ? [this.cast] : []), ...this.ghosts.map((g) => g.mesh)].map((mesh) => mesh.material)]) material.dispose();
  }
}
