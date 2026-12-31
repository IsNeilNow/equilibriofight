import * as THREE from 'three';
import { isSoftware, learn, measured } from '../../shared/lib/equipo';
import { prepareNoir } from './noir';
import { keepShaders } from './sombreado';

/**
 * Lienzos compartidos. Abrir uno es caro: el navegador tiene que preparar la tarjeta y traducir todos los sombreados.
 * Por eso, al cerrar una pantalla, su lienzo se guarda con todo listo y la siguiente pantalla lo aprovecha.
 */
const SPARE = 3;
const idle: THREE.WebGLRenderer[] = [];
/** Un programa que nadie usa se borraría; así se queda listo para la próxima pantalla. */
const FOREVER = 1e6;

function open(): THREE.WebGLRenderer {
  // Todos llevan transparencia, aunque la escena lo cubra todo: así cualquiera sirve para cualquier pantalla.
  const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, depth: false, stencil: false, powerPreference: 'high-performance' });
  prepareNoir(renderer);
  renderer.sortObjects = true;
  // Preguntar por errores después de cada programa obliga a esperar a la tarjeta.
  // Para revisar durante el desarrollo qué sabe pintar cada lienzo.
  if (import.meta.env.DEV) ((window as unknown as { __lienzos?: unknown[] }).__lienzos ??= []).push({ renderer, idle });
  renderer.debug.checkShaderErrors = import.meta.env.DEV;
  renderer.domElement.addEventListener('webglcontextlost', () => { const i = idle.indexOf(renderer); if (i >= 0) idle.splice(i, 1); });
  return renderer;
}

const known = (renderer: THREE.WebGLRenderer): number => renderer.info.programs?.length ?? 0;
/** El que ya sabe pintar más cosas es el que menos hace esperar. */
export function borrowCanvas(transparent: boolean): THREE.WebGLRenderer {
  idle.sort((a, b) => known(a) - known(b));
  const renderer = idle.pop() ?? open();
  renderer.toneMappingExposure = 1;
  renderer.autoClear = true;
  renderer.setClearColor(0x000000, transparent ? 0 : 1);
  return renderer;
}
export function returnCanvas(renderer: THREE.WebGLRenderer): void {
  renderer.setRenderTarget(null);
  renderer.domElement.remove();
  renderer.renderLists.dispose();
  if (idle.length < SPARE && !renderer.getContext().isContextLost()) { idle.push(renderer); return; }
  renderer.dispose();
  renderer.forceContextLoss();
}

/** Marca los programas nuevos para que no se borren con el material que los pidió. */
export function keepPrograms(renderer: THREE.WebGLRenderer): void {
  keepShaders(renderer);
  for (const program of (renderer.info.programs ?? []) as { usedTimes: number }[]) if (program.usedTimes < FOREVER / 2) program.usedTimes += FOREVER;
}

/** Deja que la página pinte algo antes de seguir. */
export const breathe = (): Promise<void> => new Promise((done) => {
  // Con la pestaña escondida no hay cuadros: el reloj la saca adelante.
  const timer = window.setTimeout(finish, 60);
  const raf = requestAnimationFrame(finish);
  function finish(): void { window.clearTimeout(timer); cancelAnimationFrame(raf); done(); }
});

/** Leer un punto obliga a que la tarjeta termine de verdad. */
const sample = new Uint8Array(4);
export function flush(renderer: THREE.WebGLRenderer): void {
  const gl = renderer.getContext();
  gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, sample);
}

/* ───────────── Cronómetro de la tarjeta ───────────── */

interface Timer { readonly TIME_ELAPSED_EXT: number; readonly GPU_DISJOINT_EXT: number }
/** Uno de cada tantos cuadros se cronometra. */
const EVERY = 3;
/** Cuánto tarda la tarjeta en pintar un cuadro, si el navegador deja saberlo. Nunca espera: la respuesta llega unos cuadros después. */
export class Stopwatch {
  private readonly gl: WebGL2RenderingContext;
  private readonly timer: Timer | null;
  private readonly waiting: WebGLQuery[] = [];
  private count = 0;
  private running = false;

