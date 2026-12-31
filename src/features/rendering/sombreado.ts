import * as THREE from 'three';
import { graphics } from '../../shared/lib/equipo';

/**
 * three.js le pone un número a cada texto de sombreado y lo olvida cuando nadie lo usa; la siguiente vez le pone otro y vuelve a
 * traducirlo desde cero, aunque el programa siga guardado. Eso detenía el juego en cada cambio de pantalla. Aquí se lleva la lista
 * de todos los textos, y cada lienzo se queda con un material de guardia por cada uno, que nunca se suelta.
 */
interface Recipe { readonly make: () => THREE.ShaderMaterial; readonly first: WeakRef<THREE.ShaderMaterial> }
const recipes = new Map<string, Recipe>();
const guarded = new WeakMap<THREE.WebGLRenderer, Set<string>>();
/** Un cuadro sin normales: ningún sombreado del juego las usa, y con ellas three.js traduce el mismo programa por segunda vez. */
export function quad(width = 1, height = 1, columns = 1, rows = 1): THREE.PlaneGeometry {
  const geometry = new THREE.PlaneGeometry(width, height, columns, rows);
  geometry.deleteAttribute('normal');
  return geometry;
}
const plane = quad();
const eye = new THREE.OrthographicCamera();

/** Un sombreado propio del juego: se usa igual que el de three.js, pero se traduce una sola vez por lienzo. */
export class Shaded extends THREE.ShaderMaterial {
  constructor(parameters: THREE.ShaderMaterialParameters) {
    // Sin tarjeta gráfica, CORTO: el mismo dibujo con menos cuentas por punto.
    super({ ...parameters, defines: { ...(graphics().lite && { CORTO: '' }), ...parameters.defines } });
    const { vertexShader, fragmentShader, transparent, blending, side, defines } = this;
    const code = `${vertexShader}\u0000${fragmentShader}`;
    if (!recipes.has(code)) recipes.set(code, { first: new WeakRef(this), make: () => new THREE.ShaderMaterial({ vertexShader, fragmentShader, transparent, blending, side, defines: { ...defines } }) });
  }
}

/** Pone de guardia los textos que este lienzo todavía no conocía. */
export function keepShaders(renderer: THREE.WebGLRenderer): void {
  let known = guarded.get(renderer);
  if (!known) guarded.set(renderer, (known = new Set()));
  if (known.size === recipes.size) return;
  const fresh = new THREE.Scene();
  for (const [code, { make, first }] of recipes) {
    if (known.has(code)) continue;
    known.add(code);
    const twin = make();
    // Con los mismos ajustes que el original no hay nada nuevo que traducir.
    twin.toneMapped = first.deref()?.toneMapped ?? true;
    fresh.add(new THREE.Mesh(plane, twin));
  }
  renderer.compile(fresh, eye);
}
