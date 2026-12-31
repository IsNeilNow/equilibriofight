import { CAUSTICS_GLSL } from './causticas';
import { withNoir } from './noir';
import { SPOTS } from '../../shared/lib/ruido';
import { BANDS } from '../animation/dibujos';
import { KNOTS } from './franjas';
import { RELIGHT_GLSL, STUFF_GLSL } from './luzCuerpo';
import { DEEP_GLSL } from './hondura';
import { CAST_GLSL, FOOT, LAMPS } from './sombras';

/** Shaders del luchador: colocación del dibujo, heridas, sangre, cortes, radiografía y energía. */
export const BODY_VERTEX = /* glsl */ `
uniform vec2 uSize, uAnchor, uShift, uScale, uPad;
uniform float uTilt, uRot, uBend, uYaw;
/** Borde izquierdo y derecho de la figura en cada nudo, de arriba abajo: lo de afuera está vacío y no se pinta. */
uniform vec2 uSpan[${KNOTS}];
/** La escultura de la que salió el dibujo: qué tan cerca está cada punto, en la transparencia del mapa de volumen. */
uniform sampler2D uRelief;
uniform float uCarved;
varying vec2 vUv, vBody, vWorld;
${DEEP_GLSL}
#ifdef SOMBRA
/** Hacia dónde cae por cada unidad de altura (a un lado y hacia la cámara), cuánto se difumina y qué tan densa es. */
uniform vec4 uFall;
varying float vHigh;
#endif
mat2 spin(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
void main(){
  // La energía necesita sitio alrededor del dibujo.
  vec2 at = uv + (uv * 2. - 1.) * uPad;
  float knot = (1. - uv.y) * ${BANDS}. + .0005;
  int above = min(int(knot), ${KNOTS - 2});
  vec2 span = mix(uSpan[above], uSpan[above + 1], knot - float(above));
  at.x = mix(span.x, span.y, uv.x);
  vUv = vec2(at.x, 1. - at.y);
  vec2 p = at * uSize - uAnchor;
  vBody = p;
  p *= uScale;
  p.x += uBend * (p.y * p.y * .34 - .1);
  p = spin(uTilt) * p;
  // En los dibujos el giro va contra el reloj: negativo es de cabeza hacia el frente.
  p = spin(-uRot) * (p - vec2(0., .98)) + vec2(0., .98);
  p.x *= uYaw;
  vec4 world = modelMatrix * vec4(p + uShift, 0., 1.);
  vWorld = world.xy;
  if (uDeep.x > 0. && uCarved > 0.) {
    // Lo redondo se nota entero; lo que se sale mucho, menos: un brazo tendido hacia la cámara no estira lo que tiene detrás.
    float out_ = (texture2D(uRelief, vUv).a * 255. - 175.5) * ${(0.9 / 79.5).toFixed(6)};
    world.z += out_ / (1. + abs(out_) * 2.6) * uCarved * uDeep.x;
  }
#ifdef SOMBRA
  // La silueta se tiende sobre el piso, del lado contrario a la luz.
  vHigh = max(0., world.y - (${FOOT.toFixed(3)}));
  world.xyz = laid(vec2(world.x + uFall.x * vHigh, ${FOOT.toFixed(3)} - uFall.y * vHigh));
#endif
  gl_Position = projectionMatrix * viewMatrix * world;
}`;

/** El cuadro entero con su orilla, para calcular la energía en chico. */
export const MOLD_VERTEX = /* glsl */ `
uniform vec2 uSize, uAnchor, uPad;
varying vec2 vUv, vBody;
void main(){
  vec2 at = uv + (uv * 2. - 1.) * uPad;
  vUv = vec2(at.x, 1. - at.y);
  vBody = at * uSize - uAnchor;
  gl_Position = vec4(position.xy, 0., 1.);
}`;

/** Lo que de verdad queda del cuerpo en este punto: sin las piezas que ya perdió. */
const LEFT = /* glsl */ `
uniform sampler2D uPieces, uUnder;
uniform float uGone, uHasUnder;
bool torn(vec2 p){
  if (uGone <= 0.) return false;
  float piece = floor((floor(texture2D(uPieces, p).r * 255. + .5) + .5) / 16.) - 1.;
  return piece >= 0. && mod(floor(uGone / exp2(piece)), 2.) > .5;
}`;
/** El cuerpo visto en el piso: borroso donde es áspero, tembloroso donde hay agua, y apagándose hacia arriba. */
export const MIRROR_FRAGMENT = withNoir(/* glsl */ `
uniform sampler2D uMap;
uniform float uTime;
uniform vec3 uLight;
/** Cuánto refleja y qué tan áspero es el piso. */
uniform vec2 uFloor;
varying vec2 vUv, vBody, vWorld;
${LEFT}
void main(){
  float near = 1. - smoothstep(0., 1.05, vBody.y);
  if (near <= 0.) discard;
#ifdef CORTO
  vec2 p = vUv + vec2(sin(vBody.y * 40. + uTime * .13) * .006, 0.);
  vec4 c = textureLod(uMap, p, uFloor.y * (1.4 + vBody.y * 3.4));
#else
  vec2 p = vUv + vec2(sin(vBody.y * 46. + uTime * .16) * .006 + sin(vBody.y * 19. - uTime * .09 + vWorld.x * 3.) * .006, sin(vWorld.x * 13. + uTime * .07) * .004) * (1.3 - uFloor.y);
  float lod = uFloor.y * (1.4 + vBody.y * 3.4), side = uFloor.y * .012 * (1. + vBody.y * 2.);
  vec4 c = textureLod(uMap, p, lod) * .4 + (textureLod(uMap, p + vec2(side, 0.), lod) + textureLod(uMap, p - vec2(side, 0.), lod)) * .3;
#endif
  if (torn(p)) c = uHasUnder > .5 ? texture2D(uUnder, p) : vec4(0.);
  float a = c.a * uFloor.x * near * (.35 + .65 * near);
  if (a < .01) discard;
  gl_FragColor = vec4(mix(c.rgb * uLight * .82, uLight * vec3(.10, .11, .22), .22), a);
}`);
/** Sombra arrojada con la silueta de verdad: nítida en los pies y más suave hacia la cabeza. */
export const FALL_FRAGMENT = withNoir(/* glsl */ `
uniform sampler2D uMap;
uniform vec4 uFall;
uniform vec3 uInk;
varying vec2 vUv;
varying float vHigh;
${LEFT}
void main(){
  float a = torn(vUv) ? 0. : textureLod(uMap, vUv, 1.6 + vHigh * (.7 + uFall.z * 9.)).a * uFall.w * exp(-vHigh * .30);
  if (a < .012) discard;
  gl_FragColor = vec4(uInk, a);
}`);