  constructor(renderer: THREE.WebGLRenderer) {
    this.gl = renderer.getContext() as WebGL2RenderingContext;
    this.timer = this.gl.getExtension('EXT_disjoint_timer_query_webgl2') as Timer | null;
  }

  start(): void {
    const { gl, timer } = this;
    if (!timer || this.count++ % EVERY !== 0 || this.waiting.length > 3) return;
    const query = gl.createQuery();
    if (!query) return;
    gl.beginQuery(timer.TIME_ELAPSED_EXT, query);
    this.waiting.push(query);
    this.running = true;
  }
  stop(): void {
    if (!this.running) return;
    this.gl.endQuery(this.timer!.TIME_ELAPSED_EXT);
    this.running = false;
  }
  /** Milisegundos del último cuadro cronometrado que ya terminó. */
  read(): number | null {
    const { gl, timer, waiting } = this;
    if (!timer || waiting.length === 0 || !gl.getQueryParameter(waiting[0]!, gl.QUERY_RESULT_AVAILABLE)) return null;
    const query = waiting.shift()!;
    const spent = (gl.getQueryParameter(query, gl.QUERY_RESULT) as number) / 1e6;
    gl.deleteQuery(query);
    // Si la tarjeta cambió de velocidad a media cuenta, no sirve.
    return gl.getParameter(timer.GPU_DISJOINT_EXT) || spent < 0.02 || spent > 2000 ? null : spent;
  }
  dispose(): void { this.stop(); this.waiting.splice(0).forEach((query) => this.gl.deleteQuery(query)); }
}

/* ───────────── Medir la computadora ───────────── */

const SIDE = 512;
/** Vueltas de medición: las tarjetas de portátil descansan a baja velocidad y tardan un momento en despertar. */
const ROUNDS = 9;
const ROUND_MS = 28;
/** Pinta capas translúcidas con una imagen, como las de un escenario, y cuenta cuántos píxeles por segundo salen. */
async function fillRate(renderer: THREE.WebGLRenderer): Promise<number> {
  const target = new THREE.WebGLRenderTarget(SIDE, SIDE, { depthBuffer: false });
  const pixels = new Uint8Array(SIDE * 2 * SIDE * 2 * 4).fill(140);
  const map = new THREE.DataTexture(pixels, SIDE * 2, SIDE * 2);
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.magFilter = THREE.LinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  const scene = new THREE.Scene();
  const eye = new THREE.OrthographicCamera(-0.5, 0.5, 0.5, -0.5, -1, 1);
  const material = new THREE.MeshBasicMaterial({ map, transparent: true, opacity: 0.6, depthTest: false, toneMapped: false });
  const quad = new THREE.PlaneGeometry(1, 1);
  for (let i = 0; i < 8; i++) scene.add(new THREE.Mesh(quad, material));
  let best = 0;
  for (let round = 0; round < ROUNDS; round++) {
    renderer.setRenderTarget(target);
    renderer.render(scene, eye);
    flush(renderer);
    let draws = 0;
    const start = performance.now();
    do { renderer.render(scene, eye); if (++draws % 4 === 0) flush(renderer); } while (performance.now() - start < ROUND_MS && draws < 400);
    flush(renderer);
    best = Math.max(best, (draws * 8 * SIDE * SIDE) / 1e3 / Math.max(0.1, performance.now() - start));
    renderer.setRenderTarget(null);
    await breathe();
  }
  for (const thing of [target, map, material, quad]) thing.dispose();
  return best;
}

/** Al abrir el juego: qué tarjeta hay y cuánto pinta. El lienzo que abre queda listo para la primera escena. */
export async function sizeUp(): Promise<void> {
  if (measured()) return;
  try {
    const renderer = borrowCanvas(false);
    const gl = renderer.getContext();
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const card = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    learn({ card, fill: isSoftware(card) ? 0 : await fillRate(renderer) });
    returnCanvas(renderer);
  } catch { /* Sin WebGL lo dirá la primera escena. */ }
}
