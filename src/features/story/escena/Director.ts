import * as THREE from 'three';
import { graphics } from '../../../shared/lib/equipo';
import { clamp } from '../../../shared/lib/math';
import { drawing, framesOf } from '../../animation/dibujos';
import { isLoop } from '../../animation/dibujos';
import { clipDuration, findMove, getCharacter, hasClip } from '../../characters';
import { Backdrop, VIEW_LIMIT } from '../../rendering/Backdrop';
import { Effects } from '../../rendering/effects';
import { stamp, type Stamp } from '../../rendering/estampa';
import { NEON_BY_MOOD, skyOf, type Mood } from '../../rendering/mood';
import { SoftSpot } from '../../rendering/sombras';
import { SpriteFighter, type Mood as FaceMood } from '../../rendering/SpriteFighter';
import { getStage, type StageId, type StageInfo, type Weather } from '../../rendering/stages';
import { FlatView, type Framing } from '../../rendering/view';
import type { CharacterId } from '../../characters/types';
import { LEAPS, leapHeight, leapOf } from '../../combat/saltos';
import type { Casting, Shot, Slot } from '../cronicas/tipos';
import { reactionTo, SIGNS, talkClip, type Emotion, type SignId } from '../emociones';
import { signUrl } from '../signos';
import { MoodPlate, type Feeling } from './Fondo';

/** Trayecto por el aire: salto, o el vuelo de quien recibió el golpe. */
interface Hop { readonly from: number; readonly to: number; readonly height: number; readonly frames: number; readonly clip: string; readonly lands: boolean; t: number }
type Answer = 'encaja' | 'cae' | 'bloquea';
interface Strike { readonly target: Slot; readonly clip: string; readonly answer: Answer; landed: boolean; reached: boolean }

interface Player {
  readonly cast: Casting;
  readonly fighter: SpriteFighter;
  readonly shadow: SoftSpot;
  readonly scale: number;
  x: number;
  goal: number;
  /** Al llegar a la meta sale de escena. */
  leaving: boolean;
  onStage: boolean;
  clip: string | null;
  frame: number;
  lying: boolean;
  aura: boolean;
  facing: 1 | -1;
  running: boolean;
  hop: Hop | null;
  strike: Strike | null;
  /** Sobresalto: un paso atrás que se recupera solo. */
  flinch: number;
  /** Movimiento que sigue cuando acaba el actual. */
  after: string | null;
  /** Cara que pone un momento mientras escucha. */
  react: { mood: FaceMood | null; clip: string | null; left: number } | null;
  /** Gesto con el que acompaña lo que dice. */
  talk: string | null;
  /** Movimiento que se ve ahora: la cámara encuadra por él. */
  showing: string;
}
/** Signo de historieta que salta sobre una cabeza. */
interface Sign { readonly sprite: Stamp; slot: Slot; age: number }
const SIGN_FRAMES = 105;

const WALK_SPEED = 0.05;
const RUN_SPEED = 0.15;
/** Distancia a la que se cruzan los golpes. */
const REACH = 0.95;
const IMPACT_FREEZE = 6;
/** Lo que dura el movimiento con el que se abre cada lugar. */
const OPENING_FRAMES = 170;
/** Punto de fuga de los fondos en perspectiva, en unidades. */
const VANISHING_Y = 2.45;
const NEAR_DEPTH = 6;
const WINGS = 5.2;
const LYING_FRAME = 46;
const SIZES = { chico: 0.66, normal: 1, grande: 1.3 } as const;
const CUT_DISTANCE = 0.7;
const GLIDE = 0.07;
/** Lo que tapa la franja negra de arriba, en partes del cuadro. */
const TOP_BAR = 0.06;

/** Dónde queda la cabeza en lo más alto de un movimiento: así la cámara no la corta ni brinca con cada dibujo. */
const crowns = new Map<string, readonly [number, number]>();
function crownOf(id: CharacterId, clip: string): readonly [number, number] {
  const key = `${id}/${clip}`;
  const known = crowns.get(key);
  if (known) return known;
  const frames = framesOf(id, clip);
  const heads = (frames.length > 0 ? frames : framesOf(id, 'idle')).map((frame) => drawing(id, frame).head);
  const top = heads.reduce((best, head) => (head[1] > best[1] ? head : best));
  crowns.set(key, top);
  return top;
}

