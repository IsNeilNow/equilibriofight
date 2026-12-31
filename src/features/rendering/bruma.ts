import * as THREE from 'three';
import type { View } from './campo';
import { uDeep } from './hondura';
import { grainTexture, keyOf } from './luzCuerpo';
import { quad, Shaded } from './sombreado';
import { CAST_GLSL, LAMPS, lampUniforms, setLamps, type Lamp, type Shade } from './sombras';
import type { StageInfo } from './stages';

/** Pasos que da la mirada desde los luchadores hasta el fondo. */
const STEPS = 8;
/** Puntos de ancho del lienzo donde se calcula: la niebla es suave, y así cuesta la vigésima parte. */
const WIDTH = 400;

/**
 * Niebla con volumen: la mirada avanza por el lugar y en cada paso junta cuánta bruma hay y cuánta luz le llega. Los haces se cuelan entre
 * los bancos, los cuerpos les cortan el paso y el fuego la enciende por dentro.
 */
const FRAGMENT = /* glsl */ `
${CAST_GLSL}
uniform sampler2D uGrain;
/** Centro y medio tamaño de lo que se ve. */
uniform vec4 uView;
/** Color y densidad; hora, viento y qué tan pegada al piso va. */
uniform vec4 uMist;
uniform vec3 uDrift;
/** De dónde viene la luz (x, y) y cuánto pesan sus haces. */
uniform vec3 uSunTo, uSunTint;
uniform vec4 uLamps[${LAMPS}];
uniform vec3 uLampTint[${LAMPS}];
varying vec2 vUv;
float bank(vec2 p, float z){
  vec2 q = p * vec2(.050, .105) + vec2(uDrift.x * uDrift.y * .010 + z * .37, z * .61);
  return smoothstep(.40, .90, texture2D(uGrain, q).r * .68 + texture2D(uGrain, q * 2.7 + vec2(uDrift.x * -.006, uDrift.x * .004)).r * .42);
}
void main(){
  vec2 at = uView.xy + (vUv * 2. - 1.) * uView.zw, across = vec2(uSunTo.y, -uSunTo.x);
  float left = 1., start = texture2D(uGrain, gl_FragCoord.xy / 256.).a;
  vec3 light = vec3(0.);
  for (int i = 0; i < ${STEPS}; i++) {
    // 0 junto a los luchadores, 1 en el fondo: lo lejano abarca más y su piso se ve más alto.
    float z = (float(i) + start) * ${(1 / STEPS).toFixed(4)};
    vec2 p = at + (at - uView.xy) * z * .8;
    float d = bank(p, z * 3.) * exp(-max(0., at.y - mix(-.45, .95, z)) * uDrift.z) * uMist.a;
    float ray = smoothstep(.40, .74, texture2D(uGrain, vec2(dot(p, across) * .065 + uDrift.x * .0014, z * .21)).r);
    if (z < .4) ray *= 1. - min(1., dot(covered(p + uSunTo.xy * .30, .15), vec3(.85)));
    vec3 lit = uMist.rgb * .62 + uSunTint * uSunTo.z * ray;
    for (int j = 0; j < ${LAMPS}; j++) {
      vec4 lamp = uLamps[j];
      if (lamp.w <= 0.) continue;
      float fall = max(0., 1. - length(vec3(lamp.xy - p, z * 1.5)) / (lamp.z * 1.6));
      lit += uLampTint[j] * lamp.w * fall * fall * 1.5;
    }
    float a = 1. - exp(-d * ${(3.2 / STEPS).toFixed(3)});
    light += left * a * lit;
    left *= 1. - a;
  }
  gl_FragColor = vec4(light, 1. - left);
}`;
const FLAT_VERTEX = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(uv * 2. - 1., 0., 1.); }`;
/** Se pega sobre la pantalla entera, también cuando la cámara gira; delante de los luchadores, otra vez, tenue y en espejo para que no se note que es la misma. */
const LAY_VERTEX = /* glsl */ `
uniform vec4 uPlace;
uniform vec3 uDeep;
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = uDeep.x > 0. ? vec4(uv * 2. - 1., 0., 1.) : projectionMatrix * viewMatrix * vec4(uPlace.xy + position.xy * uPlace.zw, 0., 1.); }`;
const LAY = /* glsl */ `
uniform sampler2D uMap;
uniform vec3 uTint;
uniform float uShare, uFront;
varying vec2 vUv;
void main(){
  vec4 c = texture2D(uMap, uFront > 0. ? vec2(1. - vUv.x, vUv.y * .8) : vUv) * uShare * (uFront > 0. ? 1. - smoothstep(.10, .55, vUv.y) : 1.);
  gl_FragColor = vec4(c.rgb * uTint, c.a);
}`;

type Pane = THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
type Uniforms = Record<string, THREE.IUniform>;
const pane = (material: THREE.ShaderMaterial): Pane => {
  const mesh = new THREE.Mesh(quad(), material);
  mesh.frustumCulled = false;
  return mesh;
};
const walk = (uniforms: Uniforms): Pane => pane(new Shaded({ vertexShader: FLAT_VERTEX, fragmentShader: FRAGMENT, uniforms, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending }));
const lay = (uniforms: Uniforms): Pane => pane(new Shaded({
  vertexShader: LAY_VERTEX, fragmentShader: LAY, uniforms, transparent: true, depthTest: false, depthWrite: false,
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
}));
/** Una muestra de cada sombreado de la niebla. */
export const everyMist = (): THREE.Object3D[] => [walk({}), lay({})];
/** Qué bruma tiene un lugar: color, densidad, qué tan pegada al piso y cuánto se marcan los haces de luz. */
export interface Haze { readonly color: string; readonly dense: number; readonly low: number; readonly rays: number }

export class Mist {
  readonly meshes: readonly Pane[];
  private readonly target: THREE.WebGLRenderTarget;
  private readonly pane: Pane;
  private readonly lamps = lampUniforms();
  private readonly eye = new THREE.OrthographicCamera();

  constructor(shade: Shade, stage: Pick<StageInfo, 'sun' | 'light' | 'night' | 'neon' | 'wind'>, { color, dense, low, rays }: Haze, tint: { value: THREE.Color }) {
    this.target = new THREE.WebGLRenderTarget(WIDTH, Math.round(WIDTH / 2), { depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter });
    const { from, tint: sun } = keyOf(stage);
    const paint = new THREE.Color(color).convertLinearToSRGB();
    const side = new THREE.Vector2(from.x, from.y).normalize();
    this.pane = walk({ ...shade.uniforms, ...this.lamps, uGrain: { value: grainTexture() }, uView: { value: new THREE.Vector4() }, uMist: { value: new THREE.Vector4(paint.r, paint.g, paint.b, dense) }, uDrift: { value: new THREE.Vector3(0, 1 + (stage.wind ?? 0) * 2.4, low) }, uSunTo: { value: new THREE.Vector3(side.x, side.y, rays) }, uSunTint: { value: sun } });
    this.meshes = [5.6, 17].map((order, front) => {
      const mesh = lay({ uMap: { value: this.target.texture }, uTint: tint, uPlace: { value: new THREE.Vector4() }, uDeep, uShare: { value: front ? 0.5 : 1 }, uFront: { value: front } });
      mesh.renderOrder = order;
      return mesh;
    });
  }

  update(seconds: number, { x, y, height, aspect }: View, lamps: readonly Lamp[]): void {
    const { uView, uDrift } = this.pane.material.uniforms;
    (uView!.value as THREE.Vector4).set(x, y, (height / 2) * aspect, height / 2);
    (uDrift!.value as THREE.Vector3).x = seconds;
    setLamps(this.lamps, lamps);
    // Algo más grande que la pantalla: si la cámara se inclina, no asoma la orilla.
    for (const { material } of this.meshes) (material.uniforms.uPlace!.value as THREE.Vector4).set(x, y, height * aspect * 1.04, height * 1.04);
  }
  show(visible: boolean): void { this.meshes.forEach((mesh) => { mesh.visible = visible; }); }
  /** Justo antes de pintar el cuadro, cuando las siluetas ya están al día. */
  paint(renderer: THREE.WebGLRenderer): void {
    if (!this.meshes[0]!.visible) return;
    renderer.setRenderTarget(this.target);
    renderer.render(this.pane, this.eye);
    renderer.setRenderTarget(null);
  }
  dispose(): void {
    this.target.dispose();
    for (const { geometry, material } of [this.pane, ...this.meshes]) { geometry.dispose(); material.dispose(); }
  }
}
