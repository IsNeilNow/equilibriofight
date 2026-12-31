import * as THREE from 'three';
import { graphics } from '../../../shared/lib/equipo';
import { Caustics, CAUSTICS_GLSL } from '../causticas';
import { grainTexture } from '../luzCuerpo';
import { quad, Shaded } from '../sombreado';
import type { StageInfo } from '../stages';
import { SHEET } from './aire';
import type { Place } from './lugares';
import type { Depths, Zone } from './zonas';

/**
 * El cuarto oscuro: al llegar a un lugar, su pintura pasa una sola vez por la luz. Sale con el relieve de sus trazos, las rendijas más
 * hondas, el grano del pigmento, el resplandor que sueltan sus faroles y el reflejo de todo lo que hay detrás sobre el piso pulido o mojado.
 * Como queda pintado en la lámina, durante la pelea no cuesta nada: ni un cálculo más que antes.
 */
export interface Layer { readonly texture: THREE.Texture; /** Rectángulo que ocupa en la lámina. */ readonly box: readonly [number, number, number, number] }

/** Rejilla con que se pregunta a las zonas qué hay en cada parte. */
const CHART = { cols: 192, rows: 60 } as const;
/** Copia del lugar entero para los reflejos, y la de sus luces. */
const WHOLE = { width: 1024, height: 320 } as const;
const LAMPS = { width: 512, height: 160 } as const;
/** Franjas en que se parte el trabajo cuando hay una animación corriendo. */
const STRIPS = 10;

/** Altura donde el piso se encuentra con la pared, en cada columna. */
export function skirting(d: Depths, x: number): number {
  const away = Math.abs(x - SHEET.middle);
  const reach = SHEET.ground - d.horizon;
  const side = typeof d.side === 'function' ? d.side(away) : d.side ? away / (d.side * SHEET.scale) : 0;
  return d.horizon + reach * Math.max(0, (d.wall - d.horizon) / reach, side);
}
/** Agua, cáusticas, luces y pie de la pared en cada punto de la lámina. */
export function chart({ depths, base = [], props = [], far = [], pieces = {} }: Place): THREE.DataTexture {
  const { cols, rows } = CHART;
  const data = new Uint8Array(cols * rows * 4);
  const lit = [...base, ...props, ...far, ...Object.values(pieces).flatMap((piece) => (piece.hidden ? [] : piece.zones ?? []))].filter((zone) => zone.glow);
  const wet = base.filter((zone) => zone.water);
  const inside = ({ box: [x0, y0, x1, y1] }: Zone, x: number, y: number): boolean => x >= x0 && x <= x1 && y >= y0 && y <= y1;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = ((c + 0.5) / cols) * SHEET.width;
    const y = ((r + 0.5) / rows) * SHEET.height;
    let [water, caustic, glow] = [0, 0, 0];
    for (const zone of wet) if (inside(zone, x, y)) { const [w, k] = zone.water!(x, y); water = Math.max(water, w); caustic = Math.max(caustic, k); }
    for (const zone of lit) if (inside(zone, x, y)) glow = Math.max(glow, zone.glow!(x, y)[0]);
    data.set([water, caustic / 1.5, glow, Math.min(1, skirting(depths, x) / SHEET.height)].map((v) => Math.round(Math.min(1, v) * 255)), (r * cols + c) * 4);
  }
  const texture = new THREE.DataTexture(data, cols, rows, THREE.RGBAFormat);
  texture.magFilter = texture.minFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