/** Solo la silueta, para las sombras: cada luchador en su propio color del mapa. */
export const CAST_FRAGMENT = /* glsl */ `
uniform sampler2D uMap, uPieces, uUnder;
uniform float uGone, uHasUnder;
uniform vec3 uChannel;
varying vec2 vUv;
void main(){
  float a = texture2D(uMap, vUv).a;
  if (uGone > 0.) {
    float piece = floor((floor(texture2D(uPieces, vUv).r * 255. + .5) + .5) / 16.) - 1.;
    if (piece >= 0. && mod(floor(uGone / exp2(piece)), 2.) > .5) a = uHasUnder > .5 ? texture2D(uUnder, vUv).a : 0.;
  }
  if (a < .02) discard;
  gl_FragColor = vec4(uChannel * a, 1.);
}`;

const HASH = /* glsl */ `
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }`;
const VALUE = /* glsl */ `
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y); }`;
const FBM = /* glsl */ `
float fbm(vec2 p){ return noise(p) * .58 + noise(p * 2.3 + 7.) * .28 + noise(p * 5.3 + 3.) * .14; }`;
/** En los cuerpos, sin tarjeta gráfica, el ruido se lee de una imagen en vez de calcularse. */
const BODY_NOISE = /* glsl */ `${HASH}
uniform sampler2D uSpots;
#ifdef CORTO
// Con el nivel dicho a mano se puede leer dentro de un ciclo en cualquier tarjeta.
float noise(vec2 p){ return textureLod(uSpots, p / ${SPOTS}., 0.).r; }
float fbm(vec2 p){ return textureLod(uSpots, p / ${SPOTS}., 0.).b; }
#else${VALUE}${FBM}
#endif
/** Mancha que se junta arriba y escurre hacia abajo por carriles; de cerca, con la orilla más menuda. */
float splat(vec2 p){
#ifndef CORTO
  p += (vec2(noise(p * 7.), noise(p * 7. + 19.)) - .5) * .13 + (vec2(noise(p * 23.), noise(p * 23. + 19.)) - .5) * .045;
#endif
  return textureLod(uSpots, p / ${SPOTS}., 0.).g;
}`;

/**
 * El dibujo del luchador. Se traduce por partes, según lo que haga falta: HERIDAS cuando ya lo golpearon, CORTES cuando perdió
 * una pieza, VOLUMEN y LUZ con la calidad media o alta, TINTE en otro color, HUESOS para la radiografía y CORTO en computadoras modestas.
 */
/** Estela: el dibujo entero en el color de su energía. */
export const GHOST_FRAGMENT = withNoir(/* glsl */ `
uniform sampler2D uMap;
uniform float uGhost;
uniform vec3 uAuraColor;
varying vec2 vUv;
void main(){
  vec4 art = texture2D(uMap, vUv);
  float a = art.a * uGhost;
  if (a < .01) discard;
  float l = dot(art.rgb, vec3(.33));
  gl_FragColor = vec4(mix(uAuraColor * (.35 + l), vec3(1.), smoothstep(.6, .9, l) * .5), a);
}`);

