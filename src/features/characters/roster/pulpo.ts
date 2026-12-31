import * as T from '../../animation/techniques';
import { BF, DD, FF, HK, HP, LK, LP, QCB, QCB2, QCF, QCF2, buildCombos, buildMoves, down } from '../moveFactory';
import type { Character } from '../types';


export const pulpo: Character = {
  id: 'pulpo', name: 'Maestro Andre', style: 'Jiu-Jitsu Tradicional',
  motto: 'Todo estilo termina en el suelo.',
  stats: { health: 1180, walkSpeed: 0.037, dashSpeed: 0.13, guardRecovery: 0.22, power: 1.08 },
  palette: { primary: '#14785c', secondary: '#f3efe6', aura: '#c05cff' },
  moves: buildMoves({
    normals: {
      lp: ['Ventosa Rápida', T.jab(0.84, 0.06)],
      hp: ['Látigo de Tentáculo', T.whipStrike(0.12), { startup: 12, damage: 78 }],
      lk: ['De Ashi Barai', T.lowKick(0.9)],
      hk: ['Patada del Dragón', T.highKick(1.0, 1.45)],
      fhp: ['Báculo Descendente', T.hammer(), { damage: 100 }],
      bhp: ['Báculo Giratorio', T.backfist(), { damage: 90 }],
      fhk: ['Ola Rompiente', T.whipStrike(-0.1)],
      bhk: ['Coz de Tinta', T.backKick(1.04, 0.85)],
      dlp: ['Ventosa Baja', T.lowPunch(0.8)],
      dhp: ['Géiser', T.uppercut(0.12), { damage: 112 }],
      dlk: ['Resaca', T.crouchKick(0.94)],
      dhk: ['Barrida Abisal', T.sweep(1.06), { damage: 70 }],
    },
    aerials: { ap: ['Báculo en Picada', T.airPunch()], ak: ['Medusa', T.airKick(0.94, 0.5)] },
    throws: { 'throw-f': ['Seoi Nage', T.grabForward(), { damage: 155 }], 'throw-b': ['Tomoe Nage', T.grabBack(), { damage: 165 }] },
    enders: [
      ['Azote Múltiple', T.flurry({ x: 1.1, y: 1.2, w: 1.1, h: 0.7, rot: 0 }), { hits: 2, active: 14, damage: 115 }],
      ['Palma del Kraken', T.doublePalm(0.96), { push: [0.18, 0.1] }],
      ['Remolino', T.spinKick(1.04, 1.35)],
    ],
    specials: [
      { name: 'Esfera de Tinta', technique: T.cast(), motion: QCF('LP'), shortcut: 'N', effect: { kind: 'proyectil', projectile: 'tinta', speed: 0.11 }, frames: [16, 4, 26], damage: 90 },
      { name: 'Abrazo de Ocho Brazos', technique: T.whipStrike(0.0), motion: BF('HP'), shortcut: 'F', effect: { kind: 'agarre' }, frames: [10, 36, 28], damage: 185, tuning: { drive: [0.03, 0] } },
      { name: 'Marea de Tentáculos', technique: T.flurry({ x: 1.15, y: 1.1, w: 1.2, h: 0.9, rot: 0 }), motion: FF('HP'), shortcut: 'D', effect: { kind: 'golpe' }, frames: [12, 40, 20], damage: 165, tuning: { hits: 4, drive: [0.03, 0] } },
      { name: 'Escudo Adaptativo (Desvío)', technique: T.parryStance(), motion: QCB('LP'), shortcut: 'B', effect: { kind: 'parry', window: 24, strikes: false }, frames: [3, 24, 18], damage: 140 },
      { name: 'Llave de Brazo Voladora', technique: T.grabForward(), motion: DD('LP'), shortcut: 'DF', effect: { kind: 'agarre' }, frames: [9, 46, 26], damage: 180 },
      { name: 'Triángulo del Ancla', technique: T.whipStrike(0.0), motion: QCB('HP'), shortcut: 'DB', effect: { kind: 'agarre' }, frames: [12, 46, 26], damage: 172, tuning: { drive: [0.03, 0] } },
    ],
    super: { name: 'Ocho Lecciones a la Vez', motion: QCF2('LP'), technique: T.flurry({ x: 1.15, y: 1.1, w: 1.3, h: 1.0, rot: 0 }), hits: 8, tuning: { damage: 185 } },
    ultimate: { name: 'Pergamino del Origen', tagline: 'Conozco todos tus golpes. Los guardé yo.', technique: T.whipStrike(0.1), hits: 8 },
    hidden: {
      name: 'Marea del Fin del Mundo', tagline: 'Te enseñaré el fondo.', hint: 'Abajo y atrás, dos veces. Cierra con el puño fuerte.', motion: QCB2('HP'), technique: T.whipStrike(0.0), duration: 320,
      steps: [
        { at: 0, attacker: 'victory', victim: 'dizzy', victimTo: [1.8, 0], prop: 'tentaculos', shake: 0.5, camera: 'lejos', caption: 'MAREA DEL FIN DEL MUNDO' },
        { at: 62, attacker: 'victory', victim: 'held', victimTo: [1.8, 1.5], blood: 35, shake: 0.6, camera: 'victima' },
        { at: 100, attacker: 'victory', victim: 'hit-mid', victimTo: [1.2, 0.1], blood: 45, shake: 1, xray: true, camera: 'normal' },
        { at: 134, attacker: 'super', victim: 'held', victimTo: [1.2, 0.5], blood: 40, shake: 0.7, camera: 'orbita' },
        { at: 184, attacker: 'throw-f', victim: 'held', victimTo: [0.7, 1.5], camera: 'bajo' },
        { at: 218, attacker: 'throw-f', victim: 'down', victimTo: [1.4, 0], blood: 50, shake: 1.1, prop: 'crater', camera: 'cenital' },
        { at: 262, attacker: 'ult', victim: 'whirl', victimTo: [2.9, 0.7], blood: 95, shake: 1.4, xray: true, camera: 'normal' },
      ],
    },
  }),
  combos: buildCombos([
    { name: 'Doble Ventosa', inputs: [LP, LP], moveIds: ['lp', 'dlp'] },
    { name: 'Corriente Marina', inputs: [LP, HP, HP], moveIds: ['lp', 'hp', 'end1'] },
    { name: 'Remolino Abisal', inputs: [LK, HK, HK], moveIds: ['lk', 'hk', 'end3'] },
    { name: 'Lección de Humildad', inputs: [LP, LK, HP, HK], moveIds: ['lp', 'lk', 'bhp', 'end2'] },
    { name: 'Resaca Mortal', inputs: [down('LK'), down('HK')], moveIds: ['dlk', 'dhk'] },
  ]),
  fatalities: [
    {
      id: 'fatal1', name: 'Abrazo del Abismo', description: 'Tentáculos gigantes salen del suelo, trituran al rival y se lo llevan.',
      command: [['D'], ['D'], ['D'], ['HP']], duration: 340,
      steps: [
        { at: 0, attacker: 'victory', victim: 'dizzy', victimTo: [2.0, 0], camera: 'rostro', caption: 'ABRAZO DEL ABISMO' },
        { at: 60, attacker: 'sp4', victim: 'dizzy', prop: 'tentaculos', shake: 0.7, camera: 'lejos' },
        { at: 105, attacker: 'victory', victim: 'held', victimTo: [2.0, 1.2], blood: 40, shake: 0.5, camera: 'victima' },
        { at: 138, attacker: 'fat1' },
        { at: 160, victim: 'folded', victimTo: [2.0, 1.4], blood: 120, sever: ['brazo-a', 'brazo-b'], shake: 1, camera: 'victima' },
        { at: 200, victim: 'held', victimTo: [2.0, 1.3], blood: 160, sever: ['muslo-a', 'muslo-b'], shake: 1.2, camera: 'orbita' },
        { at: 245, attacker: 'victory', victim: 'launched', victimTo: [2.0, -2.2], blood: 120, camera: 'normal' },
        { at: 285, attacker: 'idle', victimHidden: true, camera: 'bajo' },
      ],
    },
    {
      id: 'fatal2', name: 'Sumisión Suprema', description: 'Cadena de proyecciones y una llave que dobla la columna del revés.',
      command: [['F'], ['F'], ['F'], ['LP']], duration: 340,
      steps: [
        { at: 0, attacker: 'run', attackerTo: [0.5, 0], victim: 'dizzy', victimTo: [0.7, 0], camera: 'cerca', caption: 'SUMISIÓN SUPREMA' },
        { at: 28, attacker: 'throw-b', victim: 'held', victimTo: [0.4, 1.3], camera: 'normal' },
        { at: 62, attacker: 'throw-b', victim: 'down', victimTo: [-1.0, 0], sever: ['antebrazo-b'], blood: 80, shake: 1, camera: 'normal' },
        { at: 100, attacker: 'throw-f', victim: 'held', victimTo: [0.5, 1.4], camera: 'bajo' },
        { at: 132, victim: 'down', victimTo: [1.1, 0], sever: ['muslo-b'], blood: 90, shake: 1.1, camera: 'cenital' },
        { at: 175, attacker: 'fat2', victim: 'held', victimTo: [0.9, 0.7], camera: 'cerca' },
        { at: 205, victim: 'folded', victimTo: [0.9, 0.7], blood: 220, sever: ['cabeza'], shake: 1.4, camera: 'victima' },
        { at: 265, attacker: 'victory', victim: 'down', victimTo: [1.2, 0], blood: 40, camera: 'lejos' },
      ],
    },
  ],
};
