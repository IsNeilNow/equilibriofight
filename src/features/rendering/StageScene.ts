import * as THREE from 'three';
import { isLoop } from '../animation/dibujos';
import { clipDuration } from '../characters';
import type { Tone } from '../characters/tintes';
import type { CharacterId, FatalityProp } from '../characters/types';
import { Backdrop } from './Backdrop';
import { Effects } from './effects';
import type { PartId } from '../animation/piezas';
import { expandCut } from '../combat/anatomy';
import type { GoreLook } from './FightRenderer';
import { createFatalityProp, type PropView } from './fatalityProps';
import { SpriteFighter } from './SpriteFighter';
import { getStage, type StageId } from './stages';
import { FlatView, type Framing } from './view';
import { graphics } from '../../shared/lib/equipo';

/** Un actor en escena. `play` recibe el tiempo en frames y dice qué animación toca y dónde. */
export interface Actor {
  readonly id: CharacterId;
  /** Con cuál de sus colores sale. */
  readonly tone?: Tone;
  readonly play: (time: number) => { readonly clip: string; readonly frame: number; readonly x: number; readonly y?: number; readonly facing: 1 | -1 };
  readonly scale?: number;
  readonly damage?: number;
  /** Figura negra gigante al fondo. */
  readonly shadow?: boolean;
  /** Gigante que asoma: su cabeza queda a esta altura, mida lo que mida. */
  readonly crown?: number;
  readonly aura?: number;
  /** Piezas que ya no tiene. */
  readonly lost?: readonly PartId[];
  /** Actores al frente se dibujan después. */
  readonly depth?: number;
}
export interface Cue { readonly at: number; readonly run: (effects: Effects) => void }
export interface SceneScript {
  readonly stage: StageId;
  readonly actors: readonly Actor[];
  readonly camera: (time: number) => Framing;
  /** Duración del bucle para los avisos de efectos. */
  readonly loop: number;
  readonly cues?: readonly Cue[];
  readonly prop?: { readonly kind: FatalityProp; readonly at: number; readonly x: number; readonly victimX: number };
}

interface Loaded { readonly script: SceneScript; readonly backdrop: Backdrop; readonly fighters: readonly SpriteFighter[]; prop: PropView | null; time: number; readonly lifts: Map<number, number>; /** Cuándo entró cada quien. */ readonly arrivals: Map<number, number> }

/** Lo más que se espera a la pintura, en cuadros: ocho segundos. */
const PATIENCE = 480;
/** Quien llega con la escena ya abierta entra: un paso, de papel blanco a su color. */
const ENTRANCE = 18;

/** Escenario vivo para menús, elección de mapa y victoria: fondo por capas, actores y efectos, sin reglas de combate. */
export class StageScene {
  private readonly view: FlatView;
  private readonly effects: Effects;
  private current: Loaded | null = null;
  private raf = 0;
  private last = performance.now();
  private veiled = true;
  private readonly reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(container: HTMLElement, private readonly gore: GoreLook = { blood: 1, damage: true, intensity: 1 }) {
    this.effects = new Effects('#ffe9bd', gore);
    this.view = new FlatView(container, { fps: graphics().sceneFps, lean: true });
    this.view.scene.add(this.effects.group);
    Object.assign(this.view.renderer.domElement.style, { opacity: '0', transition: 'opacity 0.4s ease-out' });
    this.raf = requestAnimationFrame(this.loop);
  }

  /** Cambia de escena; se cumple cuando los dibujos de sus actores están listos. */
  load(script: SceneScript): Promise<unknown> {
    this.unload();
    const backdrop = new Backdrop(getStage(script.stage), this.view.rack, this.view.light);
    const fighters = script.actors.map((actor, i) => {
      const fighter = new SpriteFighter(actor.id, this.view.shelf, actor.shadow ? 3 : 8 + (actor.depth ?? i) * 2, actor.shadow ? 0 : actor.tone);
      fighter.showDamage = this.gore.damage;
      fighter.showBlood = this.gore.blood > 0;
      fighter.wind = getStage(script.stage).wind ?? 0;
      fighter.neonize(getStage(script.stage), { mirror: !actor.shadow && actor.crown === undefined });
      fighter.setDamage(actor.damage ?? 0);
      if (actor.lost?.length) fighter.sever(actor.lost.includes('torso') ? expandCut(['cabeza', 'brazo-b']) : actor.lost);
      fighter.aura(actor.aura ?? 0);
      if (actor.shadow) fighter.shade();
      return fighter;
    });
    this.effects.clearBlood();
    this.view.hang(backdrop.distance);
    this.view.scene.add(backdrop.group, ...fighters.map((f) => f.root));
    this.current = { script, backdrop, fighters, prop: null, time: 0, lifts: new Map(), arrivals: new Map() };
    return Promise.all(fighters.map((f) => f.ready)).then(() => this.view.warm());
  }

