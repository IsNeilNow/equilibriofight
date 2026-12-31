import * as T from '../../animation/techniques';
import { BF, DD, FF, HK, HP, LK, LP, QCB, QCF, QCF2, buildCombos, buildMoves, down } from '../moveFactory';
import type { Character } from '../types';


export const tigre: Character = {
  id: 'tigre', name: 'Ryder', style: 'Pencak Silat Harimau',
  motto: 'El suelo también es mío.',
  stats: { health: 1000, walkSpeed: 0.05, dashSpeed: 0.168, guardRecovery: 0.17, power: 1.01 },
  palette: { primary: '#a81a34', secondary: '#ffd21f', aura: '#3ad8f0' },
  moves: buildMoves({
    normals: {
      lp: ['Uña Rápida', T.jab(0.84, 0.08), { startup: 5, damage: 31 }],
      hp: ['Zarpazo', T.claw(), { damage: 76 }],
      lk: ['Talón al Muslo', T.lowKick(0.92)],
      hk: ['Tendangan', T.highKick(1.0, 1.2), { damage: 86 }],
      fhp: ['Garra Descendente', T.claw(0.02, 0.86), { damage: 98 }],
      bhp: ['Sikut', T.elbow(0.2), { damage: 80, startup: 11 }],
      fhk: ['Salto de la Maleza', T.flyingKnee(), { drive: [0.05, 0] }],
      bhk: ['Coletazo', T.backKick(1.0, 0.8), { damage: 98 }],
      dlp: ['Zarpa Baja', T.lowPunch(0.84), { damage: 30 }],
      dhp: ['Garra Ascendente', T.risingElbow(), { damage: 112 }],
      dlk: ['Rastreo', T.crouchKick(0.96), { damage: 37 }],
      dhk: ['Sapuan', T.sweep(1.06), { damage: 70, startup: 10 }],
    },
    aerials: { ap: ['Caída con Garras', T.airPunch(), { damage: 66 }], ak: ['Salto Nocturno', T.airKick(0.98, 0.58)] },
    throws: { 'throw-f': ['Presa al Cuello', T.grabForward()], 'throw-b': ['Tijera Guntingan', T.scissors(), { damage: 142 }] },
    enders: [
      ['Doble Zarpa', T.claw(0.1, 0.94), { damage: 106 }],
      ['Garra a la Luna', T.risingElbow(), { damage: 106, push: [0.05, 0.25] }],
      ['Terkam', T.pounce(), { damage: 112, push: [0.16, 0.12] }],
    ],
    specials: [
      { name: 'Tres Heridas', technique: T.cast(), motion: QCF('HP'), shortcut: 'N', effect: { kind: 'proyectil', projectile: 'zarpazo', speed: 0.155 }, frames: [13, 4, 25], damage: 82 },
      { name: 'Salto del Harimau', technique: T.pounce(), motion: BF('HP'), shortcut: 'F', effect: { kind: 'golpe' }, frames: [12, 16, 22], damage: 132, tuning: { drive: [0.11, 0] } },
      { name: 'Tijera de la Selva', technique: T.scissors(), motion: QCB('LK'), shortcut: 'D', effect: { kind: 'golpe' }, frames: [11, 14, 22], damage: 118, tuning: { level: 'bajo', drive: [0.07, 0] } },
      { name: 'Ojo que Acecha', technique: T.parryStance(), motion: DD('LP'), shortcut: 'B', effect: { kind: 'parry', window: 14, strikes: true }, frames: [6, 16, 26], damage: 128 },
      { name: 'Cuatro Patas', technique: T.risingElbow(), motion: FF('HP'), shortcut: 'DF', effect: { kind: 'golpe' }, frames: [14, 28, 24], damage: 136, tuning: { drive: [0.12, 0], push: [0.06, 0.24] } },
      { name: 'Piting: Quiebra Brazos', technique: T.grabForward(), motion: QCB('HP'), shortcut: 'DB', effect: { kind: 'agarre' }, frames: [9, 40, 26], damage: 158 },
    ],
    super: { name: 'Mil Garras', motion: QCF2('HP'), technique: T.flurry({ x: 0.88, y: 1.15, w: 0.8, h: 0.95, rot: 0 }), hits: 11, tuning: { damage: 155 } },
    ultimate: { name: 'La Noche Tiene Rayas', tagline: 'No corras. Le gusta.', technique: T.flurry({ x: 0.88, y: 1.15, w: 0.75, h: 0.9, rot: 0 }), hits: 12 },
    hidden: {
      name: 'Siete Tigres', tagline: 'Dicen que en la montaña hay siete. Era uno solo, muy rápido.', hint: 'Abajo y adelante, dos veces, y la uña ligera.', motion: QCF2('LP'), technique: T.pounce(), duration: 296,
      steps: [
        { at: 0, attacker: 'crouch', victim: 'dizzy', victimTo: [1.3, 0], attackerTo: [0, 0], camera: 'rostro', caption: 'SIETE TIGRES' },
        { at: 44, attacker: 'sp2', attackerTo: [0.7, 0], victim: 'hit-high', victimTo: [1.3, 0], blood: 40, shake: 0.6, camera: 'cerca', prop: 'zarpas' },
        { at: 74, attacker: 'super', victim: 'hit-mid', blood: 40, shake: 0.7, xray: true, camera: 'victima' },
        { at: 112, attacker: 'super', victim: 'hit-high', blood: 45, shake: 0.7, camera: 'orbita' },
        { at: 150, attacker: 'dhp', victim: 'launched', victimTo: [1.5, 1.9], blood: 40, shake: 0.8, camera: 'bajo' },
        { at: 196, attacker: 'charge', victim: 'launched', victimTo: [1.6, 0.8], camera: 'normal' },
        { at: 222, attacker: 'end3', victim: 'whirl', victimTo: [3.0, 0.7], blood: 100, shake: 1.5, xray: true, camera: 'normal' },
      ],
    },
  }),
  combos: buildCombos([
    { name: 'Uña y Garra', inputs: [LP, HP], moveIds: ['lp', 'hp'] },
    { name: 'Tres Marcas', inputs: [LP, LP, HP], moveIds: ['lp', 'hp', 'end1'] },
    { name: 'De la Hierba', inputs: [down('LP'), HP], moveIds: ['dlp', 'end2'] },
    { name: 'Cacería', inputs: [LP, HP, LP, HP], moveIds: ['lp', 'hp', 'bhp', 'end3'] },
    { name: 'Sombra y Cola', inputs: [HP, LK, HK], moveIds: ['hp', 'lk', 'hk'] },
  ]),
  fatalities: [
    {
      id: 'fatal1', name: 'Marca del Harimau', description: 'Tres garras gigantes rajan el aire. Y lo que haya en medio.',
      command: [['F'], ['D'], ['B'], ['HP']], duration: 318,
      steps: [
        { at: 0, attacker: 'crouch', victim: 'dizzy', victimTo: [1.2, 0], attackerTo: [0.2, 0], camera: 'rostro', caption: 'MARCA DEL HARIMAU' },
        { at: 56, attacker: 'sp2', attackerTo: [0.6, 0], victim: 'hit-high', victimTo: [1.2, 0], blood: 70, shake: 0.8, camera: 'cerca' },
        { at: 96, attacker: 'end1', victim: 'hit-mid', blood: 80, shake: 0.9, sever: ['brazo-b'], xray: true, camera: 'victima' },
        { at: 138, attacker: 'fat1', victim: 'held', victimTo: [1.2, 0.3], prop: 'zarpas', camera: 'bajo' },
        { at: 156, victim: 'held', sever: ['todo'], blood: 250, shake: 1.8, camera: 'normal', caption: '¡RAAAJ!' },
        { at: 212, attacker: 'victory', camera: 'lejos' },
      ],
    },
    {
      id: 'fatal2', name: 'La Presa', description: 'Se lanza al cuello desde la maleza y se lleva el trofeo.',
      command: [['D'], ['F'], ['D'], ['LP']], duration: 314,
      steps: [
        { at: 0, attacker: 'crouch', victim: 'dizzy', victimTo: [1.4, 0], attackerTo: [0, 0], camera: 'normal', caption: 'LA PRESA' },
        { at: 50, attacker: 'end3', attackerTo: [0.8, 0], victim: 'down', victimTo: [1.4, 0], blood: 90, shake: 1.1, camera: 'cenital' },
        { at: 92, attacker: 'sp3', victim: 'down', blood: 70, shake: 0.7, xray: true, camera: 'victima' },
        { at: 126, attacker: 'fat2', victim: 'down', sever: ['pierna-a', 'brazo-a'], blood: 110, shake: 1.0, camera: 'cenital' },
        { at: 166, attacker: 'end2', victim: 'down', sever: ['cabeza'], blood: 240, shake: 1.5, camera: 'bajo', caption: '¡GRAAA!' },
        { at: 214, attacker: 'victory', camera: 'lejos' },
      ],
    },
  ],
};
