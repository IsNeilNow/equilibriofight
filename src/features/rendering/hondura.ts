import * as THREE from 'three';
import { quad } from './sombreado';

/**
 * Las sentencias se filman con una cámara que de verdad gira alrededor de los luchadores. No hay modelos: cada punto pintado sabe a qué
 * distancia está (el piso, las paredes y el techo por la perspectiva con que se pintó el lugar; los cuerpos, por la escultura de la que
 * salió su dibujo) y aquí se coloca en su sitio. Vista de frente, la imagen es la misma de siempre.
 */
export interface Orbit {
  /** Cuánto gira alrededor de lo que mira, en radianes: hacia la derecha y hacia arriba. */
  readonly yaw: number;
  readonly pitch: number;
  /** 0 = el plano de siempre, 1 = todo a su distancia. */
  readonly deep: number;
}

/** Con el ojo a esta distancia y este alto de cuadro, lo pintado se ve tal como se pintó. */
export const EYE = { distance: 7, height: 4.2 } as const;
/** Medio alto del cuadro por cada unidad de distancia. */
export const LENS_TAN = EYE.height / 2 / EYE.distance;
const LENS = 2 * Math.atan(LENS_TAN);
/** Lo más lejano no llega al infinito: queda a tantas veces la distancia del ojo. */
const FARTHEST = 22;
/** Altura en la que se apoyan los pies. */
const SOLE = -0.05;

/** Lo que comparten todos los sombreados del cuadro: cuánto volumen, a qué altura está el horizonte del lugar y la distancia del ojo. */
export const uDeep = { value: new THREE.Vector3(0, 1.8, EYE.distance) };

export const DEEP_GLSL = /* glsl */ `
uniform vec3 uDeep;
/** Dónde está en el espacio un punto pintado: \`near\` = 1 en el plano de pelea, 0 en el infinito. */
vec3 solid(vec2 p, float near){
  float n = max(near, ${(1 / FARTHEST).toFixed(4)});
  return vec3(p.x / n, uDeep.y + (p.y - uDeep.y) / n, uDeep.z * (1. - 1. / n));
}
/** Algo dibujado sobre el piso, acostado en él. */
vec3 laid(vec2 p){
  if (uDeep.x <= 0.) return vec3(p, 0.);
  float near = clamp((uDeep.y - p.y) / (uDeep.y - (${SOLE.toFixed(2)})), .3, 2.6);
  return mix(vec3(p, 0.), solid(p, near), uDeep.x);
}`;

/** Lo mismo que `solid`, para lo que se coloca desde aquí. Dice cuánto hay que agrandarlo para que se siga viendo igual. */
export function apart(at: THREE.Vector3, near: number): number {
  const { x: deep, y: horizon, z: eye } = uDeep.value;
  const n = 1 / THREE.MathUtils.lerp(1, 1 / near, deep);
  at.set(at.x / n, horizon + (at.y - horizon) / n, eye * (1 - 1 / n));
  return 1 / n;
}

const up = new THREE.Vector3(0, 1, 0);
const target = new THREE.Vector3();
const shift = new THREE.Matrix4();
/** Un encuadre plano: centro, alto visible y giro. */
interface Frame { readonly x: number; readonly y: number; readonly height: number; readonly roll: number }

/** Coloca la cámara: sin girar, enseña justo ese encuadre. */
export function aim(camera: THREE.PerspectiveCamera, { x, y, height, roll }: Frame, { yaw, pitch }: Orbit, aspect: number): void {
  const away = height / 2 / LENS_TAN;
  camera.fov = THREE.MathUtils.radToDeg(LENS);
  camera.aspect = aspect;
  camera.up.copy(up);
  camera.position.set(x + away * Math.sin(yaw) * Math.cos(pitch), y + away * Math.sin(pitch), away * Math.cos(yaw) * Math.cos(pitch));
  camera.lookAt(target.set(x, y, 0));
  camera.rotateZ(roll);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}
/** Lo pegado al vidrio (tinta, sangre en la lente, oscuridad) se dibuja sobre el encuadre plano y viaja con la cámara. */
export function glue(glass: THREE.Object3D, camera: THREE.PerspectiveCamera, { x, y, height }: Frame): void {
  glass.matrix.copy(camera.matrixWorld).multiply(shift.makeTranslation(-x, -y, -height / 2 / LENS_TAN));
  glass.matrixWorldNeedsUpdate = true;
}

/** Cuadritos de la malla que toma el relieve de un cuerpo. Las filas van de cuatro en cuatro por cada franja de su orilla. */
const MESH = { columns: 26, rows: 56 } as const;
const grids = new Map<string, THREE.PlaneGeometry>();
/**
 * La malla de un cuerpo con relieve. Nada en el juego usa prueba de profundidad, así que el orden decide quién tapa a quién: primero lo que
 * quedó más lejos de la cámara y al final lo más cercano.
 */
export function carvedGrid(rightIsNear: boolean, topIsNear: boolean): THREE.PlaneGeometry {
  const key = `${rightIsNear}/${topIsNear}`;
  const known = grids.get(key);
  if (known) return known;
  const { columns, rows } = MESH;
  const grid = quad(1, 1, columns, rows);
  const order: number[] = [];
  for (let i = 0; i < columns; i++) {
    const column = rightIsNear ? i : columns - 1 - i;
    for (let j = 0; j < rows; j++) {
      // En la malla, la primera fila es la de arriba.
      const a = (topIsNear ? rows - 1 - j : j) * (columns + 1) + column;
      const below = a + columns + 1;
      order.push(a, below, a + 1, below, below + 1, a + 1);
    }
  }
  grid.setIndex(order);
  grids.set(key, grid);
  return grid;
}
