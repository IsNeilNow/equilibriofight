import * as THREE from 'three';
import { hasSheet } from '../../shared/lib/fondos';
import type { GameEvent } from '../combat/state';
import { Mist } from './bruma';
import { EnergyField, type View } from './campo';
import { graphics } from '../../shared/lib/equipo';
import { createAir, farthest, lookFrom, REST_HEIGHT, SHEET, stillAir, toY, type Air } from './fondos/aire';
import CUTOUTS from './fondos/capas.json';
import { climateOf, type Climate } from './fondos/clima';
import type { Rack } from './fondos/archivo';
import { Sheet, type Ripples, type SheetOptions } from './fondos/lamina';
import { PLACES } from './fondos/lugares';
import { Development, type Layer } from './fondos/revelado';
import type { Extra } from './fondos/vivos';
import { nearness } from './fondos/zonas';
import type { SceneLight } from './luz';
import { Ground, lampUniforms, setLamps, type Lamp } from './sombras';
import type { StageInfo } from './stages';
import type { Distance } from './telon';

/** La cámara no pasa de aquí: el resto de la lámina es margen. */
export const VIEW_LIMIT = { halfWidth: 8.25, bottom: -0.88, top: 5.45 };

/** Un punto más oscuro que los luchadores para que ellos resalten. */
const LAYER_TINT = new THREE.Color().setScalar(0.88);
/** El paisaje se agranda un poco: así sobra orilla cuando sigue a la cámara. Lo muy cercano y lo muy lejano salen algo de foco. */
const FAR = { near: 0, scale: 1.14, soft: 0.5, grid: [128, 40] } as const;
const FRONT = { near: 1.52, scale: 1.06, soft: 1.2, grid: [128, 40] } as const;
/** Opacidad desde la que la energía ya no deja ver nada detrás. */
const COVERS = 0.99;
/** Los objetos sueltos se apoyan un poco más acá de la pared. */
const STANDS_AHEAD = 34;
const boxes = CUTOUTS as unknown as Readonly<Record<string, Readonly<Record<string, readonly [number, number, number, number]>>>>;

/** Fondo pintado por capas, cada una a su distancia y con lo suyo moviéndose; clima, luz del piso y ráfaga de energía para las cinemáticas. */
export class Backdrop {
  readonly group = new THREE.Group();
  /** Lo lejano, cuando conviene pintarlo por su cuenta: hay que colgarlo en la vista. */
  readonly distance: Distance | null;
  /** Y la energía de un remate, que lo tapa. */
  readonly blazeCloth: Distance | null;
  private readonly air;
  private readonly far: Sheet;
  private readonly plate: Sheet;
  private readonly pieces: readonly { sheet: Sheet; run: number; box: Layer['box'] }[];
  /** Capas que cruzan el lugar por su cuenta. */
  private readonly walkers: { readonly sheet: Sheet; readonly run: number }[] = [];
  private readonly sheets: readonly Sheet[];
  /** Todo lo pintado: detrás de una energía que tapa la pantalla no hace falta. */
  private readonly scenery = new THREE.Group();
  private readonly extras: readonly Extra[];
  private readonly climate: Climate;
  private readonly ground: Ground | null;
  /** Niebla con volumen; sin tarjeta gráfica quedan solo los bancos sueltos y la que se dejó pintada. */
  private readonly mist: Mist | null;
  private readonly energy = new EnergyField('#0d1440', '#ffffff', 3.9, false);
  /** La pared rota, si a este lugar se le rompe. */
  private broken: THREE.Texture | null;
  /** Público y objetos sueltos. */
  private readonly standing: readonly Sheet[];
  /** Lo que está más cerca que la pelea. */
  private readonly nearby: readonly Sheet[];
  private work: Development | null = null;
  private readonly rock: number;
  private excitement = 0.15;
  private gale = 0;
  private quiet = false;
  /** Lo que se le pidió a la energía y lo que lleva. */
  private energyAmount = 0;
  private blazing = 0;
  private jolt = 0;
  /** Hora de la energía y último encuadre. */
  private heat = 0;
  private seen: View = { x: 0, y: 0, height: 2, aspect: 16 / 9, lines: 720 };

