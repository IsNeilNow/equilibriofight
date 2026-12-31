import * as THREE from 'three';
import { quad, Shaded } from './sombreado';

/**
 * Acabado de cámara. La escena se pinta primero en un lienzo con más rango que la pantalla; lo que brilla de más
 * derrama su color alrededor, y una curva de tono lo trae de vuelta sin quemarlo en blanco.
 * El dibujo nunca pasa de 1, así que llega a la pantalla igual que siempre: solo cambian las luces.
 */
const LEVELS = 4;
/** Luz (lineal) a partir de la cual la curva empieza a doblarse. */
const KNEE = 0.86;
/** Cuánto resplandor se suma. */
const GLOW = 0.5;

const SCREEN = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;

/** Baja a la mitad promediando; la primera vez se queda solo con lo que pasa de blanco. */
const DOWN = /* glsl */ `
uniform sampler2D uMap;
uniform vec2 uTexel;
uniform float uCut;
varying vec2 vUv;
vec3 pick(vec2 o){
  vec3 c = texture2D(uMap, vUv + o * uTexel).rgb;
  float m = max(c.r, max(c.g, c.b));
  return min(uCut > 0. ? c * max(0., m - uCut) / max(m, .001) : c, vec3(6.));
}
void main(){ gl_FragColor = vec4((pick(vec2(-1., -1.)) + pick(vec2(1., -1.)) + pick(vec2(-1., 1.)) + pick(vec2(1., 1.))) * .25, 1.); }`;

const UP = /* glsl */ `
uniform sampler2D uMap;
uniform vec2 uTexel;
varying vec2 vUv;
vec3 at(float x, float y){ return texture2D(uMap, vUv + vec2(x, y) * uTexel).rgb; }
void main(){
  vec3 c = at(0., 0.) * 4. + (at(-1., 0.) + at(1., 0.) + at(0., -1.) + at(0., 1.)) * 2. + at(-1., -1.) + at(1., -1.) + at(-1., 1.) + at(1., 1.);
  gl_FragColor = vec4(c / 16., 1.);
}`;

/** Curva de tono «neutra»: idéntica hasta la rodilla; después comprime conservando el matiz, y solo lo muy intenso se va al blanco. */
export const TONE_GLSL = /* glsl */ `
vec3 tone(vec3 c){
  float peak = max(c.r, max(c.g, c.b));
  if (peak <= ${KNEE.toFixed(3)}) return c;
  float soft = ${(1 - KNEE).toFixed(3)};
  float t = ${KNEE.toFixed(3)} + soft * (1. - exp(-(peak - ${KNEE.toFixed(3)}) / soft));
  c *= t / peak;
  return mix(c, vec3(t), 1. - 1. / (.16 * (peak - t) + 1.));
}`;
const LAST = /* glsl */ `
uniform sampler2D uMap, uGlow;
uniform float uAmount;
varying vec2 vUv;
${TONE_GLSL}
float grain(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main(){
  vec3 c = max(texture2D(uMap, vUv).rgb + texture2D(uGlow, vUv).rgb * uAmount, 0.);
  c = pow(tone(pow(c, vec3(2.2))), vec3(1. / 2.2));
  // Medio escalón de ruido: los cielos no se parten en franjas.
  gl_FragColor = vec4(c + (grain(gl_FragCoord.xy) - .5) / 255., 1.);
}`;

/** La misma curva, para comprobarla fuera de la tarjeta gráfica. Trabaja en luz lineal. */
export function toneCurve(rgb: readonly [number, number, number]): [number, number, number] {
  const peak = Math.max(...rgb);
  if (peak <= KNEE) return [...rgb];
  const t = KNEE + (1 - KNEE) * (1 - Math.exp(-(peak - KNEE) / (1 - KNEE)));
  const white = 1 - 1 / (0.16 * (peak - t) + 1);
  return rgb.map((v) => { const c = (v * t) / peak; return c + (t - c) * white; }) as [number, number, number];
}

