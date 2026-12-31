import * as THREE from 'three';
import { ArtBook } from '../../shared/lib/arte';
import { graphics, type Graphics } from '../../shared/lib/equipo';
import { develop } from '../../shared/lib/revelador';
import { dyedCanvas } from '../../shared/lib/tinte';
import { gibUrl } from '../../shared/lib/assets';
import { boneFrames, clipIds, framesOf, hasDepth, pixelSize } from '../animation/dibujos';
import { gibsOf } from '../animation/piezas';
import { CUBE, matterOf } from '../characters/materia';
import type { Tone } from '../characters/tintes';
import type { CharacterId } from '../characters/types';
import type { SceneLight } from './luz';
import { picture } from './textures';

/** Un dibujo listo para pintar, con su mapa de piezas y, si alguien lo usa en otro color, los datos para repintarlo. */
export interface Strip { readonly map: THREE.Texture; readonly zones: THREE.Texture; /** Hacia dónde mira cada punto y cuánta luz ambiente le llega. */ readonly volume: THREE.Texture | null; /** Qué tan cerca está cada punto, si se sabe. */ readonly relief: THREE.Texture | null; readonly dye: Dye | null; used: number }
/** De qué color es cada punto, y la luz de lo oscuro (no todos los luchadores la necesitan). */
export interface Dye { readonly tones: THREE.Texture; readonly light: THREE.Texture | null }

/** Consultas que pasan antes de poder soltar un dibujo: lo que está en pantalla se consulta en cada cuadro. */
const RESTING = 30;
/** Uno ya reemplazado espera más: un par de segundos. */
const RETIRE_AFTER = 400;
/** Lo que está casi siempre a la vista se queda entero. */
const ALWAYS = ['idle', 'walk-f', 'walk-b'];
/** Lo que puede empezar en cualquier instante: basta con sus primeros dibujos, el resto llega mientras se ven. */
const SUDDEN = ['idle-b', 'idle-c', 'crouch', 'jump-n', 'jump-f', 'jump-b', 'land', 'land-b', 'run', 'dash-f', 'dash-b', 'block', 'block-low', 'hit-high', 'hit-mid', 'hit-low', 'hit-arm', 'hit-leg', 'r-arriba', 'r-abajo', 'r-lado', 'r-barrida', 'launched', 'down', 'getup'];
const HEAD_START = 3;
/** De cada golpe, los dos primeros: cubren lo que tardan en llegar los demás. */
const OPENING = 2;
const isBlow = (clip: string): boolean => /^([dfba]?[lh]?[pk]|throw-.|end\d|sp\d|super|ult|oculto|contra|charge|taunt)$/.test(clip);
/** Con qué prisa se pide un dibujo: ya, porque toca verlo; pronto, porque su animación empezó; o cuando se pueda. */
type Urgency = 0 | 1 | 2;
const CORES = navigator.hardwareConcurrency || 4;
/** Imágenes que se descodifican a la vez. En plena pelea, más solo hacen esperar a la que urge; en la carga, todas las que se pueda. */
const AT_ONCE = { fight: Math.max(2, Math.min(5, CORES - 1)), loading: Math.max(3, Math.min(12, CORES + 1)) } as const;

/** Descanso entre dibujo y dibujo de los que no urgen mientras se pelea, en milisegundos: con pocos procesadores, abrirlos seguidos le roba cuadros a la pelea. */
const REST = CORES <= 2 ? 80 : CORES <= 4 ? 30 : 0;

