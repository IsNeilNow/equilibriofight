import * as THREE from 'three';
import { seeded } from '../../shared/lib/math';
import { drawing, framesOf } from '../animation/dibujos';
import type { FatalityProp } from '../characters/types';
import type { Shelf } from './carrete';
import { objectSheet, objectTexture } from './objetos';
import { liveInk, stokeInk, type InkColors } from './tintaViva';
import { Ink, spectral, stamp, type Stamp } from './estampa';
import { quad } from './sombreado';
import { inkShape, paintTexture } from './textures';

export interface PropContext {
  readonly attacker: THREE.Vector3;
  readonly victim: THREE.Vector3;
  readonly dir: 1 | -1;
  readonly eye: THREE.Vector3;
}
export interface PropView {
  readonly group: THREE.Group;
  /** t = frames desde que apareció. */
  readonly update: (t: number, context: PropContext) => void;
}

const BEHIND = 7;
const GROUND = 4;
const FRONT = 21;
const grow = (t: number, frames: number): number => 1 - (1 - Math.min(1, Math.max(0, t / frames))) ** 3;

const sheet = (w: number, h: number, picture: THREE.Texture, order: number): Stamp => stamp(w, h, { picture }, order);

const BLOOD_FIRE: InkColors = ['#ff2f5e', '#6a0a2c', '#fff4c8'];
const SPIRIT: InkColors = ['#7dff4a', '#0f6a3a', '#fbffe0'];

function yinYangSeal(): PropView {
  const group = new THREE.Group();
  const floor = new THREE.Group();
  floor.scale.y = 0.3;
  const disc = objectSheet('yinyang', GROUND, 1.75);
  floor.add(disc);
  const back = liveInk('fuego', 4.6, 3.6, BLOOD_FIRE, BEHIND, 3);
  const front = liveInk('fuego', 4.2, 1.5, BLOOD_FIRE, FRONT, 8);
  back.position.y = 1.7;
  front.position.y = 0.35;
  group.add(floor, back, front);
  return {
    group,
    update: (t, { victim }) => {
      const s = grow(t, 26);
      group.position.set(victim.x, -0.05, 0);
      disc.scale.setScalar(Math.max(0.001, s));
      disc.rotation.z = t * 0.06;
      stokeInk(back, t, s);
      stokeInk(front, t + 40, s * 0.7);
    },
  };
}

function eyeBeam(): PropView {
  const group = new THREE.Group();
  const beam = liveInk('rayo', 1, 1, ['#ff2f5e', '#7a0a34', '#fffbe8'], FRONT + 4, 5);
  beam.geometry.translate(0.5, 0, 0);
  group.add(beam);
  return {
    group,
    update: (t, { eye, victim, dir }) => {
      group.visible = t < 92;
      const angle = Math.atan2(victim.y + 1.0 - eye.y, Math.abs(victim.x - eye.x));
      group.position.set(eye.x + dir * 0.12, eye.y - 0.02, 0);
      beam.rotation.z = dir > 0 ? angle : Math.PI - angle;
      beam.scale.set(9 * grow(t, 9), 1.15 + Math.sin(t * 1.1) * 0.10, 1);
      stokeInk(beam, t, Math.min(1, t / 6) * Math.min(1, (92 - t) / 10));
    },
  };
}

const CROWS = 40;
function crowSwarm(): PropView {
  const group = new THREE.Group();
  const frames = [objectTexture('cuervo0'), objectTexture('cuervo1')] as const;
  const birds = Array.from({ length: CROWS }, (_, i) => {
    const rnd = seeded(i + 3);
    const mesh = objectSheet('cuervo0', i % 3 ? FRONT : BEHIND, 0.52);
    group.add(mesh);
    return { mesh, r: 0.4 + rnd() * 1.1, h: rnd() * 1.9, speed: 0.1 + rnd() * 0.09, phase: rnd() * 6.3, delay: rnd() * 26, size: 0.7 + rnd() * 0.8 };
  });
  return {
    group,
    update: (t, { victim }) => birds.forEach((b, i) => {
      const arrive = grow(t - b.delay, 44);
      const leave = Math.max(0, t - 168);
      const a = t * b.speed + b.phase;
      const radius = b.r + (1 - arrive) * 9 + leave * 0.14;
      b.mesh.position.set(victim.x + Math.cos(a) * radius, 0.3 + b.h + (1 - arrive) * 3.5 + leave * 0.07 + Math.sin(a * 2) * 0.16, 0);
      b.mesh.scale.set(Math.sin(a) > 0 ? -b.size : b.size, b.size, 1);
      b.mesh.rotation.z = Math.cos(a * 2) * 0.35;
      b.mesh.material.picture = frames[Math.floor(t / 4 + i) % 2]!;
    }),
  };
}

