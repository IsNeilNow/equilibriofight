import * as T from '../../animation/techniques';
import { BF, DD, FF, HK, HP, LK, LP, QCB, QCF, QCF2, buildCombos, buildMoves, down } from '../moveFactory';
import type { Character } from '../types';


export const oso: Character = {
  id: 'oso', name: 'Adán', style: 'Lucha grecorromana',
  motto: 'Si te abrazo, se acabó.',
  stats: { health: 1130, walkSpeed: 0.036, dashSpeed: 0.128, guardRecovery: 0.21, power: 1.02 },
  palette: { primary: '#1f63d8', secondary: '#f3f3ee', aura: '#4fa8ff' },
  moves: buildMoves({
    normals: {
      lp: ['Zarpa de Control', T.jab(0.84, 0.06), { damage: 36, startup: 7 }],
      hp: ['Antebrazo de Mármol', T.forearm(), { damage: 88, startup: 12 }],
      lk: ['Paso Pesado', T.lowKick(0.74), { damage: 44 }],
      hk: ['Cadera de Granito', T.hipCheck(), { damage: 96, startup: 14, level: 'medio' }],
      fhp: ['Mazo de Olimpia', T.hammer(), { damage: 112 }],
      bhp: ['Gancho al Cuello', T.hook('r', 0.2), { damage: 88 }],
      fhk: ['Rodilla de Coloso', T.knee(0), { drive: [0.045, 0] }],
      bhk: ['Pechazo', T.shoulderRush(), { damage: 98, drive: [0.05, 0] }],
      dlp: ['Manotazo Bajo', T.lowPunch(0.8), { damage: 32 }],
      dhp: ['Alzada de Titán', T.uppercut(0.14), { damage: 128, startup: 10 }],
      dlk: ['Rastrillo', T.crouchKick(0.82)],
      dhk: ['Entrada a las Piernas', T.sweep(0.96), { damage: 72, drive: [0.05, 0] }],
    },
    aerials: { ap: ['Plancha de Oso', T.airPunch(), { damage: 78 }], ak: ['Codazo de Roca', T.airKick(0.84, 0.55), { damage: 80 }] },
    throws: { 'throw-f': ['Volteo de Cintura', T.grabForward(), { damage: 145 }], 'throw-b': ['Suplé Clásico', T.suplex(), { damage: 165 }] },
    enders: [
      ['Carga de Hombro', T.shoulderRush(), { damage: 118 }],
      ['Alzada al Cielo', T.uppercut(0.24), { damage: 118, push: [0.04, 0.26] }],
      ['Mazo Final', T.hammer(), { damage: 126, push: [0.16, 0.12] }],
    ],
    specials: [
      { name: 'Disco Olímpico', technique: T.cast(), motion: QCF('HP'), shortcut: 'N', effect: { kind: 'proyectil', projectile: 'disco', speed: 0.12 }, frames: [17, 4, 27], damage: 96 },
      { name: 'Abrazo de Oso', technique: T.bearHug(), motion: QCB('HP'), shortcut: 'D', effect: { kind: 'agarre' }, frames: [9, 34, 26], damage: 170 },
      { name: 'Embestida de Tapiz', technique: T.shoulderRush(), motion: BF('LP'), shortcut: 'F', effect: { kind: 'golpe' }, frames: [15, 16, 24], damage: 140, tuning: { drive: [0.1, 0] } },
      { name: 'Suplé de Volcán', technique: T.suplex(), motion: DD('LP'), shortcut: 'B', effect: { kind: 'agarre' }, frames: [8, 38, 28], damage: 185 },
      { name: 'Carga del Bombero', technique: T.suplex(), motion: FF('HP'), shortcut: 'DF', effect: { kind: 'agarre' }, frames: [10, 46, 28], damage: 178, tuning: { drive: [0.05, 0] } },
      { name: 'Muralla de Pelo', technique: T.headbutt(), motion: QCB('LP'), shortcut: 'DB', effect: { kind: 'parry', window: 20, strikes: true }, frames: [6, 26, 26], damage: 138 },
    ],
    super: { name: 'Derrumbe de Columnas', motion: QCF2('HP'), technique: T.flurry({ x: 0.8, y: 1.15, w: 0.8, h: 0.95, rot: 0 }), hits: 6, tuning: { damage: 185 } },
    ultimate: { name: 'El Peso del Olimpo', tagline: 'Nadie se levanta de aquí.', technique: T.flurry({ x: 0.8, y: 1.15, w: 0.75, h: 0.9, rot: 0 }), hits: 8 },
    hidden: {
      name: 'Invierno Eterno', tagline: 'El oso no hibernó. Te estaba esperando.', hint: 'Abajo y adelante, dos veces, y la zarpa ligera.', motion: QCF2('LP'), technique: T.suplex(), duration: 306,
      steps: [
        { at: 0, attacker: 'taunt', victim: 'dizzy', victimTo: [0.9, 0], attackerTo: [0.3, 0], camera: 'rostro', caption: 'INVIERNO ETERNO' },
        { at: 46, attacker: 'sp2', victim: 'held', victimTo: [0.55, 0.12], blood: 25, shake: 0.5, camera: 'cerca' },
        { at: 72, victim: 'held', blood: 40, shake: 0.7, xray: true, camera: 'victima' },
        { at: 104, attacker: 'dhp', victim: 'launched', victimTo: [0.8, 2.5], blood: 35, shake: 0.8, camera: 'bajo' },
        { at: 148, attacker: 'throw-b', victim: 'whirl', victimTo: [0.4, 1.3], camera: 'orbita' },
        { at: 176, victim: 'folded', victimTo: [-0.9, 0.1], blood: 60, shake: 1.2, xray: true, camera: 'cerca' },
        { at: 222, attacker: 'super', victim: 'launched', victimTo: [0.9, 0.7], prop: 'columna', camera: 'normal' },
        { at: 246, attacker: 'end3', victim: 'whirl', victimTo: [2.7, 0.6], blood: 95, shake: 1.6, xray: true, camera: 'normal' },
      ],
    },
  }),
  combos: buildCombos([
    { name: 'Control de Brazo', inputs: [LP, HP], moveIds: ['lp', 'hp'] },
    { name: 'Tapiz Caliente', inputs: [LP, LP, HP], moveIds: ['lp', 'hp', 'end1'] },
    { name: 'De Abajo al Cielo', inputs: [down('LP'), HP], moveIds: ['dlp', 'end2'] },
    { name: 'Diez Puntos', inputs: [LP, HP, LP, HP], moveIds: ['lp', 'hp', 'bhp', 'end3'] },
    { name: 'Cadera Rota', inputs: [HP, LK, HK], moveIds: ['hp', 'lk', 'hk'] },
  ]),
  fatalities: [
    {
      id: 'fatal1', name: 'Abrazo Final', description: 'Un abrazo que cruje hasta partir al rival en dos.',
      command: [['F'], ['B'], ['F'], ['HP']], duration: 326,
      steps: [
        { at: 0, attacker: 'taunt', victim: 'dizzy', victimTo: [0.85, 0], attackerTo: [0.4, 0], camera: 'cerca', caption: 'ABRAZO FINAL' },
        { at: 56, attacker: 'sp2', victim: 'held', victimTo: [0.5, 0.16], camera: 'cerca' },
        { at: 84, victim: 'held', blood: 45, shake: 0.6, xray: true, camera: 'victima' },
        { at: 116, attacker: 'block', victim: 'held', blood: 70, shake: 0.9, xray: true },
        { at: 152, attacker: 'fat1', victim: 'folded', victimTo: [0.5, 0.3], sever: ['brazo-a', 'brazo-b'], blood: 120, shake: 1.2, camera: 'rostro', caption: '¡CRAC!' },
        { at: 196, victim: 'launched', victimTo: [1.4, 0.3], sever: ['todo'], blood: 220, shake: 1.5, camera: 'normal' },
        { at: 236, attacker: 'victory', camera: 'lejos' },
      ],
    },
    {
      id: 'fatal2', name: 'Templo en Ruinas', description: 'Un suplé desde lo alto y, encima, la columna.',
      command: [['D'], ['D'], ['F'], ['LP']], duration: 336,
      steps: [
        { at: 0, attacker: 'run', attackerTo: [0.5, 0], victim: 'dizzy', victimTo: [0.7, 0], camera: 'normal', caption: 'TEMPLO EN RUINAS' },
        { at: 34, attacker: 'throw-b', victim: 'held', victimTo: [0.5, 0.4], camera: 'cerca' },
        { at: 66, victim: 'folded', victimTo: [-0.9, 0.05], blood: 90, shake: 1.3, xray: true, camera: 'victima' },
        { at: 112, attacker: 'taunt', victim: 'down', victimTo: [1.2, 0], camera: 'bajo', prop: 'columna' },
        { at: 130, attacker: 'fat2' },
        { at: 158, victim: 'down', sever: ['cabeza', 'pierna-a', 'pierna-b'], blood: 230, shake: 1.8, camera: 'victima', caption: '¡DERRUMBE!' },
        { at: 210, attacker: 'victory', camera: 'lejos' },
      ],
    },
  ],
};