/** Todo se pinta en las mismas coordenadas de la lámina: arriba es 0. */
const PASTE_VERTEX = /* glsl */ `
uniform vec4 uBox;
varying vec2 vUv, vAt;
void main(){ vUv = uv; vAt = mix(uBox.xy, uBox.zw, uv); gl_Position = vec4(vAt * 2. - 1., 0., 1.); }`;
const PASTE = /* glsl */ `
uniform sampler2D uMap;
varying vec2 vUv;
void main(){ gl_FragColor = texture2D(uMap, vUv); }`;
/** Lo que alumbra: la parte clara de lo que está marcado como luz. */
const PICK = /* glsl */ `
uniform sampler2D uMap, uChart;
varying vec2 vUv;
void main(){
  vec3 c = texture2D(uMap, vUv).rgb;
  float glow = texture2D(uChart, vUv).b, most = max(c.r, max(c.g, c.b)), least = min(c.r, min(c.g, c.b));
  // La nieve o la pared clara que rodean al farol no alumbran: lo encendido casi siempre tiene color.
  gl_FragColor = vec4(c * smoothstep(.45, .85, most) * mix(.30, 1., smoothstep(.12, .45, (most - least) / max(.01, most))) * min(1., glow * 1.6), 1.);
}`;
const DEVELOP = /* glsl */ `
uniform sampler2D uMap, uWhole, uLamps, uChart, uGrain;
/** Cuánto refleja el piso, qué tan áspero es, cuánto derraman las luces y si aquí se dejan pintadas las cáusticas. */
uniform vec4 uPolish;
/** Neblina que se deja pintada al pie de la pared: color y densidad. */
uniform vec4 uMist;
/** Hacia dónde está la luz, con y hacia abajo. */
uniform vec2 uFrom, uTexel;
varying vec2 vUv;
${CAUSTICS_GLSL}
const vec2 SIZE = vec2(${SHEET.width}., ${SHEET.height}.);
float lum(vec3 c){ return dot(c, vec3(.30, .59, .11)); }
float at(vec2 o, float lod){ return lum(textureLod(uMap, vUv + o, lod).rgb); }
/** Copia chica agrandada sin que se noten sus cuadros. */
vec3 spill(vec2 p, float lod){
  vec2 o = exp2(lod) * vec2(${(0.75 / LAMPS.width).toFixed(6)}, ${(0.75 / LAMPS.height).toFixed(6)});
  return (textureLod(uLamps, p + o, lod).rgb + textureLod(uLamps, p - o, lod).rgb + textureLod(uLamps, p + vec2(o.x, -o.y), lod).rgb + textureLod(uLamps, p + vec2(-o.x, o.y), lod).rgb) * .25;
}
void main(){
  vec4 art = texture2D(uMap, vUv);
  if (art.a < .004) { gl_FragColor = vec4(0.); return; }
  vec4 zone = texture2D(uChart, vUv);
  vec2 place = vUv * SIZE;
  vec4 fine = texture2D(uGrain, place / 256.), wide = texture2D(uGrain, place / 1130.);
  vec3 c = art.rgb;
  float own = at(vec2(0.), 1.), inked = smoothstep(.05, .24, own);
  // Mapa de normales sacado del propio trazo: lo claro sobresale y lo oscuro se hunde.
  vec2 slope = vec2(at(vec2(-uTexel.x, 0.) * 1.7, 1.) - at(vec2(uTexel.x, 0.) * 1.7, 1.), at(vec2(0., -uTexel.y) * 1.7, 1.) - at(vec2(0., uTexel.y) * 1.7, 1.));
  // La línea de tinta no es un escalón: solo cuenta la textura de la pincelada.
  c *= 1. + clamp(dot(slope, uFrom) * 1.1, -.08, .08) * inked * (1. - smoothstep(.06, .26, length(slope)));
  // Oclusión: rendijas, juntas y rincones.
  c *= 1. - clamp((at(vec2(0.), 4.) - own) * 1.4, 0., .5) * .26 * inked;
  float skirt = zone.a * SIZE.y, deep = place.y - skirt, wall = texture2D(uMap, vec2(vUv.x, (skirt - 26.) / SIZE.y)).a;
  c *= mix(vec3(1.), vec3(.56, .50, .62), wall * exp(-abs(deep) / (deep > 0. ? 34. : 52.)) * .62);
  // Grano del pigmento: de cerca la pintura no se ve plana.
  c *= 1. + ((fine.a - .5) * .055 + (fine.b - .5) * .05 + (wide.r - .5) * .09) * inked;
  if (uPolish.w > 0. && zone.g > .01) {
    float near = 1. / max(.08, (place.y - skirt + 120.) / 300.);
    vec2 q = deep > 0. ? vec2((place.x - ${SHEET.middle}.) / 150. * near * .30, near * 1.7) : place / 150. * vec2(.30, .42);
    c *= 1. + caustic(q) * zone.g * 1.05 * uPolish.w;
  }
  // El piso refleja lo que tiene detrás: casi un espejo a lo lejos, apenas un velo a los pies.
  if (deep > 0.) {
    float rough = clamp(mix(uPolish.y, .16, zone.r) + (wide.b - .5) * .30, .05, 1.), gloss = max(uPolish.x * (.62 + .76 * wide.r), zone.r * .58);
    vec2 waver = vec2((wide.r - .5) * (5. + deep * .10) + (fine.r - .5) * rough * 9., 0.) + zone.r * vec2(sin(place.y * .42 + wide.g * 11.) * 3.2, 0.);
    vec2 seen = vec2(place.x, skirt - deep * 1.03) + waver;
    float lod = rough * (1.3 + deep * .016), drag = (4. + deep * .16) * rough;
    vec3 back = vec3(0.);
    for (int i = -2; i <= 2; i++) back += textureLod(uWhole, (seen + vec2(0., float(i) * drag)) / SIZE, lod).rgb * (i == 0 ? .28 : abs(i) == 1 ? .22 : .14);
    vec3 lamp = (spill(seen / SIZE, 1.5) + spill((seen + vec2(0., drag * 3.)) / SIZE, 2.4)) * .5;
    float away = 1. - clamp(deep / max(60., SIZE.y - skirt), 0., 1.), k = gloss * (.26 + .74 * away * away) * step(0., seen.y) * inked;
    c = c * (1. - k * .46) + (back * .92 + lamp * 1.1) * k;
  }
  // Resplandor: cada farol, tubo o ventana encendida tiñe lo que tiene alrededor.
  vec3 halo = spill(vUv, 2.2) * .42 + spill(vUv, 3.4) * .62 + spill(vUv, 4.6) * .74;
  c += halo * (.24 + .90 * c) * uPolish.z * (.35 + .65 * inked) * (1. - min(1., own) * .82);
  if (uMist.a > 0.) {
    float bank = smoothstep(.34, .84, texture2D(uGrain, place * vec2(.00052, .0011)).r * .68 + texture2D(uGrain, place * vec2(.0014, .0030)).r * .42);
    c = mix(c, uMist.rgb, bank * uMist.a * exp(-abs(deep + 12.) / (deep > 0. ? 120. : 150.)));
  }
  gl_FragColor = vec4(c, art.a);
}`;

