import * as THREE from 'three';
import { graphics } from '../../shared/lib/equipo';
import { Mold } from './molde';
import { withNoir } from './noir';
import { quad, Shaded } from './sombreado';

/**
 * Energía a pincel: fuego, cometas, rayos y tajos. Todos comparten la misma receta de portada:
 * orilla de tinta, color por dentro, núcleo blanco y cerdas que se sueltan en la cola.
 */
const VERTEX = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const SCREEN = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;

const COMMON = /* glsl */ `
uniform float uTime, uPower, uSeed;
uniform vec3 uColor, uDeep, uCore;
varying vec2 vUv;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ return noise(p) * .55 + noise(p * 2.1 + 5.) * .29 + noise(p * 4.7 + 9.) * .16; }
const vec3 INK = vec3(.03, .02, .06);
// Cerca de la orilla del plano todo se apaga: nunca se ve el corte.
float rim(float x, float y){ return min(min(vUv.x, 1. - vUv.x) * x, min(vUv.y, 1. - vUv.y) * y); }
#ifdef MOLDE
/** Solo el relieve y el pelo de la brocha; el color se pone al pegarlo. */
vec4 brush(float v, float hair){ return vec4(clamp(v * .5 + .25, 0., 1.), clamp(hair, 0., 1.), 0., 1.); }
#else
/** v < 0 fuera, 0..1 de la orilla al centro. */
vec4 brush(float v, float hair){
  float ink = smoothstep(0., .03, v), deep = smoothstep(.10, .14, v), paint = smoothstep(.26, .31, v + (hair - .5) * .16), core = smoothstep(.54, .62, v + (hair - .5) * .18);
  vec3 c = mix(INK, uDeep, deep); c = mix(c, uColor * (.82 + .36 * hair), paint); c = mix(c, uCore, core);
  return vec4(c, ink);
}
#endif`;

