import * as T from '../../animation/techniques';
import { BF, DD, FF, HK, HP, LK, LP, QCB, QCF, QCF2, back, buildCombos, buildMoves } from '../moveFactory';
import type { Character } from '../types';


export const cuervo: Character = {
  id: 'cuervo', name: 'Kure', style: 'Muay Thai',
  motto: 'Ocho armas. Ningún aviso.',
  stats: { health: 980, walkSpeed: 0.043, dashSpeed: 0.15, guardRecovery: 0.15, power: 1.06 },
  palette: { primary: '#2f59c8', secondary: '#ffd21f', aura: '#7a6bff' },
  moves: buildMoves({
    normals: {
      lp: ['Mat Trong', T.jab(0.78, 0.12)],
      hp: ['Sok Ti', T.elbow(0.18), { startup: 9, damage: 78 }],
      lk: ['Teep', T.frontKick(1.08, 0.98), { push: [0.09, 0] }],
      hk: ['Te Khao Khwa', T.roundhouse(1.02, 1.35), { damage: 95 }],
      fhp: ['Codo Descendente', T.hammer(), { damage: 98 }],
      bhp: ['Sok Klap', T.backfist(), { damage: 88 }],
      fhk: ['Khao Loi', T.flyingKnee(), { drive: [0.07, 0] }],
      bhk: ['Cola de Cocodrilo', T.spinKick(1.06, 1.4)],
      dlp: ['Picotazo', T.lowPunch(0.72)],
      dhp: ['Sok Ngat', T.risingElbow(), { damage: 112 }],
      dlk: ['Te Tat', T.crouchKick(0.94)],
      dhk: ['Segadora', T.sweep(1.0), { damage: 68 }],
    },
    aerials: { ap: ['Codo en Picada', T.airPunch(), { damage: 66 }], ak: ['Rodilla Alada', T.airKick(0.9, 0.7)] },
    throws: { 'throw-f': ['Clinch y Rodilla', T.flurry({ x: 0.6, y: 1, w: 0.6, h: 1, rot: 0 }), { damage: 140 }], 'throw-b': ['Volteo de Bangkok', T.grabBack()] },
    enders: [
      ['Rodilla al Hígado', T.knee(0.05), { damage: 100 }],
      ['Codo Partecejas', T.risingElbow(), { push: [0.05, 0.22] }],
      ['Doble Tibia', T.roundhouse(1.06, 1.55), { damage: 108 }],
    ],
    specials: [
      { name: 'Plumas de Obsidiana', technique: T.cast(), motion: QCF('LP'), shortcut: 'N', effect: { kind: 'proyectil', projectile: 'plumas', speed: 0.17 }, frames: [12, 4, 24], damage: 80 },
      { name: 'Rodilla del Eclipse', technique: T.flyingKnee(), motion: FF('LK'), shortcut: 'F', effect: { kind: 'golpe' }, frames: [11, 12, 22], damage: 130, tuning: { drive: [0.14, 0], push: [0.08, 0.2] } },
      { name: 'Ocho Miembros', technique: T.flurry({ x: 0.68, y: 1.35, w: 0.6, h: 0.6, rot: 0 }), motion: BF('HP'), shortcut: 'B', effect: { kind: 'golpe' }, frames: [10, 30, 20], damage: 150, tuning: { hits: 5, drive: [0.03, 0] } },
      { name: 'Clinch de Sombras', technique: T.knee(0.1), motion: DD('HP'), shortcut: 'D', effect: { kind: 'agarre' }, frames: [9, 34, 28], damage: 155 },
      { name: 'Codo que Cae del Cielo', technique: T.flipKick(), motion: DD('LK'), shortcut: 'DF', effect: { kind: 'golpe' }, frames: [16, 20, 24], damage: 138, tuning: { level: 'overhead', drive: [0.06, 0] } },
      { name: 'Rompetroncos', technique: T.lowKick(0.94), motion: QCB('LK'), shortcut: 'DB', effect: { kind: 'golpe' }, frames: [11, 26, 22], damage: 128, tuning: { hits: 3, level: 'bajo', drive: [0.035, 0] } },
    ],
    super: { name: 'Danza de los Ocho Codos', motion: QCF2('HP'), technique: T.flurry({ x: 0.72, y: 1.3, w: 0.7, h: 0.8, rot: 0 }), hits: 8 },
    ultimate: { name: 'Noche de los Ocho Filos', tagline: 'Bangkok no olvida.', technique: T.flyingKnee(), hits: 8 },
    hidden: {
      name: 'Eclipse de Plumas Negras', tagline: 'La noche completa cabe en mis alas.', hint: 'Abajo y adelante, dos veces. Termina con la rodilla ligera.', motion: QCF2('LK'), technique: T.flyingKnee(), duration: 300,
      steps: [
        { at: 0, attacker: 'taunt', victim: 'dizzy', victimTo: [1.8, 0], prop: 'cuervos', camera: 'lejos', caption: 'ECLIPSE DE PLUMAS NEGRAS' },
        { at: 52, attacker: 'sp2', attackerTo: [1.0, 0.2], victim: 'hit-mid', victimTo: [0.9, 0.2], blood: 40, shake: 0.6, camera: 'cerca' },
        { at: 82, attacker: 'end1', attackerTo: [1.0, 0], victim: 'hit-high', blood: 30, shake: 0.5, xray: true, camera: 'victima' },
        { at: 108, attacker: 'super', victim: 'held', blood: 40, shake: 0.6, camera: 'orbita', victimTo: [0.9, 0.4] },
        { at: 160, attacker: 'dhp', victim: 'launched', victimTo: [0.9, 2.0], blood: 40, shake: 0.7, camera: 'bajo' },
        { at: 200, attacker: 'end3', attackerTo: [1.2, 1.4], victim: 'folded', victimTo: [0.8, 1.4], xray: true, blood: 50, shake: 0.8, camera: 'cerca' },
        { at: 238, attacker: 'fhk', attackerTo: [1.2, 0], victim: 'whirl', victimTo: [2.0, 0.1], blood: 90, shake: 1.3, camera: 'normal' },
      ],
    },
  }),
  combos: buildCombos([
    { name: 'Uno-Dos de Sombra', inputs: [LP, HP], moveIds: ['lp', 'hp'] },
    { name: 'Rompe Guardias', inputs: [LP, HP, LK], moveIds: ['lp', 'hp', 'end1'] },
    { name: 'Sangre en el Ring', inputs: [HP, back('HP'), HP], moveIds: ['hp', 'bhp', 'end2'] },
    { name: 'Marea Thai', inputs: [LK, HK, HK], moveIds: ['lk', 'hk', 'end3'] },
    { name: 'Ritual Completo', inputs: [LP, LP, HP, HK], moveIds: ['lp', 'dlp', 'hp', 'end3'] },
  ]),
  fatalities: [
    {
      id: 'fatal1', name: 'Parvada Nocturna', description: 'Llama a su clan: decenas de cuervos envuelven al rival y no dejan nada.',
      command: [['B'], ['B'], ['F'], ['LP']], duration: 320,
      steps: [
        { at: 0, attacker: 'taunt', victim: 'dizzy', camera: 'rostro', victimTo: [1.9, 0], caption: 'PARVADA NOCTURNA' },
        { at: 60, attacker: 'fat1', victim: 'dizzy', prop: 'cuervos', camera: 'lejos' },
        { at: 105, attacker: 'victory', victim: 'held', sever: ['mano-b'], blood: 40, shake: 0.4, camera: 'victima', victimTo: [1.9, 0.5] },
        { at: 145, attacker: 'victory', victim: 'held', blood: 70, sever: ['brazo-a'], shake: 0.6, camera: 'orbita', victimTo: [1.9, 0.9] },
        { at: 176, victim: 'held', sever: ['muslo-b'], blood: 80, shake: 0.8, camera: 'cerca' },
        { at: 205, attacker: 'victory', victim: 'held', sever: ['todo'], blood: 240, shake: 1.2, camera: 'victima' },
        { at: 250, attacker: 'idle', camera: 'bajo' },
      ],
    },
    {
      id: 'fatal2', name: 'Octavo Golpe', description: 'Codos y rodillas en rayos X; el octavo impacto parte el cráneo.',
      command: [['F'], ['D'], ['D'], ['HP']], duration: 330,
      steps: [
        { at: 0, attacker: 'run', attackerTo: [0.5, 0], victim: 'dizzy', victimTo: [0.7, 0], camera: 'cerca', caption: 'OCTAVO GOLPE' },
        { at: 25, attacker: 'hp', victim: 'hit-high', blood: 25, shake: 0.4 },
        { at: 55, attacker: 'end1', victim: 'hit-mid', blood: 25, shake: 0.4, xray: true },
        { at: 95, attacker: 'bhp', victim: 'hit-high', blood: 35, shake: 0.5, camera: 'orbita' },
        { at: 135, attacker: 'end1', victim: 'folded', blood: 60, sever: ['antebrazo-b'], shake: 0.6, camera: 'cerca' },
        { at: 175, attacker: 'dhp', victim: 'launched', blood: 60, shake: 0.7, victimTo: [0.7, 1.1], camera: 'bajo' },
        { at: 215, attacker: 'fat2', victim: 'launched', victimTo: [0.8, 0.8], xray: true, camera: 'cerca' },
        { at: 236, victim: 'down', victimTo: [2.4, 0], sever: ['cabeza'], blood: 260, shake: 1.4, camera: 'normal' },
        { at: 280, attacker: 'taunt', victim: 'down', camera: 'bajo' },
      ],
    },
  ],
};
