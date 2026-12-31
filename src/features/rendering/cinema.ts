import * as THREE from 'three';
import { cineUrl, closeUpUrl } from '../../shared/lib/assets';
import { graphics } from '../../shared/lib/equipo';
import type { Tone } from '../characters/tintes';
import type { CharacterId, CinemaPanel, CinemaWorld } from '../characters/types';
import { crop, decal, fadeTo, mapOf, type Decal } from './calca';
import { dyedTexture } from './carrete';
import type { View } from './energia';
import { keepColor, NOIR_GLSL } from './noir';
import { Runs } from './sangre';
import { forget, picture, settled } from './textures';
import { dashes, dice, gray, Strokes, wedges, type Lane } from './trazos';
import { quad, Shaded } from './sombreado';
import type { Distance } from './telon';

/**
 * Lo que hace cine de un súper: el fondo de tinta que cambia con cada toma, los primeros planos a toda pantalla y la
 * mancha de sangre que se estampa detrás. Todo en blanco y negro, menos la sangre. Las líneas son trazos de verdad y lo
 * demás son dibujos ya hechos: nada se calcula punto por punto, así que sale nítido y no detiene la escena.
 */
const PLAIN = /* glsl */ `
varying vec2 vUv;
varying vec2 vAt;
void main(){ vUv = uv; vec4 at = modelMatrix * vec4(position, 1.); vAt = position.xy; gl_Position = projectionMatrix * viewMatrix * at; }`;
const FILM = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
/** Los pelajes oscuros se aclaran para que se lea la cara; los claros se quedan como están. */
const LIFT = /* glsl */ `
vec3 lift(vec3 c){ return mix(pow(c, vec3(.70)), c, smoothstep(.16, .46, dot(c, vec3(.38, .43, .19)))); }`;
/** Primer plano a tinta y trama. `uBand` = franja inclinada en la que cabe: centro, inclinación y media altura. */
const FACE = /* glsl */ `
uniform sampler2D uMap;
uniform vec3 uBand;
uniform vec4 uRect;
uniform float uPixel;
varying vec2 vUv;
varying vec2 vAt;
${NOIR_GLSL}
${LIFT}
void main(){
  vec4 c = texture2D(uMap, vUv);
  if (uBand.z > 0.) { vec2 p = uRect.xy + vAt * uRect.zw; c.a *= clamp((uBand.z - abs(p.y - p.x * uBand.y - uBand.x)) / uPixel + .5, 0., 1.); }
  if (c.a < .004) discard;
#ifdef CORTO
  // Ya viene revelada en tinta.
  gl_FragColor = c;
#else
  gl_FragColor = vec4(vec3(noirInk(lift(c.rgb), 1.).r), c.a);
#endif
}`;
/** Revela una cara en tinta y trama, de una vez, al tamaño con que se va a ver. */
const DEVELOP = /* glsl */ `
uniform sampler2D uMap;
varying vec2 vUv;
${NOIR_GLSL}
${LIFT}
void main(){ vec4 c = texture2D(uMap, vUv); gl_FragColor = vec4(vec3(noirInk(lift(c.rgb), 1.).r), c.a); }`;
const filmMaterial = (): THREE.ShaderMaterial => new Shaded({ vertexShader: FILM, fragmentShader: DEVELOP, uniforms: { uMap: { value: null } }, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending });
/** El revelado de las caras, para aprenderlo antes de jugar. */
export const everyFilm = (): THREE.Object3D[] => (graphics().lite ? [new THREE.Mesh(quad(2, 2), filmMaterial())] : []);
const square = quad();
const shaded = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>, order: number): THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> => {
  const mesh = new THREE.Mesh(square, keepColor(new Shaded({ vertexShader: PLAIN, fragmentShader, uniforms, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide })));
  mesh.renderOrder = order;
  mesh.visible = false;
  mesh.frustumCulled = false;
  return mesh;
};