export const BODY_FRAGMENT = /* glsl */ `
uniform sampler2D uMap, uPieces, uUnder, uWreck;
/** Cuánto se rompió cada pieza por dentro: 0 entera, 0.35 agrietada, 0.75 partida. */
uniform float uBreak[15], uReveal;
/** Lente de rayos X: centro y radio en el cuerpo; radio 0 = cuerpo entero. */
uniform vec3 uLens;
/** Bit por pieza ya desprendida. */
uniform float uGone, uHasUnder;
/** Bit por pieza que se pinta en esta pasada; 0 = todas. Con ella el brazo que sujeta se repite por delante del otro cuerpo. */
uniform float uOnly;
/** Castigo de cada pieza, 0..1. */
uniform float uHurt[15];
/** Centro de cada pieza en este dibujo: la sangre se queda pegada a su sitio aunque el cuerpo se mueva. */
uniform vec2 uCenters[15];
uniform vec4 uEyes;
/** Cortes a la vista: xy centro, z radio, w ángulo. */
uniform vec4 uCuts[9];
uniform vec2 uTexel, uSize;
/** Empuje del aire sobre lo que cuelga, en unidades del cuerpo. */
uniform vec2 uSway;
uniform float uGale;
uniform float uBlood, uBruise, uTear, uFlash, uXray, uTime, uSeed, uSilhouette, uHue, uGray;
uniform vec3 uLight, uAuraColor, uRim, uRimL, uRimR;
uniform float uNeon;
/** Heridas localizadas: xy en el cuerpo, z tamaño, w edad en frames. */
uniform vec4 uWounds[6];
varying vec2 vUv, vBody, vWorld;
#ifdef VOLUMEN
/** Volumen del dibujo: hacia dónde mira cada punto (r, g) y cuánta luz ambiente le llega (b). */
uniform sampler2D uVolume;
/** Giro del cuerpo (coseno, seno) y hacia qué lado mira. */
uniform vec3 uTurn;
/** Cuánta energía suelta: su propio brillo le alumbra las orillas. */
uniform float uAura;
${RELIGHT_GLSL}
#endif
#ifdef LUZ
${CAST_GLSL}
${CAUSTICS_GLSL}
/** En qué color del mapa está quien va delante, y la fuerza de las cáusticas del lugar. */
uniform vec3 uBehind;
uniform float uShimmer;
uniform vec4 uLamps[${LAMPS}];
uniform vec3 uLampTint[${LAMPS}];
#endif
#ifdef TINTE
/** De qué color es cada punto (de 16 en 16), la luz de lo oscuro, y la tabla con los tonos nuevos: cada fila va de la tinta a la luz. */
uniform sampler2D uTones, uLuz, uRamp;
uniform float uDark;
vec3 shade(float role, vec3 c, float l, float own){
  float dark = own < 0. ? 0. : mod(floor(uDark / exp2(role)), 2.);
  vec4 t = texture2D(uRamp, vec2((mix(l, own, dark) * 63. + .5) / 64., (role + dark * 16. + .5) / 32.));
  return mix(c, t.rgb, t.a);
}
float roleAt(vec2 p){ return floor(texture2D(uTones, p).r * 255. / 16. + .5); }
/** El mismo dibujo en otro color. Se miran los cuatro puntos vecinos para que la orilla entre dos telas quede suave. */
vec3 repaint(vec3 c, vec2 p, bool under){
  float l = dot(c, vec3(.299, .587, .114));
  if (under) return shade(floor(texture2D(uPieces, p).b * 255. / 16. + .5), c, l, -1.);
  float own = texture2D(uLuz, p).r;
  vec2 s = p / uTexel - .5, f = fract(s); s = (floor(s) + .5) * uTexel;
  vec3 a = mix(shade(roleAt(s), c, l, own), shade(roleAt(s + vec2(uTexel.x, 0.)), c, l, own), f.x);
  vec3 b = mix(shade(roleAt(s + vec2(0., uTexel.y)), c, l, own), shade(roleAt(s + uTexel), c, l, own), f.x);
  return mix(a, b, f.y);
}
#endif
/** Gira el tono alrededor del eje de grises: variantes de color sin tocar luces ni tinta. */
vec3 dye(vec3 c, float a){ vec3 k = vec3(.57735); float s = sin(a), o = cos(a); return c * o + cross(k, c) * s + k * dot(k, c) * (1. - o); }
${BODY_NOISE}
bool chosen(float piece){ return piece >= 0. && mod(floor(uOnly / exp2(piece)), 2.) > .5; }
bool lost(float piece){ return piece >= 0. && mod(floor(uGone / exp2(piece)), 2.) > .5; }
// El mapa guarda dos cosas en cada punto: a qué pieza pertenece (de 16 en 16) y qué tan suelto va (0 a 15).
float pieceAt(vec2 p, bool under){ vec4 z = textureLod(uPieces, p, 0.); return floor((floor((under ? z.g : z.r) * 255. + .5) + .5) / 16.) - 1.; }
float looseAt(vec2 p){ return mod(floor(texture2D(uPieces, p).r * 255. + .5), 16.) / 15.; }
#ifdef CORTES
/** Cuánto le falta al cuerpo aquí, de 0 a 1. El mapa de piezas es más chico que el dibujo: se mezcla entre sus puntos y el corte sale liso. */
float lossAt(vec2 p){
  vec2 size = vec2(textureSize(uPieces, 0)), s = p * size - .5, f = fract(s), t = 1. / size;
  s = (floor(s) + .5) * t;
  float a = mix(float(lost(pieceAt(s, false))), float(lost(pieceAt(s + vec2(t.x, 0.), false))), f.x);
  float b = mix(float(lost(pieceAt(s + vec2(0., t.y), false))), float(lost(pieceAt(s + t, false))), f.x);
  return mix(a, b, f.y);
}
/** Los tres cortes pintados: un hueso, dos huesos y cuello. Cada uno mide 3.12 radios de lado. */
uniform sampler2D uSection;
/** Carne machacada y coágulos: lo que queda entre el corte y el cuerpo. */
vec3 clotted(vec2 p){
  float n = fbm(p * 15.), wet = noise(p * 34. + 7.);
  return mix(vec3(.17, .0, .010), vec3(.50, .022, .030), smoothstep(.30, .72, n)) + vec3(1., .70, .66) * smoothstep(.70, .84, wet) * smoothstep(.40, .60, n) * .42;
}
/** Muñones en la unión con la pieza que falta. Con empty, ahí ya no queda cuerpo; con shore, ahí terminaba la figura; px es lo que mide un píxel, para que ninguna orilla salga en escalones. En alfa, cuánto tapa. */
vec4 stump(float empty, float shore, float px){
  vec4 best = vec4(0.);
  for (int i = 0; i < 9; i++) {
    vec4 cut = uCuts[i];
    vec2 d = vBody - cut.xy;
    float far = cut.z > 0. ? length(d) / cut.z : 9.;
    if (far > 1.6) continue;
    float co = cos(cut.w), si = sin(cut.w), w = px / cut.z;
    // El corte se ve de lado: redondo, pero achatado hacia donde apuntaba el miembro.
    vec2 e = vec2(d.x * co + d.y * si, (d.y * co - d.x * si) * 1.62) / cut.z;
    vec4 face = vec4(0.);
    if (max(abs(e.x), abs(e.y)) < 1.54) {
      float kind = i == 0 ? 2. : i == 3 || i == 4 || i > 6 ? 1. : 0.;
      vec2 at = e / 3.12 + .5; if (i > 0 && (i & 1) == 0) at.x = 1. - at.x;
      face = textureLod(uSection, vec2((at.x + kind) / 3., at.y), max(0., log2(82. * w)));
    }
    // Entre el corte y el cuerpo queda un trozo de carne: el corte no flota en el aire.
    float edge = far + (noise(d * 34. + cut.xy * 9.) - .5) * .34, hulk = empty * (1. - smoothstep(1.34 - w, 1.34 + w, edge));
    float a = face.a + hulk * (1. - face.a);
    if (a <= best.a) continue;
    vec3 chunk = hulk > .0 ? mix(clotted(d + cut.xy) * (1.10 - .34 * far), vec3(.07, .01, .03), max(shore, smoothstep(1.20 - w, 1.22 + w, edge))) : vec3(0.);
    best = vec4((face.rgb * face.a + chunk * hulk * (1. - face.a)) / a, a);
  }
  return best;
}
#endif
/** De qué punto del dibujo sale este píxel: tela, pelo y colas siguen meciéndose entre un dibujo y el siguiente. */
vec2 drift(){
#ifdef CORTO
  return vUv;
#else
  if (dot(uSway, uSway) == 0.) return vUv;
  vec2 wave = uSway + vec2(sin(uTime * .13 + vBody.y * 11. + vBody.x * 4.), cos(uTime * .10 + vBody.x * 9.) * .5) * .0045 * uGale;
  vec2 push = vec2(wave.x, -wave.y) / uSize;
  return vUv - push * looseAt(vUv - push * looseAt(vUv));
#endif
}
vec2 live;
#ifdef HERIDAS
#ifndef VOLUMEN
uniform highp sampler3D uStuff;
${STUFF_GLSL}
#endif
/** Material que queda encima donde la sangre cubre: un espejo en la piel, a medias en el pelo, apagado en la tela. */
vec4 soaked = vec4(.15, .85, .10, 0.);
/** Hacia dónde se inclina la superficie en el borde de la sangre, que tiene su propio espesor. */
vec2 swell = vec2(0.);
/**
 * Sangre sobre lo que la recibe: el pelo la chupa por los huecos y se apelmaza en mechones, la tela la absorbe y en lo liso se queda encima.
 * amount crece hacia adentro de la mancha y g es su pendiente; fresh va de 1, recién salida, a 0, seca.
 */
#ifdef CORTO
vec3 bleed(vec3 base, float strand, vec4 stuff, float amount, vec2 g, float fresh, float line, vec2 q, out float cover){
  bool furry = stuff.a > .44, woven = stuff.r > .67;
  float wet = .30 + .70 * fresh, thread = furry ? 0. : noise(q * (woven ? vec2(118., 96.) : vec2(30., 17.))) - .5;
  amount -= furry ? strand * .36 : woven ? thread * .013 : 0.;
  cover = clamp((amount + (furry ? .036 : woven ? .011 : .0022)) * (furry ? 16. : woven ? 50. : 200.), 0., 1.) * (1. - line * .5);
  if (cover < .004) return base;
  float deep = min(1., max(0., amount) * 8.);
  vec3 clot = mix(vec3(.17, .006, .012), vec3(.37, .008, .016), fresh), c;
  if (furry) {
    c = mix(base * vec3(.62, .066, .070) + vec3(.110, 0., .006), clot * 1.15, deep * .62) * (.48 + .88 * clamp(.5 + strand * 7., 0., 1.15));
    c = mix(c, vec3(1., .80, .75), clamp(strand * 12. - .36, 0., 1.) * min(1., deep * 2.6) * wet * .44);
  } else {
    float brim = max(0., 1. - abs(amount - .009) * 62.);
    if (woven) c = (base * vec3(.56, .050, .062) + vec3(.085, 0., .004)) * (1. - .34 * brim) * (1. - .30 * deep) * (.90 + .34 * thread);
    else {
      // El borde que mira a la luz brilla y el contrario se hunde; más adentro, una línea de luz sigue el contorno.
      float side = dot(g / (length(g) + 1e-5), vec2(.52, -.85)), lip = max(0., 1. - abs(amount - .013) * 80.);
      c = mix(mix(base * vec3(.78, .13, .11) + vec3(.06, 0., .004), mix(vec3(.38, .016, .022), vec3(.66, .020, .028), fresh), min(1., max(0., amount) * 50.)), clot, deep) * (1. - .34 * brim) * (1. - .34 * max(0., -side) * lip);
      c = mix(c, vec3(1., .80, .75), smoothstep(.35, .95, side) * (lip + .6 * max(0., 1. - abs(amount - .053) * 90.)) * clamp(thread * 2.2 + .78, 0., 1.) * wet * .72);
    }
  }
  return mix(base, c, cover);
}
#else
vec3 bleed(vec3 base, float strand, vec4 stuff, float amount, vec2 g, float fresh, float line, vec2 q, out float cover){
  float fur = smoothstep(.28, .60, stuff.a), cloth = (1. - fur) * smoothstep(.54, .80, stuff.r), slick = 1. - fur - cloth;
  // Las hebras ya están en el dibujo: lo claro (strand > 0) es la punta de un mechón y lo oscuro, el hueco por donde se mete. En la tela corre por el tejido.
  float thread = noise(q * mix(vec2(30., 17.), vec2(118., 96.), cloth)) - .5;
  amount -= strand * .36 * fur + thread * .014 * cloth;
  float loose = .034 * fur + .009 * cloth + .0022;
  cover = smoothstep(-loose, loose * .7 + .0012, amount) * (1. - line * .5);
  if (cover < .004) return base;
  float deep = smoothstep(.0, .13, amount), brim = smoothstep(-.004, .006, amount) * (1. - smoothstep(.010, .032, amount)), wet = .30 + .70 * fresh;
  vec3 film = mix(vec3(.38, .016, .022), vec3(.66, .020, .028), fresh), clot = mix(vec3(.17, .006, .012), vec3(.37, .008, .016), fresh);
  vec3 over = mix(mix(base * vec3(.78, .13, .11) + vec3(.06, 0., .004), film, smoothstep(.0, .020, amount)), clot, deep) * (1. - .34 * brim);
  vec3 matted = mix(base * vec3(.62, .066, .070) + vec3(.110, 0., .006), clot * 1.15, deep * .62) * (.48 + .88 * clamp(.5 + strand * 7., 0., 1.15));
  vec3 drunk = (base * vec3(.56, .050, .062) + vec3(.085, 0., .004)) * (1. - .34 * brim) * (1. - .30 * deep) * (.90 + .34 * thread);
  vec3 c = over * slick + matted * fur + drunk * cloth;
  // Relieve: el borde que mira a la luz brilla y el contrario se hunde; más adentro, una línea de luz sigue el contorno. En el pelo mojado brillan las puntas.
  float side = dot(g / (length(g) + 1e-5), vec2(.52, -.85)), lip = smoothstep(.003, .010, amount) * (1. - smoothstep(.016, .034, amount));
  c *= 1. - .34 * slick * smoothstep(.2, 1., -side) * lip;
  float inner = smoothstep(.040, .050, amount) * (1. - smoothstep(.056, .070, amount)) * smoothstep(.55, .95, side) * .60;
  float shine = slick * (smoothstep(.35, .95, side) * lip + inner) * smoothstep(-.35, .10, thread) + fur * smoothstep(.030, .11, strand) * smoothstep(.0, .05, amount) * .62;
#ifdef VOLUMEN
  c = mix(c, vec3(1., .80, .75), clamp(shine * wet, 0., 1.) * .40);
  soaked = vec4(mix(mix(.14, .36, fur), .88, cloth), mix(mix(.95, .70, fur), .10, cloth) * wet, .06, fur * .30);
  swell = -g / (length(g) + 1e-5) * slick * lip * .60;
#else
  c = mix(c, vec3(1., .80, .75), clamp(shine * wet, 0., 1.) * .72);
#endif
  return mix(base, c, cover);
}
#endif
#endif
#ifdef HERIDAS
#ifdef CORTO
/** Sangre, frescura, tajos y moretones de este dibujo, ya calculados en chico. */
uniform sampler2D uField;
#endif
#if !defined(CORTO) || defined(MOLDE)
/** Tajo abierto: distancia a su orilla, negativa por dentro, y de qué lado queda (1 abajo). La piel se abre más donde más tira. */
vec2 gash(vec2 p, vec2 a, vec2 b, float w){
  vec2 d = b - a; float l = length(d), t = clamp(dot(p - a, d) / (l * l), 0., 1.), k = t * 2. - 1.;
  float off = dot(p - a, vec2(-d.y, d.x)) / l - l * .09 * (1. - k * k) - (noise(vec2(t * 5. + w * 700., 2.)) - .5) * .012, past = l * (abs(k) * .5 + abs(dot(p - a, d) / (l * l) - t) - abs(k) * .5);
  return vec2(length(vec2(off, past)) - w * (1. - k * k) * (.45 + 1.1 * noise(vec2(t * 13., w * 900. + step(0., off) * 4.))), -off * sign(d.x));
}
/** Lo que chorrea de un tajo: baja en hilos de distinto largo y se adelgaza hacia los extremos. Positivo donde hay sangre. */
float spill(vec2 p, vec2 a, vec2 b, float far){
  float x = (p.x - a.x) / (b.x - a.x), k = x * 2. - 1., h = mix(a.y, b.y, clamp(x, 0., 1.)) - p.y;
  float ends = 1. - k * k, lane = noise(vec2(p.x * 58. + a.y * 90., 3.));
  if (ends < -.6 || h < -.06 || h > .30) return -1.;
  return min(min(h + .012, (.018 + .22 * far * lane * lane * lane) * ends - h) * .34, .024) * 1.6 + min(0., ends) * .06;
}
/** Un hilo que baja desde la herida y acaba en gota. */
float run(vec2 d, float x, float wide, float reach){
  float y = d.y + reach;
  return wide * (.62 + .62 * max(0., 1. - abs(y - wide) * 26.)) - length(vec2(d.x - x, min(0., y) + max(0., d.y)));
}
/** Todo el daño de un punto: sangre (positiva donde la hay) y qué tan fresca es, distancia al tajo más cercano y de qué lado queda, y moretón. */
struct Harm { float amount, fresh, cut, lower, bruise; };
Harm harm(vec2 at, float piece, bool under, float hair){
  Harm o = Harm(-1., .55, 1., 0., 0.);
  vec2 q = at;
  float beaten = 0.;
  if (piece > -.5) { int slot = int(piece + .5); q = at - uCenters[slot]; beaten = uHurt[slot]; }
  float isHead = 1. - step(.5, abs(piece)), isTorso = 1. - step(.5, abs(piece - 1.)), scrape = -1.;
  // Moretones: ojo morado, pómulo y las zonas más castigadas.
  if (uBruise > .01 && isHead + isTorso > .5) {
    float shiner = isHead * (1. - smoothstep(.04, .13, length((q - vec2(.03, .01)) * vec2(1., 1.25)) + (noise(q * 14.) - .5) * .05));
    float marks = smoothstep(.60, .66, fbm(q * 4.2 + 31. + uSeed + piece * 3.)) * (isHead + isTorso * .7);
    o.bruise = max(shiner * smoothstep(.35, .7, uBruise), marks * uBruise * .7) * .8;
  }
  if (beaten > 0.) {
    float mark = smoothstep(.70 - beaten * .34, .80 - beaten * .30, fbm(q * 7. + piece * 3.1 + uSeed));
    o.bruise = max(o.bruise, mark * .75);
    // Raspones: rayas finas donde la piel ya no aguantó.
    scrape = (noise(vec2(q.x * 9. + q.y * 34., q.y * 6.) + piece * 7.) - .74) * .10 * mark * smoothstep(.55, .95, beaten);
    if (mark < .05) scrape = -1.;
  }
  // Cortes abiertos según el desgaste: siempre en el mismo sitio del cuerpo.
#define GASH(a, b, w, from) if (uTear > from) { vec2 slit = gash(q, a, b, w); if (slit.x < o.cut) { o.cut = slit.x; o.lower = slit.y; } o.amount = max(o.amount, spill(q, a, b, min(1., (uTear - from) * 3. + .35))); }
  if (uTear > .29) {
    if (isTorso > .5) { GASH(vec2(-.13, -.02), vec2(.09, .09), .0080, .30) GASH(vec2(-.10, -.17), vec2(.13, -.09), .0095, .55) GASH(vec2(.03, .17), vec2(.14, .05), .0075, .75) }
    if (isHead > .5) { GASH(vec2(-.03, .10), vec2(.07, .03), .0060, .45) }
    if (abs(piece - 8.) < .5 || abs(piece - 11.) < .5) { GASH(vec2(-.08, .02), vec2(.06, -.05), .0085, .4 + .2 * step(9., piece)) }
    if (abs(piece - 2.) < .5 || abs(piece - 5.) < .5) { GASH(vec2(-.05, .05), vec2(.05, -.03), .0070, .5 + .2 * step(3., piece)) }
  }
  // Sangre: manchas según el nivel y heridas donde entró cada golpe.
  float level = 1.12 - .42 * uBlood * (1.2 - .2 * uBlood) - (isHead + isTorso * .6) * .05 - beaten * .10;
  if (uBlood > .01 && !under) o.amount = max(o.amount, max(scrape, (splat(q * 5.2 + piece * 7.3 + uSeed) - level) * 1.2));
  for (int i = 0; i < 6; i++) {
    vec4 w = uWounds[i];
    if (w.z <= 0.) continue;
    vec2 d = at - w.xy;
    float reach = min(.62, w.w * .0032) * (1. - .40 * hair), wide = w.z * 1.9 + .05;
    // Lejos de la herida no hay nada que calcular.
    if (abs(d.x) > wide || d.y > wide || d.y < -reach - wide) continue;
    // Mancha en estrella, salpicadura alargada hacia afuera y tres hilos que serpentean, cada uno con su largo.
    float far = length(d), seed = w.z * 400.;
    vec2 way = d / max(far, 1e-4);
    float splash = w.z * (.32 + .58 * noise(way * 1.7 + seed) + .42 * noise(way * 5.5 + seed) * noise(d * 30. + seed)) - far;
    splash = max(splash, min(.012, (noise(vec2(dot(d, vec2(.8, .6)), dot(d, vec2(-.6, .8))) * 40. + way * 2.5 + seed) - .70 - far * .22 / wide) * .05));
    float bend = (noise(vec2(d.y * 19., seed)) - .5) * .034 + (noise(vec2(d.y * 53., seed)) - .5) * .009, thick = .004 * hair;
    float here = max(splash, max(run(d, w.z * .30 + bend, .0085 + thick, reach), max(run(d, -w.z * .42 + bend, .0062 + thick, reach * .55), run(d, w.z * .04 - bend, .0050 + thick, reach * .80)))) * 1.6;
    if (here > o.amount) { o.amount = here; o.fresh = exp(-w.w * .0017); }
  }
#ifdef CORTES
  // Alrededor de cada corte todo queda empapado, y de ahí escurre.
  for (int i = 0; i < 9; i++) {
    vec4 cut = uCuts[i];
    if (cut.z <= 0. || under) continue;
    vec2 d = at - cut.xy;
    if (abs(d.x) > cut.z * 2.4 || d.y > cut.z * 2.4 || d.y < -cut.z * 2.4 - .30) continue;
    float lot = fract(cut.z * 91.), bend = (noise(vec2(d.y * 19., cut.z * 300.)) - .5) * .030;
    float soak = (1.95 - length(d) / cut.z - noise(d * 21. + 3.) * .95) * .055;
    soak = max(soak, 1.6 * max(run(d, cut.z * .55 + bend, .013, .20 + .14 * lot), max(run(d, -cut.z * .30 - bend, .011, .30 - .12 * lot), run(d, cut.z * .10 + bend * 1.4, .008, .34))));
    if (soak > o.amount) { o.amount = soak; o.fresh = .92; }
  }
#endif
  return o;
}
#endif
#endif
/** Cuánto de este punto es sangre: en los súper es lo único que conserva el color. */
float gore = 0.;
#ifndef MOLDE
void paint(){
  live = drift();
  vec4 art = texture2D(uMap, live);
#ifdef HUESOS
  {
    // Placa de rayos X: hueso y órganos con un halo frío alrededor.
    bool outside = vUv.x < 0. || vUv.y < 0. || vUv.x > 1. || vUv.y > 1.;
    // Con la lente, solo cuenta lo que queda dentro de ella.
    if (uLens.z > 0. && length(vBody - uLens.xy) > uLens.z + .02) discard;
    if (outside) art = vec4(0.);
    float bit = outside ? -1. : pieceAt(vUv, false), hurt = 0.; vec2 heart = vBody;
    if (bit > -.5) { hurt = uBreak[int(bit + .5)]; heart = uCenters[int(bit + .5)]; }
    vec4 wreck = outside ? vec4(0.) : texture2D(uWreck, vUv);
    // Cada hueso cede por su lado: primero se agrieta, después se parte.
    float edge = (noise(vBody * 9. + bit * 5.) - .5) * .16;
    float cracked = smoothstep(.30, .36, hurt + edge), busted = smoothstep(.70, .76, hurt + edge);
    vec4 bones = mix(art, wreck, busted);
    float vein = abs(noise(vBody * vec2(26., 34.) + bit * 7.) - .5) + abs(noise(vBody * 11. + 3.) - .5) * .35;
    float split = (1. - smoothstep(.012, .035, vein)) * cracked * (1. - busted);
    bones.rgb = mix(bones.rgb, vec3(.24, .02, .05), split * bones.a);
    // Lo lastimado late en rojo.
    float ache = max(cracked * .45, busted) * exp(-length(vBody - heart) * 4.2) * (.72 + .28 * sin(uTime * .35));
    bones.rgb = mix(bones.rgb, bones.rgb * vec3(1.25, .50, .46) + vec3(.10, .0, .01), min(.75, ache));
    float halo = outside ? 0. : textureLod(uMap, vUv, 4.).a;
    vec4 plate = vec4(mix(mix(vec3(.62, .86, 1.), vec3(1., .22, .24), min(1., ache * 1.3)), bones.rgb * 1.12, bones.a), max(bones.a, halo * .5));
    if (uLens.z > 0.) {
      float far = length(vBody - uLens.xy) + (noise(vec2(atan(vBody.y - uLens.y, vBody.x - uLens.x) * 5., uTime * .06)) - .5) * .03;
      if (far > uLens.z) discard;
      float skin = bit >= 0. ? 1. : 0.;
      vec3 deep = mix(vec3(.02, .05, .16), vec3(.05, .16, .36), skin);
      deep = mix(deep, vec3(.55, .05, .10), min(.8, ache) * skin);
      plate = vec4(mix(deep, plate.rgb, plate.a), 1.);
      float ring = uLens.z - far;
      plate.rgb = mix(plate.rgb, vec3(.70, .95, 1.), 1. - smoothstep(.012, .020, ring)); plate.rgb = mix(plate.rgb, vec3(.03, .02, .06), 1. - smoothstep(.004, .008, ring));
    }
    plate.a *= uReveal;
    gore = min(1., max(split, ache * 1.4)) * bones.a;
    gl_FragColor = plate;
    if (gl_FragColor.a < .01) discard;
    return;
  }
#else
  bool under = false;
  float piece = pieceAt(live, false);
  if (uOnly > 0. && !chosen(piece)) {
    // La línea de tinta que lo rodea también es suya.
    bool rim = dot(art.rgb, vec3(.33)) < .22 && (chosen(pieceAt(live + vec2(uTexel.x, 0.) * 3., false)) || chosen(pieceAt(live - vec2(uTexel.x, 0.) * 3., false)) || chosen(pieceAt(live + vec2(0., uTexel.y) * 3., false)) || chosen(pieceAt(live - vec2(0., uTexel.y) * 3., false)));
    if (!rim) discard;
  }
  float raw = 0.;
#if defined(HERIDAS) && defined(CORTO)
  // Las cuentas largas ya vienen hechas en chico (el molde de abajo); aquí solo se recorta la orilla a tamaño completo.
  vec4 field = texture2D(uField, vec2(vUv.x, 1. - vUv.y));
  bool close = field.g > .45;
#else
  const bool close = true;
#endif
#ifdef CORTES
  float bare = 0., empty = 0., shore = 0.;
  // Lejos de lo que falta no hay nada que rehacer.
  if (uGone > 0. && close) {
    float loss = smoothstep(.28, .72, lossAt(live));
    if (loss > 0.) {
      // Donde estaba el miembro se ve lo que tapaba.
      vec4 back = uHasUnder > .5 ? texture2D(uUnder, live) : vec4(0.);
      float other = pieceAt(live, true);
      if (back.a < .3 || lost(other)) back = vec4(0.);
      float whole = mix(art.a, back.a, loss);
      art = vec4(mix(art.rgb * art.a, back.rgb * back.a, loss) / max(whole, 1e-3), whole);
      empty = loss * (1. - back.a);
      // La orilla de la figura sigue siendo línea de tinta aunque ahora sea carne.
      shore = 1. - smoothstep(.62, .92, textureLod(uMap, live, 2.6).a);
      if (loss > .5) { piece = other; under = back.a > 0.; }
    }
    if (art.a > .01 && piece < 0.) {
      // Tinta que no es de ninguna pieza: si alrededor solo queda lo que se fue, se va con ella.
      float gone = 0., kept = 0.;
      for (int i = 0; i < 8; i++) {
        float a = float(i) * .785 + .39, near = pieceAt(live + vec2(cos(a), sin(a)) * uTexel * 20., false);
        if (lost(near)) gone++; else if (near >= 0.) kept++;
      }
      if (gone > 0. && kept < 1.) art.a = 0.;
    }
    if (art.a > .01) {
      vec2 toward = vec2(0.);
      for (int i = 0; i < 8; i++) {
        float a = float(i) * .785;
        vec2 way = vec2(cos(a), sin(a));
        if (!lost(pieceAt(live + way * uTexel * 7., false))) continue;
        raw += .125;
        toward += way;
        if (uHasUnder < .5 || texture2D(uUnder, live + way * uTexel * 7.).a < .3) bare += .125;
      }
      if (loss < .5 && raw > 0.) {
        // Hilachas de la línea que rodeaba al miembro: si a los dos lados falta, sobran; si detrás sigue el cuerpo, toman su color.
        if (raw > .7) art.a = 0.;
        else if (bare < raw * .5 && dot(toward, toward) > .5) {
          vec4 body = texture2D(uMap, live - normalize(toward) * uTexel * 9.);
          float line = 1. - smoothstep(.10, .24, dot(art.rgb, vec3(.33)));
          if (body.a > .9 && !lost(pieceAt(live - normalize(toward) * uTexel * 9., false))) art.rgb = mix(art.rgb, body.rgb, line * smoothstep(.1, .3, raw));
        }
      }
    }
  }
#endif
  // El color de siempre es el que dice de qué está hecho cada punto, salga del color que salga.
  vec3 native = art.rgb;
#ifdef TINTE
  art.rgb = repaint(art.rgb, live, under);
#endif
  if (uHue != 0.) art.rgb = clamp(dye(art.rgb, uHue), 0., 1.);
  if (uGray > 0.) art.rgb = mix(art.rgb, clamp(vec3(dot(art.rgb, vec3(.34, .54, .12))) * vec3(1.2, 1.16, 1.12) + .02, 0., 1.), uGray);
  // Copia de tinta: negro violeta, con las luces del dibujo encendidas y el borde inquieto.
  if (uSilhouette > 2.5) {
    if (art.a < .1) discard;
    float l = dot(art.rgb, vec3(.33));
    float ooze = fbm(vBody * 5. - vec2(0., uTime * .02));
    vec3 dark = vec3(.05, .032, .10) + vec3(.24, .15, .42) * smoothstep(.02, .5, l) * (.55 + ooze * .8);
    dark = mix(dark, vec3(.86, .28, 1.), smoothstep(.55, .82, l) * .9);
    dark = mix(dark, vec3(.62, .0, .20), smoothstep(.62, .74, ooze) * uBlood * .8);
    gl_FragColor = vec4(mix(dark, vec3(1.), uFlash), art.a);
    return;
  }
  // Gigante en sombra: solo se le encienden los ojos.
  if (uSilhouette > 1.5) {
    if (art.a < .1) discard;
    float gleam = 0., ember = 0.;
    for (int i = 0; i < 2; i++) {
      vec2 e = vBody - uCenters[0] - (i == 0 ? uEyes.xy : uEyes.zw);
      float r = dot(e, e);
      gleam = max(gleam, (1. - smoothstep(.0012, .0024, r)) * smoothstep(.42, .60, max(art.r - .25 * (art.g + art.b), dot(art.rgb, vec3(.33)) - .15)));
      ember += exp(-r * 900.) * .8 + exp(-r * 120.) * .22;
    }
    float seen = step(.5, dot(uEyes, uEyes) * 1e4);
    ember *= seen;
    gleam *= seen;
    vec3 dark = vec3(.045, .04, .075) + art.rgb * .07 + vec3(.95, .13, .05) * ember * (.85 + .15 * sin(uTime * .06));
    gl_FragColor = vec4(mix(dark, vec3(1., .86, .58), gleam), art.a);
    return;
  }
  if (uSilhouette > .5) { if (art.a < .1) discard; gl_FragColor = vec4(mix(vec3(.03, .035, .05), vec3(1.), step(.80, dot(art.rgb, vec3(.33))) * .9), art.a); return; }
  float alpha = art.a;
#ifdef CORTES
  vec4 chop = vec4(0.);
  float px = max(fwidth(vBody.x), fwidth(vBody.y));
  if (uGone > 0. && uXray < .5 && close) chop = stump(empty, shore, px);
  if (max(alpha, chop.a) < .01) discard;
#else
  if (alpha < .01) discard;
#endif
  vec3 color = art.rgb;
  float ink = 1. - smoothstep(.10, .20, dot(art.rgb, vec3(.33)));
#ifdef HERIDAS
  vec2 q = vBody;
#ifdef CORTO
  float amount = field.r * .25 - .0625, fresh = (close ? field.g - .5 : field.g) * 2.5, cut = field.b * .04 - .012, lower = -dFdy(field.b), bruise = field.a;
  vec2 g = vec2(dFdx(amount), dFdy(amount));
  if (amount > -.05 || cut < .012 || bruise > .01) {
#else
  if (piece > -.5) q = vBody - uCenters[int(piece + .5)];
#endif
  // Lo que hay debajo: el color de los alrededores dice de qué está hecho, y la diferencia con él, si esto es la punta de una hebra.
  vec4 around = textureLod(uMap, live, 2.4);
  vec3 nearby = around.rgb / max(around.a, .35);
#ifdef CORTO
  vec4 below = stuffOf(ink > .5 ? nearby : native);
#else
  vec4 below = mix(stuffOf(native), stuffOf(nearby), max(ink, .30));
#endif
  float hair = smoothstep(.28, .60, below.a), strand = dot(native - nearby, vec3(.30, .59, .11));
#ifndef CORTO
  Harm harmed = harm(vBody, piece, under, hair);
  float amount = harmed.amount, fresh = harmed.fresh, cut = harmed.cut, lower = harmed.lower, bruise = harmed.bruise;
  vec2 g = vec2(dFdx(amount), dFdy(amount));
#endif
  // El moretón es de la piel: bajo el pelo apenas se adivina y la tela no se amorata.
  color = mix(color, color * vec3(.68, .32, .56) + vec3(.095, .0, .055), bruise * (1. - hair * .78) * (1. - .92 * smoothstep(.50, .70, below.r) * (1. - hair)));
  if (amount > -.05) {
    float cover;
    color = bleed(color, strand, below, amount, g, fresh, ink, q, cover);
    gore = max(gore, cover);
  }
  if (cut < .012) {
    // La herida misma: hendidura oscura con sombra bajo el labio de arriba y carne viva en el de abajo; en el pelo la tapan en parte los mechones.
    float hide = 1. - hair * smoothstep(-.02, .05, strand) * .75, down = smoothstep(-.0015, .0025, lower);
    float open = (1. - smoothstep(-.0022, .0010, cut)) * hide, lips = (1. - smoothstep(.0012, mix(.0045, .0090, down), cut)) * hide;
    color = mix(color, mix(vec3(.30, .010, .022), vec3(.70, .115, .110), down * (.55 + .45 * noise(q * 110.))), lips * .90);
    color = mix(color, mix(vec3(.085, .0, .010), vec3(.34, .012, .022), down * smoothstep(-.0070, -.0010, cut)), open);
    gore = max(gore, lips);
  }
#ifdef CORTO
  }
#endif
#endif
#ifdef CORTES
  // La carne viva solo rodea el corte; lejos, y donde detrás no queda nada, el borde es contorno de tinta.
  if (raw > 0.) {
    float away = 9.;
    for (int i = 0; i < 9; i++) if (uCuts[i].z > 0.) away = min(away, length(vBody - uCuts[i].xy) / uCuts[i].z);
    float close = 1. - smoothstep(1.28, 1.52, away), flesh = close * smoothstep(.05, .27, raw);
    vec3 meat = clotted(vBody) * mix(.6, 1., smoothstep(.12, .34, raw));
    color = mix(color, vec3(.075, .04, .06), under ? 0. : (1. - close) * smoothstep(.05, .27, bare));
    color = mix(color, meat, flesh);
    gore = max(gore, flesh);
  }
#endif
  if (uXray > .5) color = mix(vec3(dot(art.rgb, vec3(.33))), art.rgb, .6) * vec3(.20, .30, .52) + vec3(.01, .03, .08);
  // Luz del lugar: entera arriba, y más densa cerca del suelo; el borde recoge el color del cielo.
  if (uXray < .5) {
    color *= mix(uLight * .82, uLight, smoothstep(.0, .9, vBody.y));
#ifndef CORTO
    float edge = 1. - smoothstep(.55, .98, textureLod(uMap, live + vec2(-.020, -.016), 3.).a);
#ifdef VOLUMEN
    color += uRim * edge * (1. - ink) * .17;
#else
    color += uRim * edge * (1. - ink) * .30;
#endif
#endif
  }
#ifdef VOLUMEN
  vec3 face = vec3(0., 0., 1.);
  if (uXray < .5 && !under) {
    vec4 shape = texture2D(uVolume, live), stuff = stuffOf(native), grit = texture2D(uGrain, live * uSize * .9);
    // Lo que está bañado en sangre brilla según lo que la recibió.
#ifdef HERIDAS
    stuff = mix(stuff, soaked, gore);
#endif
    // Relieve fino: poros en la piel, hebras en el pelo.
    vec2 t = shape.rg * 2. - 1. + vec2((grit.b - .5) * .14 * (1. - stuff.a) + (grit.g - .5) * .42 * stuff.a, (grit.r - .5) * .12);
    face = normalize(vec3(t, sqrt(max(.04, 1. - min(1., dot(t, t))))));
    face.xy = vec2(face.x * uTurn.x - face.y * uTurn.y, face.x * uTurn.y + face.y * uTurn.x);
    face.x *= uTurn.z;
#ifdef HERIDAS
    face = normalize(vec3(face.xy + swell * gore, face.z));
#endif
    // Oclusión ambiental: donde un brazo, un pliegue o el propio cuerpo tapan la luz.
    float open = min(1., shape.b * 1.07);
#ifdef LUZ
    // El piso también tapa lo que mira hacia abajo cerca de él, y quien va delante le hace sombra a quien tiene detrás, del lado de la luz.
    open *= 1. - .50 * (.5 - .5 * face.y) * exp(-max(0., vWorld.y + .05) * 3.2);
    if (dot(uBehind, uBehind) > 0.) open *= 1. - .50 * min(1., dot(covered(vWorld + uKey.xy * .17, .11), uBehind));
#endif
    float thin = 1. - min(1., textureLod(uMap, live, 3.6).a);
    color = relight(color, stuff, face, grit.rgb, open, ink, thin, uRim);
    float soft = 1. - face.z;
    color += uAuraColor * uAura * soft * soft * (1. - ink * .6) * .9;
#ifdef LUZ
    // Fuego y energía cercanos: alumbran el lado que les da la cara.
    for (int i = 0; i < ${LAMPS}; i++) {
      vec4 lamp = uLamps[i];
      if (lamp.w <= 0.) continue;
      vec3 l = vec3(lamp.xy - vWorld, .38);
      float r = length(l), fall = max(0., 1. - r / lamp.z), lit = max(0., dot(face, l / r) * .9 + .1) * fall * fall * lamp.w;
      color += (color * 1.7 + .07) * uLampTint[i] * lit * (1. - ink * .7);
      // Su reflejo en lo que brilla, y lo que se cuela por las orejas, las branquias y los dedos.
      color += uLampTint[i] * (gleam(face, l / r, clamp(stuff.r + .06, .1, 1.), stuff.g) * .75 + stuff.b * thin * .5) * fall * fall * lamp.w * (1. - ink);
    }
    if (uShimmer > 0.) color *= 1. + caustic(vec2(vWorld.x * .30 + face.x * .05, vWorld.y * .34 - face.y * .05 + uTime * .0006)) * uShimmer * (.30 + .70 * max(0., face.y)) * open * (1. - ink * .8);
#endif
  }
#endif
#ifdef CORTO
  // Neón del lugar, en corto: tiñe cada costado del cuerpo.
  if (uNeon > 0. && uXray < .5) color += mix(uRimL, uRimR, smoothstep(.2, .8, vUv.x)) * color * uNeon * .30;
#else
  // Neón del lugar: un filo por cada lado, del color de la luz que tiene más cerca.
  if (uNeon > 0. && uXray < .5) {
    vec2 o = .030 / uSize; float body = smoothstep(.04, .5, vBody.y) * .55 + .45;
    float l = 1. - smoothstep(.30, .92, textureLod(uMap, live - vec2(o.x, 0.), 1.6).a), r = 1. - smoothstep(.30, .92, textureLod(uMap, live + vec2(o.x, 0.), 1.6).a);
#ifdef VOLUMEN
    // El neón envuelve el volumen: no solo la orilla, también el hombro o el muslo que miran hacia él.
    float aside = face.x * uTurn.z;
    l = max(l, pow(max(0., -aside), 2.6) * .62); r = max(r, pow(max(0., aside), 2.6) * .62);
#endif
    color += (uRimL * l + uRimR * r) * (1. - ink * .55) * (.34 + .66 * smoothstep(.02, .5, dot(art.rgb, vec3(.33)))) * uNeon * body;
  }
#endif
  // Destello del golpe: papel blanco con su línea de tinta, para que se sigan leyendo la cara y la pose.
  if (uFlash > 0.) {
    vec4 soft = textureLod(uMap, live, 3.2); float v0 = dot(art.rgb, vec3(.33)), around = dot(soft.rgb, vec3(.33)) / max(soft.a, .25);
    float line = max(smoothstep(.035, .13, around - v0), smoothstep(.10, .03, v0) * smoothstep(.10, .24, around));
    color = mix(color, mix(vec3(1., .97, .90), vec3(.10, .035, .07), line), uFlash);
  }
#ifdef CORTES
  if (chop.a > 0.) {
    vec3 flesh = mix(chop.rgb * mix(uLight * .9, uLight, .5), vec3(1., .96, .88), uFlash);
    float whole = chop.a + alpha * (1. - chop.a);
    color = mix(color, flesh, chop.a / whole);
    gore = mix(gore, smoothstep(.04, .18, flesh.r - flesh.g), chop.a / whole);
    alpha = whole;
  }
#endif
  gl_FragColor = vec4(color, alpha);
#endif
}
void main(){
  paint();
#ifdef TONE_MAPPING
  if (toneMappingExposure < .996) {
    vec3 c = gl_FragColor.rgb; float amount = noirAmount();
    // La sangre se enciende; lo demás queda en tinta con un filo de papel que separa la figura del fondo.
    vec3 red = mix(c, vec3(min(1., c.r * 1.45 + .06), c.g * .55, c.b * .70), amount);
    float edge = 1. - smoothstep(.50, .96, textureLod(uMap, vUv, 3.).a);
    vec3 ink = noir(c); ink = mix(ink, vec3(1.), edge * .55 * amount * step(.16, dot(c, vec3(.33))));
#ifdef HUESOS
    ink = noir(c);
#endif
    gl_FragColor.rgb = mix(ink, red, gore);
  }
#endif
}
#else
/** El molde: lo mismo que se vería a tamaño completo, pero en chico y solo cuando algo cambia. */
void main(){
  float piece = pieceAt(vUv, false);
  // La línea de tinta es de la pieza que rodea.
  vec2 off = .010 / uSize;
  if (piece < 0.) piece = pieceAt(vUv + vec2(off.x, 0.), false);
  if (piece < 0.) piece = pieceAt(vUv - vec2(off.x, 0.), false);
  if (piece < 0.) piece = pieceAt(vUv + vec2(0., off.y), false);
  if (piece < 0.) piece = pieceAt(vUv - vec2(0., off.y), false);
  bool under = false;
  // Cerca de un corte o de lo que falta hay que rehacer la orilla: se anota junto con la frescura.
  float close = 0.;
  if (uGone > 0.) {
    if (lost(piece)) close = 1.;
    for (int i = 0; i < 9 && close < .5; i++) if (uCuts[i].z > 0. && length(vBody - uCuts[i].xy) < uCuts[i].z * 1.75 + .02) close = 1.;
    for (int i = 0; i < 8 && close < .5; i++) { float a = float(i) * .785; if (lost(pieceAt(vUv + vec2(cos(a), sin(a)) * uTexel * 22., false))) close = 1.; }
    if (lost(piece)) { piece = pieceAt(vUv, true); under = true; }
  }
  gl_FragColor = vec4(0., close * .5, 1., 0.);
  if (piece < 0. || lost(piece)) return;
  vec4 around = textureLod(uMap, vUv, 2.4);
  Harm h = harm(vBody, piece, under, smoothstep(.28, .60, stuffOf(around.rgb / max(around.a, .35)).a));
  gl_FragColor = vec4(h.amount * 4. + .25, h.fresh * .40 + close * .5, h.cut * 25. + .30, h.bruise);
}
#endif
`;
