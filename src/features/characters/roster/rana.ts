import * as T from '../../animation/techniques';
import { BF, DD, FF, HK, HP, LK, LP, QCB, QCB2, QCF, QCF2, buildCombos, buildMoves, down, fwd } from '../moveFactory';
import type { Character } from '../types';

export const rana: Character = {
  id: 'rana', name: 'Neil', style: 'Sumo',
  motto: 'El círculo no perdona a quien retrocede.',
  stats: { health: 1100, walkSpeed: 0.038, dashSpeed: 0.158, guardRecovery: 0.2, power: 1.0 },
  palette: { primary: '#e2401c', secondary: '#ffe3b0', aura: '#46e0a4' },
  moves: buildMoves({
    normals: {
      lp: ['Tsuppari Corto', T.jab(0.9, 0.04), { damage: 34, startup: 7 }],
      hp: ['Oshi de Pantano', T.palmStrike(1.0), { damage: 84, startup: 11 }],
      lk: ['Ketaguri', T.lowKick(0.8), { damage: 42 }],
      hk: ['Pisotón de Pantano', T.hipCheck(), { damage: 98, startup: 15, level: 'overhead' }],
      fhp: ['Morote Zuki', T.doublePalm(0.98), { damage: 106 }],
      bhp: ['Harite', T.hook('r', 0.2), { damage: 84, startup: 11 }],
      fhk: ['Shiko: Pisada del Dohyo', T.stomp(), { damage: 104 }],
      bhk: ['Gaburi: Panzazo al Frente', T.shoulderRush(), { damage: 92, drive: [0.05, 0] }],
      dlp: ['Palma Baja', T.lowPunch(0.86), { damage: 30 }],
      dhp: ['Nodowa', T.uppercut(0.16), { damage: 122, startup: 9 }],
      dlk: ['Rastrillo de Lodo', T.crouchKick(0.84)],
      dhk: ['Susoharai', T.sweep(0.94), { damage: 66 }],
    },
    aerials: { ap: ['Panzazo', T.airPunch(), { damage: 80 }], ak: ['Sentón de Nenúfar', T.airKick(0.84, 0.55), { damage: 84 }] },
    throws: { 'throw-f': ['Uwatenage', T.grabForward(), { damage: 145 }], 'throw-b': ['Utchari', T.suplex(), { damage: 160 }] },
    enders: [
      ['Oshidashi', T.doublePalm(1.0), { damage: 114, push: [0.17, 0.1] }],
      ['Nodowa al Cielo', T.uppercut(0.24), { damage: 116, push: [0.04, 0.26] }],
      ['Tachiai Final', T.shoulderRush(), { damage: 126 }],
    ],
    specials: [
      { name: 'Puñado de Sal', technique: T.cast(), motion: QCF('HP'), shortcut: 'N', effect: { kind: 'proyectil', projectile: 'sal', speed: 0.135 }, frames: [15, 4, 25], damage: 86 },
      { name: 'Tachiai', technique: T.shoulderRush(), motion: BF('HP'), shortcut: 'F', effect: { kind: 'golpe' }, frames: [12, 18, 24], damage: 138, tuning: { drive: [0.16, 0], push: [0.18, 0.1] } },
      { name: 'Cien Palmas', technique: T.flurry({ x: 0.98, y: 1.1, w: 0.8, h: 0.6, rot: 0 }), motion: FF('LP'), shortcut: 'B', effect: { kind: 'golpe' }, frames: [9, 36, 18], damage: 132, tuning: { hits: 7, drive: [0.04, 0] } },
      { name: 'Lengüetazo', technique: T.tongueLash(), motion: DD('HP'), shortcut: 'D', effect: { kind: 'agarre' }, frames: [13, 34, 28], damage: 148 },
      { name: 'Salto del Nenúfar', technique: T.stomp(), motion: DD('HK'), shortcut: 'DF', effect: { kind: 'golpe' }, frames: [20, 24, 28], damage: 152, tuning: { level: 'overhead', drive: [0.06, 0] } },
      { name: 'Tsuridashi', technique: T.bearHug(), motion: QCB('HP'), shortcut: 'DB', effect: { kind: 'agarre' }, frames: [9, 42, 28], damage: 182 },
    ],
    super: { name: 'Mil Palmas del Yokozuna', motion: QCF2('HP'), technique: T.flurry({ x: 0.98, y: 1.1, w: 0.9, h: 0.9, rot: 0 }), hits: 9, tuning: { drive: [0.095, 0], damage: 190 } },
    ultimate: { name: 'Diluvio de la Rana Tomate', tagline: 'El cielo también cae.', technique: T.shoulderRush(), hits: 6 },
    hidden: {
      name: 'Kawazu Gake', tagline: 'Una llave con mi nombre.', hint: 'Abajo y atrás, dos veces, y la palma ligera.', motion: QCB2('LP'), technique: T.suplex(), duration: 312,
      steps: [
        { at: 0, attacker: 'shiko', victim: 'dizzy', victimTo: [1.0, 0], camera: 'rostro', caption: 'KAWAZU GAKE' },
        { at: 52, attacker: 'sp2', attackerTo: [0.3, 0], victim: 'hit-mid', victimTo: [1.0, 0], blood: 30, shake: 0.9, camera: 'normal' },
        { at: 82, attacker: 'super', victim: 'hit-high', victimTo: [0.95, 0.05], blood: 45, shake: 0.8, xray: true, camera: 'cerca' },
        { at: 126, attacker: 'dhp', victim: 'launched', victimTo: [0.7, 2.4], blood: 35, shake: 0.8, camera: 'bajo' },
        { at: 160, attacker: 'sp4', victim: 'held', victimTo: [0.6, 0.5], camera: 'cerca' },
        { at: 196, attacker: 'oculto', victim: 'whirl', victimTo: [0.2, 1.2], prop: 'sapo', camera: 'orbita' },
        { at: 232, victim: 'folded', victimTo: [-0.8, 0.05], blood: 95, shake: 1.8, xray: true, prop: 'crater', camera: 'victima' },
        { at: 266, attacker: 'shiko', victim: 'down', victimTo: [-1.4, 0], camera: 'normal' },
      ],
    },
  }),
  combos: buildCombos([
    { name: 'Entrada al Círculo', inputs: [LP, HP], moveIds: ['lp', 'hp'] },
    { name: 'Fuera del Dohyo', inputs: [LP, LP, HP], moveIds: ['lp', 'dlp', 'end1'] },
    { name: 'De la Garganta al Cielo', inputs: [down('LP'), HP], moveIds: ['dlp', 'end2'] },
    { name: 'Banzuke Mayor', inputs: [LP, HP, LP, HP], moveIds: ['lp', 'hp', 'bhp', 'end3'] },
    { name: 'Sal en la Herida', inputs: [fwd('HP'), HK], moveIds: ['fhp', 'end3'] },
    { name: 'Pie de Junco', inputs: [LK, HK], moveIds: ['lk', 'hk'] },
  ]),
  fatalities: [
    {
      id: 'fatal1', name: 'Hora de Comer', description: 'La lengua agarra la cabeza. Lo demás se queda en el suelo.',
      command: [['B'], ['F'], ['F'], ['LP']], duration: 356,
      steps: [
        { at: 0, attacker: 'taunt', victim: 'dizzy', victimTo: [1.45, 0], camera: 'rostro', caption: 'HORA DE COMER' },
        { at: 58, attacker: 'fat1', victim: 'dizzy', camera: 'normal' },
        { at: 80, victim: 'held', victimTo: [1.4, 0.08], blood: 30, shake: 0.4, camera: 'cerca' },
        { at: 104, victim: 'held', victimTo: [1.3, 0.12], blood: 60, shake: 0.7, xray: true, camera: 'victima' },
        { at: 134, attacker: 'sp4', victim: 'headless', victimTo: [1.45, 0], sever: ['cabeza'], blood: 190, shake: 1.5, camera: 'normal', caption: '¡GLUP!' },
        { at: 200, attacker: 'taunt', camera: 'rostro' },
        { at: 268, attacker: 'shiko', camera: 'lejos' },
      ],
    },
    {
      id: 'fatal2', name: 'Lluvia de Una Sola Rana', description: 'Salta hasta perderse de vista. Cuando baja, ya no hay rival.',
      command: [['D'], ['D'], ['B'], ['HK']], duration: 340,
      steps: [
        { at: 0, attacker: 'shiko', victim: 'dizzy', victimTo: [1.3, 0], camera: 'normal', caption: 'LLUVIA DE UN SOLO SAPO' },
        { at: 66, attacker: 'sp2', attackerTo: [0.35, 0], victim: 'hit-belly', blood: 40, shake: 0.8, xray: true, camera: 'cerca' },
        { at: 104, victim: 'down', victimTo: [1.5, 0], camera: 'victima' },
        { at: 128, attacker: 'fat2', attackerTo: [1.5, 0], prop: 'sapo', camera: 'bajo' },
        { at: 172, victim: 'down', sever: ['todo'], blood: 260, shake: 2.2, prop: 'crater', camera: 'normal', caption: '¡PLAF!' },
        { at: 236, attacker: 'victory', camera: 'lejos' },
      ],
    },
  ],
};