const PANELS: readonly CinemaPanel[] = ['mirada', 'grito', 'dolor'];
/** Lo que sobra alrededor de la pantalla, para que una sacudida no enseñe la orilla. */
const SPARE = 1.1;
/** Hileras de nubes: cuánto mide cada dibujo, qué tan rápido pasa y desde dónde asoma sobre la de adelante. Medidas en medias pantallas. */
const CLOUDS = [{ wide: 3.80952, low: -1.04, tall: 1.18, speed: 0.004, from: -0.72 }, { wide: 4.57143, low: -1.31, tall: 1.18, speed: 0.009, from: -0.99 }, { wide: 5.71429, low: -1.12, tall: 0.72, speed: 0.014, from: -1.12 }] as const;
const STAINS = 3;
/** Hilos que bajan de cada una. */
const DRIPS = 9;
/** Espacio que ocupa la sangre de la boca, medido desde ella. */
const MOUTH = { left: -0.25, low: -1.15, wide: 2.2, tall: 2.1 } as const;
const smooth = (a: number, b: number, v: number): number => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

export class Cinema {
  readonly group = new THREE.Group();
  /** Se cumple cuando los dibujos están listos. */
  readonly ready: Promise<unknown>;
  /** Todo lo que va pegado a la pantalla: mide dos unidades de alto. */
  private readonly screen = new THREE.Group();
  /** Lo que tapa todo: el fondo de tinta de la toma, o el papel de un primer plano. */
  private readonly cloth = new THREE.Group();
  /** El mismo, para pintarlo por su cuenta cuando no hay tarjeta gráfica. */
  readonly distance: Distance | null;
  private readonly back = new Strokes(420, 3.2, true);
  private readonly backing = new Strokes(360, 3.2, true);
  private readonly veil = new Strokes(90, 3.3, true);
  private readonly moon = decal(picture(cineUrl('luna')), 3.21, true);
  private readonly clouds = CLOUDS.map((_, i) => decal(picture(cineUrl(`nube-${i + 1}`)), 3.22 + i * 0.01, true));
  private readonly ring = decal(picture(cineUrl('aro')), 3.22, true, ringGeometry());
  private readonly seal = decal(picture(cineUrl('sello')), 3.22, true);
  private readonly stains = Array.from({ length: STAINS }, (_, i) => decal(picture(cineUrl(`mancha-${i + 1}`)), 9.4, true));
  private readonly drips = new Runs(DRIPS, 9.39);
  /** El primer plano, con su propia sacudida. */
  private readonly shot = new THREE.Group();
  private readonly paper = new Strokes(360, 36, true);
  private readonly face = shaded(FACE, { uMap: { value: null }, uBand: { value: new THREE.Vector3() }, uRect: { value: new THREE.Vector4() }, uPixel: { value: 0.002 } }, 36.1);
  private readonly spit = decal(picture(cineUrl('boca')), 36.2, true);
  private readonly glint = new Strokes(12, 36.3, true);
  private readonly arts = new Map<string, THREE.Texture>();
  private readonly films: THREE.WebGLRenderTarget[] = [];
  private world: CinemaWorld = 'lugar';
  private dir: 1 | -1 = 1;
  private clock = 0;
  private worldAge = 0;
  private panelAge = 0;
  private panel: CinemaPanel | null = null;
  private shape = 1.15;
  private splashAge = 1e6;
  private stain = 0;
  private stained = 0;
  private fading = 1;
  private aspect = 16 / 9;
  private pixel = 0.002;