type Pass = THREE.ShaderMaterial;
const pass = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>, blending: THREE.Blending = THREE.NoBlending): Pass =>
  new Shaded({ vertexShader: SCREEN, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false, blending });

export class Finish {
  private readonly canvas: THREE.WebGLRenderTarget;
  private readonly levels: readonly THREE.WebGLRenderTarget[];
  private readonly quad = new THREE.Mesh(quad(2, 2));
  private readonly eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly down = pass(DOWN, { uMap: { value: null }, uTexel: { value: new THREE.Vector2() }, uCut: { value: 0 } });
  private readonly up = pass(UP, { uMap: { value: null }, uTexel: { value: new THREE.Vector2() } }, THREE.AdditiveBlending);
  private readonly last = pass(LAST, { uMap: { value: null }, uGlow: { value: null }, uAmount: { value: GLOW } });
  private readonly size = new THREE.Vector2();

  /** Hace falta poder pintar en lienzos de media precisión; si no se puede, el juego se ve como siempre. */
  static supported(renderer: THREE.WebGLRenderer): boolean {
    return renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float');
  }

  constructor(private readonly renderer: THREE.WebGLRenderer) {
    const target = (): THREE.WebGLRenderTarget => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, generateMipmaps: false });
    this.canvas = target();
    // Aquí adentro los colores se guardan como en la pantalla: así cada dibujo se mezcla exactamente igual que antes.
    this.canvas.texture.colorSpace = THREE.SRGBColorSpace;
    (this.canvas as THREE.WebGLRenderTarget & { isXRRenderTarget?: boolean }).isXRRenderTarget = true;
    this.levels = Array.from({ length: LEVELS }, target);
    this.quad.frustumCulled = false;
  }

  /** Ajusta los lienzos al tamaño real de la pantalla. */
  fit(): void {
    this.renderer.getDrawingBufferSize(this.size);
    const { x: w, y: h } = this.size;
    if (this.canvas.width === w && this.canvas.height === h) return;
    this.canvas.setSize(w, h);
    this.levels.forEach((level, i) => level.setSize(Math.max(2, Math.round(w / 2 ** (i + 2))), Math.max(2, Math.round(h / 2 ** (i + 2)))));
  }

  begin(): void {
    this.fit();
    this.renderer.setRenderTarget(this.canvas);
  }

  end(): void {
    const { renderer, levels, down, up, last } = this;
    const clearing = renderer.autoClear;
    renderer.autoClear = false;
    let source: THREE.WebGLRenderTarget = this.canvas;
    levels.forEach((level, i) => {
      this.draw(down, source, level, i === 0 ? 1.02 : 0);
      source = level;
    });
    for (let i = levels.length - 1; i > 0; i--) this.draw(up, levels[i]!, levels[i - 1]!);
    last.uniforms.uMap!.value = this.canvas.texture;
    last.uniforms.uGlow!.value = levels[0]!.texture;
    this.run(last, null);
    renderer.autoClear = clearing;
  }

  private draw(material: Pass, from: THREE.WebGLRenderTarget, to: THREE.WebGLRenderTarget, cut?: number): void {
    const { uniforms: u } = material;
    u.uMap!.value = from.texture;
    (u.uTexel!.value as THREE.Vector2).set(1 / from.width, 1 / from.height);
    if (cut !== undefined) u.uCut!.value = cut;
    this.run(material, to);
  }
  private run(material: Pass, to: THREE.WebGLRenderTarget | null): void {
    this.quad.material = material;
    this.renderer.setRenderTarget(to);
    this.renderer.render(this.quad, this.eye);
  }

  dispose(): void {
    for (const target of [this.canvas, ...this.levels]) target.dispose();
    for (const material of [this.down, this.up, this.last]) material.dispose();
    this.quad.geometry.dispose();
  }
}
