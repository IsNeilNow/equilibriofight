import * as T from '../../animation/techniques';
import { BF, DD, FF, HK, HP, LK, LP, QCB, QCB2, QCF, QCF2, buildCombos, buildMoves, fwd } from '../moveFactory';
import type { Character } from '../types';


export const caballo: Character = {
  id: 'caballo', name: 'Tatti', style: 'Wushu / Changquan',
  motto: 'La línea recta también es belleza.',
  stats: { health: 1010, walkSpeed: 0.052, dashSpeed: 0.19, guardRecovery: 0.14, power: 1.05 },
  palette: { primary: '#c81f38', secondary: '#ffd21f', aura: '#ff8a2a' },
  moves: buildMoves({
    normals: {
      lp: ['Chongquan', T.jab(0.86, 0.04), { startup: 5 }],
      hp: ['Puño de Arco', T.cross(1.02, 0.06)],
      lk: ['Tantui', T.frontKick(1.04, 0.5)],
      hk: ['Patada de Estribo', T.backKick(1.08, 1.12), { startup: 12 }],
      fhp: ['Puño Hacha Pigua', T.hammer(), { drive: [0.03, 0] }],
      bhp: ['Látigo Trasero', T.backfist()],
      fhk: ['Doble Galope', T.flyingSideKick(), { drive: [0.09, 0] }],
      bhk: ['Coz de la Estepa', T.backKick(1.2, 1.1), { damage: 108, push: [0.19, 0.08] }],
      dlp: ['Palma que Enhebra', T.lowPunch(0.92)],
      dhp: ['Cañón al Cielo', T.uppercut(0.16)],
      dlk: ['Casco Bajo', T.crouchKick(1.0)],
      dhk: ['Barrida de Hierro', T.sweep(1.12)],
    },
    aerials: { ap: ['Puño del Halcón', T.airPunch()], ak: ['Patada del Viento', T.airKick(1.12, 0.6)] },
    throws: { 'throw-f': ['Arreo', T.grabForward()], 'throw-b': ['Desmonte', T.grabBack()] },
    enders: [
      ['Lanza Humana', T.cross(1.16, 0.04), { drive: [0.09, 0], push: [0.17, 0.08], damage: 105 }],
      ['Remolino Xuanfeng', T.spinKick(1.16, 1.45)],
      ['Embestida Corta', T.shoulderRush(), { drive: [0.07, 0] }],
    ],
    specials: [
      { name: 'Dragón de la Estepa', technique: T.cast(), motion: QCF('HP'), shortcut: 'N', effect: { kind: 'proyectil', projectile: 'dragon', speed: 0.15 }, frames: [15, 4, 26], damage: 92 },
      { name: 'Carga Imparable', technique: T.shoulderRush(), motion: BF('HP'), shortcut: 'F', effect: { kind: 'golpe' }, frames: [12, 18, 22], damage: 130, tuning: { drive: [0.19, 0], push: [0.18, 0.12] } },
      { name: 'Cien Puños Largos', technique: T.flurry({ x: 1.0, y: 1.25, w: 0.8, h: 0.5, rot: 0 }), motion: FF('LP'), shortcut: 'B', effect: { kind: 'golpe' }, frames: [9, 34, 18], damage: 145, tuning: { hits: 6, drive: [0.045, 0] } },
      { name: 'Salto de la Muralla', technique: T.flipKick(), motion: DD('LK'), shortcut: 'D', effect: { kind: 'golpe' }, frames: [7, 12, 30], damage: 118, tuning: { push: [0.04, 0.26] } },
      { name: 'Cola de Cometa', technique: T.sweep(1.1), motion: QCB('LK'), shortcut: 'DB', effect: { kind: 'golpe' }, frames: [12, 32, 24], damage: 140, tuning: { hits: 3, level: 'bajo', drive: [0.03, 0] } },
      { name: 'Estribos del Cielo', technique: T.dropkick(), motion: DD('HK'), shortcut: 'DF', effect: { kind: 'golpe' }, frames: [17, 20, 26], damage: 144, tuning: { level: 'overhead', drive: [0.075, 0] } },
    ],
    super: { name: 'Tormenta de Cien Cascos', motion: QCF2('HK'), technique: T.flurry({ x: 1.0, y: 1.2, w: 0.9, h: 0.8, rot: 0 }), hits: 8, tuning: { drive: [0.1, 0] } },
    ultimate: { name: 'Galope de Diez Mil Li', tagline: 'Que tiemble la estepa.', technique: T.shoulderRush(), hits: 7 },
    hidden: {
      name: 'La Última Amazona', tagline: 'La manada corre conmigo.', hint: 'Abajo y atrás, dos veces. Remata con el puño fuerte.', motion: QCB2('HP'), technique: T.shoulderRush(), duration: 300,
      steps: [
        { at: 0, attacker: 'victory', victim: 'dizzy', victimTo: [2.2, 0], prop: 'estampida', shake: 0.4, camera: 'lejos', caption: 'LA ÚLTIMA AMAZONA' },
        { at: 56, attacker: 'sp2', attackerTo: [1.2, 0], victim: 'hit-mid', victimTo: [0.9, 0.2], blood: 45, shake: 0.9, camera: 'cerca' },
        { at: 88, attacker: 'end1', victim: 'hit-high', blood: 30, shake: 0.6, xray: true, camera: 'victima' },
        { at: 116, attacker: 'sp4', victim: 'launched', victimTo: [0.9, 1.6], blood: 40, shake: 0.7, camera: 'bajo' },
        { at: 156, attacker: 'super', attackerTo: [1.2, 0.9], victim: 'held', victimTo: [0.9, 0.9], blood: 45, shake: 0.7, camera: 'orbita' },
        { at: 206, attacker: 'charge', attackerTo: [0.2, 0], victim: 'held', victimTo: [2.4, 1.0], camera: 'rostro' },
        { at: 238, attacker: 'end1', victim: 'folded', victimTo: [2.7, 0.9], prop: 'lanza', blood: 95, shake: 1.4, xray: true, camera: 'normal' },
      ],
    },
  }),
  combos: buildCombos([
    { name: 'Arco y Flecha', inputs: [LP, HP], moveIds: ['lp', 'hp'] },
    { name: 'Presión de Esquina', inputs: [LP, LP, HP], moveIds: ['lp', 'dlp', 'end1'] },
    { name: 'Galope Triple', inputs: [LK, HK, HK], moveIds: ['lk', 'hk', 'end2'] },
    { name: 'Changquan Mayor', inputs: [LP, HP, LK, HP], moveIds: ['lp', 'hp', 'lk', 'end3'] },
    { name: 'Ruptura', inputs: [fwd('HP'), HK], moveIds: ['fhp', 'end2'] },
  ]),
  fatalities: [
    {
      id: 'fatal1', name: 'Estampida de Ancestros', description: 'Una manada espectral cruza la arena y pasa por encima del rival.',
      command: [['B'], ['F'], ['F'], ['HK']], duration: 320,
      steps: [
        { at: 0, attacker: 'taunt', victim: 'dizzy', victimTo: [2.0, 0], camera: 'rostro', caption: 'ESTAMPIDA DE ANCESTROS' },
        { at: 65, attacker: 'fat1', victim: 'dizzy', prop: 'estampida', shake: 0.5, camera: 'lejos' },
        { at: 112, attacker: 'victory', victim: 'hit-high', blood: 70, sever: ['brazo-b'], shake: 1, victimTo: [2.3, 0.2], camera: 'normal' },
        { at: 128, attacker: 'victory', victim: 'down', blood: 90, sever: ['muslo-a'], shake: 1.2, victimTo: [2.4, 0], camera: 'victima' },
        { at: 165, attacker: 'victory', victim: 'down', blood: 160, sever: ['todo'], shake: 1.2, victimTo: [2.5, 0], camera: 'cenital' },
        { at: 230, attacker: 'idle', victim: 'down', camera: 'bajo', victimTo: [2.5, 0] },
      ],
    },
    {
      id: 'fatal2', name: 'Lanza de Luz', description: 'Forja una lanza de energía y la clava de lado a lado.',
      command: [['D'], ['B'], ['F'], ['HP']], duration: 310,
      steps: [
        { at: 0, attacker: 'dhp', victim: 'launched', victimTo: [2.0, 0.7], blood: 30, shake: 0.6, camera: 'normal', caption: 'LANZA DE LUZ' },
        { at: 45, attacker: 'charge', victim: 'held', victimTo: [2.4, 1.0], camera: 'orbita' },
        { at: 97, attacker: 'fat2' },
        { at: 120, victim: 'held', prop: 'lanza', victimTo: [2.4, 1.0], camera: 'normal' },
        { at: 136, victim: 'folded', victimTo: [2.7, 0.9], blood: 200, shake: 1.3, xray: true, camera: 'victima' },
        { at: 172, victim: 'folded', victimTo: [2.7, 0.9], sever: ['muslo-a', 'muslo-b'], blood: 150, shake: 1, camera: 'victima' },
        { at: 214, attacker: 'idle', victim: 'folded', victimTo: [2.7, 0.8], sever: ['cabeza'], blood: 90, camera: 'orbita' },
        { at: 250, attacker: 'victory', victim: 'folded', victimTo: [2.7, 0.7], camera: 'lejos' },
      ],
    },
  ],
};
