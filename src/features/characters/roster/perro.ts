import * as T from '../../animation/techniques';
import { BF, DD, FF, HK, HP, LK, LP, QCB, QCF, QCF2, buildCombos, buildMoves, down } from '../moveFactory';
import type { Character } from '../types';


export const perro: Character = {
  id: 'perro', name: 'Zac', style: 'Boxeo / Kickboxing',
  motto: 'Menos filosofía. Más ganchos.',
  stats: { health: 1060, walkSpeed: 0.044, dashSpeed: 0.15, guardRecovery: 0.18, power: 1.02 },
  palette: { primary: '#c21b34', secondary: '#f3f3f3', aura: '#ffe33d' },
  moves: buildMoves({
    normals: {
      lp: ['Jab', T.jab(0.82, 0.12), { startup: 5, damage: 34 }],
      hp: ['Cruzado', T.cross(0.92, 0.14), { damage: 82, startup: 10 }],
      lk: ['Pisotón al Pie', T.lowKick(0.78)],
      hk: ['Volado de Derecha', T.hook('r', 0.2), { startup: 13, damage: 92 }],
      fhp: ['Gancho de Gacela', T.hook('l', 0.24), { damage: 104, drive: [0.05, 0] }],
      bhp: ['Gancho de Zurda', T.hook('l', 0.18), { damage: 86, startup: 11 }],
      fhk: ['Bolo', T.uppercut(0.2), { drive: [0.03, 0] }],
      bhk: ['Gancho en Retirada', T.hook('l', 0.18), { drive: [-0.028, 0] }],
      dlp: ['Golpe al Cuerpo', T.lowPunch(0.78), { damage: 32 }],
      dhp: ['Gancho de K.O.', T.uppercut(0.2), { damage: 125, startup: 8 }],
      dlk: ['Gancho al Hígado', T.lowPunch(0.72), { level: 'medio', damage: 42 }],
      dhk: ['Volado a las Piernas', T.sweep(0.9)],
    },
    aerials: { ap: ['Superman Punch', T.airPunch(), { damage: 72 }], ak: ['Gancho Volador', T.airPunch(), { damage: 74 }] },
    throws: { 'throw-f': ['Contra las Cuerdas', T.grabForward()], 'throw-b': ['Costal al Suelo', T.grabBack()] },
    enders: [
      ['Gancho Demoledor', T.hook('r', 0.16), { damage: 115 }],
      ['Upper Final', T.uppercut(0.28), { damage: 115, push: [0.04, 0.26] }],
      ['Derecha de Hierro', T.cross(1.0, 0.16), { damage: 120, push: [0.17, 0.12] }],
    ],
    specials: [
      { name: 'Guante Fantasma', technique: T.cross(0.98, 0.1), motion: QCF('HP'), shortcut: 'N', effect: { kind: 'proyectil', projectile: 'guante', speed: 0.14 }, frames: [14, 4, 26], damage: 88 },
      { name: 'Esquiva y Gancho de K.O.', technique: T.uppercut(0.34), motion: QCB('HP'), shortcut: 'D', effect: { kind: 'parry', window: 12, strikes: true }, frames: [8, 14, 30], damage: 150, tuning: { push: [0.04, 0.27] } },
      { name: 'Metralla de Barrio', technique: T.flurry({ x: 0.8, y: 1.3, w: 0.65, h: 0.55, rot: 0 }), motion: BF('LP'), shortcut: 'F', effect: { kind: 'golpe' }, frames: [9, 38, 18], damage: 160, tuning: { hits: 7, drive: [0.04, 0] } },
      { name: 'Mordida de Acero', technique: T.headbutt(), motion: DD('LP'), shortcut: 'B', effect: { kind: 'agarre' }, frames: [8, 30, 26], damage: 145 },
      { name: 'Péndulo de Barrio', technique: T.uppercut(0.2), motion: QCB('LP'), shortcut: 'DB', effect: { kind: 'golpe' }, frames: [15, 26, 22], damage: 146, tuning: { hits: 2, drive: [0.05, 0] } },
      { name: 'Uno, Dos, Dormido', technique: T.cross(0.98, 0.1), motion: FF('HP'), shortcut: 'DF', effect: { kind: 'golpe' }, frames: [10, 30, 24], damage: 150, tuning: { hits: 3, drive: [0.075, 0], push: [0.05, 0.24] } },
    ],
    super: { name: 'Costillar Roto', motion: QCF2('HP'), technique: T.flurry({ x: 0.8, y: 1.15, w: 0.75, h: 0.9, rot: 0 }), hits: 9, tuning: { damage: 160 } },
    ultimate: { name: 'Doce Asaltos en Uno', tagline: 'Suena la campana.', technique: T.flurry({ x: 0.8, y: 1.2, w: 0.7, h: 0.8, rot: 0 }), hits: 10 },
    hidden: {
      name: 'Asalto Trece', tagline: 'Nadie contó hasta trece. Hasta hoy.', hint: 'Abajo y adelante, dos veces. El último golpe es el jab.', motion: QCF2('LP'), technique: T.uppercut(0.3), duration: 300,
      steps: [
        { at: 0, attacker: 'taunt', victim: 'dizzy', victimTo: [0.9, 0], attackerTo: [0.3, 0], camera: 'rostro', caption: 'ASALTO TRECE' },
        { at: 44, attacker: 'super', victim: 'hit-mid', blood: 35, shake: 0.5, camera: 'cerca' },
        { at: 70, attacker: 'super', victim: 'hit-high', blood: 35, shake: 0.6, xray: true, camera: 'victima' },
        { at: 100, attacker: 'sp3', victim: 'hit-mid', blood: 35, shake: 0.6, camera: 'orbita' },
        { at: 136, attacker: 'end1', victim: 'hit-high', blood: 40, shake: 0.7, xray: true, camera: 'cerca' },
        { at: 168, attacker: 'dhp', victim: 'launched', victimTo: [1.0, 2.6], blood: 45, shake: 0.9, prop: 'campana', camera: 'bajo' },
        { at: 214, attacker: 'charge', victim: 'launched', victimTo: [0.9, 0.7], camera: 'normal' },
        { at: 238, attacker: 'end2', victim: 'whirl', victimTo: [2.8, 0.7], blood: 95, shake: 1.5, xray: true, camera: 'normal' },
      ],
    },
  }),
  combos: buildCombos([
    { name: 'Uno-Dos', inputs: [LP, HP], moveIds: ['lp', 'hp'] },
    { name: 'Uno-Dos-Gancho', inputs: [LP, LP, HP], moveIds: ['lp', 'hp', 'end1'] },
    { name: 'Hígado y Mentón', inputs: [down('LP'), HP], moveIds: ['dlp', 'end2'] },
    { name: 'Noqueo Técnico', inputs: [LP, HP, LP, HP], moveIds: ['lp', 'hp', 'bhp', 'end3'] },
    { name: 'Esquina Holandesa', inputs: [HP, LK, HK], moveIds: ['hp', 'lk', 'hk'] },
  ]),
  fatalities: [
    {
      id: 'fatal1', name: 'Campana Final', description: 'Un upper que manda al rival al cielo... y a la campana del ring.',
      command: [['F'], ['D'], ['F'], ['HP']], duration: 330,
      steps: [
        { at: 0, attacker: 'taunt', victim: 'dizzy', victimTo: [0.9, 0], attackerTo: [0.4, 0], camera: 'cerca', caption: 'CAMPANA FINAL' },
        { at: 60, attacker: 'fat1', victim: 'dizzy', camera: 'bajo', prop: 'campana' },
        { at: 73, victim: 'launched', victimTo: [1.2, 3.2], blood: 90, shake: 1, xray: true },
        { at: 112, attacker: 'victory', victim: 'folded', victimTo: [1.2, 3.1], sever: ['cabeza'], blood: 150, shake: 1.4, camera: 'victima', caption: '¡GONG!' },
        { at: 165, attacker: 'victory', victim: 'launched', victimTo: [1.4, 0.1], camera: 'normal' },
        { at: 200, attacker: 'victory', victim: 'down', victimTo: [1.4, 0], sever: ['brazo-a', 'brazo-b'], blood: 180, shake: 1.2, camera: 'lejos' },
      ],
    },
    {
      id: 'fatal2', name: 'Pera Loca', description: 'Usa la cabeza del rival como pera de boxeo hasta romperla.',
      command: [['B'], ['D'], ['B'], ['LP']], duration: 320,
      steps: [
        { at: 0, attacker: 'run', attackerTo: [0.5, 0], victim: 'dizzy', victimTo: [0.72, 0], camera: 'cerca', caption: 'PERA LOCA' },
        { at: 30, attacker: 'sp3', victim: 'hit-high', blood: 30, shake: 0.4, camera: 'cerca' },
        { at: 52, attacker: 'sp3', victim: 'hit-high', blood: 40, shake: 0.5, xray: true },
        { at: 74, victim: 'hit-mid', blood: 40, shake: 0.5 },
        { at: 98, attacker: 'sp3', victim: 'hit-high', blood: 50, shake: 0.6, camera: 'orbita', xray: true },
        { at: 126, victim: 'hit-high', blood: 60, shake: 0.7 },
        { at: 131, attacker: 'fat2' },
        { at: 165, victim: 'dizzy', camera: 'cerca' },
        { at: 178, victim: 'headless', victimTo: [1.15, 0], sever: ['cabeza'], blood: 240, shake: 1.5, camera: 'normal' },
        { at: 215, attacker: 'victory', victimTo: [2.4, 0], blood: 80, shake: 0.6, camera: 'lejos' },
      ],
    },
  ],
};