  constructor(players: readonly CharacterId[], private readonly blood: number, tones: readonly Tone[] = [0, 0]) {
    this.shot.add(this.paper.mesh, this.face, this.spit, this.glint.mesh);
    this.cloth.add(this.back.mesh, this.moon, ...this.clouds, this.ring, this.seal, this.backing.mesh);
    this.screen.add(this.veil.mesh, this.shot);
    this.distance = graphics().lite ? this.remote() : null;
    if (!this.distance) this.screen.add(this.cloth);
    this.group.add(this.screen, ...this.stains, this.drips.mesh);
    const faces = players.flatMap((id, i) => (players.indexOf(id) < i && tones[i] === tones[players.indexOf(id)] ? [] : PANELS.map((panel) => {
      const tone = tones[i] ?? 0;
      const key = `${id}/${panel}#${tone}`;
      if (tone === 0) { this.arts.set(key, picture(closeUpUrl(id, panel))); return settled(this.arts.get(key)!); }
      return new Promise<void>((resolve) => { this.arts.set(key, dyedTexture(`${id}/primeros/${panel}`, id, tone, resolve)); });
    })));
    const { clouds } = this;
    for (const cloud of clouds) { const map = mapOf(cloud)!; map.wrapS = THREE.RepeatWrapping; }
    this.ready = Promise.all([...faces, ...this.drawn.map((mesh) => settled(mapOf(mesh)!))]);
  }

  /** Láminas que usa cualquier pelea. */
  private get drawn(): readonly Decal[] { return [...this.stains, ...this.clouds, this.moon, this.ring, this.seal, this.spit]; }
  /** El fondo de tinta tapa el escenario. */
  get covering(): boolean { return this.world !== 'lugar'; }
  get paneling(): boolean { return this.panel !== null; }
  /** Un primer plano llena la pantalla: de lo demás no se ve nada. */
  get filling(): boolean { return this.panel === 'grito' || this.panel === 'dolor'; }

  private remote(): Distance {
    const cinema = this;
    return {
      group: this.cloth, height: 2, pinned: true,
      get visible() { return cinema.covering || cinema.filling; },
      get take() { return cinema.filling ? `${cinema.panel}${cinema.shot.scale.x}` : `${cinema.world}${cinema.dir}`; },
      clock: { get value() { return cinema.clock; }, set value(_) { cinema.weave(); } },
      center: () => ({ x: 0, y: 0, seconds: 0 }),
    };
  }
  /** Imágenes que conviene dejar subidas antes de empezar. */
  get textures(): readonly THREE.Texture[] { return [...this.arts.values(), ...this.drawn.map((mesh) => mapOf(mesh)!)]; }

  /** Sin tarjeta gráfica no da tiempo de entintar una cara en cada cuadro: se dejan reveladas todas antes de empezar. */
  develop(renderer: THREE.WebGLRenderer): void {
    if (!graphics().lite) return;
    const { width, height } = renderer.domElement;
    const plate = new THREE.Mesh(quad(2, 2), filmMaterial());
    plate.frustumCulled = false;
    const eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    for (const [key, map] of this.arts) {
      const image = map.image as { width: number; height: number } | undefined;
      if (!image || this.films.some((film) => film.texture === map)) continue;
      // La mirada abarca el ancho de la pantalla; las otras, un poco más que su alto.
      const scale = Math.min(1, key.includes('/mirada') ? (width * 1.03) / image.width : (height * 1.16) / image.height);
      const film = new THREE.WebGLRenderTarget(Math.round(image.width * scale), Math.round(image.height * scale), { depthBuffer: false, generateMipmaps: false });
      // Que use el mismo programa que ya se tradujo para la pantalla.
      film.texture.colorSpace = THREE.SRGBColorSpace;
      (film as THREE.WebGLRenderTarget & { isXRRenderTarget?: boolean }).isXRRenderTarget = true;
      plate.material.uniforms.uMap!.value = map;
      renderer.setRenderTarget(film);
      renderer.render(plate, eye);
      this.films.push(film);
      this.arts.set(key, film.texture);
      forget(map);
    }
    renderer.setRenderTarget(null);
    plate.geometry.dispose();
    plate.material.dispose();
  }