  /** `rack` = las láminas que ya están en ese lienzo. */
  constructor(private readonly stage: StageInfo, private readonly rack: Rack, private readonly light: SceneLight | null = null) {
    const { id } = stage;
    const place = PLACES[id];
    const { depths } = place;
    this.air = createAir(stage.wind ?? 0);
    this.rock = place.rock ?? 0;
    const floor = (x: number, y: number): number => nearness(depths, x, y);
    const at = (y: number): number => nearness({ horizon: depths.horizon, wall: depths.wall }, 1536, y);
    const ripples = this.ripples(depths.horizon, place.shimmer ?? 0);
    const sheet = (name: string, options: SheetOptions, air: Air = this.air): Sheet => new Sheet(name, air, ripples, options, rack);
    const apart = graphics().lite ? stillAir(this.air) : null;

    // Al horizonte no le llega el fuego de la pelea.
    this.far = sheet(`${id}-lejos`, { order: 0, ...FAR, zones: place.far ?? [] }, apart ?? { ...this.air, ...lampUniforms() });
    this.plate = sheet(id, { order: 1, near: floor, zones: place.base ?? [] });
    this.pieces = Object.entries(boxes[id] ?? {}).flatMap(([name, box]) => {
      const piece = place.pieces?.[name];
      if (piece?.hidden) return [];
      return [{ run: piece?.run ?? 0, box, sheet: sheet(`${id}~${name}`, { order: piece?.order ?? 1.2, near: piece === undefined || piece.near === 'piso' ? floor : piece.near, zones: piece?.zones ?? [], box }) }];
    });
    const crowd = (['a', 'b'] as const).filter((part) => hasSheet(`${id}-publico-${part}`)).map((part, row) => sheet(`${id}-publico-${part}`, { order: 2, near: at((place.crowd ?? depths.wall) - (row ? 0 : STANDS_AHEAD)), row, grid: [192, 20] }));
    const props = hasSheet(`${id}-util`) ? [sheet(`${id}-util`, { order: 2.5, near: at(place.stands ?? depths.wall + STANDS_AHEAD), zones: place.props ?? [] })] : [];
    const front = hasSheet(`${id}-frente`) ? [sheet(`${id}-frente`, { order: 21, ...FRONT, zones: place.front ?? [], ...(place.heads && { row: 5 }) })] : [];
    if (front[0] && place.passing) this.walkers.push({ sheet: front[0], run: place.passing });
    this.walkers.push(...this.pieces.filter((p) => p.run !== 0));
    this.sheets = [this.far, this.plate, ...this.pieces.map((p) => p.sheet), ...crowd, ...props, ...front];
    this.extras = (place.extras ?? []).map((recipe) => recipe(this.air, rack));
    this.broken = stage.broken ? rack.take(stage.broken) : null;
    this.standing = [...crowd, ...props];
    this.nearby = front;
    this.climate = climateOf(stage);
    this.ground = light && new Ground(light.shade, stage);
    this.mist = light && stage.haze ? new Mist(light.shade, stage, stage.haze, this.air.uTint) : null;
    if (light) { light.ground = this.ground; light.mist = this.mist; }
    this.distance = apart && this.remote(apart.uTime);
    this.blazeCloth = apart && this.remoteEnergy();
    this.scenery.add(...this.sheets.filter((layer) => !apart || layer !== this.far).map((layer) => layer.group), ...this.extras.map((e) => e.mesh));
    this.group.add(this.scenery, this.energy.group, ...this.climate.meshes);
    if (this.ground) this.group.add(this.ground.mesh);
    if (this.mist) this.group.add(...this.mist.meshes);
    this.relight(new THREE.Color(1, 1, 1));
  }

  /** Altura del horizonte con que está pintado. */
  get horizon(): number { return toY(PLACES[this.stage.id].depths.horizon); }
  /** A qué distancia del centro están las paredes de los lados, si las hay. */
  get walls(): number { const { side } = PLACES[this.stage.id].depths; return typeof side === 'number' ? side : 30; }
  /** La cámara gira: lo lejano se pinta junto con lo demás, y lo que queda delante de los luchadores se quita de en medio. */
  unfold(deep: boolean): void {
    if (deep && this.far.group.parent !== this.scenery) this.scenery.add(this.far.group);
    for (const sheet of this.nearby) sheet.group.visible = !deep;
    this.far.unfold(deep, true);
    this.plate.unfold(deep);
  }
  /** Pinturas del lugar, para subirlas a la tarjeta antes de empezar. */
  get textures(): readonly THREE.Texture[] { return [...this.sheets.map((layer) => layer.texture), ...(this.broken ? [this.broken] : [])]; }
  get ready(): Promise<unknown> { return Promise.all(this.textures.map((texture) => texture.userData.ready as Promise<void>)); }

