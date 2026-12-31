import * as THREE from 'three';
import { poseUrl } from '../../shared/lib/assets';
import { graphics } from '../../shared/lib/equipo';
import { reachOf } from '../animation/dibujos';
import { POSE_METRICS, SHEET_PIXELS_PER_UNIT as PLATE } from '../animation/laminas';
import type { Tone } from '../characters/tintes';
import type { CharacterId } from '../characters/types';
import { dyedTexture } from './carrete';
import { Apron } from './delantal';
import { stamp } from './estampa';
import { SoftSpot } from './sombras';
import { SpriteFighter } from './SpriteFighter';
import type { PreviewFrame } from './usePreview';
import { FlatView } from './view';

/** Un luchador sobre fondo transparente, solo o contra su sombra de práctica: selección y lista de movimientos. */
export class PreviewRenderer {
  private readonly view: FlatView;
  private fighter: SpriteFighter | null = null;
  /** El mismo luchador en su color anterior: se queda hasta que el nuevo está pintado. */
  private leaving: SpriteFighter | null = null;
  /** Su sombra de práctica: recibe los golpes en la lista de movimientos. Usa los mismos dibujos, no hay nada más que traer. */
  private foe: SpriteFighter | null = null;
  private readonly shadow = new SoftSpot(0);
  private readonly foeShadow = new SoftSpot(0);
  private warmed = '';
  /** Su lámina en guardia ocupa el lugar mientras llegan los cuadros de la animación. */
  private readonly plate = stamp(1, 1, {}, 1);
  private readonly loader = new THREE.TextureLoader();
  private readonly apron = new Apron(16);

  constructor(container: HTMLElement) {
    this.view = new FlatView(container, { transparent: true, fps: graphics().sceneFps });
    this.plate.visible = false;
    this.foeShadow.mesh.visible = false;
    this.view.scene.add(this.shadow.mesh, this.foeShadow.mesh, this.plate, this.apron.mesh);
  }

  setCharacter(id: CharacterId, tone: Tone = 0): void {
    const before = this.fighter;
    if (before?.id === id && before.tone === tone) return;
    // Si todavía no se había pintado, el que sigue en pantalla es el de antes.
    const shown = before?.drawn ? before : this.leaving;
    const recolor = shown?.id === id;
    for (const old of [before, this.leaving]) if (old && !(recolor && old === shown)) this.release(old);
    this.leaving = recolor ? shown : null;
    if (this.foe && this.foe.id !== id) { this.release(this.foe); this.foe = null; }
    this.warmed = '';
    this.fighter = new SpriteFighter(id, this.view.shelf, 10, tone);
    this.view.scene.add(this.fighter.root);
    if (recolor) this.clearPlate(); else this.standIn(id, tone);
  }

  /** Deja traducidos los sombreados de este lienzo, sin traer ningún dibujo. */
  async learn(id: CharacterId): Promise<void> {
    this.view.shelf.dock.frozen = true;
    this.setCharacter(id);
    await this.view.warm();
    this.view.shelf.dock.frozen = false;
  }

  private release(fighter: SpriteFighter): void {
    this.view.scene.remove(fighter.root);
    fighter.dispose();
  }
  private clearPlate(): void {
    this.plate.material.picture?.dispose();
    this.plate.material.picture = null;
    this.plate.visible = false;
  }

  private standIn(id: CharacterId, tone: Tone): void {
    this.clearPlate();
    const { material } = this.plate;
    const show = (texture: THREE.Texture): void => {
      if (this.fighter?.id !== id || this.fighter.tone !== tone || this.fighter.drawn) { texture.dispose(); return; }
      material.picture = texture;
    };
    if (tone === 0) this.loader.load(poseUrl(id, 'guardia'), show);
    else { const texture = dyedTexture(`${id}/laminas/guardia`, id, tone, () => show(texture)); }
  }
  private showPlate(): void {
    const { fighter, plate } = this;
    if (!fighter) return;
    plate.visible = !fighter.drawn && plate.material.picture !== null;
    if (!plate.visible) return;
    const { w, h, ax } = POSE_METRICS[fighter.id].guardia;
    const facing = fighter.root.scale.x;
    plate.scale.set((w / PLATE) * facing, h / PLATE, 1);
    plate.position.set(((w / 2 - ax) / PLATE) * facing, h / 2 / PLATE - 0.03, 0);
  }

  private facing: 1 | -1 = 1;
  setFacing(facing: 1 | -1): void {
    this.facing = facing;
    for (const fighter of [this.fighter, this.leaving]) if (fighter) fighter.root.scale.x = facing;
  }
  setDamage(ratio: number): void {
    for (const fighter of [this.fighter, this.leaving]) fighter?.setDamage(ratio);
  }