  go(world: CinemaWorld, dir: 1 | -1): void {
    if (world !== this.world) this.worldAge = 0;
    this.world = world;
    this.dir = dir;
  }
  /** `dir` = hacia dónde ataca quien hace el súper; `id`, de quién es la cara. */
  show(panel: CinemaPanel | null, id: CharacterId, dir: 1 | -1, tone: Tone = 0): void {
    this.panel = panel;
    if (!panel) return;
    this.panelAge = 0;
    const map = this.arts.get(`${id}/${panel}#${tone}`) ?? null;
    const image = map?.image as { width: number; height: number } | undefined;
    this.face.material.uniforms.uMap!.value = map;
    this.face.userData.ready = Boolean(image);
    this.shape = image ? image.width / image.height : 1;
    this.shot.scale.x = dir * (panel === 'dolor' ? -1 : 1);
  }
  /** Mancha roja detrás de los luchadores. */
  stamp(x: number, y: number, size: number): void {
    if (this.blood === 0) return;
    this.splashAge = 0;
    this.fading = 1;
    this.stain = size;
    this.stained = (this.stained + 1) % STAINS;
    this.stains.forEach((mesh) => mesh.position.set(x, y, 0));
  }
  clear(): void { this.world = 'lugar'; this.panel = null; this.splashAge = 1e6; this.screen.visible = false; this.stains.forEach((mesh) => { mesh.visible = false; }); this.drips.clear(); }

  update(delta: number, realDelta: number, view: View & { readonly roll: number }): void {
    this.clock += delta;
    this.worldAge += delta;
    this.panelAge += realDelta;
    this.splashAge += delta;
    const { screen } = this;
    screen.visible = this.covering || this.paneling;
    screen.position.set(view.x, view.y, 0);
    screen.rotation.z = view.roll;
    screen.scale.setScalar(view.height / 2);
    this.aspect = view.aspect;
    this.pixel = 2 / view.lines;
    this.paintVeil();
    if (!this.distance) this.weave();
    this.paintPanel();
    this.paintStain(realDelta);
  }

  /* ───────────── Fondos de tinta ───────────── */

  /** El fondo de esta toma. Detrás de un primer plano que lo tapa todo hay papel, y nada más. */
  private weave(): void {
    const { back, backing, clock: time, worldAge: age, dir, aspect, pixel, filling } = this;
    const world = filling ? 'lugar' : this.world;
    const [w, h] = [aspect * SPARE, SPARE];
    backing.begin(pixel);
    if (filling) this.outcry(aspect, time, this.panel === 'dolor');
    backing.end();
    back.begin(pixel);
    this.moon.visible = world === 'cielo';
    this.clouds.forEach((cloud) => { cloud.visible = world === 'cielo'; });
    this.ring.visible = world === 'negro';
    this.seal.visible = world === 'sello';
    switch (world) {
      case 'lado': this.rush(w, h, time); break;
      case 'subida': case 'caida': this.soar(w, h, time, world === 'subida' ? 1 : -1); break;
      case 'cielo': this.sky(w, h, time); break;
      case 'blanco':
        back.sheet(w, h, gray(0.97));
        wedges(back, time + 2, [-0.02, -0.02], 60, 1.15, Math.hypot(w, h), gray(0.55), 0.6, 40);
        wedges(back, time, [0, 0], 90, 0.95, Math.hypot(w, h), gray(0.02));
        break;
      case 'negro': this.dusk(w, h, age); break;
      case 'sello': this.emblem(w, h, time, age); break;
      default: break;
    }
    back.mesh.scale.x = dir;
    back.end();
  }
  /** Lo que va por delante del fondo y tiene que moverse suelto: el destello del corte y la ceniza que sube. */
  private paintVeil(): void {
    const { veil, clock: time, worldAge: age, aspect, dir } = this;
    const [w, h] = [aspect * SPARE, SPARE];
    veil.begin(this.pixel);
    if (this.covering && !this.filling) {
      if (this.world === 'negro') for (let i = 0; i < 46; i++) {
        const y = (((dice(i, 2) * 2.4 + time * (0.004 + 0.006 * dice(i, 4))) % 2.4) - 1.2);
        const x = (dice(i, 1) * 2 - 1) * w + Math.sin(time * 0.03 + i) * 0.03;
        const size = 0.003 + 0.008 * dice(i, 3) ** 2;
        veil.line(x - size * 0.7, y - size, x + size * 0.7, y + size, size, size * 0.4, gray(0.92));
      }
      if (age < 5) veil.sheet(w, h, gray(1), 1 - age / 5);
    }
    veil.mesh.scale.x = dir;
    veil.end();
  }