const FRAGMENTS = {
  /** Llamas que suben desde la base del plano. */
  fuego: /* glsl */ `
void main(){
  vec2 p = vec2(vUv.x * 2. - 1., vUv.y);
  float n = fbm(vec2(p.x * 3.4 + uSeed, p.y * 2.6 - uTime * .075)), m = noise(vec2(p.x * 9. - uSeed, p.y * 4. - uTime * .13));
  float tongue = .42 + .58 * noise(vec2(p.x * 3.2 + uSeed * 2., uTime * .03));
  float side = 1. - pow(abs(p.x), 3.2), top = tongue * uPower;
  float v = (1. - p.y / max(.001, top)) * side + (n - .5) * 1.15 + (m - .5) * .32;
  v = min(min(v, side * 1.6) * smoothstep(0., .05, uPower) * .72, min(min(vUv.x, 1. - vUv.x) * 5. - .16 + (m - .5) * .3, (1. - vUv.y) * 4.));
  // La base también se deshilacha: nunca queda una raya recta.
  v = min(v, vUv.y * 7. - .1 + (m - .5) * .5);
  gl_FragColor = brush(v, m);
  if (gl_FragColor.a < .02) discard;
}`,
  /** Bola con cola: la cabeza va hacia +x. */
  cometa: /* glsl */ `
void main(){
  vec2 p = vec2(vUv.x * 2. - 1., vUv.y * 2. - 1.);
  float tail = clamp((.48 - p.x) / 1.45, 0., 1.);
  float n = fbm(vec2(p.x * 2.3 + uTime * .11, p.y * 3.2 + uSeed)), m = noise(vec2(p.x * 3. + uTime * .16, p.y * 15. + uSeed));
  vec2 q = p - vec2(.42, 0.); float head = 1. - length(q * vec2(1., .86)) / .60;
  float body = 1. - abs(p.y + (n - .5) * .5 * tail) / (.84 - .22 * tail) - tail * .62 - max(0., p.x - .30) * 3.2;
  float v = max(head, body) + (n - .5) * (.30 + tail * .85) + (m - .5) * .34 * tail;
  gl_FragColor = brush(min(v * 1.05 * uPower, rim(9., 4.)), m);
  if (gl_FragColor.a < .02) discard;
}`,
  /** Rayo continuo hacia +x, con chispas que lo rodean. */
  rayo: /* glsl */ `
void main(){
  float x = vUv.x * 9., y = vUv.y * 2. - 1.;
  float open = mix(.20, 1., smoothstep(0., .10, vUv.x));
  float n = fbm(vec2(x * 1.4 - uTime * .30, y * 1.6 + uSeed)), m = noise(vec2(x * 2.2 - uTime * .55, y * 13. + uSeed));
  float edge = (fbm(vec2(x * 2.6 - uTime * .26, sign(y) * 3. + uSeed)) - .5) * .42;
  float v = min((open * .60 * uPower - abs(y) + edge * open) * 1.9 + (m - .5) * .22, rim(40., 3.));
#ifdef MOLDE
  v = mix(v, .44, smoothstep(.62, .80, m) * smoothstep(.5, .8, v) * .85);
#else
  vec4 c = brush(v, m);
  // Los hilos de luz corren por dentro.
  c.rgb = mix(c.rgb, uColor, smoothstep(.62, .80, m) * smoothstep(.5, .8, v) * .85);
#endif
  for (int i = 0; i < 2; i++) {
    float k = float(i), beat = floor(uTime * .3 + k * 2.3);
    float path = (noise(vec2(x * .8 + beat * 7., k * 5.)) - .5) * 1.25 + (noise(vec2(x * 3.4 + beat, k)) - .5) * .5;
    float d = abs(y - path * open);
#ifdef MOLDE
    v = max(v, (.070 - d) * 1.6 * uPower); if (d < .028 * uPower) v = 1.;
  }
  gl_FragColor = brush(v, m);
#else
    float edgeB = step(d, .060) * uPower, line = step(d, .028) * uPower;
    c.rgb = mix(c.rgb, INK, edgeB * (1. - c.a)); c.a = max(c.a, edgeB); c.rgb = mix(c.rgb, mix(uColor, vec3(1.), .7), line);
  }
  gl_FragColor = c;
  if (c.a < .02) discard;
#endif
}`,
  /** Tajo en media luna que avanza hacia +x. */
  tajo: /* glsl */ `
void main(){
  vec2 p = vec2(vUv.x * 2. - 1., vUv.y * 2. - 1.);
  float r = length(p - vec2(-.62, 0.)), a = atan(p.y, p.x + .62);
  float span = 1. - smoothstep(.55, 1.02, abs(a));
  float hair = noise(vec2(r * 26. + uSeed, a * 3. + uTime * .10)) * .6 + noise(vec2(r * 60., a * 7.)) * .4;
  float outer = 1.34 - r, inner = r - (1.34 - .62 * span * uPower);
  float v = min(outer * 3.4, inner * 1.7) - (1. - span) * .5 - hair * .34 * smoothstep(1.28, .85, r);
  gl_FragColor = brush(v * 1.5, hair);
  if (gl_FragColor.a < .02) discard;
}`,
  /** Ola que rompe hacia +x, con espuma en la cresta. */
  ola: /* glsl */ `
void main(){
  vec2 p = vec2(vUv.x * 2. - 1., vUv.y * 2. - 1.) * 1.14 + vec2(-.04, .02);
  // El cuerpo de la ola sube por la espalda y se enrosca adelante.
  vec2 c = vec2(.28, .02); vec2 q = p - c; float r = length(q), a = atan(q.y, q.x);
  float curl = smoothstep(.40, .46, r + (fbm(p * 4. + uTime * .06) - .5) * .10);
  float back = -.95 + .70 * (p.y + 1.) * .5 + .30 * pow(max(0., p.y + .2), 2.);
  float crest = .80 - .55 * pow(abs(p.x - .18), 1.8);
  float mass = min(min((p.x - back) * 1.6, (crest - p.y) * 2.2), (p.y + .93 + .045 * sin(p.x * 8. + uTime * .12)) * 2.4);
  float hollow = (r - .44) * 2.6;
  // Por delante la cresta se afila hasta la punta; por abajo el agua corre hacia adelante.
  float tip = min(hollow, (mix(.46, .86, smoothstep(-.25, 1.45, a)) - r) * 3.);
  float foot = min((.06 + .62 * pow(clamp((-.18 - p.y) / .8, 0., 1.), 1.4) - p.x) * 1.8, mass);
  float v = (q.x > 0. && p.y > c.y - .16 ? max(tip, min(foot, hollow)) : min(min(mass, hollow), max(foot, q.y > 0. ? 9. : -1.))) * uPower;
  // Agua que envuelve el rizo: gruesa en el lomo y delgada en la punta.
  float turn = a < -1.3 ? a + 6.283 : a, along = clamp((turn + .30) / 3.05, 0., 1.), wide = mix(.05, .19, along) * smoothstep(-.42, -.30, turn) * (1. - smoothstep(3.3, 4.3, turn));
  v = max(v, (wide - abs(r - .50 - wide * .35)) * 3.4 * step(.01, wide) * uPower);
  float lines = noise(vec2(r * 16. - uTime * .05, a * 1.6 + uSeed));
#ifndef MOLDE
  vec4 o = brush(v * .85, lines);
  o.rgb = mix(o.rgb, uDeep, smoothstep(.55, .75, lines) * .7 * o.a);
#endif
  // Espuma: bolas apretadas a lo largo de la cresta, con su tinta y su sombra, y gotas que saltan.
  float d = 9., shade = 0.;
  for (int i = 0; i < 13; i++) {
    float k = float(i), t = k / 12., g = hash(vec2(k, uSeed)), ang = mix(-.30, 2.75, t);
    vec2 at = c + vec2(cos(ang), sin(ang)) * (mix(.55, .74, t) + (g - .5) * .08);
    float size = (mix(.085, .15, sin(t * 3.14)) + g * .035 + .014 * sin(uTime * .22 + k * 2.1)) * uPower, e = length(p - at) - size;
    if (e < d) { d = e; shade = dot(p - at, vec2(.35, -.94)) / max(.001, size); }
  }
  for (int i = 0; i < 6; i++) {
    float k = float(i), g = hash(vec2(k, 7. + uSeed)), life = fract(uTime * .018 + g), ang = mix(.1, 2.6, hash(vec2(k, 3.)));
    vec2 at = c + vec2(cos(ang), sin(ang)) * (.74 + life * .30) - vec2(life * .10, life * life * .25); d = min(d, length(p - at) - .035 * (1. - life) * uPower);
  }
#ifdef MOLDE
  v = v * .85; if (v > .26) v = mix(v, .20, step(.62, lines) * .8);
  if (d < .04) v = d < 0. ? 1. : max(.075, min(v, .075));
  gl_FragColor = brush(min(v, rim(20., 20.)), lines);
#else
  float foam = smoothstep(.012, -.012, d - .030), white = smoothstep(.010, -.010, d);
  o.rgb = mix(o.rgb, INK, foam); o.rgb = mix(o.rgb, mix(vec3(1.), mix(uColor, vec3(1.), .45), step(.38, shade + (lines - .5) * .3)), white);
  o.a = max(o.a, foam) * smoothstep(0., .05, rim(1., 1.));
  gl_FragColor = o;
  if (o.a < .02) discard;
#endif
}`,
  /** Ondas de choque que salen en fila hacia +x. */
  onda: /* glsl */ `
void main(){
  vec2 p = vec2(vUv.x * 2. - 1., vUv.y * 2. - 1.);
  vec4 o = vec4(0.);
  vec2 last = vec2(-1., 0.);
  for (int i = 0; i < 4; i++) {
    float k = float(i) / 3.; vec2 q = (p - vec2(-.62 + k * 1.05, 0.)) / vec2(.16 + .10 * k, .34 + .52 * k);
    float a = atan(q.y, q.x), n = noise(vec2(cos(a) * 2.4 + uTime * .08 + k * 7., sin(a) * 2.4 + uSeed)), hair = noise(vec2(a * 9., length(q) * 14. + k * 3.));
    float v = (.30 - abs(length(q) - .82 - (n - .5) * .16)) * 2.2 * uPower - hair * .18 * (1. - k * .5);
#ifdef MOLDE
    if (v * 1.5 > max(.0, last.x - .5)) last = vec2(v * 1.5, hair); else last.x = max(last.x, v * 1.5);
  }
  gl_FragColor = brush(last.x, last.y);
#else
    vec4 c = brush(v * 1.5, hair); o.rgb = mix(o.rgb, c.rgb, c.a); o.a = max(o.a, c.a);
  }
  gl_FragColor = o;
  if (o.a < .02) discard;
#endif
}`,
} as const;
export type LiveInk = keyof typeof FRAGMENTS;
export type InkColors = readonly [color: string, deep: string, core: string];
export type InkMesh = THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;