/** Pone en escena lo que dicen los guiones: decorado, luz, actores que caminan y cámara. No sabe de textos ni de botones. */
const TONE_MOOD: Readonly<Partial<Record<Emotion, FaceMood>>> = { grito: 'furia', enojo: 'furia', triste: 'cansado', llora: 'cansado', risa: 'alegria', alegre: 'alegria', miedo: 'miedo', sorpresa: 'miedo', picaro: 'burla' };

export class Director {
  private readonly view: FlatView;
  private readonly effects = new Effects('#ffe9bd');
  private backdrop: Backdrop | null = null;
  private sky = { layers: new THREE.Color(1, 1, 1), light: new THREE.Color(1, 1, 1) };
  private readonly players = new Map<Slot, Player>();
  private waiting: Player[] = [];
  /** Con mucho reparto se abren filas para que nadie tape a nadie. */
  private spread = 1;
  /** Viento del lugar: lo sienten todos los que están en escena. */
  private wind = 0;
  private lights: StageInfo = getStage('club');
  private mood: Mood = 'dia';
  private shot: { kind: Shot; slot: Slot | null } = { kind: 'dos', slot: null };
  private shotAge = 0;
  private readonly camera: Framing = { x: 0, y: 1.2, height: 4, roll: 0 };
  private tone: Emotion = 'calma';
  private readonly feeling = new MoodPlate();
  private readonly signs: Sign[] = [];
  private readonly signArt = new Map<SignId, THREE.Texture>();
  private breath = 0;
  private speaking: Slot | null = null;
  private lastVoice: Slot | null = null;
  private bobClock = 0;
  private shake = 0;
  private freeze = 0;
  private opening = 0;
  private scenes = 0;
  private trip: { readonly player: Player; age: number } | null = null;
  private time = 0;
  private raf = 0;
  private last = performance.now();
  private readonly reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(private readonly container: HTMLElement) {
    this.view = new FlatView(container, { fps: graphics().sceneFps, lean: true });
    this.view.scene.add(this.effects.group, this.feeling.mesh);
    const loader = new THREE.TextureLoader();
    for (const id of SIGNS) { const texture = loader.load(signUrl(id)); texture.colorSpace = THREE.NoColorSpace; this.signArt.set(id, texture); }
    this.raf = requestAnimationFrame(this.loop);
  }

  /** Cambia de lugar y deja preparados (fuera de cuadro) a todos los que van a salir. */
  place(stage: StageId, mood: Mood, weather: Weather | null, company: readonly Casting[]): Promise<unknown> {
    this.clear();
    this.scenes++;
    const info = getStage(stage);
    this.sky = skyOf(info, mood);
    this.backdrop = new Backdrop({ ...info, weather: weather ?? info.weather }, this.view.rack, this.view.light);
    this.backdrop.relight(this.sky.layers);
    this.effects.illuminate(this.sky.light);
    this.wind = info.wind ?? 0;
    this.lights = info;
    this.mood = mood;
    this.container.dataset.mood = mood;
    this.view.hang(this.backdrop.distance);
    this.view.scene.add(this.backdrop.group);
    this.spread = company.length >= 4 ? 1.24 : 1;
    this.waiting = company.map((cast, i) => this.hire(cast, i));
    this.shot = { kind: 'dos', slot: null };
    this.shotAge = 0;
    for (const { fighter } of this.waiting) for (const clip of ['idle', 'walk-f', 'habla']) fighter.warm(clip);
    return Promise.all(this.waiting.map((p) => p.fighter.ready)).then(() => this.view.warm());
  }

  private hire(cast: Casting, index: number): Player {
    const fighter = new SpriteFighter(cast.id, this.view.shelf, cast.back ? 6 : 8 + (index % 5) * 2);
    const scale = SIZES[cast.size] * (cast.back ? 0.86 : 1);
    fighter.illuminate(cast.back ? this.sky.light.clone().multiplyScalar(0.72) : this.sky.light);
    fighter.wind = this.wind;
    fighter.neonize(this.lights, { strength: cast.back ? 0.5 : NEON_BY_MOOD[this.mood], mirror: false });
    fighter.setDamage(cast.hurt ? 0.6 : 0);
    if (cast.hue) fighter.tint(cast.hue);
    if (cast.gray) fighter.age(0.78);
    if (cast.ink) fighter.becomeInk();
    fighter.root.visible = false;
    const shadow = new SoftSpot();
    shadow.mesh.visible = false;
    this.view.scene.add(shadow.mesh, fighter.root);
    return { cast, fighter, shadow, scale, x: cast.x * this.spread, goal: cast.x * this.spread, leaving: false, onStage: false, clip: null, frame: 0, lying: false, aura: false, facing: cast.x > 0 ? -1 : 1, running: cast.runs, hop: null, strike: null, flinch: 0, after: null, react: null, talk: null, showing: 'idle' };
  }