  private remote(clock: { value: number }): Distance {
    const { group, air, far, scenery } = this;
    return {
      group: far.group, clock, height: REST_HEIGHT,
      get visible() { return group.visible && scenery.visible; },
      center: () => ({ ...farthest(air), seconds: air.uTime.value }),
    };
  }

  private remoteEnergy(): Distance {
    const backdrop = this;
    return {
      group: this.energy.group, height: 2, pinned: true,
      get visible() { return backdrop.group.visible && backdrop.blazing >= COVERS; },
      clock: { get value() { return 0; }, set value(_) { backdrop.kindle({ x: 0, y: 0, height: 2, aspect: backdrop.seen.aspect, lines: backdrop.seen.lines }, 1); } },
      center: () => ({ x: 0, y: 0, seconds: 0 }),
    };
  }

  /** Ya llegó la pintura del lugar: antes de eso solo habría aves y reflejos sobre negro. */
  private get arrived(): boolean { return this.sheets.every((layer) => layer.settled) && (this.broken === null || this.broken.userData.settled === true); }
  /** Lo que se ve en el piso como en un espejo, de atrás hacia delante. */
  private mirrored(): readonly Layer[] {
    const all: Layer['box'] = [0, 0, SHEET.width, SHEET.height];
    const [x, y] = [SHEET.width, SHEET.height].map((side) => (side * (FAR.scale - 1)) / 2) as [number, number];
    return [
      { texture: this.far.texture, box: [-x, -y, SHEET.width + x, SHEET.height + y] }, { texture: this.plate.texture, box: all },
      // Lo que cruza el lugar por su cuenta no se puede dejar pintado.
      ...this.pieces.filter(({ run }) => run === 0).map(({ sheet, box }) => ({ texture: sheet.texture, box })),
      ...this.standing.map(({ texture }) => ({ texture, box: all })),
    ];
  }
  /** Lo que falta por pasar por la luz. */
  private get undeveloped(): THREE.Texture | null { return [this.plate.texture, this.broken].find((sheet) => sheet && !sheet.userData.developed && (sheet.image as { width?: number } | null)?.width) ?? null; }
  /**
   * Deja lista la pintura: relieve, resplandor de los faroles y reflejo del piso, un tramo por llamada para no detener lo que se esté
   * viendo (con `whole`, todo de una vez). Dice si el lugar ya se puede enseñar.
   */
  prepare(whole = false): boolean {
    if (!this.arrived) return false;
    let raw = this.undeveloped;
    while (raw) {
      this.work ??= new Development(this.rack.renderer, this.mirrored(), raw, this.stage, PLACES[this.stage.id]);
      const done = this.work.step();
      if (done) {
        const fine = this.rack.replace(raw, this.work.finish());
        this.work = null;
        if (raw === this.broken) this.broken = fine; else this.plate.adopt(fine);
        raw = this.undeveloped;
      }
      if (!whole) return raw === null;
    }
    return true;
  }

  /** Cáusticas del agua del lugar, si tiene y si la calidad lo permite. */
  private ripples(horizon: number, shimmer: number): Ripples | null {
    if (!this.light) return null;
    this.light.uShimmer.value = shimmer;
    this.light.wet = shimmer > 0;
    if (shimmer <= 0) return null;
    const eye = (825 - horizon) / 150;
    return { uCaustic: this.light.uCaustic, uFloor: { value: new THREE.Vector4(eye, 1 / eye, 1, 0) } };
  }

  /** Cambia la hora del día: multiplica el color de todas las capas pintadas. */
  relight(color: THREE.Color): void {
    // Los tonos vienen en luz lineal y las láminas se pintan en color de pantalla.
    this.air.uTint.value.copy(LAYER_TINT).multiply(color).convertLinearToSRGB();
  }

  /** Sustituye el escenario por energía a pincel: color del centro y de las orillas. */
  setEnergy(colors: readonly [glow: string, deep: string] | null): void {
    this.energyAmount = colors ? 1 : 0;
    if (colors) this.energy.tint(colors[1], colors[0]);
  }