type Pass = THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
const pass = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>, blending: THREE.Blending = THREE.NoBlending): Pass => {
  const mesh = new THREE.Mesh(quad(), new Shaded({ vertexShader: PASTE_VERTEX, fragmentShader, uniforms: { uBox: { value: new THREE.Vector4(0, 0, 1, 1) }, ...uniforms }, transparent: blending !== THREE.NoBlending, blending, depthTest: false, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
  mesh.frustumCulled = false;
  return mesh;
};
/** Una muestra de cada paso, para traducirlos antes de empezar. */
export const everyStep = (): THREE.Object3D[] => [pass(PASTE, {}), pass(PASTE, {}, THREE.NormalBlending), pass(PICK, {}), pass(DEVELOP, {})];
const eye = new THREE.OrthographicCamera();
const sketch = ({ width, height }: { readonly width: number; readonly height: number }): THREE.WebGLRenderTarget => new THREE.WebGLRenderTarget(width, height, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });

/** Una lámina en proceso. `step` adelanta un tramo y dice si ya quedó. */
export class Development {
  private readonly out: THREE.WebGLRenderTarget;
  private readonly whole = sketch(WHOLE);
  private readonly lamps = sketch(LAMPS);
  private readonly zones: THREE.DataTexture;
  private readonly print: Pass;
  private caustics: Caustics | null = null;
  private turn = 0;

  /** `layers` = lo que hay en el lugar, de atrás hacia delante, para el reflejo; `plate` = la lámina que se revela. */
  constructor(private readonly renderer: THREE.WebGLRenderer, private readonly layers: readonly Layer[], private readonly plate: THREE.Texture, stage: StageInfo, place: Place) {
    const { lite } = graphics();
    const { width, height } = plate.image as { width: number; height: number };
    this.out = new THREE.WebGLRenderTarget(width, height, { depthBuffer: false, generateMipmaps: false, minFilter: plate.minFilter as THREE.MinificationTextureFilter, magFilter: THREE.LinearFilter });
    this.zones = chart(place);
    // Sin tarjeta gráfica las cáusticas se quedan pintadas en el piso; con ella se mueven de verdad.
    const wet = lite && (place.base ?? []).some((zone) => zone.water);
    if (wet) this.caustics = new Caustics(renderer);
    const { sun, haze, floor = { gloss: 0, rough: 1 } } = stage;
    const mist = new THREE.Color(haze?.color ?? '#ffffff').convertLinearToSRGB();
    this.print = pass(DEVELOP, {
      uMap: { value: plate }, uWhole: { value: this.whole.texture }, uLamps: { value: this.lamps.texture }, uChart: { value: this.zones }, uGrain: { value: grainTexture() }, uCaustic: { value: this.caustics?.uniform.value ?? null },
      uPolish: { value: new THREE.Vector4(floor.gloss, floor.rough, stage.night ? 1 : 0.6, wet ? 1 : 0) }, uMist: { value: new THREE.Vector4(mist.r, mist.g, mist.b, lite && haze ? haze.dense * 0.42 : 0) }, uFrom: { value: new THREE.Vector2(-sun.side * 1.4 || -0.45, -0.8) }, uTexel: { value: new THREE.Vector2(1 / width, 1 / height) },
    });
  }

  step(): boolean {
    const { renderer, turn } = this;
    const clearing = renderer.autoClear;
    renderer.autoClear = false;
    this.turn++;
    if (turn === 0) this.sketch();
    else {
      // De izquierda a derecha, una franja por vuelta.
      const { width, height } = this.out;
      const [from, to] = [turn - 1, turn].map((n) => Math.round((width * n) / STRIPS)) as [number, number];
      this.out.scissorTest = true;
      this.out.scissor.set(from, 0, to - from, height);
      // Las copias pequeñas se sacan al final, de una vez.
      this.out.texture.generateMipmaps = turn === STRIPS;
      renderer.setRenderTarget(this.out);
      renderer.render(this.print, eye);
    }
    renderer.setRenderTarget(null);
    renderer.autoClear = clearing;
    return this.turn > STRIPS;
  }
  /** El lugar entero en chico, y sus luces. */
  private sketch(): void {
    const { renderer } = this;
    const scene = new THREE.Scene();
    const sheets = this.layers.map(({ texture, box: [x0, y0, x1, y1] }, i) => {
      const mesh = pass(PASTE, { uMap: { value: texture } }, i === 0 ? THREE.NoBlending : THREE.NormalBlending);
      (mesh.material.uniforms.uBox!.value as THREE.Vector4).set(x0 / SHEET.width, y0 / SHEET.height, x1 / SHEET.width, y1 / SHEET.height);
      mesh.renderOrder = i;
      return mesh;
    });
    scene.add(...sheets);
    renderer.setRenderTarget(this.whole);
    renderer.clear();
    renderer.render(scene, eye);
    const pick = pass(PICK, { uMap: { value: this.whole.texture }, uChart: { value: this.zones } });
    renderer.setRenderTarget(this.lamps);
    renderer.render(pick, eye);
    this.caustics?.render(41);
    for (const { geometry, material } of [...sheets, pick]) { geometry.dispose(); material.dispose(); }
  }

  /** La lámina terminada; desde aquí, quien la pidió se encarga de soltarla. */
  finish(): THREE.Texture {
    const { out } = this;
    const { texture } = out;
    Object.assign(texture.userData, this.plate.userData, { developed: true, onUpdate: null });
    texture.addEventListener('dispose', () => { out.dispose(); });
    this.clean();
    return texture;
  }
  /** Se fueron antes de terminar. */
  abandon(): void { this.clean(); this.out.dispose(); }
  private clean(): void {
    this.whole.dispose();
    this.lamps.dispose();
    this.zones.dispose();
    this.caustics?.dispose();
    this.print.geometry.dispose();
    this.print.material.dispose();
  }
}
