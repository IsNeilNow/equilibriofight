import * as THREE from 'three';
import { quad, Shaded } from './sombreado';

const SIZE = 256;
const GRID = 128;
/** Cada ola: cuántas veces cabe en el cuadro (x, y), altura y velocidad. Al ser enteros, el dibujo se repite sin costura. */
const WAVES: readonly (readonly [number, number, number, number])[] = [[2, 1, 1, 0.9], [-1, 3, 0.8, 1.15], [3, -2, 0.62, 1.4], [-4, -1, 0.42, 1.7], [1, -5, 0.32, 1.9], [5, 3, 0.24, 2.3], [-3, 5, 0.2, 2.5]];

/**
 * Cáusticas de verdad: una malla de rayos cae sobre un agua con olas, cada rayo se desvía según la pendiente
 * y llega al fondo en otro punto. Donde los rayos se juntan hay más luz: esas son las líneas brillantes.
 */
const VERTEX = /* glsl */ `
uniform float uTime;
varying vec2 vFrom;
vec2 lean(vec2 p, vec2 k, float a, float w, float seed){ return k * a * cos(dot(k, p) * 6.28318 + uTime * w + seed); }
void main(){
  vec2 p = uv * 1.5 - .25, s = vec2(0.);
  ${WAVES.map(([x, y, a, w], i) => `s += lean(p, vec2(${x}., ${y}.), ${a.toFixed(2)}, ${w.toFixed(2)}, ${(i * 1.7).toFixed(1)});`).join('\n  ')}
  vFrom = p;
  gl_Position = vec4((p + s * .0125) * 2. - 1., 0., 1.);
}`;
/** Luz = cuánta superficie del agua terminó en este punto del fondo. */
const FRAGMENT = /* glsl */ `
varying vec2 vFrom;
void main(){
  vec2 dx = dFdx(vFrom), dy = dFdy(vFrom);
  gl_FragColor = vec4(vec3(min(abs(dx.x * dy.y - dx.y * dy.x) * ${(SIZE * SIZE).toFixed(1)}, 8.)), 1.);
}`;

export class Caustics {
  private readonly target = new THREE.WebGLRenderTarget(SIZE, SIZE, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
  private readonly mesh = new THREE.Mesh(quad(1, 1, GRID, GRID), new Shaded({ vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms: { uTime: { value: 0 } }, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  private readonly eye = new THREE.OrthographicCamera();
  readonly uniform = { value: this.target.texture as THREE.Texture };

  constructor(private readonly renderer: THREE.WebGLRenderer) { this.mesh.frustumCulled = false; }

  render(seconds: number): void {
    this.mesh.material.uniforms.uTime!.value = seconds;
    this.renderer.setRenderTarget(this.target);
    this.renderer.render(this.mesh, this.eye);
    this.renderer.setRenderTarget(null);
  }

  dispose(): void {
    this.target.dispose();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

/** Consulta las cáusticas ya con un hilo de color en la orilla de cada línea, como las separa el agua. */
export const CAUSTICS_GLSL = /* glsl */ `
uniform sampler2D uCaustic;
vec3 caustic(vec2 p){
  vec3 c = vec3(texture2D(uCaustic, p + vec2(.006, .003)).r, texture2D(uCaustic, p).r, texture2D(uCaustic, p - vec2(.006, .003)).r);
  // Los cruces más brillantes se frenan: que la luz pinte líneas, no manchas.
  c = max((c - .92) * .85, -.30);
  return c / (1. + max(c, 0.) * .58);
}`;
