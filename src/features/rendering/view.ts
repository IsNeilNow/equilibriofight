import * as THREE from 'three';
import { cadence } from '../../shared/lib/cadencia';
import { graphics, stepDown, type Graphics } from '../../shared/lib/equipo';
import { Finish } from './acabado';
import type { View } from './campo';
import { Shelf } from './carrete';
import { rackOf, type Rack } from './fondos/archivo';
import { aim, EYE, glue, uDeep, type Orbit } from './hondura';
import { borrowCanvas, breathe, flush, keepPrograms, returnCanvas, Stopwatch } from './lienzos';
import { SceneLight } from './luz';
import { Pacer } from './ritmo';
import { Curtain, type Distance } from './telon';

/** Encuadre: centro, alto visible y giro. Con `orbit`, la cámara además gira alrededor de ese centro y todo queda a su distancia. */
export interface Framing { x: number; y: number; height: number; roll: number; orbit?: Orbit | null }

export interface ViewOptions {
  /** Sin fondo: se ve la página detrás. */
  readonly transparent?: boolean;
  readonly onResize?: () => void;
  /** Tope de nitidez para lienzos chicos. */
  readonly sharpest?: number;
  /** Cuadros por segundo que se esperan aquí. */
  readonly fps?: number;
  /** Solo hace falta lo que cada quien va enseñando, no todos sus golpes. */
  readonly lean?: boolean;
}

/** Tamaño de lienzo que esta computadora necesitó la última vez, por tipo de pantalla. */
const learned = { pelea: 1, escena: 1, ficha: 1 };
/** Una pelea con chispas, polvo y sangre cuesta más que dos luchadores en guardia. */
const BUSIER = 1.35;
/** Tiempo de cada cuadro para subir a la tarjeta los dibujos que van llegando. */
const UNLOAD_MS = 1.5;
/** Cuadros con que se mide antes de empezar. */
const TRIES = 6;