  enter(cast: Casting): void {
    const player = this.waiting.find((p) => p.cast === cast) ?? this.hire(cast, this.players.size);
    this.waiting = this.waiting.filter((p) => p !== player);
    const previous = this.players.get(cast.slot);
    if (previous) this.dismiss(previous);
    player.onStage = true;
    player.fighter.root.visible = true;
    player.shadow.mesh.visible = !this.view.light;
    if (cast.walks) player.x = (cast.x < 0 ? -1 : 1) * WINGS;
    this.players.set(cast.slot, player);
    this.arrange(player);
  }

  /** Mira hacia el resto del reparto. */
  private arrange(player: Player): void {
    const others = [...this.players.values()].filter((p) => p !== player && !p.leaving);
    const center = others.length > 0 ? others.reduce((sum, p) => sum + p.goal, 0) / others.length : 0;
    if (Math.abs(center - player.goal) > 0.05) player.facing = center > player.goal ? 1 : -1;
  }

  /** El reparto que la escena necesita, con sus golpes ya cargados. */
  rehearse(slot: Slot, clips: readonly string[]): void { this.with(slot, (p) => clips.forEach((clip) => p.fighter.warm(clip))); }
  run(slot: Slot, x: number): void { this.with(slot, (p) => { p.goal = x * this.spread; p.clip = null; p.running = true; this.effects.dust(p.x, 8); }); }
  jump(slot: Slot, x: number): void { this.with(slot, (p) => { const to = x * this.spread; p.facing = to > p.x ? 1 : -1; p.leaving = Math.abs(x) > 4; p.goal = to; p.hop = { from: p.x, to, height: 1.25, frames: 40, clip: 'jump-f', lands: false, t: 0 }; this.effects.dust(p.x, 8); }); }
  /** Coreografía de un golpe: carrera, técnica, impacto y respuesta. */
  attack(slot: Slot, target: Slot, clip: string, answer: Answer): void {
    this.with(slot, (p) => {
      p.strike = { target, clip, answer, landed: false, reached: slot === target };
      p.lying = false;
      if (slot === target) { p.clip = clip; p.frame = 0; return; }
      const foe = this.players.get(target);
      if (!foe) return;
      p.facing = foe.x > p.x ? 1 : -1;
      const reach = REACH * Math.max(1, foe.scale);
      if (Math.abs(foe.x - p.x) > reach) { p.running = true; p.goal = foe.x - p.facing * reach; p.clip = null; this.effects.dust(p.x, 8); }
      this.effects.focusLines(0.5);
    });
  }
  /** Empieza un plano de viaje: el lugar ya está puesto y solo hay un viajero. */
  travel(slot: Slot): void { this.with(slot, (player) => { this.trip = { player, age: 0 }; player.facing = 1; }); }

  leave(slot: Slot): void { this.with(slot, (p) => { p.leaving = true; p.lying = false; p.clip = null; p.goal = (p.x < 0 ? -1 : 1) * WINGS; }); }
  walk(slot: Slot, x: number): void { this.with(slot, (p) => { p.goal = x * this.spread; p.clip = null; p.running = false; }); }
  perform(slot: Slot, clip: string): void { this.with(slot, (p) => { p.clip = clip; p.frame = 0; }); }
  fall(slot: Slot): void { this.with(slot, (p) => { p.lying = true; p.clip = 'down'; p.frame = 0; this.effects.dust(p.x, 10); this.jolt(0.09); }); }
  rise(slot: Slot): void { this.with(slot, (p) => { p.lying = false; p.clip = 'getup'; p.frame = 0; }); }
  light(slot: Slot): void { this.with(slot, (p) => { p.aura = true; this.effects.ring(p.x, 0.1, '#ffe08a'); }); }
  private with(slot: Slot, act: (player: Player) => void): void { const player = this.players.get(slot); if (player) act(player); }

