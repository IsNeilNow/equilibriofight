import * as THREE from 'three';
import { seeded } from '../../shared/lib/math';
import { gibsOf, type PartId } from '../animation/piezas';
import type { Tone } from '../characters/tintes';
import type { CharacterId } from '../characters/types';
import type { Effects } from './effects';
import { stamp, type Stamp } from './estampa';
import { gibTextures } from './carrete';

const GRAVITY = 0.0092;
const EDGE = 6.3;
const BODY_CENTER = 0.92;

interface Piece { mesh: Stamp; vx: number; vy: number; /** Hacia la cámara: solo se nota cuando el cuadro tiene volumen. */ vz: number; spin: number; rest: number; clock: number; bounces: number; settled: boolean }
export interface Placement { readonly x: number; readonly y: number; readonly facing: number; readonly rot: number }

/** Piezas desprendidas: vuelan, giran, rebotan, gotean y terminan en el suelo. */
export class Gibs {
  readonly group = new THREE.Group();
  private readonly pieces: Piece[] = [];
  private readonly rnd = seeded(77);

  constructor(private readonly effects: Effects) {}

  /** Suelta las piezas desde el sitio exacto que ocupaban en el cuerpo. `force` escala el impulso. */
  spawn({ id, tone }: { readonly id: CharacterId; readonly tone: Tone }, parts: readonly PartId[], at: Placement, dir: number, force: number, from?: { readonly x: number; readonly y: number }): void {
    const gore = gibTextures(id, tone);
    const table = gibsOf(id);
    const angle = (at.rot * Math.PI) / 180;
    const whole = parts.length > 8;
    // En plena pelea el cuerpo está en otra postura: las piezas salen del sitio real del corte.
    let shift: readonly [number, number] | null = null;
    // Las piezas de un mismo miembro salen casi juntas; al reventar entero, cada una por su lado.
    const base = { vx: dir * (0.028 + this.rnd() * 0.04) * force, vy: (0.13 + this.rnd() * 0.07) * Math.sqrt(force) };
    for (const part of parts) {
      const metrics = table[part];
      const texture = gore.get(part);
      if (!metrics || !texture) continue;
      const { w, h: height } = metrics;
      const cx = metrics.x;
      const cy = metrics.y - BODY_CENTER;
      const px = (cx * Math.cos(angle) - cy * Math.sin(angle)) * at.facing;
      const py = cx * Math.sin(angle) + cy * Math.cos(angle) + BODY_CENTER;
      const mesh = stamp(w, height, { picture: texture, bath: { cover: 0.46, w, h: height, seed: this.rnd() * 9 } }, 16 + this.pieces.length * 0.02);
      if (from && !shift) shift = [from.x - at.x - px, from.y - at.y - py];
      mesh.position.set(at.x + px + (shift?.[0] ?? 0), at.y + py + (shift?.[1] ?? 0), 0);
      mesh.scale.x = at.facing;
      mesh.rotation.z = angle * at.facing;
      const jitter = whole ? 1 : 0.3;
      const spreadX = whole ? px * 0.13 + (this.rnd() - 0.5) * 0.07 : base.vx + (this.rnd() - 0.5) * 0.02 * jitter;
      const spreadY = whole ? 0.1 + Math.max(0, py - 0.4) * 0.07 + this.rnd() * 0.08 : base.vy + (this.rnd() - 0.5) * 0.02;
      const heavy = part === 'torso' ? 0.55 : 1;
      this.pieces.push({ mesh, vx: spreadX * heavy * (whole ? force : 1), vy: spreadY * heavy, vz: (this.rnd() - 0.32) * (whole ? 0.075 : 0.05) * heavy, spin: (this.rnd() - 0.5) * 0.34 * heavy, rest: Math.min(w, height) * 0.36, clock: this.rnd() * 5, bounces: 0, settled: false });
      this.group.add(mesh);
    }
  }

  /** Vísceras y huesos que saltan cuando el cuerpo revienta. */
  spill(x: number, y: number, dir: number, names: readonly string[], force = 1): void {
    const textures = gibTextures('visceras');
    const table = gibsOf('visceras');
    names.forEach((name, i) => {
      const metrics = table[name];
      const texture = textures.get(name);
      if (!metrics || !texture) return;
      const mesh = stamp(metrics.w, metrics.h, { picture: texture, vivid: true, bath: { cover: 0.54, w: metrics.w, h: metrics.h, seed: this.rnd() * 9 } }, 15.5 + i * 0.01);
      mesh.position.set(x + (this.rnd() - 0.5) * 0.3, y + (this.rnd() - 0.5) * 0.3, 0);
      this.pieces.push({ mesh, vx: (dir * (0.02 + this.rnd() * 0.05) + (this.rnd() - 0.5) * 0.09) * force, vy: (0.12 + this.rnd() * 0.13) * Math.sqrt(force), vz: (this.rnd() - 0.35) * 0.08, spin: (this.rnd() - 0.5) * 0.3, rest: Math.min(metrics.w, metrics.h) * 0.34, clock: this.rnd() * 3, bounces: 0, settled: false });
      this.group.add(mesh);
    });
  }

  /** Los luchadores patean lo que pisan y las piezas no se salen del escenario. */
  update(delta: number, walkers: readonly { readonly x: number; readonly y: number; readonly vx: number }[] = []): void {
    for (const piece of this.pieces) {
      if (delta <= 0) continue;
      if (piece.settled) this.kick(piece, walkers);
      if (piece.settled) continue;
      const { position, rotation } = piece.mesh;
      piece.vy -= GRAVITY * delta;
      position.x += piece.vx * delta;
      position.y += piece.vy * delta;
      // Ni tan atrás que se pierdan ni encima de la lente.
      position.z = Math.max(-2.4, Math.min(1.9, position.z + piece.vz * delta));
      if (Math.abs(position.x) > EDGE) { position.x = Math.sign(position.x) * EDGE; piece.vx *= -0.45; this.effects.splat(position.x, 0.02, 0.5); }
      rotation.z += piece.spin * delta;
      piece.clock += delta;
      if (piece.clock > 3.2 && position.y > piece.rest + 0.15) {
        piece.clock = 0;
        this.effects.drip(position.x, position.y);
      }
      if (position.y > piece.rest || piece.vy > 0) continue;
      position.y = piece.rest;
      if (piece.bounces === 0) this.effects.splat(position.x, 0.05 + this.rnd() * 0.12, 0.5 + this.rnd() * 0.5);
      piece.bounces++;
      piece.vy = -piece.vy * 0.34;
      piece.vx *= 0.6;
      piece.vz *= 0.5;
      piece.spin = piece.spin * 0.45 - piece.vx * 0.7;
      if (piece.bounces >= 4 || Math.abs(piece.vy) < 0.018) piece.settled = true;
    }
  }

  private kick(piece: Piece, walkers: readonly { readonly x: number; readonly y: number; readonly vx: number }[]): void {
    const { x } = piece.mesh.position;
    const foot = walkers.find((w) => w.y < 0.1 && Math.abs(w.vx) > 0.02 && Math.abs(w.x + Math.sign(w.vx) * 0.25 - x) < 0.16);
    if (!foot) return;
    Object.assign(piece, { settled: false, bounces: 1, vz: 0, vx: foot.vx * 1.3, vy: 0.03 + this.rnd() * 0.03, spin: -foot.vx * 2.2 });
    this.effects.drip(x, 0.12);
  }

  clear(): void {
    for (const { mesh } of this.pieces) {
      this.group.remove(mesh);
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
    this.pieces.length = 0;
  }
}