/** Lo mismo ya calculado en chico: se recorta la orilla y se pone el color. */
const CAST = withNoir(/* glsl */ `
uniform sampler2D uField;
uniform vec3 uColor, uDeep, uCore;
varying vec2 vUv;
void main(){
  vec2 f = texture2D(uField, vUv).rg;
  float v = f.x * 2. - .5;
  // Venga de donde venga, la orilla mide un punto de la pantalla: agrandado no se ve borroso.
  float crisp = .75 / max(fwidth(v), .004);
  if (v < .004) discard;
  vec4 k = clamp((vec4(v) + vec4(0., 0., (f.y - .5) * vec2(.16, .18)) - vec4(0., .115, .275, .575)) * vec4(crisp, crisp, max(20., crisp * .5), 12.5) + vec4(0., .5, .5, .5), 0., 1.);
  vec3 c = mix(vec3(.03, .02, .06), uDeep, k.y); c = mix(c, uColor * (.82 + .36 * f.y), k.z);
  gl_FragColor = vec4(mix(c, uCore, k.w), k.x);
}`);
/** Puntos del molde y cada cuántos cuadros se vuelve a calcular. */
const MOLD: Readonly<Record<LiveInk, readonly [width: number, height: number, every: number]>> = { fuego: [168, 130, 5], cometa: [160, 96, 4], rayo: [320, 64, 3], tajo: [224, 224, 5], ola: [224, 192, 5], onda: [192, 160, 4] };