  /** Quién habla: se mueve un poco al ritmo; un grito sacude la cámara. */
  speak(slot: Slot | null, tone: Emotion, letters = 40): void {
    this.speaking = slot;
    if (slot !== null) this.lastVoice = slot;
    this.tone = tone;
    // La boca se mueve lo que se tarda en decir la frase, no hasta que el jugador pasa de línea.
    this.breath = Math.min(260, 26 + letters * 2.1);
    this.bobClock = 0;
    this.gesture(slot, tone);
    if (tone !== 'grito') return;
    this.jolt(0.07);
    this.effects.focusLines(0.55);
    if (slot) this.with(slot, (p) => p.fighter.bump(-0.1));
  }
  /** La voz grabada manda: la boca se mueve lo que dura de verdad. */
  talkFor(seconds: number): void { this.breath = seconds * 60; }
  /** Quien habla acompaña con el cuerpo; quien escucha voltea y reacciona. */
  private gesture(slot: Slot | null, tone: Emotion): void {
    const speaker = slot === null ? null : this.players.get(slot) ?? null;
    for (const p of this.players.values()) if (p !== speaker) p.talk = null;
    if (!speaker) return;
    speaker.react = null;
    const clip = talkClip(speaker.cast.id, tone);
    if (speaker.talk !== clip) { speaker.talk = clip; if (!speaker.clip) speaker.frame = 0; }
    speaker.fighter.warm(clip);
    for (const p of this.players.values()) {
      if (p === speaker || p.leaving || p.lying || p.strike || p.hop) continue;
      if (Math.abs(speaker.goal - p.goal) > 0.3) p.facing = speaker.goal > p.goal ? 1 : -1;
      if (tone === 'grito') p.flinch = 0.2;
      const answer = reactionTo(tone, p.cast.id);
      const drawn = answer !== null && hasClip(p.cast.id, answer.clip);
      p.react = answer ? { mood: tone === 'grito' ? 'miedo' : null, clip: drawn ? answer.clip : null, left: answer.frames } : tone === 'triste' ? { mood: 'cansado', clip: null, left: 110 } : null;
      if (drawn && !p.clip) p.frame = 0;
    }
  }
  hush(): void { this.speaking = null; this.breath = 0; }

  /** Signo de historieta sobre una cabeza (o sobre todas). */
  sign(slot: Slot | null, id: SignId): void {
    const targets = slot === null ? [...this.players.values()].filter((p) => !p.leaving && !p.cast.back).map((p) => p.cast.slot) : [slot];
    for (const target of targets) {
      const sprite = stamp(1, 1, { picture: this.signArt.get(id) ?? null }, 40);
      this.view.scene.add(sprite);
      this.signs.push({ sprite, slot: target, age: slot === null ? -this.signs.length * 3 : 0 });
    }
  }
  /** Fondo de ánimo, con el color de quien lo siente. */
  feel(feeling: Feeling, slot: Slot | null): void {
    const player = slot === null ? null : this.players.get(slot) ?? null;
    this.feeling.show(feeling, player ? getCharacter(player.cast.id).palette.aura : '#ff5a3c');
  }
  /** Caída de comedia: uno, o todos menos quien contó el chiste. */
  tumble(slot: Slot | null): void {
    for (const p of this.players.values()) {
      if (slot !== null ? p.cast.slot !== slot : p.leaving || p.cast.back) continue;
      p.talk = null;
      p.react = null;
      p.clip = hasClip(p.cast.id, 'zukon') ? 'zukon' : 'down';
      p.frame = 0;
      p.after = 'getup';
      this.effects.dust(p.x, 12);
    }
    this.jolt(0.1);
  }
  /** Todos voltean a ver a quien acaba de hablar. */
  stare(): void {
    const to = this.lastVoice === null ? null : this.players.get(this.lastVoice) ?? null;
    for (const p of this.players.values()) {
      p.talk = null;
      if (to && p !== to && !p.lying && Math.abs(to.x - p.x) > 0.2) { p.facing = to.x > p.x ? 1 : -1; p.react = { mood: null, clip: hasClip(p.cast.id, 'sorpresa') ? 'sorpresa' : null, left: 75 }; if (!p.clip) p.frame = 0; }
    }
    this.jolt(0.05);
  }
  private updateSigns(delta: number): void {
    for (let i = this.signs.length - 1; i >= 0; i--) {
      const sign = this.signs[i]!;
      const p = this.players.get(sign.slot);
      sign.age += delta;
      if (!p || sign.age > SIGN_FRAMES) { this.view.scene.remove(sign.sprite); sign.sprite.material.dispose(); this.signs.splice(i, 1); continue; }
      const { age, sprite } = sign;
      const [hx, hy] = p.lying ? [p.x, 0.4] : this.headOf(p);
      // Entra de un salto, se bambolea y se desvanece subiendo.
      const pop = age < 0 ? 0 : age < 9 ? 1.35 * Math.sin((age / 9) * Math.PI * 0.72) : 1 + Math.sin(age * 0.16) * 0.04;
      const leave = Math.max(0, (age - SIGN_FRAMES + 16) / 16);
      // De cerca no tapa la cara: su tamaño va con el encuadre.
      const size = 0.46 * p.scale * pop * (1 - leave * 0.3) * Math.min(1, 0.35 + this.camera.height / 6);
      sprite.visible = age > 0;
      sprite.scale.set(size, size, 1);
      sprite.position.set(hx - p.goal + p.x + 0.40 * p.scale * p.facing, hy + (0.42 + leave * 0.2) * p.scale, 0);
      sprite.rotation.z = Math.sin(age * 0.11) * 0.09 - 0.12 * p.facing;
      sprite.material.opacity = 1 - leave;
    }
  }
  jolt(amount: number): void { if (!this.reduced) this.shake = Math.max(this.shake, amount); }

