import * as THREE from 'three';

/**
 * Blanco y negro de los súper: tinta, papel y trama de puntos. Solo la sangre conserva el rojo.
 * Viaja en el «tone mapping» de three.js porque ya pasa por todos los materiales: basta con que los de sangre
 * digan `toneMapped: false`. La exposición es la cantidad de color que queda (1 = todo, 0 = nada).
 */
export const NOIR_GLSL = /* glsl */ `
vec3 noirInk(vec3 c, float amount){
  if (amount < .004) return c;
  float l = dot(c, vec3(.38, .43, .19));
  float k = smoothstep(.015, .74, l);
  // Trama de manga en los medios tonos: puntos que crecen con la sombra.
  vec2 g = mat2(.7071, -.7071, .7071, .7071) * gl_FragCoord.xy / 4.6;
  float dots = smoothstep(-.09, .09, length(fract(g) - .5) - .60 * (1. - k));
  float mid = smoothstep(.10, .24, k) * (1. - smoothstep(.62, .82, k));
  k = mix(k, mix(k * .62, min(1., k * 1.28 + .06), dots), mid * .75);
  return mix(c, vec3(k), amount);
}`;

const CUSTOM = 'vec3 CustomToneMapping( vec3 color ) { return color; }';
const chunk = THREE.ShaderChunk.tonemapping_pars_fragment;
if (!chunk.includes('noirInk')) {
  THREE.ShaderChunk.tonemapping_pars_fragment = chunk.replace(CUSTOM, `${NOIR_GLSL}
float noirAmount(){ return 1. - toneMappingExposure; }
/** Para los sombreados propios, que ya trabajan en color de pantalla. Con el sombreado corto no lleva trama: cada capa la pagaría entera. */
#ifdef CORTO
vec3 noir(vec3 c){ float k = clamp(dot(c, vec3(.524, .593, .262)) - .02, 0., 1.); return mix(c, vec3(k * k * (3. - 2. * k)), noirAmount()); }
#else
vec3 noir(vec3 c){ return noirInk(c, noirAmount()); }
#endif
vec3 CustomToneMapping(vec3 color){
  if (toneMappingExposure > .996) return color;
  return pow(noir(pow(max(color, 0.), vec3(1. / 2.2))), vec3(2.2));
}`);
}

/** Cierre de los sombreados propios que no son sangre. */
export const NOIR_END = /* glsl */ `
#ifdef TONE_MAPPING
  gl_FragColor.rgb = noir(gl_FragColor.rgb);
#endif
`;
/** Añade el cierre al final de `main`. */
export const withNoir = (fragment: string): string => {
  const end = fragment.lastIndexOf('}');
  return `${fragment.slice(0, end)}${NOIR_END}}`;
};

export function prepareNoir(renderer: THREE.WebGLRenderer): void {
  renderer.toneMapping = THREE.CustomToneMapping;
  renderer.toneMappingExposure = 1;
}
/** 0 = a todo color, 1 = tinta y papel. */
export const setNoir = (renderer: THREE.WebGLRenderer, amount: number): void => { renderer.toneMappingExposure = 1 - amount; };
/** La sangre no pierde el color. */
export function keepColor<T extends THREE.Material>(material: T): T {
  material.toneMapped = false;
  return material;
}
