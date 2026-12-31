import * as THREE from 'three';
import { keepColor, withNoir } from './noir';
import { quad, Shaded } from './sombreado';

const VERTEX = /* glsl */ `
uniform vec4 uPart;
varying vec2 vUv;
void main(){ vUv = uPart.xy + uv * uPart.zw; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
/** El dibujo va directo a la pantalla, sin pasar por luz lineal: es lo más barato que hay, y son láminas de pantalla completa. */
const FRAGMENT = withNoir(/* glsl */ `
uniform sampler2D uMap;
uniform float uOpacity;
varying vec2 vUv;
void main(){ vec4 c = texture2D(uMap, vUv); c.a *= uOpacity; if (c.a < .004) discard; gl_FragColor = c; }`);

export type Decal = THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
const square = quad();

/** Lámina pegada en la escena. `vivid` = conserva su color aunque el súper lo ponga todo en blanco y negro. */
export function decal(map: THREE.Texture | null, order: number, vivid = false, geometry: THREE.BufferGeometry = square): Decal {
  const uniforms = { uMap: { value: map }, uOpacity: { value: 1 }, uPart: { value: new THREE.Vector4(0, 0, 1, 1) } };
  const material = new Shaded({ vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geometry, vivid ? keepColor(material) : material);
  mesh.renderOrder = order;
  mesh.visible = false;
  mesh.frustumCulled = false;
  return mesh;
}
export const mapOf = ({ material }: Decal): THREE.Texture | null => material.uniforms.uMap!.value as THREE.Texture | null;
export const swapMap = ({ material }: Decal, map: THREE.Texture | null): void => { material.uniforms.uMap!.value = map; };
export const fadeTo = ({ material }: Decal, opacity: number): void => { material.uniforms.uOpacity!.value = opacity; };
/** Qué parte del dibujo se ve: esquina de abajo y tamaño, de 0 a 1; más de 1 lo repite. */
export const crop = ({ material }: Decal, x: number, y: number, w: number, h: number): void => { (material.uniforms.uPart!.value as THREE.Vector4).set(x, y, w, h); };