function bamboo(): PropView {
  const group = new THREE.Group();
  const stalks = Array.from({ length: 13 }, (_, i) => {
    const rnd = seeded(i + 11);
    const height = i < 3 ? 2.6 + i * 0.3 : 1.2 + rnd() * 1.3;
    const mesh = objectSheet('bambu', i % 2 ? FRONT : BEHIND, height / 3.05);
    if (i % 3 === 0) mesh.scale.x = -1;
    mesh.position.x = i < 3 ? (i - 1) * 0.26 : (rnd() - 0.5) * 2.8;
    mesh.rotation.z = (rnd() - 0.5) * 0.4;
    group.add(mesh);
    return { mesh, height, delay: i < 3 ? 0 : 3 + rnd() * 16 };
  });
  return {
    group,
    update: (t, { victim }) => {
      if (t < 2) group.position.set(victim.x, -0.08, 0);
      for (const s of stalks) s.mesh.scale.y = Math.max(0.001, grow(t - s.delay, 9) * (1 + Math.sin(t * 0.7) * Math.max(0, 0.08 - t * 0.001)));
    },
  };
}

/** La manada usa los propios dibujos de la Yegua, teñidos de oro espectral. */
function stampede(shelf: Shelf): PropView {
  const group = new THREE.Group();
  const reel = shelf.get('caballo');
  reel.warm('run');
  const gallop = framesOf('caballo', 'run');
  const horses = Array.from({ length: 10 }, (_, i) => {
    const mesh = stamp(1, 1, { color: spectral(i % 2 ? '#ffd23c' : '#ff3d6e'), opacity: 0.88, glow: true }, i % 3 === 0 ? FRONT : BEHIND);
    group.add(mesh);
    return { mesh, lag: i * 1.25, lane: ((i % 3) - 1) * 0.16, size: 1.0 + (i % 3) * 0.22 };
  });
  return {
    group,
    update: (t, { dir }) => horses.forEach(({ mesh, lag, lane, size }, i) => {
      const pose = gallop[Math.floor(t / 6 + i) % gallop.length]!;
      const m = drawing('caballo', pose);
      mesh.material.picture = reel.get(pose)?.map ?? null;
      // Los fotogramas vienen sin voltear: se endereza la lámina.
      const height = m.h * size;
      mesh.scale.set(m.w * size * dir, -height, 1);
      mesh.position.set(dir * (-9 - lag + t * 0.19), height / 2 + lane + Math.abs(Math.sin(t * 0.24 + i)) * 0.25, 0);
      mesh.rotation.z = Math.sin(t * 0.24 + i) * 0.09 - 0.14 * dir;
      mesh.visible = mesh.material.picture !== null && Math.abs(mesh.position.x) < 12;
    }),
  };
}

function lightSpear(): PropView {
  const group = new THREE.Group();
  const spear = objectSheet('lanza', FRONT);
  const trail = liveInk('cometa', 4.6, 0.9, ['#ff3d63', '#7a0f3a', '#fff6d0'], FRONT - 1, 2);
  trail.position.x = -1.1;
  group.add(trail);
  group.add(spear);
  return {
    group,
    update: (t, { attacker, victim, dir }) => {
      const p = grow(t - 6, 11);
      const from = attacker.x + dir * 0.7;
      group.position.set(from + (victim.x + dir * 0.2 - from) * p, 1.15 + (victim.y + 0.95 - 1.15) * p, 0);
      group.scale.x = dir;
      stokeInk(trail, t, Math.max(0, 1 - Math.max(0, t - 12) / 14));
      trail.visible = t < 26;
      spear.rotation.z = Math.sin(t * 1.4) * 0.05 * Math.exp(-Math.max(0, t - 17) * 0.09);
    },
  };
}