  /** El lugar en calma, como al llegar. */
  calm(): void {
    this.energyAmount = this.blazing = this.gale = this.jolt = 0;
    this.excitement = 0.15;
    this.quiet = false;
    this.plate.restore();
    this.pieces.forEach(({ sheet }) => { sheet.group.visible = true; });
  }

  onEvent(event: GameEvent): void {
    if (event.type === 'wall' && this.broken) {
      this.plate.swap(this.broken);
      this.pieces.forEach(({ sheet }) => { sheet.group.visible = false; });
    }
    if (event.type === 'hit') {
      this.climate.gust(event.x, event.dir, event.heavy ? 0.17 : 0.07);
      this.cheer(event.heavy ? 0.3 : 0.08);
      if (event.heavy) this.gale = Math.min(1.6, this.gale + 0.55);
    }
    if (event.type === 'ko' || event.type === 'finishHim' || event.type === 'guardBreak') this.cheer(1);
    if (event.type === 'ko') this.gale = 1.6;
    if (event.type === 'fall') { this.climate.gust(event.x, 1, 0.08); this.gale = Math.min(1.6, this.gale + 0.3); }
    if (event.type === 'cinematicStep' && event.step.shake) this.jolt = event.step.shake;
  }

  private cheer(amount: number): void {
    this.excitement = Math.min(1.2, this.excitement + amount);
  }

  update(time: number, delta: number, view: View, lamps: readonly Lamp[] = [], fade = 1): void {
    const { air } = this;
    const seconds = time / 60;
    this.excitement += (0.15 - this.excitement) * 0.012 * delta;
    this.gale *= 0.955 ** delta;
    air.uTime.value = seconds;
    air.uCheer.value = this.excitement;
    air.uGust.value = this.gale;
    lookFrom(air, view.x, view.y, view.height);
    if (this.light) setLamps(air, lamps);
    for (const { sheet, run } of this.walkers) sheet.group.position.x = ((((seconds * run + 13) % 26) + 26) % 26) - 13;
    if (this.rock) {
      this.far.group.rotation.z = Math.sin(seconds * 0.55) * 0.014 * this.rock;
      this.far.group.position.y = Math.sin(seconds * 0.42 + 1) * 0.12 * this.rock;
    }
    this.ground?.update(seconds, view.x, view.height * view.aspect, lamps, fade);
    this.blaze(time, delta, view);
    this.mist?.update(seconds, view, lamps);
    this.mist?.show(!this.quiet && this.blazing < 0.3 && fade > 0.4);
    this.climate.show(!this.quiet && this.blazing < 0.6);
    this.climate.update(time, delta, view.x);
  }

  private blaze(time: number, delta: number, view: View): void {
    this.blazing += (this.energyAmount - this.blazing) * Math.min(1, 0.16 * delta);
    if (this.energyAmount === 0 && this.blazing < 0.01) this.blazing = 0;
    this.jolt *= 0.9 ** delta;
    this.heat = time;
    this.seen = view;
    this.scenery.visible = this.blazing < COVERS;
    // Cuando ya lo tapa todo y se pinta aparte, la enciende el telón.
    if (this.blazeCloth?.visible) return;
    const { group } = this.energy;
    if (group.parent !== this.group) this.group.add(group);
    this.kindle(view, this.blazing);
  }
  private kindle(view: View, fade: number): void {
    const { heat: time } = this;
    const zoom = 1 + this.jolt * 0.1 + Math.sin(time * 0.3) * 0.01;
    this.energy.update({ time, fade, pull: 0.9, roll: Math.sin(time * 0.05) * 0.03 }, { ...view, height: view.height * zoom });
  }

  /** Sin lluvia ni polvo mientras dura un cuadro manga. */
  hush(quiet: boolean): void {
    this.quiet = quiet;
    if (quiet) { this.climate.show(false); this.mist?.show(false); }
  }

  dispose(): void {
    this.work?.abandon();
    this.sheets.forEach((layer) => layer.dispose());
    this.extras.forEach((extra) => extra.dispose());
    if (this.broken) this.rack.give(this.broken);
    this.climate.dispose();
    this.ground?.dispose();
    this.mist?.dispose();
    this.energy.dispose();
    if (this.light) { this.light.wet = false; this.light.uShimmer.value = 0; if (this.light.ground === this.ground) this.light.ground = null; if (this.light.mist === this.mist) this.light.mist = null; }
  }
}