  frame(shot: Shot, slot: Slot | null): void {
    this.shot = { kind: shot, slot };
    this.shotAge = 0;
    this.opening = 0;
    // Un cambio grande es un corte, como en el cine; uno chico, un paneo.
    const goal = this.framing();
    if (Math.abs(goal.x - this.camera.x) > CUT_DISTANCE || Math.abs(goal.height - this.camera.height) > 1.2) Object.assign(this.camera, goal);
  }
  /** Coloca la cámara de golpe en su sitio (al abrir una escena). */
  settle(): void {
    const goal = this.framing();
    this.camera.roll = goal.roll;
    Object.assign(this.camera, goal);
    if (this.reduced || this.trip) return;
    // Cada lugar se presenta con un movimiento distinto antes de quedarse con la gente.
    const wide = goal.height * 1.3;
    const from = [{ x: goal.x - 2.2, y: goal.y, height: wide }, { x: goal.x, y: goal.y + 1.7, height: goal.height * 1.15 }, { x: goal.x + 2.2, y: goal.y, height: wide }, { x: goal.x, y: goal.y + 0.2, height: Math.min(5.9, goal.height * 1.55) }][this.scenes % 4]!;
    Object.assign(this.camera, this.inside({ ...from, roll: 0 }));
    this.opening = OPENING_FRAMES;
  }
  private inside({ x, y, height, roll }: Framing): Framing {
    const { aspect } = this.view;
    const tall = Math.min(height, VIEW_LIMIT.top - VIEW_LIMIT.bottom, (VIEW_LIMIT.halfWidth * 2) / aspect);
    const half = (tall / 2) * aspect;
    return { x: clamp(x, -VIEW_LIMIT.halfWidth + half, VIEW_LIMIT.halfWidth - half), y: clamp(y, VIEW_LIMIT.bottom + tall / 2, VIEW_LIMIT.top - tall / 2), height: tall, roll };
  }

  private headOf({ cast, scale, facing, goal, lying, showing }: Player): readonly [number, number] {
    const [hx, hy] = crownOf(cast.id, showing);
    return [goal + (lying ? 0.35 : hx * facing) * scale, lying ? 0.3 : hy * scale];
  }