  /** Embestida: papel blanco y brochazos que pasan volando. */
  private rush(w: number, h: number, time: number): void {
    const { back } = this;
    const straight: Lane = (along, lane) => [along, lane];
    const area = { across: [-h, h], along: [-w, w] } as const;
    back.sheet(w, h, gray(0.95));
    dashes(back, time, { ...area, lanes: 9, speed: -0.03, fill: 0.8, seed: 10, ink: gray(0.86), width: () => 1 / 9 }, straight);
    dashes(back, time, { ...area, lanes: 17, speed: -0.05, fill: 0.55, seed: 20, ink: gray(0.58), width: () => 1 / 17, shade: (_, y) => smooth(0.05, 0.5, Math.abs(y)) }, straight);
    dashes(back, time, { ...area, lanes: 13, speed: -0.085, fill: 0.62, seed: 30, ink: gray(0.03), width: () => 1 / 13, shade: (_, y) => smooth(0.28, 0.62, Math.abs(y)) }, straight);
  }

  /** Subir o caer: las líneas huyen hacia un punto muy lejano. */
  private soar(w: number, h: number, time: number, way: 1 | -1): void {
    const { back } = this;
    const deep = 2.3;
    const spread = 1.9;
    const far = (stretch: number): Lane => (along, lane) => { const d = Math.exp(along / stretch / 2.4); const a = lane / spread; return [d * Math.sin(a), way * (deep - d * Math.cos(a))]; };
    const reach = Math.atan2(w, deep - h) * spread;
    const area = (stretch: number): { across: readonly [number, number]; along: readonly [number, number] } => ({ across: [-reach, reach], along: [Math.log(deep - h) * 2.4 * stretch, Math.log(Math.hypot(w, deep + h)) * 2.4 * stretch] });
    const wide = (lanes: number, stretch: number) => (along: number): number => Math.exp(along / stretch / 2.4) / (lanes * spread);
    back.sheet(w, h, gray(way === 1 ? 0.93 : 0.88));
    dashes(back, time, { ...area(1), lanes: 12, speed: way * 0.035, fill: 0.6, seed: 40, ink: gray(0.6), width: wide(12, 1) }, far(1));
    dashes(back, time, { ...area(1), lanes: 16, speed: way * 0.062, fill: 0.55, seed: 50, ink: gray(0.03), width: wide(16, 1), shade: (x) => smooth(0.25, 0.75, Math.abs(x)) }, far(1));
    // Astillas de tinta que pasan rozando la cámara.
    dashes(back, time, { ...area(0.8), lanes: 7, speed: way * 0.1, fill: 0.5, seed: 60, ink: gray(0.02), width: wide(7, 0.8), shade: (x) => smooth(0.85, 1.35, Math.abs(x)) }, far(0.8));
  }

  /** Cielo abierto: luna enorme, nubes de tinta y estrellas. */
  private sky(w: number, h: number, time: number): void {
    const { back } = this;
    back.sheet(w, h, gray(0.055));
    for (let i = 0; i < 70; i++) {
      const [x, y] = [(dice(i, 1) * 2 - 1) * w, (dice(i, 2) * 1.5 - 0.5) * h];
      const size = (0.004 + 0.009 * dice(i, 3) ** 3) * (0.75 + 0.25 * Math.sin(time * 0.08 + i * 2.4));
      back.line(x - size, y, x + size, y, size * 2, size * 2, gray(0.95));
    }
    this.moon.position.set(0.12, 0.06, 0);
    this.moon.scale.setScalar(2.12);
    this.clouds.forEach((cloud, i) => {
      const { wide, low, tall, speed, from } = CLOUDS[i]!;
      const seen = low + tall - from;
      crop(cloud, ((time * speed) / wide + i * 0.37) % 1, (from - low) / tall, (w * 2) / wide, seen / tall);
      cloud.scale.set(w * 2, seen, 1);
      cloud.position.set(0, from + seen / 2, 0);
    });
  }

