import * as THREE from 'three';
import type { View } from '../../rendering/energia';
import { quad, Shaded } from '../../rendering/sombreado';

/** Fondos de ánimo: por un momento el lugar desaparece y queda lo que siente el personaje. */
export const FEELINGS = ['nada', 'rayos', 'flores', 'tormenta', 'brillos', 'sombra', 'hielo'] as const;
export type Feeling = (typeof FEELINGS)[number];

const SCREEN = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const PAINT = /* glsl */ `
uniform float uTime, uAspect, uFade;
uniform int uFeel;
uniform vec3 uColor;
varying vec2 vUv;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y); }
float dots(vec2 p, float size){ vec2 g = mat2(.7071, -.7071, .7071, .7071) * p * 26.; return step(length(fract(g) - .5), size); }
void main(){
  vec2 p = (vUv * 2. - 1.) * vec2(uAspect, 1.); float r = length(p), a = atan(p.y, p.x); vec3 c = vec3(1.);
  if (uFeel == 1) {
    // Rayos de cartel que giran, con la trama hacia las orillas.
    float beam = step(.5, fract(a * 11. / 6.2832 + uTime * .0016)); c = mix(uColor, mix(uColor, vec3(1.), .55), beam);
    c = mix(c, vec3(1.), (1. - smoothstep(.1, .8, r)) * .7); c *= 1. - .16 * dots(p, .42 * smoothstep(.5, 1.9, r));
  } else if (uFeel == 2) {
    // Rosas y burbujas de luz: el corazón se ablandó.
    c = mix(vec3(1., .80, .88), vec3(1., .94, .90), vUv.y + .1 * noise(p * 2.));
    for (int i = 0; i < 26; i++) { float k = float(i); vec2 at = vec2((hash(vec2(k, 1.)) * 2. - 1.) * uAspect, fract(hash(vec2(k, 2.)) + uTime * (.0004 + .0008 * hash(vec2(k, 3.)))) * 2.6 - 1.3);
      vec2 d = p - at; float size = .07 + .16 * hash(vec2(k, 4.)); float an = atan(d.y, d.x) + uTime * .006 + k, l = length(d);
      if (i < 12) { float bloom = size * (.74 + .26 * abs(sin(an * 2.5))); vec3 tone = mix(vec3(1., .36, .58), vec3(1., .62, .74), hash(vec2(k, 5.)));
        c = mix(c, vec3(.42, .06, .22), step(l, bloom + .010)); c = mix(c, tone, step(l, bloom)); c = mix(c, mix(tone, vec3(1.), .45), step(l, bloom * .62)); c = mix(c, vec3(1., .86, .36), step(l, size * .26)); }
      else c = mix(c, vec3(1.), .55 * smoothstep(size, size * .9, l)); }
  } else if (uFeel == 3) {
    // Tormenta: relámpagos detrás de quien acaba de oír algo terrible.
    c = mix(vec3(.05, .06, .20), vec3(.16, .10, .36), noise(p * 1.7 + uTime * .01)); float beat = floor(uTime / 9.);
    for (int i = 0; i < 4; i++) { float k = float(i); float x = (hash(vec2(k, beat)) * 2. - 1.) * uAspect, y = p.y * 7. + k * 3., f = floor(y); float zig = mix(hash(vec2(f, k + beat)), hash(vec2(f + 1., k + beat)), fract(y)) - .5;
      float d = abs(p.x - x - zig * .5); c += vec3(.35, .40, 1.) * exp(-d * 9.) * .5; c = mix(c, vec3(1., 1., .86), step(d, .016)); }
  } else if (uFeel == 4) {
    // Oro y destellos.
    c = mix(vec3(1., .74, .16), vec3(1., .93, .55), 1. - smoothstep(.0, 1.6, r)); c = mix(c, vec3(1., .97, .78), step(.5, fract(a * 9. / 6.2832 - uTime * .001)) * .35);
    for (int i = 0; i < 18; i++) { float k = float(i); vec2 d = p - vec2((hash(vec2(k, 1.)) * 2. - 1.) * uAspect, hash(vec2(k, 2.)) * 2. - 1.); float on = pow(max(0., sin(uTime * .05 + k * 1.7)), 2.) * (.10 + .18 * hash(vec2(k, 3.)));
      float s = pow(abs(d.x) + 1e-4, .5) + pow(abs(d.y) + 1e-4, .5); c = mix(c, vec3(1.), step(s, sqrt(on + 1e-4) * .8)); }
  } else if (uFeel == 5) {
    // Bajón: rayas que cuelgan y todo se apaga.
    c = mix(vec3(.22, .25, .42), vec3(.55, .58, .72), 1. - vUv.y); float lane = p.x * 16., id = floor(lane), len = .35 + .9 * hash(vec2(id, 2.));
    c = mix(c, vec3(.07, .08, .18), step(abs(fract(lane) - .5), .13 + .14 * hash(vec2(id, 5.))) * step(1. - len, vUv.y)); c *= 1. - .2 * dots(p, .3);
  } else if (uFeel == 6) {
    // Silencio incómodo: escarcha y viento.
    c = mix(vec3(.62, .84, .98), vec3(.93, .98, 1.), vUv.y); float crack = abs(noise(p * 3.4) - .5); c = mix(c, vec3(1.), 1. - smoothstep(.0, .02, crack));
    vec2 q = vec2(p.x * 1.2 - uTime * .03, p.y * 9.); c = mix(c, vec3(1.), step(.80, noise(q)) * .8);
  }
  gl_FragColor = vec4(c, uFade);
}`;

export class MoodPlate {
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private goal = 0;
  constructor() {
    const uniforms = { uTime: { value: 0 }, uAspect: { value: 1.78 }, uFade: { value: 0 }, uFeel: { value: 0 }, uColor: { value: new THREE.Color() } };
    this.mesh = new THREE.Mesh(quad(), new Shaded({ vertexShader: SCREEN, fragmentShader: PAINT, uniforms, transparent: true, depthTest: false, depthWrite: false }));
    this.mesh.renderOrder = 4.5;
    this.mesh.visible = false;
    this.mesh.frustumCulled = false;
  }
  show(feeling: Feeling, color: string): void {
    this.goal = feeling === 'nada' ? 0 : 1;
    if (feeling === 'nada') return;
    const { uniforms: u } = this.mesh.material;
    u.uFeel!.value = FEELINGS.indexOf(feeling);
    (u.uColor!.value as THREE.Color).set(color).convertLinearToSRGB();
  }
  get covering(): boolean { return this.goal > 0; }
  update(delta: number, view: View & { readonly roll: number }): void {
    const { uniforms: u } = this.mesh.material;
    const fade = u.uFade!.value as number;
    u.uFade!.value = fade + (this.goal - fade) * Math.min(1, 0.22 * delta);
    this.mesh.visible = fade > 0.01 || this.goal > 0;
    if (!this.mesh.visible) return;
    u.uTime!.value += delta;
    u.uAspect!.value = view.aspect;
    this.mesh.position.set(view.x, view.y, 0);
    this.mesh.rotation.z = view.roll;
    this.mesh.scale.set(view.height * view.aspect * 1.06, view.height * 1.06, 1);
  }
  dispose(): void { this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}