/** Cómo se guarda cada imagen en la tarjeta: a color, dos canales, cuatro canales sin mezclar, o uno solo. `scale` = cuánto se achica además de lo que pida la calidad; 0 = nunca. */
const LAYOUT = {
  color: { format: THREE.RGBAFormat, smooth: true, scale: 1 },
  /** El mapa de piezas solo usa dos canales, y sus orillas quedan bajo la línea de tinta: basta con menos puntos. */
  mapa: { format: THREE.RGFormat, smooth: false, scale: 0.7 },
  /** En otro color hace falta también el tercero: de qué color es lo que queda detrás. */
  'mapa-tinte': { format: THREE.RGBAFormat, smooth: false, scale: 0.7 },
  tonos: { format: THREE.RedFormat, smooth: false, scale: 1 },
  luz: { format: THREE.RedFormat, smooth: true, scale: 1 },
  volumen: { format: THREE.RGBAFormat, smooth: true, scale: 0 },
} as const;
/** Descodifica fuera del hilo principal, ya al tamaño que se va a usar: subir la imagen no frena el juego. */
async function decode(blob: Blob, layout: keyof typeof LAYOUT, [w, h]: readonly [number, number], look: Graphics): Promise<THREE.Texture> {
  const { smooth, scale } = LAYOUT[layout];
  const { art } = look;
  const size = scale > 0 && art * scale < 1 ? { resizeWidth: Math.max(1, Math.round(w * art * scale)), resizeHeight: Math.max(1, Math.round(h * art * scale)), resizeQuality: smooth ? 'medium' as const : 'pixelated' as const } : {};
  return textureOf(await createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none', ...size }), layout, look);
}
/** Solo la profundidad, en chico: donde no se guarda el mapa de volumen, con esto basta para que la cámara gire. */
const CARVED = { resizeWidth: 48, resizeHeight: 72, resizeQuality: 'medium' } as const;
async function decodeRelief(blob: Blob, look: Graphics): Promise<THREE.Texture> {
  const texture = textureOf(await createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none', ...CARVED }), 'volumen', look);
  texture.generateMipmaps = false;
  texture.minFilter = THREE.LinearFilter;
  return texture;
}
function textureOf(bitmap: ImageBitmap, layout: keyof typeof LAYOUT, { lite }: Graphics): THREE.Texture {
  const { format, smooth } = LAYOUT[layout];
  const texture = new THREE.Texture(bitmap as unknown as HTMLImageElement);
  // Las imágenes así descodificadas no se pueden voltear al subirlas: lo hace el shader.
  texture.flipY = false;
  texture.colorSpace = THREE.NoColorSpace;
  texture.format = format;
  texture.unpackAlignment = 1;
  texture.generateMipmaps = smooth;
  // El dibujo ya llega casi a su tamaño final: mezclar dos copias lo ablanda y cuesta más.
  texture.minFilter = !smooth ? THREE.NearestFilter : lite ? THREE.LinearMipmapNearestFilter : THREE.LinearMipmapLinearFilter;
  texture.magFilter = smooth ? THREE.LinearFilter : THREE.NearestFilter;
  texture.needsUpdate = true;
  texture.onUpdate = () => { bitmap.close(); texture.onUpdate = null; };
  return texture;
}

const parts = ({ map, zones, volume, relief, dye }: Strip): THREE.Texture[] => [map, zones, volume, relief === volume ? null : relief, dye?.tones ?? null, dye?.light ?? null].filter((texture) => texture !== null);
const drop = (strip: Strip): void => parts(strip).forEach((texture) => texture.dispose());

/** Qué imagen de un dibujo: él mismo, lo que tapan sus brazos y piernas, su esqueleto o su esqueleto roto. */
type Kind = 'dibujo' | 'bajo' | 'huesos' | 'rotos';
interface Request { readonly kind: Kind; readonly frame: number; done: Promise<void>; run: (go: boolean) => void; urgency: Urgency; running: boolean }
/** Lo que una escena completa va a enseñar de un luchador. */
export interface Part { readonly drawings: ReadonlySet<number>; readonly unders: ReadonlySet<number>; readonly bones: ReadonlySet<number> }

/** Lo que comparten los luchadores de una pantalla: cuánto falta por llegar y qué hay que subir a la tarjeta. */
export interface Dock {
  /** Pedidos y entregados desde que empezó la carga. */
  readonly tally: { asked: number; done: number };
  /** Pantalla de carga: se puede usar toda la computadora. */
  hurry: boolean;
  /** Se está peleando: lo que no urge se trae de uno en uno y con descansos. */
  fighting: boolean;
  /** Ensayando: lo que falte no se pide. */
  frozen: boolean;
  /** Recién llegadas, en espera de un hueco para subirse sin que se note. */
  readonly arrivals: THREE.Texture[];
}

/** Los dibujos de un luchador en la tarjeta: trae primero lo que urge y suelta lo que lleva más tiempo sin verse. */
export class Reel {
  private readonly book: ArtBook;
  private readonly strips = new Map<number, Strip>();
  private readonly extras: Readonly<Record<Exclude<Kind, 'dibujo'>, Map<number, THREE.Texture>>> = { bajo: new Map(), huesos: new Map(), rotos: new Map() };
  private readonly asked = new Map<string, Request>();
  private readonly lines: readonly [string[], string[], string[]] = [[], [], []];
  private pinned: ReadonlySet<number>;
  /** Las que no existen: no hay que volver a pedirlas. */
  private readonly absent = new Set<string>();
  /** Lugar del esqueleto de cada dibujo dentro del paquete. */
  private readonly boneIndex: ReadonlyMap<number, number>;
  private busy = 0;
  /** Cuándo se puede traer otro de los que no urgen. */
  private rested = 0;
  private napping = false;
  private closed = false;
  private clock = 0;
  private dyed = false;
  /** Dibujos que ya tienen reemplazo con datos de color, pero que alguien puede estar mostrando todavía. */
  private retired: Strip[] = [];
  private full: Promise<void> | null = null;
  private acting = false;
  /** Lo de debajo que hará falta en la siguiente pantalla. */
  private carried: ReadonlySet<number> = new Set();

  constructor(readonly id: CharacterId, private readonly look: Graphics, private readonly dock: Dock) {
    this.book = new ArtBook(id);
    this.boneIndex = new Map(boneFrames(id).map((frame, i) => [frame, i]));
    this.pinned = new Set(framesOf(id, 'idle'));
  }

  /** Basta con su guardia: vistas previas, menús. */
  greet(): Promise<void> { return this.bring(framesOf(this.id, 'idle').slice(0, 1), 0).then(() => { void this.bring(framesOf(this.id, 'idle'), 1); }); }
  /** Todo lo que puede hacer falta de golpe en una pelea. */
  settle(): Promise<void> {
    const blows = clipIds(this.id).filter(isBlow);
    this.pinned = new Set([...ALWAYS.flatMap((clip) => framesOf(this.id, clip)), ...SUDDEN.flatMap((clip) => framesOf(this.id, clip).slice(0, HEAD_START)), ...blows.flatMap((clip) => framesOf(this.id, clip).slice(0, OPENING))]);
    return (this.full ??= this.bring([...this.pinned], 1));
  }
  /** Va a pelear: lo que le espera contra este rival, los golpes con que cualquiera empieza y sus tres tomos. Nada de eso se hace esperar. */
  expect(clips: readonly string[], openers: readonly string[]): Promise<void> {
    const frames = clips.flatMap((clip) => framesOf(this.id, clip));
    this.pinned = new Set([...this.pinned, ...frames]);
    const spare = Math.max(0, this.look.keep - this.pinned.size);
    const first = [...new Set(openers.flatMap((clip) => framesOf(this.id, clip)))].filter((frame) => !this.pinned.has(frame)).slice(0, spare);
    return Promise.all([this.bring(frames, 1), this.bring(first, 1), this.book.study()]).then(() => undefined);
  }
  /** Una sola escena, siempre la misma: se trae entera y no se suelta, así puede repetirse sin volver a cargar nada. */
  perform({ drawings, unders, bones }: Part): Promise<void> {
    // Los dos lados pueden ser el mismo luchador.
    this.pinned = new Set([...(this.acting ? this.pinned : []), ...drawings]);
    this.acting = true;
    return Promise.all([this.bring([...drawings], 1), ...this.others(unders, bones, 1)]).then(() => undefined);
  }
  /** La escena que probablemente sigue: se va trayendo sin estorbar. */
  anticipate({ drawings, unders, bones }: Part, urgency: Urgency = 2): void {
    void this.bring([...drawings], urgency);
    this.others(unders, bones, urgency);
  }
  /** Lo que va a enseñar en la pantalla que sigue: se trae ya, y no se suelta al cerrar esta. */
  carry(clips: readonly string[], maimed: boolean): void {
    const drawings = new Set(clips.flatMap((clip) => framesOf(this.id, clip)));
    this.pinned = new Set([...this.pinned, ...drawings]);
    // En una pelea entre iguales, los dos lados comparten estos dibujos.
    if (maimed) this.carried = new Set([...this.carried, ...drawings]);
    this.anticipate({ drawings, unders: this.carried, bones: new Set() });
  }
  private others(unders: ReadonlySet<number>, bones: ReadonlySet<number>, urgency: Urgency): Promise<void>[] {
    return [...[...unders].map((frame) => this.ask('bajo', frame, urgency)), ...[...bones].filter((frame) => this.boneIndex.has(frame)).flatMap((frame) => [this.ask('huesos', frame, urgency), this.ask('rotos', frame, urgency)])];
  }
  /** Alguien lo usa en otro color: desde ahora cada dibujo trae también los datos para repintarlo. */
  dye(ready: Promise<void>): Promise<void> {
    this.dyed = true;
    return ready.then(() => this.bring([...this.pinned].filter((frame) => this.strips.has(frame)), 0));
  }
  private bring(frames: readonly number[], urgency: Urgency): Promise<void> { return Promise.all(frames.map((frame) => this.ask('dibujo', frame, urgency))).then(() => undefined); }

  /** El dibujo si ya está en memoria; si no, lo pide y devuelve null. Con `dyed` tiene que venir con sus datos de color. */
  get(frame: number, dyed = false): Strip | null {
    const strip = this.strips.get(frame);
    if (!strip || (dyed && !strip.dye)) {
      void this.ask('dibujo', frame, 0);
      return null;
    }
    strip.used = ++this.clock;
    return strip;
  }
  /** Lo que sigue a la vista no se puede soltar aunque ya no se pida. */
  hold(strip: Strip): void { strip.used = ++this.clock; }
  warm(clip: string): void { void this.bring(framesOf(this.id, clip), 1); }
  /** Va trayendo en segundo plano el resto de los golpes, sin estorbar. */
  stock(clips: readonly string[]): Promise<void> {
    const wanted = [...new Set(clips.flatMap((clip) => framesOf(this.id, clip)))].filter((frame) => !this.has('dibujo', frame));
    // Solo en el lugar que sobra: si no, desalojaría lo que se acaba de traer.
    return this.bring(wanted.slice(0, Math.max(0, this.look.keep - Math.max(this.pinned.size, this.strips.size))), 2);
  }
  private has(kind: Kind, frame: number): boolean {
    if (kind !== 'dibujo') return this.extras[kind].has(frame) || this.absent.has(`${kind}${frame}`);
    const strip = this.strips.get(frame);
    return strip !== undefined && (strip.dye !== null || !this.dyed);
  }

  private ask(kind: Kind, frame: number, urgency: Urgency): Promise<void> {
    if (this.closed || this.dock.frozen || this.has(kind, frame)) return Promise.resolve();
    const key = `${kind}${frame}`;
    const known = this.asked.get(key);
    if (known) {
      // Ahora urge más: pasa a la fila rápida (en la otra se ignora cuando le toque).
      if (urgency < known.urgency) { known.urgency = urgency; this.lines[urgency].push(key); }
      return known.done;
    }
    const { tally } = this.dock;
    tally.asked++;
    const request: Request = { kind, frame, done: Promise.resolve(), run: () => undefined, urgency, running: false };
    request.done = new Promise<boolean>((resolve) => { request.run = resolve; }).then((go) => (go ? this.load(kind, frame) : undefined)).catch(() => undefined).finally(() => {
      tally.done++;
      if (request.running) this.busy--;
      if (request.urgency === 2) this.rested = performance.now() + REST;
      if (this.asked.get(key) === request) this.asked.delete(key);
      this.pump();
    });
    this.asked.set(key, request);
    this.lines[urgency].push(key);
    this.pump();
    return request.done;
  }
  /** Olvida lo que todavía no empezaba a traer. */
  private cancel(): void {
    this.lines.forEach((line) => { line.length = 0; });
    // Se borra aquí mismo: si alguien lo vuelve a pedir enseguida, no debe quedarse esperando a uno que ya se canceló.
    for (const [key, request] of this.asked) if (!request.running) { this.asked.delete(key); request.run(false); }
  }
  private pump(): void {
    while (this.busy < (this.dock.hurry ? AT_ONCE.loading : AT_ONCE.fight)) {
      const line = this.lines.find((waiting) => waiting.length > 0);
      if (!line) return;
      if (REST > 0 && line === this.lines[2] && this.dock.fighting && !this.dock.hurry) {
        if (this.busy > 0) return;
        const wait = this.rested - performance.now();
        if (wait > 0) { this.nap(wait); return; }
      }
      const request = this.asked.get(line.shift()!);
      if (!request || request.running) continue;
      request.running = true;
      this.busy++;
      request.run(true);
    }
  }
  private nap(wait: number): void {
    if (this.napping) return;
    this.napping = true;
    window.setTimeout(() => { this.napping = false; if (!this.closed) this.pump(); }, wait);
  }
  private load(kind: Kind, frame: number): Promise<void> { return kind === 'dibujo' ? this.loadStrip(frame) : this.loadExtra(kind, frame); }
  private async loadStrip(frame: number): Promise<void> {
    const { dyed, book } = this;
    const { volume: shaped } = this.look;
    const size = pixelSize(this.id, frame);
    const picture = async (kind: Parameters<ArtBook['image']>[0], layout: keyof typeof LAYOUT): Promise<THREE.Texture | null> => {
      const blob = await book.image(kind, frame);
      return blob.size > 0 && !this.closed ? decode(blob, layout, size, this.look) : null;
    };
    const carved = hasDepth(this.id, frame);
    const [map, zones, volume, tiny, tones, light] = await Promise.all([
      this.look.lite ? this.develop(frame, size) : picture('cuadros', 'color'), picture('zonas', dyed ? 'mapa-tinte' : 'mapa'), shaped ? picture('volumen', 'volumen') : null,
      carved && !shaped ? book.image('volumen', frame).then((blob) => (blob.size > 0 && !this.closed ? decodeRelief(blob, this.look) : null)) : null,
      dyed ? picture('tonos', 'tonos') : null, dyed ? picture('luz', 'luz') : null,
    ]);
    if (!map || !zones) return;
    const strip: Strip = { map, zones, volume, relief: carved ? volume ?? tiny : null, dye: tones && { tones, light }, used: this.clock };
    if (this.closed) { drop(strip); return; }
    const old = this.strips.get(frame);
    if (old) this.retired.push(old);
    this.strips.set(frame, strip);
    this.dock.arrivals.push(...parts(strip));
    this.trim();
  }
  /** Sin tarjeta gráfica la luz se pone una sola vez, al abrir el dibujo: pintarlo en la pelea cuesta lo de siempre. */
  private async develop(frame: number, size: readonly [number, number]): Promise<THREE.Texture | null> {
    const { book, look, id } = this;
    const [art, volume] = await Promise.all([book.image('cuadros', frame), book.image('volumen', frame)]);
    if (art.size === 0 || this.closed) return null;
    const [width, height] = size.map((side) => Math.max(1, Math.round(side * look.art))) as [number, number];
    const bitmap = volume.size > 0 ? await develop(id, () => ({ side: CUBE, cube: matterOf(id) }), { art, volume, width, height }) : null;
    return bitmap ? textureOf(bitmap, 'color', look) : decode(art, 'color', size, look);
  }
  private async loadExtra(kind: Exclude<Kind, 'dibujo'>, frame: number): Promise<void> {
    const blob = await this.book.image(kind, kind === 'bajo' ? frame : this.boneIndex.get(frame)!);
    if (blob.size === 0) this.absent.add(`${kind}${frame}`);
    if (blob.size === 0 || this.closed) return;
    const texture = await decode(blob, 'color', pixelSize(this.id, frame), this.look);
    if (this.closed) { texture.dispose(); return; }
    this.extras[kind].set(frame, texture);
    this.dock.arrivals.push(texture);
  }

  dispose(): void {
    this.closed = true;
    this.cancel();
    for (const strip of [...this.strips.values(), ...this.retired]) drop(strip);
    this.retired = [];
    this.strips.clear();
    this.forgetExtras();
  }
  private forgetExtras(except: ReadonlySet<number> = new Set()): void {
    for (const [kind, shelf] of Object.entries(this.extras)) for (const [frame, texture] of shelf) {
      if (kind === 'bajo' && except.has(frame)) continue;
      texture.dispose();
      shelf.delete(frame);
    }
  }
  private trim(): void {
    this.retired = this.retired.filter((strip) => { if (this.clock - strip.used < RETIRE_AFTER) return true; drop(strip); return false; });
    const spare = this.strips.size - Math.max(this.look.keep, this.pinned.size);
    if (spare <= 0) return;
    const resting = [...this.strips].filter(([frame, strip]) => !this.pinned.has(frame) && this.clock - strip.used > RESTING);
    for (const [frame, strip] of resting.sort((a, b) => a[1].used - b[1].used).slice(0, spare)) { drop(strip); this.strips.delete(frame); }
  }
  /** Al dejar la pantalla: solo se conserva lo básico, por si vuelve a salir. */
  rest(): void {
    this.cancel();
    this.full = null;
    this.acting = false;
    for (const [frame, strip] of this.strips) if (!this.pinned.has(frame)) { drop(strip); this.strips.delete(frame); }
    this.forgetExtras(this.carried);
    this.carried = new Set();
  }

  private extra(kind: Exclude<Kind, 'dibujo'>, frame: number): THREE.Texture | null {
    const found = this.extras[kind].get(frame);
    if (!found) void this.ask(kind, frame, 0);
    return found ?? null;
  }
  /** Lo que hay detrás de brazos y piernas: solo hace falta cuando alguno falta. */
  under(frame: number): THREE.Texture | null { return this.extra('bajo', frame); }
  /** Los esqueletos de unos movimientos, para que la radiografía salga a tiempo. */
  warmBonesOf(clips: readonly string[]): void { this.others(new Set(), new Set(clips.flatMap((clip) => framesOf(this.id, clip))), 1); }
  /** Esqueleto entero de ese dibujo. */
  bone(frame: number): THREE.Texture | null { return this.boneIndex.has(frame) ? this.extra('huesos', frame) : null; }
  /** El mismo esqueleto con los huesos partidos y los órganos sangrando. */
  wreck(frame: number): THREE.Texture | null { return this.boneIndex.has(frame) ? this.extra('rotos', frame) : null; }
}

/** Luchadores que se quedan listos en un lienzo que nadie está usando. */
const RESTED = 2;
/** Los dibujos subidos a cada lienzo: sobreviven al cambio de pantalla, así la siguiente no los vuelve a traer. */
const libraries = new WeakMap<THREE.WebGLRenderer, { readonly reels: Map<string, Reel>; readonly dock: Dock }>();

/** Los dibujos que usa una pantalla. */
export class Shelf {
  private readonly library: Map<string, Reel>;
  readonly dock: Dock;
  /** Cuántos están usando cada uno en esta pantalla. */
  private readonly mine = new Map<Reel, number>();
  private readonly look: Graphics;
  readonly light: SceneLight | null;
  readonly shaped: boolean;
  /** Sombreado corto. */
  readonly lite: boolean;
  /** Solo se va a ver a alguien posando: no hace falta traer todos sus golpes. */
  readonly lean: boolean;

  /** `light` = la luz de la escena donde se van a ver. */
  constructor(private readonly renderer: THREE.WebGLRenderer, { light = null, lean = false }: { readonly light?: SceneLight | null; readonly lean?: boolean } = {}) {
    let shared = libraries.get(renderer);
    if (!shared) libraries.set(renderer, (shared = { reels: new Map(), dock: { tally: { asked: 0, done: 0 }, hurry: false, fighting: false, frozen: false, arrivals: [] } }));
    this.library = shared.reels;
    this.dock = shared.dock;
    Object.assign(this.dock.tally, { asked: 0, done: 0 });
    this.dock.hurry = this.dock.fighting = this.dock.frozen = false;
    this.light = light;
    this.lean = lean;
    this.look = sharpened(graphics());
    this.shaped = this.look.volume;
    this.lite = this.look.lite;
  }
  get(id: CharacterId): Reel {
    const key = `${id}/${this.look.tier}/${this.look.art}`;
    const reel = this.library.get(key) ?? new Reel(id, this.look, this.dock);
    // Al final de la fila: es de los últimos que se usaron.
    this.library.delete(key);
    this.library.set(key, reel);
    this.mine.set(reel, (this.mine.get(reel) ?? 0) + 1);
    return reel;
  }
  /** Sube a la tarjeta lo que acaba de llegar, sin pasarse del tiempo que se le da. Devuelve cuántas faltan. */
  unload(budget: number): number {
    const { arrivals } = this.dock;
    const start = performance.now();
    while (arrivals.length > 0 && performance.now() - start < budget) {
      const texture = arrivals.shift()!;
      // Pudo haberse soltado antes de subir.
      if ((texture.image as ImageBitmap | null)?.width) this.renderer.initTexture(texture);
    }
    return arrivals.length;
  }
  /** Quien lo pidió ya no sale en la pantalla. */
  release(reel: Reel): void {
    const left = (this.mine.get(reel) ?? 1) - 1;
    if (left > 0) { this.mine.set(reel, left); return; }
    this.mine.delete(reel);
    this.tidy();
  }
  private tidy(): void {
    const idle = [...this.library].filter(([, reel]) => !this.mine.has(reel));
    idle.forEach(([key, reel], i) => { if (i < idle.length - RESTED) { reel.dispose(); this.library.delete(key); } else reel.rest(); });
  }
  dispose(): void { this.mine.clear(); this.tidy(); }
}

/** En una pantalla chica no se ven todos los puntos del dibujo: se guardan solo los que caben, con algo de sobra para los acercamientos. */
function sharpened(look: Graphics): Graphics {
  const lines = Math.max(window.innerHeight, 480) * Math.min(2, window.devicePixelRatio);
  // De décimo en décimo: cambiar un poco la ventana no obliga a traerlos otra vez.
  const enough = Math.ceil((lines / 1080 + 0.08) * 10) / 10;
  return { ...look, art: Math.min(look.art, enough) };
}

/** Una imagen suelta del luchador en otro color, como textura: aparece en cuanto termina de repintarse. */
export function dyedTexture(key: string, id: CharacterId, tone: Tone, done?: () => void): THREE.Texture {
  const texture = new THREE.Texture();
  dyedCanvas(key, id, tone).then((canvas) => { texture.image = canvas; texture.needsUpdate = true; }).catch(() => undefined).finally(() => done?.());
  return texture;
}

const gibs = new Map<string, THREE.Texture>();
/** Pedazos sueltos de un luchador (o vísceras) como texturas. */
export function gibTextures(id: CharacterId | 'visceras', tone: Tone = 0): ReadonlyMap<string, THREE.Texture> {
  return new Map(Object.keys(gibsOf(id)).map((name) => {
    const key = `${id}/${name}#${tone}`;
    let texture = gibs.get(key);
    if (!texture) {
      texture = id === 'visceras' || tone === 0 ? picture(gibUrl(id, name)) : dyedTexture(`${id}/pedazos/${name}`, id, tone);
      gibs.set(key, texture);
    }
    return [name, texture];
  }));
}