  /** Tinieblas con un círculo de brocha encendido detrás. */
  private dusk(w: number, h: number, age: number): void {
    const { back, ring } = this;
    back.sheet(w, h, gray(0.03));
    back.glow(0, 0.02, 1.5, gray(0.16), 0.9, 40);
    back.glow(0, 0.02, 0.82, gray(0.62), 0.72, 40);
    ring.position.set(0, 0.02, 0);
    ring.scale.setScalar(RING_REACH);
    ring.geometry.setDrawRange(0, Math.floor(Math.min(1, age / 9) * RING_STEPS) * 6);
  }

  /** El emblema de la Fundación: yin y yang girando con sus astas. */
  private emblem(w: number, h: number, time: number, age: number): void {
    const { back, seal } = this;
    const RAYS = 14;
    const edge = Math.hypot(w, h);
    back.sheet(w, h, gray(0.06));
    for (let i = 0; i < RAYS; i++) {
      const a = ((i / RAYS) + time * 0.004 / RAYS) * Math.PI * 2;
      const [c, s, open] = [Math.cos(a), Math.sin(a), 2 * Math.tan(Math.PI / RAYS / 2)];
      back.line(c * 0.6, s * 0.6, c * 1.6, s * 1.6, 0.6 * open, 1.6 * open, gray(0.22), 0, 1, true);
      back.line(c * 1.6, s * 1.6, c * edge, s * edge, 1.6 * open, edge * open, gray(0.22), 1, 1, true);
    }
    const grow = 1 - (1 - Math.min(1, age / 16)) ** 3;
    const turn = -time * 0.035;
    // Estela de las astas: lo que dejan atrás al girar.
    for (let arm = 0; arm < 2; arm++) for (let k = 0; k < 16; k++) {
      const rim = (n: number, side: 0 | 1): readonly [number, number] => {
        const d = 0.93 + (n / 16) * 0.82;
        const a = arm * Math.PI - d * 2.6 + side * Math.PI * 0.3 * Math.max(0, 1.8 - d) + turn;
        return [Math.cos(a) * d * grow, Math.sin(a) * d * grow];
      };
      const seen = (n: number): number => 1 - smooth(0.95, 1.75, 0.93 + (n / 16) * 0.82);
      back.fill([rim(k, 0), rim(k, 1), rim(k + 1, 0), rim(k + 1, 1)], gray(0.62), [seen(k), seen(k), seen(k + 1), seen(k + 1)]);
    }
    seal.scale.setScalar(2.04 * grow + 0.002);
    seal.rotation.z = turn;
  }

  /* ───────────── Primeros planos ───────────── */

  private paintPanel(): void {
    const { paper, glint, face, spit, shot, panel, panelAge: age, clock: time, aspect, pixel } = this;
    shot.visible = panel !== null;
    if (!panel) return;
    const enter = 1 - (1 - Math.min(1, age / 7)) ** 3;
    paper.begin(pixel);
    glint.begin(pixel);
    spit.visible = false;
    face.visible = face.userData.ready === true;
    face.material.uniforms.uPixel!.value = pixel;
    if (panel === 'mirada') this.stare(aspect, enter, age, time); else this.scream(aspect, enter, age, time, panel === 'dolor');
    if (age < 3) glint.sheet(aspect * SPARE * 1.1, SPARE * 1.1, gray(1), 1 - age / 3);
    paper.end();
    glint.end();
  }

  private placeFace(x: number, y: number, tall: number): void {
    const wide = tall * this.shape;
    const center = [x + wide / 2, y + tall / 2] as const;
    this.face.position.set(center[0], center[1], 0);
    this.face.scale.set(wide, tall, 1);
    (this.face.material.uniforms.uRect!.value as THREE.Vector4).set(center[0], center[1], wide, tall);
  }