/** Lienzo 2D acelerado: una cámara plana que se desplaza, acerca e inclina, y otra con perspectiva para las sentencias. */
export class FlatView {
  readonly scene = new THREE.Scene();
  readonly renderer: THREE.WebGLRenderer;
  readonly camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -10, 10);
  private readonly eye = new THREE.PerspectiveCamera(35, 1, 0.05, 400);
  /** Lo que va pegado a la lente y no al lugar. Hay que ponerlo en la escena. */
  readonly glass = new THREE.Group();
  /** Altura del horizonte con que se pintó el lugar. */
  horizon = 1.8;
  /** Qué se enciende en esta computadora. */
  readonly look: Graphics = graphics();
  /** Dibujos de los luchadores que salen en este lienzo. */
  readonly shelf: Shelf;
  /** Láminas que ya están en este lienzo. */
  readonly rack: Rack;
  /** Sombras suaves, oclusión y cáusticas; `null` si la calidad no llega o el fondo es transparente. */
  readonly light: SceneLight | null;
  private readonly finish: Finish | null;
  /** Los fondos que se pintan aparte, del más cercano al más lejano: se ve el primero que esté puesto. Solo con el sombreado corto. */
  private curtains: readonly Curtain[] = [];
  private turn = 0;
  private pacer: Pacer;
  private readonly watch: Stopwatch;
  private readonly transparent: boolean;
  /** Qué se pinta: cada tipo de pantalla cuesta distinto y se recuerda por separado. */
  private readonly kind: keyof typeof learned;
  /** Milisegundos por cuadro que se buscan aquí. */
  private readonly goal: number;
  /** Tamaño real del hueco, en píxeles de la pantalla. */
  private room = { width: 0, height: 0 };
  private known = -1;
  private tiny = false;
  aspect = 16 / 9;
  private readonly observer: ResizeObserver;

  constructor(private readonly container: HTMLElement, private readonly options: ViewOptions = {}) {
    this.transparent = options.transparent ?? false;
    this.glass.matrixAutoUpdate = false;
    this.kind = this.transparent ? 'ficha' : options.fps === undefined ? 'pelea' : 'escena';
    this.goal = Math.max(1000 / (options.fps ?? 60), cadence());
    this.pacer = this.pace(learned[this.kind]);
    this.renderer = borrowCanvas(this.transparent);
    this.watch = new Stopwatch(this.renderer);
    const able = Finish.supported(this.renderer);
    this.light = this.look.light && able && !this.transparent ? new SceneLight(this.renderer) : null;
    this.finish = this.look.finish && able && !this.transparent ? new Finish(this.renderer) : null;
    this.rack = rackOf(this.renderer);
    this.shelf = new Shelf(this.renderer, { light: this.light, lean: options.lean ?? this.transparent });
    const { domElement } = this.renderer;
    Object.assign(domElement.style, { display: 'block', width: '100%', height: '100%' });
    container.append(domElement);
    this.observer = new ResizeObserver((entries) => this.fit(entries.at(-1)));
    // El navegador sabe cuántos píxeles de verdad ocupa el hueco: así cada punto del dibujo cae en un punto de la pantalla.
    try { this.observer.observe(container, { box: 'device-pixel-content-box' }); } catch { this.observer.observe(container); }
    this.fit();
  }

  private pace(share: number): Pacer { return new Pacer({ goal: this.goal, least: this.look.least, share }); }

  /** Cuelga detrás de la escena los fondos que se pintan aparte, del más cercano al más lejano. */
  hang(...distances: readonly (Distance | null)[]): void {
    this.curtains.forEach((curtain) => curtain.dispose());
    this.curtains = distances.flatMap((distance) => (distance ? [new Curtain(this.renderer, distance)] : []));
  }

  private fit(entry?: ResizeObserverEntry): void {
    const { clientWidth: w, clientHeight: h } = this.container;
    if (w === 0 || h === 0) return;
    const exact = entry?.devicePixelContentBoxSize?.[0];
    const { devicePixelRatio: ratio } = window;
    this.room = exact ? { width: exact.inlineSize, height: exact.blockSize } : { width: Math.round(w * ratio), height: Math.round(h * ratio) };
    this.aspect = w / h;
    this.resize();
  }

  /** Un píxel de lienzo por cada píxel de la pantalla, salvo en las más grandes o si la computadora no alcanza. */
  private resize(): void {
    const { width, height } = this.room;
    if (width === 0) return;
    if (this.tiny) { this.renderer.setDrawingBufferSize(128, Math.max(48, Math.round((128 * height) / width)), 1); return; }
    const sharpest = (this.options.sharpest ?? 2) / window.devicePixelRatio;
    const scale = Math.min(1, sharpest, Math.sqrt((this.look.pixels * 1e6) / (width * height))) * this.pacer.share;
    const [w, h] = [Math.max(16, Math.round(width * scale)), Math.max(16, Math.round(height * scale))];
    // Volver a pedir el mismo tamaño borraría el lienzo.
    if (w === this.renderer.domElement.width && h === this.renderer.domElement.height) return;
    this.renderer.setDrawingBufferSize(w, h, 1);
    this.options.onResize?.();
  }

  render(framing: Framing): void {
    const { renderer } = this;
    const { x, y, height, roll } = framing;
    const orbit = framing.orbit && framing.orbit.deep > 0 ? framing.orbit : null;
    const now = performance.now();
    const paint = this.tiny ? null : this.watch.read();
    // La nitidez no cambia a media sentencia: girar la cámara cuesta un poco más, pero dura unos segundos.
    if (!this.tiny && orbit === null) {
      if (this.pacer.tick(now, paint) !== null) { learned[this.kind] = this.pacer.share; this.resize(); }
      if (this.pacer.exhausted) stepDown();
    }
    if (!this.tiny) this.shelf.unload(UNLOAD_MS);
    uDeep.value.set(orbit?.deep ?? 0, this.horizon, EYE.distance);
    const camera = orbit ? this.eye : this.camera;
    if (orbit) { aim(this.eye, framing, orbit, this.aspect); glue(this.glass, this.eye, framing); } else this.face(framing);
    this.watch.start();
    this.light?.prepare(this.scene, x, now / 1000);
    this.turn++;
    renderer.autoClear = orbit !== null || !this.curtains.some((curtain) => curtain.lay({ x, y, height, roll }, this.turn));
    this.finish?.begin();
    renderer.render(this.scene, camera);
    this.finish?.end();
    this.watch.stop();
    const programs = renderer.info.programs?.length ?? 0;
    if (programs !== this.known) { this.known = programs; keepPrograms(renderer); }
  }

  /** De frente y sin perspectiva: como se juega. */
  private face({ x, y, height, roll }: Framing): void {
    const { camera, glass } = this;
    camera.top = height / 2;
    camera.bottom = -height / 2;
    camera.right = (height / 2) * this.aspect;
    camera.left = -camera.right;
    camera.position.set(x, y, 0);
    camera.rotation.z = roll;
    camera.updateProjectionMatrix();
    glass.matrix.identity();
    glass.matrixWorldNeedsUpdate = true;
  }

  /** Un encuadre con lo que hay que saber del lienzo para dibujar encima. */
  frame<F extends Framing>(framing: F): F & View { return { ...framing, aspect: this.aspect, lines: this.lines }; }
  /** Líneas de píxeles que tiene el lienzo. */
  private get lines(): number { return Math.max(16, this.renderer.domElement.height); }

  /** Traduce por adelantado los sombreados de lo que ya está en la escena (y de `also`), sin detener la página. */
  async warm(also?: THREE.Object3D): Promise<void> {
    try { await Promise.all([this.renderer.compileAsync(this.scene, this.camera), ...this.curtains.map((curtain) => curtain.warm()), also && this.renderer.compileAsync(also, this.camera)]); } catch { /* Se traducirán al usarse. */ }
    keepPrograms(this.renderer);
  }

  /** Sube imágenes a la tarjeta por adelantado, de a poco: la pantalla de carga no se detiene. */
  async upload(textures: readonly THREE.Texture[], report: (part: number) => void, going: () => boolean): Promise<void> {
    const { arrivals } = this.shelf.dock;
    arrivals.push(...textures);
    const total = Math.max(1, arrivals.length);
    while (arrivals.length > 0 && going()) {
      this.shelf.unload(12);
      report(1 - arrivals.length / total);
      await breathe();
    }
  }

  /** Mientras se ensaya, el lienzo es una estampilla: importa pasar por todo, no verlo. */
  rehearsing(on: boolean): void {
    this.tiny = on;
    this.resize();
  }

  /**
   * Mide de verdad antes de empezar: pinta varias veces la escena tal como está, espera a que termine y se queda con el
   * tamaño que alcanza. Así la imagen no cambia de nitidez a media pelea.
   */
  async measure(framing: Framing): Promise<void> {
    this.pacer = this.pace(1);
    this.resize();
    let best = Infinity;
    for (let i = 0; i < TRIES; i++) {
      const start = performance.now();
      this.render(framing);
      flush(this.renderer);
      // Los primeros dos despiertan a la tarjeta y estrenan imágenes: no cuentan.
      if (i >= 2) best = Math.min(best, performance.now() - start);
      await breathe();
    }
    const share = Math.sqrt((this.goal * 0.8) / (best * BUSIER));
    this.pacer = this.pace(share > 0.94 ? 1 : share);
    learned[this.kind] = this.pacer.share;
    this.resize();
  }

  dispose(): void {
    this.observer.disconnect();
    this.watch.dispose();
    this.shelf.dispose();
    this.curtains.forEach((curtain) => curtain.dispose());
    this.light?.dispose();
    this.finish?.dispose();
    returnCanvas(this.renderer);
  }
}