/** Tentáculos pintados: cintas cuya columna se recalcula en cada cuadro. */
function abyssTentacles(): PropView {
  const group = new THREE.Group();
  const hole = sheet(4, 1.2, paintTexture('abismo', 512, 160, (ctx, w, h, rnd) => {
    for (const [k, color] of [[1, '#1a0814'], [0.93, '#b01a5e'], [0.82, '#08020e']] as const) {
      ctx.beginPath();
      for (let i = 0; i <= 30; i++) {
        const a = (i / 30) * Math.PI * 2;
        const r = k * (0.9 + rnd() * 0.1);
        ctx.lineTo(w / 2 + Math.cos(a) * w * 0.49 * r, h / 2 + Math.sin(a) * h * 0.48 * r);
      }
      ctx.fillStyle = color;
      ctx.fill();
    }
  }), GROUND);
  group.add(hole);
  const skin = objectTexture('tentaculo');
  const SEGMENTS = 26;
  const arms = Array.from({ length: 6 }, (_, i) => {
    const geometry = quad(1, 1, SEGMENTS, 1);
    const mesh = new THREE.Mesh(geometry, new Ink({ picture: skin }));
    mesh.frustumCulled = false;
    mesh.renderOrder = i % 2 ? FRONT : BEHIND;
    group.add(mesh);
    return { geometry, side: i % 2 ? 1 : -1, base: (i - 2.5) * 0.5, phase: i * 1.4 };
  });
  return {
    group,
    update: (t, { victim }) => {
      if (t < 2) group.position.set(victim.x, 0, 0);
      const open = grow(t, 24) * (1 - grow(t - 200, 40));
      hole.scale.setScalar(Math.max(0.001, open));
      const wrap = grow(t - 26, 34);
      const height = victim.y + 1.0;
      for (const arm of arms) {
        const position = arm.geometry.getAttribute('position');
        let x = arm.base;
        let y = -0.15;
        let angle = Math.PI / 2 + arm.base * 0.25;
        const step = 0.17 * open;
        for (let k = 0; k <= SEGMENTS; k++) {
          const p = k / SEGMENTS;
          const width = 0.25 * (1 - p * 0.86) * Math.min(1, open * 1.5);
          const [nx, ny] = [-Math.sin(angle) * width, Math.cos(angle) * width];
          position.setXYZ(k, x + nx, y + ny, 0);
          position.setXYZ(k + SEGMENTS + 1, x - nx, y - ny, 0);
          // Primero sube; al llegar a la altura de la víctima se enrosca a su alrededor.
          const target = y > height * 0.72 ? wrap * arm.side * 0.34 : 0;
          angle += target + Math.sin(t * 0.09 + arm.phase - k * 0.35) * 0.075;
          x += Math.cos(angle) * step;
          y += Math.sin(angle) * step;
        }
        position.needsUpdate = true;
      }
    },
  };
}

function skyBell(): PropView {
  const group = new THREE.Group();
  // Cuelga de su cuerda: gira desde arriba.
  const bell = new THREE.Group();
  const bronze = objectSheet('campana', FRONT, 1.15);
  bronze.position.y = -3.4;
  bell.add(bronze);
  group.add(bell);
  return {
    group,
    update: (t, { attacker, dir }) => {
      group.position.set(attacker.x + dir * 1.2, 9.6 - 3.7 * grow(t, 20), 0);
      const ringing = Math.max(0, t - 52);
      bell.rotation.z = ringing > 0 ? Math.sin(ringing * 0.28) * Math.exp(-ringing * 0.022) * 0.6 : 0;
    },
  };
}

function palmMark(): PropView {
  const group = new THREE.Group();
  const waves = liveInk('onda', 3.4, 2.6, SPIRIT, FRONT, 4);
  waves.position.x = 1.5;
  group.add(waves);
  const seal = objectSheet('yinyang', FRONT + 1, 0.45);
  group.add(seal);
  return {
    group,
    update: (t, { victim, dir }) => {
      group.position.set(victim.x, victim.y + 0.8, 0);
      group.visible = t < 172;
      const beat = 1 + Math.max(0, Math.sin(t * (0.1 + t * 0.0009))) * 0.35;
      seal.scale.setScalar(Math.max(0.001, grow(t - 6, 10) * beat));
      seal.rotation.z = t * 0.07;
      waves.position.x = dir * 1.5;
      waves.scale.x = dir;
      stokeInk(waves, t, 0.55 + Math.max(0, Math.sin(t * 0.22)) * 0.45);
    },
  };
}

