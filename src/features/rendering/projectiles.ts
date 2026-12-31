import * as THREE from 'three';
import type { ProjectileKind } from '../characters/types';
import type { Projectile } from '../combat/state';
import { objectSheet, type ObjectId } from './objetos';
import { liveInk, stokeInk, type InkColors, type InkMesh, type LiveInk } from './tintaViva';

interface Recipe {
  /** Energía que lo envuelve: tipo, tamaño, colores y cuánto se atrasa. */
  readonly ink: { readonly kind: LiveInk; readonly w: number; readonly h: number; readonly colors: InkColors; readonly x: number };
  readonly body?: { readonly id: ObjectId; readonly size: number; readonly x: number };
  /** Vueltas por cuadro. */
  readonly spin?: number;
  readonly sway?: number;
}
const RECIPES: Readonly<Record<ProjectileKind, Recipe>> = {
  'media-luna': { ink: { kind: 'tajo', w: 1.7, h: 1.7, colors: ['#ff3a5c', '#5a0a3c', '#fff6e8'], x: 0 } },
  plumas: { ink: { kind: 'cometa', w: 2.3, h: 1.25, colors: ['#7a6bff', '#1f1470', '#f0ecff'], x: -0.42 }, body: { id: 'plumas', size: 1, x: 0.06 } },
  onda: { ink: { kind: 'onda', w: 1.9, h: 1.7, colors: ['#7dff4a', '#0f6a3a', '#fbffe0'], x: 0 } },
  dragon: { ink: { kind: 'cometa', w: 2.6, h: 1.35, colors: ['#ff3d63', '#7a0f3a', '#fff27a'], x: -0.55 }, body: { id: 'dragon', size: 1.15, x: 0.02 }, sway: 0.1 },
  tinta: { ink: { kind: 'cometa', w: 1.9, h: 1.15, colors: ['#8a2fd8', '#1a0838', '#ffb0f0'], x: -0.3 } },
  guante: { ink: { kind: 'cometa', w: 2.3, h: 1.25, colors: ['#ffe33d', '#c21b34', '#fffde8'], x: -0.42 }, body: { id: 'guante', size: 1.1, x: 0.06 } },
  disco: { ink: { kind: 'cometa', w: 2.2, h: 1.0, colors: ['#4fa8ff', '#123a9a', '#f0f8ff'], x: -0.45 }, body: { id: 'disco', size: 0.95, x: 0.06 } },
  coco: { ink: { kind: 'cometa', w: 2.1, h: 1.1, colors: ['#ffe14a', '#12803a', '#fffde0'], x: -0.4 }, body: { id: 'coco', size: 0.95, x: 0.06 }, spin: 0.28 },
  zarpazo: { ink: { kind: 'tajo', w: 1.7, h: 1.9, colors: ['#ff2436', '#5a0418', '#fff3d8'], x: 0 } },
  ola: { ink: { kind: 'ola', w: 1.9, h: 1.7, colors: ['#1fb6ff', '#0a3a8a', '#d8fbff'], x: 0 } },
  sal: { ink: { kind: 'cometa', w: 2.2, h: 1.3, colors: ['#e8f4ff', '#3a6a9a', '#ffffff'], x: -0.4 }, body: { id: 'sal', size: 1.05, x: 0.08 }, sway: 0.03 },
};
const CLAWS = [-0.34, 0, 0.34];

interface View { readonly group: THREE.Group; readonly inks: readonly InkMesh[]; readonly body: THREE.Object3D | null }

/** Láminas de los proyectiles activos. */
export class ProjectileViews {
  readonly group = new THREE.Group();
  private readonly views = new Map<number, View>();

  private build({ id, kind }: Projectile): View {
    const { ink, body } = RECIPES[kind];
    const group = new THREE.Group();
    // El zarpazo son tres garras en fila.
    const inks = (kind === 'zarpazo' ? CLAWS : [0]).map((offset, i) => {
      const mesh = liveInk(ink.kind, ink.w, ink.h, ink.colors, 20, (id % 7) * 3.1 + i * 5);
      mesh.position.set(ink.x + offset, offset * 0.12, 0);
      group.add(mesh);
      return mesh;
    });
    const solid = body ? objectSheet(body.id, 20.5, body.size) : null;
    if (solid && body) { solid.position.x = body.x; group.add(solid); }
    this.group.add(group);
    return { group, inks, body: solid };
  }

  sync(projectiles: readonly Projectile[]): void {
    const alive = new Set(projectiles.map((p) => p.id));
    for (const [id, view] of this.views) {
      if (alive.has(id)) continue;
      this.group.remove(view.group);
      view.inks.forEach((mesh) => { mesh.geometry.dispose(); mesh.material.dispose(); });
      this.views.delete(id);
    }
    for (const p of projectiles) {
      let view = this.views.get(p.id);
      if (!view) this.views.set(p.id, (view = this.build(p)));
      const recipe = RECIPES[p.kind];
      const size = (p.ex ? 1.4 : 1) * Math.min(1, 0.4 + p.t * 0.12);
      view.group.position.set(p.x, p.y + Math.sin(p.t * 0.3) * (recipe.sway ?? 0), 0);
      view.group.scale.set(Math.sign(p.vx) * size, size, 1);
      if (view.body && recipe.spin) view.body.rotation.z = -p.t * recipe.spin;
      for (const mesh of view.inks) stokeInk(mesh, p.t, Math.min(1, 0.5 + p.t * 0.1));
    }
  }
}
