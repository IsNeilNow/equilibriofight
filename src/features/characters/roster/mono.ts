import * as T from '../../animation/techniques';
import { BF, DD, HK, HP, LK, LP, QCB, QCF, QCF2, buildCombos, buildMoves, down } from '../moveFactory';
import type { Character } from '../types';


export const mono: Character = {
  id: 'mono', name: 'Marc', style: 'Capoeira',
  motto: 'Parece baile. Hasta que duele.',
  stats: { health: 1000, walkSpeed: 0.054, dashSpeed: 0.17, guardRecovery: 0.15, power: 1.05 },
  palette: { primary: '#1fa14a', secondary: '#f6f6f0', aura: '#b9f23a' },
  moves: buildMoves({
    normals: {
      lp: ['Galopante', T.jab(0.8, 0.1), { startup: 5, damage: 27 }],
      hp: ['Cotovelada', T.elbow(), { damage: 66, startup: 10 }],
      lk: ['Bênção', T.frontKick(0.96, 1.0), { damage: 40 }],
      hk: ['Martelo', T.highKick(1.0, 1.45), { damage: 88, startup: 12 }],
      fhp: ['Telefone', T.doublePalm(0.86), { damage: 88 }],
      bhp: ['Godeme', T.backfist(), { damage: 76 }],
      fhk: ['Aú Batido', T.cartwheel(), { damage: 104, drive: [0.09, 0] }],
      bhk: ['Meia Lua de Compasso', T.compass(), { damage: 104, startup: 15 }],
      dlp: ['Dedo no Chão', T.lowPunch(0.78)],
      dhp: ['Bananeira', T.handstandKick(), { damage: 104 }],
      dlk: ['Chapa Baixa', T.crouchKick(0.94)],
      dhk: ['Rasteira', T.sweep(1.04), { damage: 64, startup: 10 }],
    },
    aerials: { ap: ['Asfixiante', T.airPunch()], ak: ['Voo do Morcego', T.airKick(1.0, 0.6), { damage: 76 }] },
    throws: { 'throw-f': ['Tesoura', T.scissors(), { active: 34 }], 'throw-b': ['Cabeçada', T.grabBack()] },
    enders: [
      ['Armada', T.spinKick(1.02, 1.35), { damage: 100 }],
      ['Meia Lua Final', T.compass(1.3), { damage: 102, push: [0.05, 0.25] }],
      ['Parafuso', T.cycloneKick(2), { damage: 106, push: [0.16, 0.13], drive: [0.045, 0] }],
    ],
    specials: [
      { name: 'Coco Rodado', technique: T.throwWave(), motion: QCF('HK'), shortcut: 'N', effect: { kind: 'proyectil', projectile: 'coco', speed: 0.15 }, frames: [14, 4, 24], damage: 78 },
      { name: 'Aú de Fogo', technique: T.cartwheel(), motion: BF('LK'), shortcut: 'F', effect: { kind: 'golpe' }, frames: [11, 20, 20], damage: 126, tuning: { drive: [0.085, 0], hits: 2 } },
      { name: 'Roda Viva', technique: T.cycloneKick(4), motion: QCB('HK'), shortcut: 'B', effect: { kind: 'golpe' }, frames: [10, 32, 20], damage: 150, tuning: { hits: 4, drive: [0.05, 0] } },
      { name: 'Esquiva e Compasso', technique: T.compass(1.2), motion: DD('LK'), shortcut: 'D', effect: { kind: 'parry', window: 13, strikes: true }, frames: [8, 14, 28], damage: 132 },
      { name: 'S Dobrado', technique: T.handstandKick(), motion: QCB('LK'), shortcut: 'DB', effect: { kind: 'golpe' }, frames: [11, 28, 24], damage: 138, tuning: { hits: 2, level: 'bajo', drive: [0.045, 0], push: [0.05, 0.24] } },
      { name: 'Folha Seca', technique: T.flipKick(), motion: DD('HK'), shortcut: 'DF', effect: { kind: 'golpe' }, frames: [9, 18, 26], damage: 124, tuning: { push: [0.04, 0.26], drive: [0.04, 0] } },
    ],
    super: { name: 'São Bento Grande', motion: QCF2('HK'), technique: T.flurry({ x: 0.92, y: 1.2, w: 0.85, h: 0.9, rot: 0 }), hits: 9, tuning: { damage: 150 } },
    ultimate: { name: 'Roda sin Salida', tagline: 'Suena el berimbau.', technique: T.flurry({ x: 0.92, y: 1.2, w: 0.8, h: 0.85, rot: 0 }), hits: 11 },
    hidden: {
      name: 'Último Toque', tagline: 'El que escucha la canción completa ya perdió.', hint: 'Abajo y adelante, dos veces, y la patada ligera.', motion: QCF2('LK'), technique: T.compass(), drive: 0.08, duration: 300,
      steps: [
        { at: 0, attacker: 'idle', victim: 'dizzy', victimTo: [1.0, 0], attackerTo: [0.2, 0], camera: 'rostro', caption: 'ÚLTIMO TOQUE', prop: 'berimbau' },
        { at: 48, attacker: 'fhk', victim: 'hit-high', blood: 30, shake: 0.5, camera: 'cerca' },
        { at: 82, attacker: 'end1', victim: 'hit-mid', blood: 35, shake: 0.6, xray: true, camera: 'victima' },
        { at: 116, attacker: 'dhp', victim: 'launched', victimTo: [0.9, 1.6], blood: 35, shake: 0.7, camera: 'bajo' },
        { at: 158, attacker: 'end3', victim: 'whirl', victimTo: [0.9, 1.2], blood: 45, shake: 0.8, camera: 'orbita' },
        { at: 204, attacker: 'charge', victim: 'launched', victimTo: [1.0, 0.8], camera: 'normal' },
        { at: 230, attacker: 'bhk', victim: 'whirl', victimTo: [2.9, 0.7], blood: 95, shake: 1.5, xray: true, camera: 'normal' },
      ],
    },
  }),
  combos: buildCombos([
    { name: 'Entrada', inputs: [LP, HP], moveIds: ['lp', 'hp'] },
    { name: 'Llamada y Respuesta', inputs: [LP, LP, HK], moveIds: ['lp', 'hp', 'end1'] },
    { name: 'Del Suelo al Sol', inputs: [down('LP'), HK], moveIds: ['dlp', 'end2'] },
    { name: 'Roda Completa', inputs: [LP, HP, LP, HK], moveIds: ['lp', 'hp', 'bhp', 'end3'] },
    { name: 'Paso de Bahía', inputs: [HP, LK, HK], moveIds: ['hp', 'lk', 'hk'] },
  ]),
  fatalities: [
    {
      id: 'fatal1', name: 'Compás Mortal', description: 'Una vuelta de talón tan limpia que la cabeza sigue girando sola.',
      command: [['B'], ['F'], ['D'], ['HK']], duration: 320,
      steps: [
        { at: 0, attacker: 'idle', victim: 'dizzy', victimTo: [0.95, 0], attackerTo: [0.4, 0], camera: 'cerca', caption: 'COMPÁS MORTAL', prop: 'berimbau' },
        { at: 60, attacker: 'end1', victim: 'hit-high', blood: 60, shake: 0.7, camera: 'bajo' },
        { at: 98, attacker: 'dhk', victim: 'hit-leg', blood: 60, shake: 0.7, sever: ['pierna-b', 'pie-b'], camera: 'victima' },
        { at: 146, attacker: 'fat1', victim: 'dizzy', camera: 'cerca' },
        { at: 163, victim: 'whirl', victimTo: [1.3, 0.3], sever: ['cabeza'], blood: 240, shake: 1.6, xray: true, camera: 'victima', caption: '¡AXÉ!' },
        { at: 214, attacker: 'victory', victim: 'down', victimTo: [1.8, 0], blood: 80, camera: 'lejos' },
      ],
    },
    {
      id: 'fatal2', name: 'Cuerda de Berimbau', description: 'Estira la cuerda del berimbau y toca una nota con el rival en medio.',
      command: [['D'], ['B'], ['D'], ['LK']], duration: 322,
      steps: [
        { at: 0, attacker: 'taunt', victim: 'dizzy', victimTo: [1.0, 0], attackerTo: [0.3, 0], camera: 'normal', caption: 'CUERDA DE BERIMBAU' },
        { at: 44, attacker: 'sp1', victim: 'held', victimTo: [1.1, 0.3], prop: 'berimbau', camera: 'bajo' },
        { at: 92, attacker: 'end2', victim: 'held', blood: 60, shake: 0.8, xray: true, camera: 'cerca' },
        { at: 112, attacker: 'fat2' },
        { at: 134, victim: 'held', sever: ['brazo-a', 'pierna-a'], blood: 130, shake: 1.2, camera: 'victima', caption: '¡TOIN!' },
        { at: 178, attacker: 'end3', victim: 'whirl', victimTo: [1.2, 0.5], sever: ['todo'], blood: 230, shake: 1.6, camera: 'normal' },
        { at: 226, attacker: 'victory', camera: 'lejos' },
      ],
    },
  ],
};