  private framing(): Framing {
    const { aspect } = this.view;
    const cast = [...this.players.values()].filter((p) => !p.leaving);
    const target = this.shot.slot === null ? null : this.players.get(this.shot.slot) ?? null;
    const push = 1 - Math.min(0.04, this.shotAge * 0.00012);
    let [x, y, height, roll] = [0, 1.2, 4.2, 0];
    if (target && this.shot.kind === 'bajo') {
      // Contrapicado: la figura llena el cuadro y el horizonte se inclina.
      const [hx, hy] = this.headOf(target);
      height = 2.35 * Math.max(0.85, Math.min(1.25, target.scale)) * push;
      [x, y, roll] = [hx + target.facing * height * 0.16, hy - height * 0.17, target.facing * 0.055];
    } else if (target && (this.shot.kind === 'cara' || this.shot.kind === 'cerca')) {
      const [hx, hy] = this.headOf(target);
      height = (this.shot.kind === 'cara' ? 1.95 : 2.7) * Math.max(0.8, Math.min(1.15, target.scale)) * push;
      // La cara queda sobre el tercio alto, con aire hacia donde mira.
      [x, y] = [hx + target.facing * height * 0.2, hy - height * 0.1];
    } else {
      const xs = cast.map((p) => p.goal);
      const [low, high] = xs.length > 0 ? [Math.min(...xs), Math.max(...xs)] : [-1, 1];
      const tall = Math.max(1, ...cast.map((p) => p.scale));
      const base = { dos: 3.5, plano: 4, lejos: 5.3, suelo: 2.5, cara: 3.15, cerca: 3.15, bajo: 3.15 }[this.shot.kind];
      height = clamp(Math.max(base * tall ** 0.7, (high - low + 2.4) / aspect), 2.2, 5.9) * push;
      x = (low + high) / 2;
      // El plano se recuesta hacia quien tiene la palabra.
      const voice = this.speaking === null ? null : this.players.get(this.speaking) ?? null;
      if (voice && !voice.leaving && this.shot.kind !== 'lejos' && this.shot.kind !== 'suelo') { x += (voice.goal - x) * 0.34; height *= 0.89; }
      // Nadie se queda sin cabeza: el cuadro crece hasta el más alto de los presentes.
      const crown = Math.max(0, ...cast.map((p) => this.headOf(p)[1] + 0.46 * p.scale));
      if (this.shot.kind !== 'suelo') height = Math.max(height, Math.min(5.9, (crown - VIEW_LIMIT.bottom) / (1 - TOP_BAR)));
      y = this.shot.kind === 'suelo' ? 0.35 : height * 0.5 + VIEW_LIMIT.bottom;
    }
    return this.inside({ x, y, height, roll });
  }

  private readonly loop = (now: number): void => {
    this.raf = requestAnimationFrame(this.loop);
    if (now - this.last < 1000 / this.view.look.sceneFps - 6) return;
    const delta = Math.max(0, Math.min(80, now - this.last)) / 16.67;
    this.last = now;
    if (!this.backdrop) return;
    this.time += delta;
    this.shotAge += delta;
    this.freeze = Math.max(0, this.freeze - delta);
    this.opening = Math.max(0, this.opening - delta);
    if (this.trip) this.advanceTrip(this.trip, delta);
    else for (const player of [...this.players.values()]) this.animate(player, this.freeze > 0 ? 0 : delta);
    const goal = this.trip ? this.tripFraming(this.trip.age) : this.framing();
    const ease = Math.min(1, (this.opening > 0 ? GLIDE * (0.28 + 0.5 * (1 - this.opening / OPENING_FRAMES)) : GLIDE) * delta);
    this.camera.roll += (goal.roll - this.camera.roll) * ease;
    this.camera.x += (goal.x - this.camera.x) * ease;
    this.camera.y += (goal.y - this.camera.y) * ease;
    this.camera.height += (goal.height - this.camera.height) * ease;
    this.shake *= 0.9 ** delta;
    const drift = this.reduced ? 0 : 1;
    const shown = {
      x: this.camera.x + Math.sin(this.time * 0.007) * 0.03 * drift + Math.sin(this.time * 2.1) * this.shake, y: this.camera.y + Math.sin(this.time * 0.011) * 0.015 * drift + Math.sin(this.time * 2.7) * this.shake,
      height: this.camera.height, roll: this.camera.roll + Math.sin(this.time * 1.7) * this.shake * 0.08,
    };
    const view = this.view.frame(shown);
    this.feeling.update(delta, view);
    this.backdrop.group.visible = !this.feeling.covering || this.feeling.mesh.material.uniforms.uFade!.value < 0.97;
    this.updateSigns(delta);
    this.effects.update(delta, view);
    this.backdrop.update(this.time, delta, view);
    this.view.render(shown);
  };

