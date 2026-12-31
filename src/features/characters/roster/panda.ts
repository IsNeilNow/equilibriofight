import * as T from '../../animation/techniques';
import { BF, DD, HK, HP, LK, LP, QCB, QCB2, QCF, QCF2, buildCombos, buildMoves, down, fwd } from '../moveFactory';
import type { Character } from '../types';

export const panda: Character = {
  id: 'panda', name: 'Pam Pam', style: 'Kung Fu / Tai Chi',
  motto: 'La montaña no empuja. Espera.',
  stats: { health: 1060, walkSpeed: 0.036, dashSpeed: 0.13, guardRecovery: 0.24, power: 1.03 },
  palette: { primary: '#33a02e', secondary: '#f2f2ec', aura: '#7dff4a' },
  moves: buildMoves({
    normals: {
      lp: ['Palma de Rocío', T.jab(0.84, 0.06)],
      hp: ['Palma del Bambú', T.palm(0.94)],
      lk: ['Paso de Garza', T.lowKick(0.84)],
      hk: ['Patada de la Rama Alta', T.highKick(0.96, 1.4), { startup: 14 }],
      fhp: ['Palma que Cae', T.hammer()],
      bhp: ['Manos de Nube', T.palm(0.92)],
      fhk: ['Pisotón de la Montaña', T.stomp(), { level: 'bajo', damage: 92 }],
      bhk: ['Látigo Simple', T.palm(0.96)],
      dlp: ['Aguja al Fondo del Mar', T.lowPunch(0.76)],
      dhp: ['Gallo de Oro', T.uppercut(0.1)],
      dlk: ['Serpiente que Baja', T.crouchKick(0.94)],
      dhk: ['Barrida del Río', T.sweep(1.0)],
    },
    aerials: { ap: ['Palma de Lluvia', T.airPunch()], ak: ['Panda en Caída', T.airKick(0.94, 0.5), { damage: 76 }] },
    throws: { 'throw-f': ['Empuje de Nube', T.doublePalm(0.8)], 'throw-b': ['Rodar el Tronco', T.grabBack()] },
    enders: [
      ['Empujar Montañas', T.doublePalm(0.94), { push: [0.2, 0.08], damage: 105 }],
      ['Panza de Buda', T.shoulderRush(), { drive: [0.05, 0] }],
      ['Loto Ascendente', T.uppercut(0.2), { push: [0.04, 0.24] }],
    ],
    specials: [
      { name: 'Onda del Tao', technique: T.cast(), motion: QCF('HP'), shortcut: 'N', effect: { kind: 'proyectil', projectile: 'onda', speed: 0.09 }, frames: [17, 4, 26], damage: 95 },
      { name: 'Espejo de Agua (Desvío)', technique: T.parryStance(), motion: QCB('LP'), shortcut: 'B', effect: { kind: 'parry', window: 26, strikes: false }, frames: [3, 26, 18], damage: 130 },
      { name: 'Terremoto Sereno', technique: T.stomp(), motion: DD('LK'), shortcut: 'D', effect: { kind: 'golpe' }, frames: [18, 5, 26], damage: 110, tuning: { level: 'bajo', push: [0.05, 0.16] } },
      { name: 'Tronco Rodante', technique: T.shoulderRush(), motion: BF('LK'), shortcut: 'F', effect: { kind: 'golpe' }, frames: [15, 14, 22], damage: 120, tuning: { drive: [0.12, 0], push: [0.16, 0.12] } },
      { name: 'Ceder y Devolver', technique: T.grabForward(), motion: QCB('HP'), shortcut: 'DB', effect: { kind: 'agarre' }, frames: [9, 34, 26], damage: 150 },
      { name: 'Grulla de Bambú', technique: T.flyingSideKick(), motion: DD('HK'), shortcut: 'DF', effect: { kind: 'golpe' }, frames: [14, 16, 24], damage: 126, tuning: { drive: [0.06, 0], push: [0.1, 0.2] } },
    ],
    super: { name: 'Río de Ocho Palmas', motion: QCF2('HP'), technique: T.flurry({ x: 0.95, y: 1.15, w: 0.9, h: 0.8, rot: 0 }), hits: 6 },
    ultimate: { name: 'Armonía de los Cinco Elementos', tagline: 'Respira. Ya terminó.', technique: T.doublePalm(1.0), hits: 5 },
    hidden: {
      name: 'La Montaña Despierta', tagline: 'Treinta años de silencio, en un solo golpe.', hint: 'Abajo y atrás, dos veces. La palma ligera lo despierta.', motion: QCB2('LP'), technique: T.doublePalm(1.0), duration: 310,
      steps: [
        { at: 0, attacker: 'charge', victim: 'held', victimTo: [1.4, 0.2], camera: 'rostro', caption: 'LA MONTAÑA DESPIERTA' },
        { at: 50, attacker: 'sp3', victim: 'launched', victimTo: [1.4, 0.9], blood: 30, shake: 0.9, camera: 'bajo', prop: 'crater' },
        { at: 92, attacker: 'end1', attackerTo: [0.6, 0], victim: 'hit-mid', victimTo: [0.95, 0.5], blood: 40, shake: 0.7, xray: true, camera: 'cerca' },
        { at: 126, attacker: 'super', victim: 'held', victimTo: [1.0, 0.4], blood: 40, shake: 0.6, camera: 'orbita' },
        { at: 176, attacker: 'end2', victim: 'launched', victimTo: [1.1, 1.8], blood: 45, shake: 0.8, camera: 'normal' },
        { at: 222, attacker: 'hp', victim: 'folded', victimTo: [1.1, 0.8], prop: 'palma', camera: 'cerca', xray: true },
        { at: 252, attacker: 'ult', victim: 'whirl', victimTo: [2.9, 0.6], blood: 95, shake: 1.4, camera: 'normal' },
      ],
    },
  }),
  combos: buildCombos([
    { name: 'Doble Rocío', inputs: [LP, LP], moveIds: ['lp', 'dlp'] },
    { name: 'Corriente Serena', inputs: [LP, HP, HP], moveIds: ['lp', 'hp', 'end1'] },
    { name: 'Rama y Raíz', inputs: [LK, down('LK'), HP], moveIds: ['lk', 'dlk', 'end3'] },
    { name: 'Avalancha de Bambú', inputs: [LP, LK, HK, fwd('HP')], moveIds: ['lp', 'lk', 'hk', 'end2'] },
    { name: 'Vaivén del Yin', inputs: [HP, HK], moveIds: ['hp', 'end1'] },
  ]),
  fatalities: [
    {
      id: 'fatal1', name: 'Bosque que Reclama', description: 'El bambú brota del suelo, atraviesa al rival y lo alza como ofrenda.',
      command: [['D'], ['D'], ['B'], ['LK']], duration: 320,
      steps: [
        { at: 0, attacker: 'taunt', victim: 'dizzy', victimTo: [1.8, 0], camera: 'normal', caption: 'BOSQUE QUE RECLAMA' },
        { at: 70, attacker: 'fat1', victim: 'dizzy', shake: 0.5, camera: 'bajo' },
        { at: 98, attacker: 'idle', victim: 'launched', prop: 'bambu', blood: 160, shake: 1.1, victimTo: [1.8, 1.35], camera: 'victima', xray: true },
        { at: 160, attacker: 'idle', victim: 'launched', victimTo: [1.8, 1.5], blood: 90, sever: ['brazo-a'], camera: 'orbita' },
        { at: 200, victim: 'launched', victimTo: [1.8, 1.45], sever: ['muslo-b'], blood: 90, shake: 0.8, camera: 'victima' },
        { at: 245, attacker: 'victory', victim: 'launched', victimTo: [1.8, 1.45], blood: 120, sever: ['cabeza'], shake: 1, camera: 'lejos' },
      ],
    },
    {
      id: 'fatal2', name: 'Palma de los Mil Latidos', description: 'Un toque suave. Tres segundos de silencio. Después, nada.',
      command: [['F'], ['B'], ['F'], ['HP']], duration: 340,
      steps: [
        { at: 0, attacker: 'run', attackerTo: [0.3, 0], victim: 'dizzy', victimTo: [1.0, 0], camera: 'cerca', caption: 'PALMA DE LOS MIL LATIDOS' },
        { at: 40, attacker: 'hp', victim: 'hit-mid', shake: 0.3, prop: 'palma', camera: 'cerca', xray: true },
        { at: 85, attacker: 'victory', victim: 'dizzy', camera: 'rostro' },
        { at: 150, attacker: 'victory', victim: 'held', blood: 30, shake: 0.5, camera: 'victima', xray: true },
        { at: 185, attacker: 'victory', victim: 'held', blood: 50, shake: 0.8, victimTo: [1.0, 0.4], xray: true },
        { at: 194, attacker: 'fat2' },
        { at: 215, victim: 'held', sever: ['todo'], blood: 280, shake: 1.5, camera: 'normal' },
        { at: 265, attacker: 'taunt', camera: 'bajo' },
      ],
    },
  ],
};
