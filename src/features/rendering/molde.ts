import * as THREE from 'three';
import { quad } from './sombreado';

const eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

/**
 * Un dibujo que se mueve solo —llamas, tajos, auras— cuesta mucho calculado punto por punto. Sin tarjeta gráfica se calcula en
 * chico y unas quince veces por segundo, y solo su relieve: la orilla se recorta después a tamaño completo, así que sale nítida.
 */
export class Mold {
  private readonly target: THREE.WebGLRenderTarget;
  private readonly plate: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private key: string | number = '';

  constructor(material: THREE.ShaderMaterial, width: number, height: number, format: THREE.PixelFormat = THREE.RGFormat) {
    this.target = new THREE.WebGLRenderTarget(width, height, { format, depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    // Que use el mismo programa que ya se tradujo para la pantalla.
    this.target.texture.colorSpace = THREE.SRGBColorSpace;
    (this.target as THREE.WebGLRenderTarget & { isXRRenderTarget?: boolean }).isXRRenderTarget = true;
    this.plate = new THREE.Mesh(quad(2, 2), material);
    this.plate.frustumCulled = false;
  }

  get texture(): THREE.Texture { return this.target.texture; }

  /** Lo vuelve a calcular si algo cambió desde la última vez. Se puede llamar a mitad de un cuadro. */
  pour(renderer: THREE.WebGLRenderer, key: string | number): void {
    if (key === this.key) return;
    this.key = key;
    const [target, clearing] = [renderer.getRenderTarget(), renderer.autoClear];
    renderer.autoClear = false;
    renderer.setRenderTarget(this.target);
    renderer.render(this.plate, eye);
    renderer.setRenderTarget(target);
    renderer.autoClear = clearing;
  }

  dispose(): void {
    this.target.dispose();
    this.plate.geometry.dispose();
    this.plate.material.dispose();
  }
}