type Pair = readonly [ax: number, ay: number, bx: number, by: number];
const along = (steps: number, pair: (t: number) => Pair): readonly Pair[] => Array.from({ length: steps + 1 }, (_, i) => pair(i / steps));
/** Silueta de cada dibujo dentro de su cuadro, en tiras de dos puntos: lo de afuera siempre está vacío y no hay que pintarlo. */
const SHAPES: Partial<Readonly<Record<LiveInk, readonly Pair[]>>> = {
  tajo: along(14, (t) => { const a = (t * 2 - 1) * 1.1; const at = (r: number): readonly [number, number] => [(Math.min(1, r * Math.cos(a) - 0.62) + 1) / 2, (Math.max(-1, Math.min(1, r * Math.sin(a))) + 1) / 2]; return [...at(0.64), ...at(1.42)]; }),
  onda: along(5, (t) => { const half = Math.min(0.5, 0.22 + t * 0.3); return [t * 0.93, 0.5 - half, t * 0.93, 0.5 + half]; }),
  cometa: along(6, (t) => { const half = t < 0.55 ? 0.24 + t * 0.44 : t < 0.8 ? 0.5 : 0.5 - (t - 0.8) * 1.1; return [t, 0.5 - half, t, 0.5 + half]; }),
};
function cutout(kind: LiveInk, w: number, h: number): THREE.BufferGeometry {
  const strip = SHAPES[kind];
  if (!strip) return quad(w, h);
  const uv = strip.flatMap((pair) => pair);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(strip.flatMap(([ax, ay, bx, by]) => [(ax - 0.5) * w, (ay - 0.5) * h, 0, (bx - 0.5) * w, (by - 0.5) * h, 0]), 3));
  geometry.setIndex(Array.from({ length: strip.length - 1 }, (_, i) => [0, 1, 2, 2, 1, 3].map((v) => v + i * 2)).flat());
  return geometry;
}

const flat = (color: string): THREE.Color => new THREE.Color(color).convertLinearToSRGB();
export function liveInk(kind: LiveInk, w: number, h: number, [color, deep, core]: InkColors, order: number, seed = 0): InkMesh {
  const uniforms = { uTime: { value: 0 }, uPower: { value: 1 }, uSeed: { value: seed }, uColor: { value: flat(color) }, uDeep: { value: flat(deep) }, uCore: { value: flat(core) }, uField: { value: null as THREE.Texture | null } };
  const code = COMMON + FRAGMENTS[kind];
  const { lite } = graphics();
  const mesh: InkMesh = new THREE.Mesh(cutout(kind, w, h), new Shaded({ vertexShader: VERTEX, fragmentShader: lite ? CAST : withNoir(code), uniforms, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide }));
  if (lite) {
    const [width, height, every] = MOLD[kind];
    const mold = new Mold(moldOf(code, uniforms), width, height);
    uniforms.uField.value = mold.texture;
    // Cada uno se recalcula en un cuadro distinto: así no caen todos juntos.
    const turn = moldTurn++ % every;
    mesh.onBeforeRender = (renderer) => {
      const { uTime, uPower, uSeed } = uniforms;
      mold.pour(renderer, `${Math.floor((uTime.value + turn) / every)}/${Math.round(uPower.value * 14)}/${uSeed.value}`);
    };
    mesh.material.addEventListener('dispose', () => mold.dispose());
  }
  mesh.renderOrder = order;
  mesh.frustumCulled = false;
  return mesh;
}
let moldTurn = 0;
const moldOf = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>): THREE.ShaderMaterial => new Shaded({ vertexShader: SCREEN, fragmentShader, uniforms, defines: { MOLDE: '' }, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending });
/** Una muestra de cada energía, para aprenderlas antes de jugar. */
export const everyInk = (): THREE.Object3D[] => (Object.keys(FRAGMENTS) as LiveInk[]).flatMap((kind) => [liveInk(kind, 1, 1, ['#fff', '#fff', '#fff'], 0), ...(graphics().lite ? [new THREE.Mesh(quad(), moldOf(COMMON + FRAGMENTS[kind], {}))] : [])]);
export function stokeInk(mesh: InkMesh, time: number, power = 1): void {
  mesh.material.uniforms.uTime!.value = time;
  mesh.material.uniforms.uPower!.value = power;
}