  /** Banda inclinada: entra cerrada como un párpado y se abre de golpe. */
  private stare(aspect: number, enter: number, age: number, time: number): void {
    const { paper, glint, shot, face } = this;
    const [tilt, middle] = [0.1, 0.06];
    const w = aspect * SPARE;
    const open = 0.6 * enter * (1 + 0.02 * Math.sin(time * 0.7));
    const at = (x: number, v: number): readonly [number, number] => [x, x * tilt + middle + v];
    shot.position.set(0, 0, 0);
    paper.fill([at(-w, -open), at(w, -open), at(-w, open), at(w, open)], gray(0.05));
    const area = { across: [-open + 0.06, open - 0.06], along: [-w, w] } as const;
    dashes(paper, time, { ...area, lanes: 19, speed: 0.14, fill: 0.4, seed: 70, ink: gray(0.45), width: () => 1 / 19 }, at);
    dashes(paper, time, { ...area, lanes: 11, speed: 0.1, fill: 0.55, seed: 80, ink: gray(0.97), width: () => 1 / 11 }, at);
    const tall = ((2 * aspect) / this.shape) * 1.03;
    this.placeFace(-aspect - (1 - enter) * 1.3 + age * 0.0035, -tall / 2 + 0.02, tall);
    (face.material.uniforms.uBand!.value as THREE.Vector3).set(middle, tilt, open);
    // Destello que recorre los ojos.
    if (age > 13) {
      const sweep = (age - 13) * 0.22 - aspect;
      const cross = (v: number, off: number): readonly [number, number] => at((sweep - (middle + v) * 0.5) / (1 + tilt * 0.5) + off, v);
      for (const side of [-0.26, 0.26]) glint.fill([cross(-open, 0), cross(-open, side), cross(open, 0), cross(open, side)], gray(1), [0.85, 0, 0.85, 0]);
    }
    for (const side of [-1, 1]) {
      const edge = (v: number, thick: number, tone: number): void => { const [a, b] = [at(-w, side * v), at(w, side * v)]; glint.line(a[0], a[1], b[0], b[1], thick, thick, gray(tone)); };
      edge(open + 0.012, 0.045, 0);
      edge(open - 0.011, 0.022, 1);
    }
  }

  /** Quien grita llena la pantalla; a quien le duele, además, se le escapa la sangre. */
  private scream(aspect: number, enter: number, age: number, time: number, hurt: boolean): void {
    const { shot, spit, face } = this;
    const beat = Math.floor(time / 2);
    const jolt = Math.max(0, 1 - age / 9) * (hurt ? 0.11 : 0.05);
    shot.position.set((dice(beat, 1) - 0.5) * jolt, (dice(beat, 2) - 0.5) * jolt, 0);
    const tall = 2.28 + age * 0.006 + (1 - enter) * 0.5;
    this.placeFace(-aspect * 1.04 - (1 - enter) * 0.5, -1.1 - age * 0.002, tall);
    (face.material.uniforms.uBand!.value as THREE.Vector3).set(0, 0, 0);
    if (!hurt || this.blood === 0) return;
    const fly = 1 - (1 - Math.min(1, age / 13)) ** 2.5;
    const mouth = [-aspect * 1.04 + tall * this.shape * 0.66, -1.1 + tall * 0.5] as const;
    spit.visible = fly > 0.02;
    spit.scale.set(MOUTH.wide * fly, MOUTH.tall * fly, 1);
    spit.position.set(mouth[0] + (MOUTH.left + MOUTH.wide / 2) * fly, mouth[1] + (MOUTH.low + MOUTH.tall / 2) * fly, 0);
  }

