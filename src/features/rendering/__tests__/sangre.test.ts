import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { spots, SPOTS_SIDE } from '../../../shared/lib/ruido';
import recortes from '../sangre.json';
import { cutouts, Pool, Runs } from '../sangre';

const files = Object.keys(import.meta.glob('../../../assets/sangre/*.webp'));
type Lamina = keyof typeof recortes;

describe('láminas de sangre', () => {
  it.each(Object.keys(recortes) as Lamina[])('«%s» tiene su imagen y cada recorte cae dentro de ella', (name) => {
    expect(files.some((file) => file.endsWith(`/${name}.webp`))).toBe(true);
    for (const { hoja, sitio } of recortes[name].cuadros) {
      const [u, v, w, h] = hoja as [number, number, number, number];
      expect(Math.min(u, v, w, h)).toBeGreaterThanOrEqual(0);
      expect(Math.max(u + w, v + h)).toBeLessThanOrEqual(1.0001);
      // Del dibujo completo solo se quitó aire: el recorte nunca es más grande.
      expect(Math.max(sitio[2]!, sitio[3]!)).toBeLessThanOrEqual(1.0001);
    }
  });
  it('trae todo lo que usa el combate: dos salpicaduras de siete instantes, seis gotas, seis manchas, cuatro de lente y cuatro hilos', () => {
    expect(recortes.aire.cuadros).toHaveLength(14);
    expect(recortes.gotas.cuadros).toHaveLength(6);
    expect(recortes.piso.cuadros).toHaveLength(6);
    expect(recortes.lente.cuadros).toHaveLength(4);
    expect(recortes.hilos.cuadros).toHaveLength(4);
    for (const extra of ['charco', 'corte']) expect(files.some((file) => file.endsWith(`/${extra}.webp`))).toBe(true);
  });
  it('la salpicadura crece alejándose del golpe y nunca hacia atrás', () => {
    for (let take = 0; take < 2; take++) {
      const reach = recortes.aire.cuadros.slice(take * 7, take * 7 + 7).map(({ sitio }) => sitio[0]! + sitio[2]! / 2);
      for (let i = 1; i < 5; i++) expect(reach[i]!).toBeGreaterThan(reach[i - 1]!);
    }
  });
  it('apoya cada recorte en el punto pedido', () => {
    const [first] = cutouts('aire', 2, 1, -0.465, 0.05);
    const at = first!.attributes.position as THREE.BufferAttribute;
    const xs = Array.from({ length: at.count }, (_, i) => at.getX(i));
    // Sale de la herida: empieza en ella y avanza hacia la derecha.
    expect(Math.min(...xs)).toBeGreaterThan(-0.12);
    expect(Math.max(...xs)).toBeGreaterThan(0.2);
  });
});

describe('charco', () => {
  const grow = (pool: Pool, frames: number): number => { for (let i = 0; i < frames; i++) pool.update(1); return pool.mesh.material.uniforms.uGrow!.value as number; };
  it('avanza de prisa al principio, se detiene solo y no se encoge', () => {
    const pool = new Pool(0, new THREE.Vector3(1, 1, 1));
    expect(pool.mesh.visible).toBe(false);
    pool.spill(1.5, 1);
    const [early, middle, late, end] = [grow(pool, 40), grow(pool, 120), grow(pool, 600), grow(pool, 600)];
    expect(pool.mesh.visible).toBe(true);
    expect(early).toBeGreaterThan(0.2);
    expect(middle).toBeGreaterThan(early);
    expect(end - late).toBeLessThan(0.02);
    pool.spill(-3, 0.2);
    expect(grow(pool, 50)).toBeGreaterThanOrEqual(late);
    // Ya empezado, no cambia de sitio.
    expect(pool.mesh.position.x).toBe(1.5);
    pool.clear();
    expect(pool.mesh.visible).toBe(false);
  });
});

describe('hilos que escurren', () => {
  it('crecen descubriendo dibujo: la gota siempre mide lo mismo', () => {
    const runs = new Runs(2, 1);
    const shape = (long: number): { bead: number; low: number; wide: number } => {
      runs.begin();
      runs.run(0, 1, long, 0.05, 0);
      runs.end(1);
      const [place, uv] = [runs.mesh.geometry.attributes.position as THREE.BufferAttribute, runs.mesh.geometry.attributes.uv as THREE.BufferAttribute];
      const tall = place.getY(0) - place.getY(2);
      return { bead: (uv.getY(0) - uv.getY(2)) / tall, low: place.getY(2), wide: place.getX(1) - place.getX(0) };
    };
    const [short, long] = [shape(0.2), shape(0.6)];
    expect(short.bead).toBeCloseTo(long.bead, 5);
    expect(short.wide).toBeCloseTo(long.wide, 5);
    expect(long.low).toBeCloseTo(0.4, 5);
    expect(short.low).toBeCloseTo(0.8, 5);
  });
});

describe('manchas del cuerpo', () => {
  it('escurren hacia abajo y dan la vuelta sin costura', () => {
    const side = SPOTS_SIDE;
    const tile = spots(side);
    expect(tile).toHaveLength(side * side * 4);
    const green = (x: number, y: number): number => tile[(((y + side) % side) * side + ((x + side) % side)) * 4 + 1]!;
    // Bajo una mancha queda más sangre que encima de ella: eso es escurrir. (En la imagen, arriba es donde crece `y`.)
    let [below, above, count] = [0, 0, 0];
    for (let y = 0; y < side; y += 3) for (let x = 0; x < side; x += 3) {
      if (green(x, y) < 190) continue;
      below += green(x, y - 34);
      above += green(x, y + 34);
      count++;
    }
    expect(count).toBeGreaterThan(50);
    expect(below / count).toBeGreaterThan(above / count + 4);
  });
});
