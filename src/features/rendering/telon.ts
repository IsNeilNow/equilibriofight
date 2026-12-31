import * as THREE from 'three';
import type { Framing } from './view';

/** Un fondo que lo tapa todo, listo para pintarse por su cuenta: el paisaje, la energía o la tinta de un súper. */
export interface Distance {
  readonly group: THREE.Object3D;
  /** Su propio reloj: mientras se pinta por franjas, el viento no avanza. Al ponerlo en hora empieza una imagen nueva. */
  readonly clock: { value: number };
  /** Alto que abarca la pantalla: lo que está en el infinito mide lo mismo aunque la cámara se aleje. */
  readonly height: number;
  readonly visible: boolean;
  /** Va pegado a la pantalla: ni la cámara lo mueve ni el blanco y negro le cambia el color. */
  readonly pinned?: boolean;
  /** Cuando esto cambia es otra toma: se pinta entera en ese mismo cuadro. */
  readonly take?: string;
  /** Punto del paisaje que queda al centro, en segundos y con la cámara de ahora. */
  center(): { readonly x: number; readonly y: number; readonly seconds: number };
}

/** Orilla que sobra alrededor de la pantalla, en píxeles: lo que se puede correr sin volver a pintar. */
const MARGIN = { x: 112, y: 48 } as const;
/** En cuántas franjas, una por cuadro, se pinta cada imagen: de ocho a doce por segundo, como en la animación a mano. */
const STRIPS = { far: 7, pinned: 5 } as const;
/** Una sacudida no se nota en el horizonte: con menos inclinación que esta (radianes) no se vuelve a pintar entero. */
const TILT = 0.016;

interface Plate { readonly canvas: THREE.WebGLRenderTarget; x: number; y: number; roll: number }

/**
 * Telón de fondo para computadoras sin tarjeta gráfica. Lo de atrás cambia poco, así que se pinta aparte, de a poco:
 * una franja por cuadro, con orilla de sobra. Mientras tanto se copia el anterior, corrido lo que se movió la cámara.
 * Copiar cuesta treinta veces menos que pintar, y ese tiempo se gasta en que los luchadores salgan nítidos.
 */
export class Curtain {
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -10, 10);
  private readonly size = new THREE.Vector2();
  private front = this.plate();
  private back = this.plate();
  /** Franja que sigue. */
  private strip = 0;
  private fresh = false;
  private ink = 1;
  private take = '';
  private turn = 0;

  constructor(private readonly renderer: THREE.WebGLRenderer, private readonly distance: Distance) {}

  private plate(): Plate {
    const canvas = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, generateMipmaps: false });
    // Que se pinte igual que en la pantalla: mismos programas, mismo blanco y negro de los súper.
    canvas.texture.colorSpace = THREE.SRGBColorSpace;
    canvas.texture.internalFormat = 'RGBA8';
    (canvas as THREE.WebGLRenderTarget & { isXRRenderTarget?: boolean }).isXRRenderTarget = true;
    return { canvas, x: 0, y: 0, roll: 0 };
  }

  /** Cubre la pantalla con este fondo. Devuelve `false` si ahora no se ve: entonces le toca al que sigue. `turn` = número de cuadro. */
  lay(framing: Framing, turn: number): boolean {
    const { renderer, size, distance } = this;
    if (!distance.visible) return false;
    const { pinned = false, take = '' } = distance;
    const roll = pinned ? 0 : framing.roll;
    // Si no se vio en el cuadro anterior, lo que tiene guardado ya es viejo.
    if (turn !== this.turn + 1 || take !== this.take) this.fresh = false;
    this.turn = turn;
    this.take = take;
    if (distance.group.parent !== this.scene) this.scene.add(distance.group);
    const strips = pinned ? STRIPS.pinned : STRIPS.far;
    renderer.getDrawingBufferSize(size);
    const { x: w, y: h } = size;
    const [wide, tall] = [w + MARGIN.x * 2, h + MARGIN.y * 2];
    if (this.front.canvas.width !== wide || this.front.canvas.height !== tall) {
      this.front.canvas.setSize(wide, tall);
      this.back.canvas.setSize(wide, tall);
      this.fresh = false;
    }
    const unit = h / distance.height;
    const at = distance.center();
    // La copia se corre lo que se movió la cámara, medido en la pantalla.
    const shift = ({ x, y, roll: tilt }: Plate): readonly [number, number] => {
      const [cos, sin] = [Math.cos(tilt), Math.sin(tilt)];
      const [dx, dy] = [(at.x - x) * unit, (at.y - y) * unit];
      return [Math.round(dx * cos + dy * sin), Math.round(dy * cos - dx * sin)];
    };
    const ink = pinned ? this.ink : renderer.toneMappingExposure;
    let [dx, dy] = shift(this.front);
    if (!this.fresh || ink !== this.ink || Math.abs(roll - this.front.roll) > TILT || Math.abs(dx) > MARGIN.x || Math.abs(dy) > MARGIN.y) {
      Object.assign(this.front, { x: at.x, y: at.y, roll });
      distance.clock.value = at.seconds;
      this.paint(this.front, unit, 0, wide);
      Object.assign(this, { ink, strip: 0, fresh: true });
      [dx, dy] = [0, 0];
    } else {
      if (this.strip === 0) {
        // Se pinta donde va a estar la cámara cuando toque enseñarlo.
        Object.assign(this.back, { x: at.x + (at.x - this.front.x) * 0.5, y: at.y + (at.y - this.front.y) * 0.5, roll });
        distance.clock.value = at.seconds;
      }
      const from = Math.round((wide * this.strip) / strips);
      this.paint(this.back, unit, from, Math.round((wide * (this.strip + 1)) / strips) - from);
      if (++this.strip === strips) {
        this.strip = 0;
        [this.front, this.back] = [this.back, this.front];
        [dx, dy] = shift(this.front);
        dx = Math.max(-MARGIN.x, Math.min(MARGIN.x, dx));
        dy = Math.max(-MARGIN.y, Math.min(MARGIN.y, dy));
      }
    }
    this.copy(w, h, dx, dy);
    return true;
  }

  private paint({ canvas, x, y, roll }: Plate, unit: number, from: number, width: number): void {
    const { camera, renderer } = this;
    camera.right = canvas.width / 2 / unit;
    camera.left = -camera.right;
    camera.top = canvas.height / 2 / unit;
    camera.bottom = -camera.top;
    camera.position.set(x, y, 0);
    camera.rotation.z = roll;
    camera.updateProjectionMatrix();
    canvas.scissorTest = true;
    canvas.scissor.set(from, 0, width, canvas.height);
    renderer.autoClear = true;
    renderer.setRenderTarget(canvas);
    renderer.render(this.scene, camera);
    renderer.setRenderTarget(null);
  }

  private copy(w: number, h: number, dx: number, dy: number): void {
    const { renderer } = this;
    const gl = renderer.getContext() as WebGL2RenderingContext;
    const { __webglFramebuffer: from } = renderer.properties.get(this.front.canvas) as { __webglFramebuffer: WebGLFramebuffer };
    renderer.state.bindFramebuffer(gl.READ_FRAMEBUFFER, from);
    renderer.state.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
    const [sx, sy] = [MARGIN.x + dx, MARGIN.y + dy];
    gl.blitFramebuffer(sx, sy, sx + w, sy + h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    renderer.state.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  /** Se traduce junto con lo demás. */
  warm(): Promise<unknown> { return this.renderer.compileAsync(this.distance.group, this.camera); }
  dispose(): void { this.front.canvas.dispose(); this.back.canvas.dispose(); this.scene.clear(); }
}