  /** El papel que hay detrás de quien grita, con sus líneas hacia la cara. */
  private outcry(aspect: number, time: number, hurt: boolean): void {
    const { backing, shot } = this;
    const [w, h] = [aspect * SPARE + 0.06, SPARE + 0.06];
    const focus = [-aspect * 0.22, 0.1] as const;
    backing.mesh.scale.x = shot.scale.x;
    backing.sheet(w, h, gray(hurt ? 0.03 : 0.98));
    wedges(backing, time, focus, hurt ? 70 : 96, hurt ? 0.52 : 0.62, Math.hypot(w + aspect * 0.22, h + 0.1), gray(hurt ? 0.97 : 0.02), 1, hurt ? 7 : 0);
    if (!hurt) return;
    const enter = 1 - (1 - Math.min(1, this.panelAge / 7)) ** 3;
    const star = Array.from({ length: 90 }, (_, i) => {
      const a = (i / 90) * Math.PI * 2;
      const r = (0.81 * enter) / (1 + 0.35 * Math.sin(a * 9 + 1) + 0.2 * Math.sin(a * 17));
      return [focus[0] + Math.cos(a) * r, focus[1] + Math.sin(a) * r] as const;
    });
    backing.fan(focus[0], focus[1], star, gray(1));
  }

  /* ───────────── Sangre estampada ───────────── */

  private paintStain(realDelta: number): void {
    const { stains, drips, splashAge: age } = this;
    // Al volver al lugar la mancha se va con la tinta.
    if (!this.covering) this.fading = Math.max(0, this.fading - realDelta * 0.035);
    const seen = age < 260 && this.fading > 0 && !this.filling;
    stains.forEach((mesh, i) => { mesh.visible = seen && i === this.stained; });
    if (!seen) { drips.clear(); return; }
    const mesh = stains[this.stained]!;
    const grow = 1 - (1 - Math.min(1, age / 6)) ** 3;
    const opacity = Math.min(1, this.fading, (260 - age) / 50);
    mesh.scale.setScalar(this.stain * 4.4 * grow);
    fadeTo(mesh, opacity);
    // Hilos que escurren con el tiempo, cada uno con su gota.
    drips.begin();
    const unit = (this.stain * 4.4) / 2.6;
    for (let i = 0; i < DRIPS; i++) {
      const lot = (k: number): number => dice(i, this.stained + k);
      // Arrancan de prisa y se van frenando; ninguno sale al mismo tiempo.
      const flow = 1 - Math.exp(-Math.max(0, age - 6 - lot(80) * 40) / 46);
      const long = (0.16 + 0.84 * lot(40)) * 0.66 * flow * unit;
      if (long < 0.02) continue;
      drips.run(mesh.position.x + ((i + lot(50)) / DRIPS - 0.5) * 0.62 * unit, mesh.position.y - (0.02 + 0.2 * lot(60)) * unit, long + 0.1 * unit, (0.028 + 0.022 * lot(70)) * unit, i);
    }
    drips.end(opacity);
  }

  dispose(): void {
    // Las caras pesan mucho en la tarjeta: se bajan. Lo que usa cualquier pelea se queda para la siguiente.
    this.arts.forEach(forget);
    this.films.forEach((film) => film.dispose());
    for (const mesh of [...this.drawn, this.face]) mesh.material.dispose();
    this.ring.geometry.dispose();
    for (const strokes of [this.back, this.backing, this.veil, this.paper, this.glint, this.drips]) strokes.dispose();
  }
}

const RING_STEPS = 72;
/** Lo que abarca el dibujo del aro, en medias pantallas. */
const RING_REACH = 1.05;
/** Anillo que se descubre dando la vuelta; el dibujo se toma de su sitio en la lámina cuadrada. */
function ringGeometry(): THREE.BufferGeometry {
  const place: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= RING_STEPS; i++) {
    const a = (i / RING_STEPS) * Math.PI * 2 - 1.9;
    for (const r of [0.52, 1]) { const [x, y] = [Math.cos(a) * r, Math.sin(a) * r]; place.push(x, y, 0); uv.push(x / 2 + 0.5, y / 2 + 0.5); }
    if (i < RING_STEPS) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(place, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  return geometry;
}