  /** El viajero corre desde el fondo hacia la cámara, y la cámara retrocede delante de él. */
  private advanceTrip(trip: { readonly player: Player; age: number }, delta: number): void {
    trip.age += delta;
    const { player: p, age } = trip;
    const depth = NEAR_DEPTH * 0.92 + 13 * Math.exp(-age / 58);
    const size = (NEAR_DEPTH / depth) * p.scale;
    const clip = 'run';
    p.x = -0.5 + Math.sin(age * 0.012) * 0.55;
    p.fighter.root.position.set(p.x, VANISHING_Y * (1 - NEAR_DEPTH / depth) - 0.06, 0);
    p.fighter.root.scale.set(size, size, 1);
    p.fighter.trail = depth < 9;
    p.fighter.update({ clip, frame: age, delta });
    p.shadow.place({ x: p.x, half: 0.6 * size, lift: 0 }, VANISHING_Y * (1 - NEAR_DEPTH / depth) - 0.05);
    if (Math.floor(age / 14) !== Math.floor((age - delta) / 14) && depth < 10) this.effects.dust(p.x - 0.4, 2);
    const zoom = 1 + 0.62 * Math.exp(-age / 210);
    this.backdrop?.group.scale.set(zoom, zoom, 1);
    this.backdrop?.group.position.set(0, VANISHING_Y * (1 - zoom), 0);
  }
  private tripFraming(age: number): Framing { return this.inside({ x: -0.1 + Math.sin(age * 0.012) * 0.5, y: 1.35, height: 3.9 - Math.min(0.5, age * 0.003), roll: Math.sin(age * 0.05) * 0.012 }); }

  /** Vuelo en arco. Devuelve la altura. */
  private fly(p: Player, hop: Hop, delta: number): number {
    hop.t += delta;
    const k = Math.min(1, hop.t / hop.frames);
    if (hop.clip.startsWith('jump')) {
      // Salta como en la pelea: se agacha, despega y cae según su peso.
      const back = hop.clip === 'jump-b';
      const { squat, frames, height } = leapOf(p.cast.id, back);
      const t = k * frames;
      p.x = hop.from + (hop.to - hop.from) * Math.max(0, (t - squat) / (frames - squat));
      if (k < 1) return leapHeight(p.cast.id, t, back) * (hop.height / height);
    }
    p.x = hop.from + (hop.to - hop.from) * k;
    if (k < 1) return Math.sin(k * Math.PI) * hop.height;
    p.hop = null;
    this.effects.dust(p.x, 9);
    if (p.leaving) return 0;
    if (hop.lands) { this.fall(p.cast.slot); return 0; }
    const { weight } = LEAPS[p.cast.id];
    p.fighter.bump(0.04 + weight ** 2 * 0.05);
    if (weight > 1.3) this.shake = Math.max(this.shake, 0.05);
    if (!p.clip && hasClip(p.cast.id, 'land')) { p.clip = 'land'; p.frame = 0; p.after = null; }
    this.arrange(p);
    return 0;
  }
  /** Momento del impacto dentro de la técnica. */
  private impactOf(p: Player, clip: string): number { return findMove(p.cast.id, clip)?.frames.startup ?? clipDuration(p.cast.id, clip) * 0.4; }
  private resolve(p: Player, strike: Strike): void {
    if (!strike.reached) {
      if (Math.abs(p.goal - p.x) > 0.05) return;
      strike.reached = true;
      p.running = false;
      p.clip = strike.clip;
      p.frame = 0;
      return;
    }
    if (strike.landed || p.frame < this.impactOf(p, strike.clip)) return;
    strike.landed = true;
    p.strike = null;
    const foe = strike.target === p.cast.slot ? null : this.players.get(strike.target);
    const at = [p.x + p.facing * (foe ? REACH * 0.72 : 0.7), 1.2 * p.scale] as const;
    this.effects.ring(at[0], at[1], getCharacter(p.cast.id).palette.aura);
    this.jolt(0.12);
    if (!foe) { this.effects.burst('energia', at[0], at[1], 1.1); return; }
    this.freeze = IMPACT_FREEZE;
    this.effects.focusLines(0.8);
    foe.facing = p.facing === 1 ? -1 : 1;
    foe.frame = 0;
    if (strike.answer === 'bloquea') { foe.clip = 'block'; foe.flinch = 0.32; this.effects.burst('bloqueo', at[0], at[1], 1.4); this.effects.word('tonk', at[0], at[1] + 0.8, 1.5); return; }
    this.effects.burst('fuerte', at[0], at[1], 1.6);
    this.effects.word(strike.clip.includes('k') ? 'zas' : 'bam', at[0], at[1] + 0.95, 1.7, p.facing);
    if (strike.answer === 'encaja') { foe.clip = 'hit-high'; foe.flinch = 0.45; return; }
    foe.hop = { from: foe.x, to: foe.x + p.facing * 1.1, height: 0.7, frames: 30, clip: 'launched', lands: true, t: 0 };
    foe.goal = foe.hop.to;
  }