  render(pose: PreviewFrame, delta: number): void {
    if (!this.fighter) return;
    const { clip, frame, scene } = pose;
    const { fighter, facing } = this;
    for (const body of [fighter, this.leaving]) if (body) { body.root.position.set((scene?.self.x ?? 0) * facing, scene?.self.y ?? 0, 0); body.root.scale.x = facing * (scene?.self.facing ?? 1); }
    fighter.update({ clip, frame, delta });
    this.spar(scene, delta);
    this.apron.watch(fighter.id, clip, frame, fighter.root);
    this.apron.update(delta);
    if (this.leaving) {
      if (fighter.drawn) { this.release(this.leaving); this.leaving = null; } else this.leaving.update({ clip, frame, delta });
    }
    this.showPlate();
    this.shadow.place(fighter.drawn ? fighter.footing : { x: 0, half: 0.62, lift: 0 }, -0.01, 1.18);
    this.frame(pose, delta);
    this.view.render({ x: this.shot.x * facing, y: this.shot.y, height: this.shot.height, roll: 0 });
  }

  /** Coloca a la sombra de práctica: quien la agarra la rodea con el brazo de este lado. */
  private spar(scene: PreviewFrame['scene'], delta: number): void {
    const { fighter, facing } = this;
    if (!fighter) return;
    const at = scene?.foe ?? null;
    if (at && fighter.drawn && !this.foe) {
      this.foe = new SpriteFighter(fighter.id, this.view.shelf, 7);
      this.foe.becomeShadow();
      this.view.scene.add(this.foe.root);
    }
    // Lo que va a usarse se trae desde que se elige el golpe.
    const wanted = scene && fighter.drawn ? scene.clips.self.concat(scene.clips.foe).join() : '';
    if (wanted && wanted !== this.warmed) { this.warmed = wanted; scene!.clips.self.forEach((c) => fighter.warm(c)); scene!.clips.foe.forEach((c) => this.foe?.warm(c)); }
    const { foe } = this;
    if (!foe) return;
    foe.root.visible = at !== null;
    this.foeShadow.mesh.visible = at !== null && foe.drawn;
    const cover = at?.view?.cover ?? 'todo';
    fighter.clutch(typeof cover === 'string' ? [] : cover);
    fighter.layer(cover === 'todo' ? 13 : 10, 9.5);
    foe.layer(cover === 'todo' ? 10 : 13, 9.5);
    if (!at) return;
    foe.root.position.set(at.x * facing, at.y, 0);
    foe.root.scale.x = at.facing * facing;
    foe.flash(at.struck ? 0.8 : 0);
    foe.update({ clip: at.clip, frame: at.frame, delta, held: at.view });
    if (foe.drawn) this.foeShadow.place(foe.footing, -0.01, 1.18);
  }

  /** Encuadre actual: se abre para que un salto o una patada larga quepan enteros. */
  private readonly shot = { x: 0.12, y: 1.12, height: 2.75, clip: '' };
  private frame({ clip, scene }: PreviewFrame, delta: number): void {
    const { shot, fighter, view } = this;
    if (!fighter) return;
    const { left, right, top } = reachOf(fighter.id, clip);
    const goal = { x: 0.12, y: 0, height: 0 };
    if (scene) {
      const [a, b] = [scene.self, scene.foe ?? scene.self];
      // Los dos caben; si uno sale volando, la cámara se queda con quien pega.
      const apart = Math.min(2.5, Math.abs(a.x - b.x));
      goal.height = Math.max(2.95, Math.min(3.5, scene.top + 0.35), (apart + 2.1) / view.aspect);
      goal.x = a.x + Math.sign(b.x - a.x) * (apart / 2);
      const high = Math.max(a.y, b.y) > 0.3 ? Math.max(a.y, b.y) + 2.15 : 0;
      goal.y = Math.max(goal.height / 2 - 0.255, high - goal.height / 2);
    } else {
      const wide = Math.max(0.95, right - left + 0.3);
      goal.height = Math.max(2.75, top + 0.42, wide / view.aspect) * Math.max(1, 1.02 / view.aspect);
      if (wide / view.aspect > 2.6) goal.x = (left + right) / 2;
      // El piso siempre queda a la misma distancia del borde de abajo.
      goal.y = goal.height / 2 - 0.255;
    }
    const ease = shot.clip === '' ? 1 : Math.min(1, 0.14 * delta);
    shot.clip = clip;
    for (const key of ['x', 'y', 'height'] as const) shot[key] += (goal[key] - shot[key]) * ease;
  }

  dispose(): void {
    this.fighter?.dispose();
    this.leaving?.dispose();
    this.foe?.dispose();
    this.apron.dispose();
    this.shadow.dispose();
    this.foeShadow.dispose();
    this.plate.material.picture?.dispose();
    this.plate.material.dispose();
    this.plate.geometry.dispose();
    this.view.dispose();
  }
}