  private unload(): void {
    if (!this.current) return;
    const { backdrop, fighters, prop } = this.current;
    this.view.hang(null);
    this.view.scene.remove(backdrop.group, ...fighters.map((f) => f.root));
    if (prop) this.view.scene.remove(prop.group);
    fighters.forEach((f) => f.dispose());
    backdrop.dispose();
    this.current = null;
  }

  private readonly loop = (now: number): void => {
    this.raf = requestAnimationFrame(this.loop);
    // En computadoras modestas los menús van a la mitad de cuadros: se ven igual y no calientan la máquina.
    if (now - this.last < 1000 / this.view.look.sceneFps - 6) return;
    const real = Math.max(0, Math.min(80, now - this.last)) / 16.67;
    this.last = now;
    const { current } = this;
    if (!current) return;
    const delta = this.reduced ? real * 0.35 : real;
    const before = current.time;
    current.time += delta;
    const { script, time } = { script: current.script, time: current.time };
    script.actors.forEach((actor, i) => {
      const fighter = current.fighters[i]!;
      const { clip, frame, x, y = 0, facing } = actor.play(time);
      const scale = actor.scale ?? 1;
      if (actor.crown !== undefined && !current.lifts.has(i) && fighter.headHeight > 0) current.lifts.set(i, actor.crown - fighter.headHeight * scale);
      // El que ya tenía su dibujo al abrir la escena está ahí desde el principio.
      const came = current.arrivals.get(i) ?? (this.veiled || this.reduced || time < ENTRANCE ? time - ENTRANCE : time);
      if (fighter.shown && !current.arrivals.has(i)) current.arrivals.set(i, came);
      const since = time - came;
      const late = (1 - Math.min(1, since / ENTRANCE)) ** 3;
      fighter.root.position.set(x - (actor.shadow ? 0 : facing * late * 0.45), (current.lifts.get(i) ?? y) - 0.06 - (actor.shadow ? late * 1.1 : 0), 0);
      fighter.root.scale.set(facing * scale, scale, 1);
      if (since <= ENTRANCE * 2) fighter.flash(late);
      fighter.update({ clip, frame, delta });
    });
    for (const cue of script.cues ?? []) if (Math.floor((before - cue.at) / script.loop) !== Math.floor((time - cue.at) / script.loop) && time >= cue.at) cue.run(this.effects);
    this.runProp(current, delta);
    // Mientras llega la pintura se queda lo que había; la primera vez, aparece de a poco.
    if (!current.backdrop.prepare() && time < PATIENCE) return;
    const framing = script.camera(time);
    const view = this.view.frame(framing);
    this.effects.update(delta, view);
    current.backdrop.update(time, delta, view);
    this.view.render(framing);
    if (this.veiled) { this.veiled = false; this.view.renderer.domElement.style.opacity = '1'; }
  };

  private runProp(current: Loaded, delta: number): void {
    const { prop } = current.script;
    if (!prop || current.time < prop.at) return;
    if (!current.prop) {
      current.prop = createFatalityProp(prop.kind, this.view.shelf);
      // Decorado, no ataque: siempre por detrás de los luchadores.
      current.prop.group.traverse((node) => { node.renderOrder = Math.min(node.renderOrder, 6); });
      this.view.scene.add(current.prop.group);
    }
    if (delta <= 0) return;
    const at = new THREE.Vector3(prop.x, 0, 0);
    current.prop.update(current.time - prop.at, { attacker: at, victim: new THREE.Vector3(prop.victimX, 0, 0), dir: prop.victimX >= prop.x ? 1 : -1, eye: at.clone().setY(1.5) });
  }

  dispose(): void {
    cancelAnimationFrame(this.raf);
    this.unload();
    // El lienzo lo hereda la pantalla que sigue: se entrega a la vista, haya alcanzado a aparecer o no.
    Object.assign(this.view.renderer.domElement.style, { opacity: '', transition: '' });
    this.view.dispose();
  }
}

/** Encadena clips en bucle con pausas en guardia entre uno y otro. */
export function sequence(id: CharacterId, clips: readonly string[], rest = 34): (time: number) => { clip: string; frame: number } {
  const parts = clips.map((clip) => ({ clip, frames: isLoop(id, clip) ? 96 : clipDuration(id, clip) }));
  const total = parts.reduce((sum, p) => sum + p.frames + rest, 0);
  return (time) => {
    let t = time % total;
    for (const { clip, frames } of parts) {
      if (t < frames) return { clip, frame: t };
      t -= frames;
      if (t < rest) return { clip: 'idle', frame: time };
      t -= rest;
    }
    return { clip: 'idle', frame: time };
  };
}