  private animate(p: Player, delta: number): void {
    p.frame += delta;
    p.flinch *= 0.93 ** delta;
    if (p.react && (p.react.left -= delta) <= 0) p.react = null;
    if (p.strike) this.resolve(p, p.strike);
    const flying = p.hop;
    const y = flying ? this.fly(p, flying, delta) : 0;
    if (flying && !p.hop && p.leaving) { this.dismiss(p); return; }
    const gap = p.goal - p.x;
    const walking = !p.hop && Math.abs(gap) > 0.02 && !p.lying;
    let facing = p.facing;
    if (walking) {
      p.x += Math.sign(gap) * Math.min(Math.abs(gap), (p.running ? RUN_SPEED : WALK_SPEED) * p.scale ** 0.5 * delta);
      facing = gap > 0 ? 1 : -1;
      if (Math.abs(p.goal - p.x) <= 0.02) {
        if (p.leaving) { this.dismiss(p); return; }
        p.running = false;
        if (!p.strike) this.arrange(p);
      }
    }
    if (p.clip && !p.lying && !walking && p.frame > clipDuration(p.cast.id, p.clip) + (p.after ? 26 : 0)) { p.clip = p.after; p.after = null; p.frame = 0; }
    const speaks = p.cast.slot === this.speaking;
    // El cuerpo acompaña mientras dura la voz; después cada quien vuelve a su guardia.
    if (p.talk && !p.clip && !(speaks && this.breath > 0) && (!speaks || this.breath < -34)) p.talk = null;
    const mime = p.talk ?? p.react?.clip ?? null;
    const clip = p.hop ? p.hop.clip : walking ? (p.running ? 'run' : 'walk-f') : p.clip ?? mime ?? 'idle';
    if (!p.hop) p.showing = clip;
    const once = mime !== null && clip === mime && !isLoop(p.cast.id, mime);
    const frame = p.hop ? (p.hop.clip.startsWith('jump') ? (p.hop.t / p.hop.frames) * leapOf(p.cast.id, p.hop.clip === 'jump-b').frames : p.hop.t) : p.lying ? Math.min(p.frame, LYING_FRAME) : clip === 'idle' || walking ? this.time + p.cast.x * 13 : once ? Math.min(p.frame, clipDuration(p.cast.id, clip) - 1) : p.frame;
    if (this.speaking === p.cast.slot && !walking) {
      this.bobClock += delta;
      if (this.bobClock > 13) { this.bobClock = 0; p.fighter.bump(0.02); }
    }
    p.fighter.talking = speaks && this.breath > 0;
    if (speaks) this.breath -= delta;
    p.fighter.mood = speaks ? TONE_MOOD[this.tone] ?? null : p.react?.mood ?? null;
    p.fighter.trail = p.running || p.hop !== null || p.strike !== null;
    p.fighter.aura(p.aura ? 0.6 + Math.sin(this.time * 0.1) * 0.25 : p.cast.ink ? 0.5 + Math.sin(this.time * 0.08) * 0.2 : 0);
    const back = p.flinch * -facing;
    p.fighter.root.position.set(p.x + back, y + (p.cast.back ? 0.2 : 0) - 0.06, 0);
    p.fighter.root.scale.set(facing * p.scale, p.scale, 1);
    p.fighter.update({ clip, frame, delta });
    const step = p.cast.back ? 0.2 : 0;
    const { x, half, lift } = p.fighter.footing;
    p.shadow.place({ x, half, lift: lift - step }, step - 0.05);
  }

  private dismiss(p: Player): void {
    this.view.scene.remove(p.fighter.root, p.shadow.mesh);
    p.fighter.dispose();
    p.shadow.dispose();
    if (this.players.get(p.cast.slot) === p) this.players.delete(p.cast.slot);
  }

  private clear(): void {
    [...this.players.values(), ...this.waiting].forEach((p) => this.dismiss(p));
    this.players.clear();
    this.waiting = [];
    this.speaking = null;
    this.trip = null;
    this.freeze = 0;
    this.lastVoice = null;
    this.feeling.show('nada', '#ffffff');
    this.signs.splice(0).forEach(({ sprite }) => { this.view.scene.remove(sprite); sprite.material.dispose(); });
    this.effects.clearBlood();
    if (!this.backdrop) return;
    this.view.hang(null);
    this.view.scene.remove(this.backdrop.group);
    this.backdrop.dispose();
    this.backdrop = null;
  }

  dispose(): void {
    cancelAnimationFrame(this.raf);
    this.clear();
    this.feeling.dispose();
    this.signArt.forEach((t) => t.dispose());
    this.view.dispose();
  }
}