function crater(): PropView {
  const group = new THREE.Group();
  const pit = sheet(3.4, 1.0, paintTexture('foso', 768, 224, (ctx, w, h, rnd) => {
    for (const [k, color] of [[1, '#1a0814'], [0.94, '#8a6a58'], [0.7, '#2a1410'], [0.5, '#0a0306']] as const) {
      ctx.beginPath();
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * Math.PI * 2;
        const r = k * (i % 2 ? 1 : 0.76 + rnd() * 0.16);
        ctx.lineTo(w / 2 + Math.cos(a) * w * 0.49 * r, h / 2 + Math.sin(a) * h * 0.48 * r);
      }
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    }
  }), GROUND);
  group.add(pit);
  const rnd = seeded(61);
  const rocks = Array.from({ length: 22 }, (_, i) => {
    const size = 0.2 + rnd() * 0.42;
    const mesh = objectSheet(i % 2 ? 'roca0' : 'roca1', FRONT, size * 1.25);
    group.add(mesh);
    return { mesh, a: (i / 22) * Math.PI * 2, r: 1.0 + rnd() * 0.9, lift: 0.8 + rnd() * 2 };
  });
  return {
    group,
    update: (t, { victim }) => {
      if (t < 2) group.position.set(victim.x, -0.05, 0);
      const p = Math.min(1, t / 34);
      pit.scale.setScalar(Math.max(0.001, grow(t, 6)));
      for (const { mesh, a, r, lift } of rocks) {
        mesh.position.set(Math.cos(a) * r * grow(t, 20), Math.sin(p * Math.PI) * lift + Math.sin(a) * 0.26, 0);
        mesh.rotation.z = a + p * 6;
      }
    },
  };
}

/** Columna griega: cae a plomo sobre la víctima y levanta polvo. */
function fallingColumn(): PropView {
  const group = new THREE.Group();
  const column = new THREE.Group();
  const stone = objectSheet('columna', FRONT);
  stone.position.y = -2.55;
  column.add(stone);
  const dust = sheet(4.2, 1.5, paintTexture('polvareda', 840, 300, (ctx, _w, _h, rnd) => {
    for (const [grow1, color] of [[7, '#2a1d18'], [0, '#e8d3a8'], [-12, '#f8ecd0']] as const) for (let i = 0; i < 15; i++) {
      ctx.beginPath();
      ctx.arc(70 + i * 50, 210 - Math.sin((i / 14) * Math.PI) * 60 + rnd() * 24, 44 + rnd() * 22 + grow1, 0, 7);
      ctx.fillStyle = color;
      ctx.fill();
    }
  }), FRONT + 1);
  group.add(column, dust);
  return {
    group,
    update: (t, { victim, dir }) => {
      const fall = Math.min(1, t / 44) ** 3;
      group.position.set(victim.x, 0, 0);
      column.position.set(0, 7.5 - 5.1 * fall, 0);
      column.rotation.z = dir * (0.22 - 0.16 * fall) + (t > 44 ? Math.sin(t * 1.4) * 0.03 * Math.max(0, 1 - (t - 44) / 20) : 0);
      const puff = grow(t - 44, 20);
      dust.visible = t > 44;
      dust.position.y = 0.45;
      dust.scale.set(0.4 + puff * 1.1, Math.max(0.001, puff), 1);
      dust.material.opacity = Math.max(0, 1 - (t - 60) / 60);
    },
  };
}

/** Berimbau gigante: su cuerda vibra y suelta notas. */
function giantBerimbau(): PropView {
  const group = new THREE.Group();
  const frames = [objectTexture('berimbau1'), objectTexture('berimbau2'), objectTexture('berimbau0')] as const;
  const bow = objectSheet('berimbau0', BEHIND, 1.05);
  const note = paintTexture('nota', 96, 96, (ctx) => {
    ctx.beginPath();
    ctx.ellipse(34, 70, 22, 16, -0.4, 0, 7);
    inkShape(ctx, '#ffd23c', 6);
    ctx.beginPath();
    ctx.moveTo(52, 66);
    ctx.lineTo(56, 12);
    ctx.quadraticCurveTo(84, 22, 80, 46);
    ctx.lineWidth = 9;
    ctx.strokeStyle = '#1c120e';
    ctx.stroke();
  });
  const notes = Array.from({ length: 9 }, (_, i) => {
    const mesh = sheet(0.4, 0.4, note, FRONT);
    group.add(mesh);
    return { mesh, phase: i * 0.7, delay: 16 + i * 9 };
  });
  group.add(bow);
  return {
    group,
    update: (t, { victim, dir }) => {
      const s = grow(t, 22);
      group.position.set(victim.x, 0, 0);
      bow.position.set(dir * 0.9, 1.9, 0);
      bow.scale.set(-dir * Math.max(0.001, s), Math.max(0.001, s), 1);
      bow.rotation.z = Math.sin(t * 0.06) * 0.08;
      bow.material.picture = frames[t % 46 < 26 ? Math.floor(t / 2) % 2 : 2]!;
      for (const n of notes) {
        const age = (t - n.delay + 90) % 90;
        n.mesh.visible = t > n.delay;
        n.mesh.position.set(dir * 0.9 + Math.sin(age * 0.09 + n.phase) * 0.7, 0.8 + age * 0.032, 0);
        n.mesh.scale.setScalar(Math.max(0.001, Math.sin((age / 90) * Math.PI)));
      }
    },
  };
}

