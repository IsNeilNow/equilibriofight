import * as T from '../../animation/techniques';
import { BF, DD, HK, HP, LK, LP, QCB, QCF, QCF2, buildCombos, buildMoves, down } from '../moveFactory';
import type { Character } from '../types';


export const ajolote: Character = {
  id: 'ajolote', name: 'La Muerte Rosa', style: 'Lucha libre mexicana',
  motto: 'Me quitas un brazo y me sale otro.',
  stats: { health: 980, walkSpeed: 0.048, dashSpeed: 0.166, guardRecovery: 0.2, power: 0.97 },
  palette: { primary: '#19b9c4', secondary: '#ffd21f', aura: '#ff58c8' },
  moves: buildMoves({
    normals: {
      lp: ['Manotazo al Pecho', T.jab(0.8, 0.1), { startup: 5, damage: 29 }],
      hp: ['Raquetazo', T.cross(0.9, 0.02), { damage: 72 }],
      lk: ['Patada a la Espinilla', T.lowKick(0.82)],
      hk: ['Patada Voladora', T.dropkick(), { damage: 94, startup: 14, level: 'medio' }],
      fhp: ['Lazo al Cuello', T.clothesline(), { damage: 98, level: 'alto' }],
      bhp: ['Codazo de Tercera Cuerda', T.elbow(0.2), { damage: 78 }],
      fhk: ['Tijeras Voladoras', T.flyingSideKick(), { drive: [0.05, 0] }],
      bhk: ['Aleta Giratoria', T.backKick(1.02, 1.0), { damage: 94 }],
      dlp: ['Piquete', T.lowPunch(0.78)],
      dhp: ['Tope de Resorte', T.headbutt(), { damage: 104 }],
      dlk: ['Chapuzón', T.crouchKick(0.9)],
      dhk: ['Barrida de Canal', T.sweep(1.0), { damage: 62 }],
    },
    aerials: { ap: ['Plancha', T.airPunch(), { damage: 70 }], ak: ['Tope Suicida', T.dive(0.6), { damage: 78 }] },
    throws: { 'throw-f': ['Quebradora con Giro', T.grabForward(), { damage: 132 }], 'throw-b': ['Huracarrana', T.hurricanrana(), { damage: 148 }] },
    enders: [
      ['Tope con Vuelo', T.dive(), { damage: 104, drive: [0.06, 0] }],
      ['Resorte Final', T.uppercut(0.3), { damage: 102, push: [0.04, 0.26] }],
      ['Tornillo', T.corkscrew(), { damage: 112, push: [0.16, 0.13], drive: [0.06, 0] }],
    ],
    specials: [
      { name: 'Ola de Xochimilco', technique: T.cast(), motion: QCF('HP'), shortcut: 'N', effect: { kind: 'proyectil', projectile: 'ola', speed: 0.125 }, frames: [15, 4, 25], damage: 84 },
      { name: 'Tope entre Cuerdas', technique: T.dive(), motion: BF('HP'), shortcut: 'F', effect: { kind: 'golpe' }, frames: [13, 18, 24], damage: 136, tuning: { drive: [0.115, 0] } },
      { name: 'Tornillo del Canal', technique: T.corkscrew(), motion: QCB('HK'), shortcut: 'D', effect: { kind: 'golpe' }, frames: [11, 22, 24], damage: 138, tuning: { hits: 3, drive: [0.06, 0] } },
      { name: 'La Ajolotina', technique: T.hurricanrana(), motion: DD('LP'), shortcut: 'B', effect: { kind: 'agarre' }, frames: [8, 34, 26], damage: 158 },
      { name: 'Moonsault de Medianoche', technique: T.dive(0.8), motion: DD('HK'), shortcut: 'DF', effect: { kind: 'golpe' }, frames: [18, 24, 28], damage: 150, tuning: { level: 'overhead', drive: [0.055, 0] } },
      { name: 'Beso de la Muerte (DDT)', technique: T.grabForward(), motion: QCB('HP'), shortcut: 'DB', effect: { kind: 'agarre' }, frames: [8, 40, 28], damage: 172 },
    ],
    super: { name: 'Tres Caídas', motion: QCF2('HP'), technique: T.flurry({ x: 0.86, y: 1.15, w: 0.8, h: 0.95, rot: 0 }), hits: 7, tuning: { damage: 160 } },
    ultimate: { name: 'Sin Límite de Tiempo', tagline: '¡Lucharáaan!', technique: T.flurry({ x: 0.86, y: 1.15, w: 0.75, h: 0.9, rot: 0 }), hits: 10 },
    hidden: {
      name: 'Máscara contra Cabellera', tagline: 'Hoy no pierde la de la máscara.', hint: 'Abajo y adelante, dos veces, y el manotazo.', motion: QCF2('LP'), technique: T.corkscrew(), duration: 304,
      steps: [
        { at: 0, attacker: 'victory', victim: 'dizzy', victimTo: [1.0, 0], attackerTo: [0.2, 0], camera: 'rostro', caption: 'MÁSCARA CONTRA CABELLERA', prop: 'mascara' },
        { at: 52, attacker: 'fhp', victim: 'hit-high', blood: 30, shake: 0.6, camera: 'cerca' },
        { at: 86, attacker: 'hk', victim: 'hit-mid', blood: 35, shake: 0.7, xray: true, camera: 'victima' },
        { at: 122, attacker: 'dhp', victim: 'launched', victimTo: [0.9, 2.1], blood: 35, shake: 0.7, camera: 'bajo' },
        { at: 164, attacker: 'sp4', victim: 'whirl', victimTo: [0.7, 1.2], camera: 'orbita' },
        { at: 192, victim: 'folded', victimTo: [0.9, 0.05], blood: 60, shake: 1.2, xray: true, camera: 'cerca' },
        { at: 226, attacker: 'charge', victim: 'launched', victimTo: [1.0, 0.8], camera: 'normal' },
        { at: 248, attacker: 'end3', victim: 'whirl', victimTo: [2.9, 0.7], blood: 95, shake: 1.5, xray: true, camera: 'normal' },
      ],
    },
  }),
  combos: buildCombos([
    { name: 'Primera Caída', inputs: [LP, HP], moveIds: ['lp', 'hp'] },
    { name: 'Segunda Caída', inputs: [LP, LP, HP], moveIds: ['lp', 'hp', 'end1'] },
    { name: 'Resorte', inputs: [down('LP'), HP], moveIds: ['dlp', 'end2'] },
    { name: 'Tercera Caída', inputs: [LP, HP, LP, HP], moveIds: ['lp', 'hp', 'bhp', 'end3'] },
    { name: 'Rudo contra Técnico', inputs: [HP, LK, HK], moveIds: ['hp', 'lk', 'hk'] },
  ]),
  fatalities: [
    {
      id: 'fatal1', name: 'Desde la Tercera', description: 'Una máscara gigante baja del cielo y La Muerte Rosa cae con ella.',
      command: [['D'], ['B'], ['F'], ['HP']], duration: 326,
      steps: [
        { at: 0, attacker: 'victory', victim: 'dizzy', victimTo: [1.1, 0], attackerTo: [0.1, 0], camera: 'normal', caption: 'DESDE LA TERCERA' },
        { at: 56, attacker: 'jump-f', attackerTo: [0.6, 2.4], victim: 'dizzy', camera: 'bajo' },
        { at: 92, attacker: 'fat1', attackerTo: [0.7, 0], victim: 'down', victimTo: [1.2, 0], blood: 110, shake: 1.3, xray: true, camera: 'victima' },
        { at: 134, attacker: 'taunt', attackerTo: [0.1, 0], victim: 'down', prop: 'mascara', camera: 'bajo' },
        { at: 176, victim: 'down', sever: ['todo'], blood: 250, shake: 1.8, camera: 'victima', caption: '¡TRES!' },
        { at: 224, attacker: 'victory', camera: 'lejos' },
      ],
    },
    {
      id: 'fatal2', name: 'Regeneración', description: 'Se arranca un brazo, pega con él... y le sale otro. Al rival no.',
      command: [['B'], ['B'], ['D'], ['LP']], duration: 316,
      steps: [
        { at: 0, attacker: 'taunt', victim: 'dizzy', victimTo: [0.9, 0], attackerTo: [0.4, 0], camera: 'rostro', caption: 'REGENERACIÓN' },
        { at: 54, attacker: 'hp', victim: 'hit-high', blood: 60, shake: 0.7, camera: 'cerca' },
        { at: 70, attacker: 'fat2' },
        { at: 86, victim: 'maimed', sever: ['brazo-a'], blood: 110, shake: 1.0, camera: 'victima' },
        { at: 122, attacker: 'hk', victim: 'hit-mid', sever: ['brazo-b'], blood: 110, shake: 1.0, xray: true, camera: 'cerca' },
        { at: 160, attacker: 'sp4', victim: 'whirl', victimTo: [0.9, 1.0], camera: 'orbita' },
        { at: 188, victim: 'headless', victimTo: [1.3, 0], sever: ['cabeza'], blood: 240, shake: 1.6, camera: 'normal', caption: '¡Y NO LE CRECE!' },
        { at: 232, attacker: 'victory', camera: 'lejos' },
      ],
    },
  ],
};