/** Tres garras que rajan la pantalla de arriba abajo. */
function clawMarks(): PropView {
  const group = new THREE.Group();
  const marks = [0, 1, 2].map((i) => {
    const mesh = liveInk('tajo', 4.4, 4.4, ['#ff2436', '#5a0418', '#fff3d8'], FRONT + 2, i * 4 + 1);
    // Tres medias lunas paralelas, inclinadas como un zarpazo.
    mesh.position.set((i - 1) * 0.52 - 0.5, 1.45 + (i - 1) * 0.10, 0);
    mesh.rotation.z = -0.38;
    group.add(mesh);
    return mesh;
  });
  return {
    group,
    update: (t, { victim, dir }) => {
      group.position.set(victim.x, 0, 0);
      group.scale.x = dir;
      marks.forEach((mesh, i) => {
        const open = grow(t - 6 - i * 4, 9);
        mesh.visible = open > 0;
        // Raja y se borra: detrás tiene que verse lo que quedó.
        stokeInk(mesh, Math.min(t, 24), open * Math.max(0, 1 - Math.max(0, t - 24 - i * 4) / 30));
      });
    },
  };
}

/** Máscara de luchador gigante que cae como un meteorito y se queda mirando. */
function giantMask(): PropView {
  const group = new THREE.Group();
  const mask = objectSheet('mascara', BEHIND, 1.5);
  const trail = liveInk('fuego', 5.0, 4.8, ['#ff58c8', '#5a0f7a', '#fff6e0'], BEHIND - 0.5, 6);
  group.add(trail);
  group.add(mask);
  return {
    group,
    update: (t, { victim }) => {
      const fall = Math.min(1, t / 38) ** 2.4;
      group.position.set(victim.x, 0, 0);
      mask.position.y = 7 - 5.2 * fall + (t > 38 ? Math.abs(Math.sin((t - 38) * 0.3)) * 0.3 * Math.max(0, 1 - (t - 38) / 30) : 0);
      const squash = t > 38 ? Math.max(0, 1 - (t - 38) / 14) * 0.16 : 0;
      mask.scale.set(1 + squash, 1 - squash, 1);
      mask.rotation.z = Math.sin(t * 0.04) * 0.05;
      trail.position.y = mask.position.y + 1.1;
      // La estela se apaga al caer: la máscara queda limpia, mirando.
      stokeInk(trail, t, t < 38 ? 1 : Math.max(0, 1 - (t - 38) / 22));
      trail.visible = t < 60;
    },
  };
}

/** Espíritu de la gran rana tomate: salta desde fuera del cuadro y se sienta encima. */
function toadSpirit(): PropView {
  const group = new THREE.Group();
  const toad = objectSheet('sapo', BEHIND, 1.5);
  const aura = liveInk('fuego', 6.2, 5.2, ['#4fd8a0', '#0c4a48', '#f0fff0'], BEHIND - 0.5, 9);
  const wave = liveInk('onda', 5.4, 2.2, ['#4fd8a0', '#0c4a48', '#f0fff0'], GROUND, 4);
  group.add(aura, toad, wave);
  return {
    group,
    update: (t, { victim }) => {
      const fall = Math.min(1, t / 34) ** 2.2;
      const after = Math.max(0, t - 34);
      group.position.set(victim.x, 0, 0);
      toad.position.y = 7.5 * (1 - fall);
      const squash = after > 0 ? Math.exp(-after * 0.11) * Math.cos(after * 0.45) * 0.3 : -0.12 * fall;
      const breath = Math.sin(t * 0.07) * 0.025;
      toad.scale.set(1 + squash - breath, 1 - squash + breath, 1);
      aura.position.y = toad.position.y + 1.7;
      stokeInk(aura, t, 0.55 + Math.sin(t * 0.09) * 0.12);
      wave.visible = after > 0 && after < 46;
      wave.position.y = 0.4;
      stokeInk(wave, t, Math.max(0, 1 - after / 46));
    },
  };
}

const BUILDERS: Readonly<Record<FatalityProp, (shelf: Shelf) => PropView>> = {
  yinyang: yinYangSeal, 'rayo-ocular': eyeBeam, cuervos: crowSwarm, bambu: bamboo, estampida: stampede,
  lanza: lightSpear, tentaculos: abyssTentacles, campana: skyBell, palma: palmMark, crater,
  columna: fallingColumn, berimbau: giantBerimbau, zarpas: clawMarks, mascara: giantMask, sapo: toadSpirit,
};
export const createFatalityProp = (kind: FatalityProp, shelf: Shelf): PropView => BUILDERS[kind](shelf);
