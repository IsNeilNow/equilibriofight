import type { StageId } from '../stages';
import { bandada, chorro, copos, destellos, giro, gotas, haz, humo, niebla, type Recipe } from './vivos';
import { agua, caustica, cuelga, flota, hilera, luz, nube, pasto, plano, planta, rama, soga, tela, vela, type Depths, type Zone } from './zonas';

/** Un elemento pintado aparte: a qué distancia está, qué se le mueve y si anda solo por el lugar. */
export interface Piece {
  /** Cercanía, o según la altura en la lámina. `piso` = la misma del suelo en ese punto. */
  readonly near: number | 'piso' | ((x: number, y: number) => number);
  readonly zones?: readonly Zone[];
  /** Delante de la pared (1.2, por omisión) o en otro lado de la fila. */
  readonly order?: number;
  /** No se pone: lo dibuja otra cosa. */
  readonly hidden?: boolean;
  /** Cruza el lugar a esta velocidad, en unidades por segundo. */
  readonly run?: number;
}
export interface Place {
  readonly depths: Depths;
  readonly base?: readonly Zone[];
  readonly far?: readonly Zone[];
  readonly props?: readonly Zone[];
  readonly front?: readonly Zone[];
  /** El primer plano es público que brinca, o gente que pasa a esta velocidad. */
  readonly heads?: boolean;
  readonly passing?: number;
  readonly pieces?: Readonly<Record<string, Piece>>;
  readonly extras?: readonly Recipe[];
  /** Dónde pisan el público y los objetos sueltos, en la lámina. */
  readonly crowd?: number;
  readonly stands?: number;
  /** Cuánto se mece el horizonte (a bordo de un barco). */
  readonly rock?: number;
  /** Fuerza de las cáusticas sobre los luchadores. */
  readonly shimmer?: number;
}

const BACK = { near: 0.12, order: 0.5 } as const;
const mirror = (x: number): number => 3072 - x;

export const PLACES: Readonly<Record<StageId, Place>> = {
  dojang: {
    depths: { horizon: 470, wall: 690 },
    far: [planta(2350, 700, 640, 560, 13, 0.7), nube(0, 0, 3072, 330, 26)],
    base: [luz(210, 420, 190, 230, 0.10, 'pulso'), luz(1180, 420, 190, 230, 0.10, 'pulso')],
    props: [hilera(452, 512, 572, 642, 6, 1.1)],
    front: [cuelga(120, -10, 150, 440, 0.035, 0.8), cuelga(2942, -10, 150, 410, 0.035, 0.85), planta(250, 965, 330, 380, 9, 0.7), planta(2802, 965, 340, 410, 9, 0.75)],
    pieces: { columnas: { near: 0.67 }, cintos: { near: 0.64, zones: [hilera(740, 452, 966, 640, 11, 1.1)] }, medio: { near: 0.68 } },
    extras: [
      copos({ near: 0.16, order: 0.5, count: 90, size: 11, fall: 0.42, color: '#ffffff', drift: 0.12 }),
      haz({ near: 0.8, order: 3.4, from: [210, 236, 290], to: [780, 1000, 430], color: '#ffd68c', power: 0.13 }), haz({ near: 0.8, order: 3.4, from: [570, 236, 290], to: [1140, 1000, 430], color: '#ffd68c', power: 0.11 }),
      haz({ near: 0.8, order: 3.4, from: [1180, 236, 290], to: [1750, 1000, 430], color: '#ffd68c', power: 0.13 }), haz({ near: 0.8, order: 3.4, from: [2320, 190, 600], to: [2520, 1000, 760], color: '#bfdcff', power: 0.09 }),
    ],
  },
  bangkok: {
    depths: { horizon: 455, wall: 513, side: 11.2 }, crowd: 734, stands: 734,
    far: [nube(0, 0, 3072, 260, 46), luz(1487, 417, 150, 150, 0.16, 'pulso')],
    base: [agua(700, 740, 900, 800, 0.8), agua(1900, 740, 2130, 800, 0.8), agua(2200, 900, 2520, 950, 0.8)],
    props: [soga(720, 500, 2360, 730, 9)],
    heads: true,
    pieces: {
      puestos: { near: 'piso', zones: [luz(826, 352, 170, 70, 0.75, 'neon'), luz(2254, 340, 70, 140, 0.8, 'neon'), luz(1102, 354, 60, 110, 0.7, 'neon'), luz(1960, 430, 100, 46, 0.7, 'neon'), luz(1256, 434, 76, 36, 0.6, 'neon'), luz(1815, 385, 44, 80, 0.6, 'neon'), hilera(430, 510, 720, 556, 3), hilera(2360, 520, 2640, 560, 3)] },
      guirnaldas: { near: 0.52, order: 1.3, zones: [hilera(640, 190, 2420, 440, 13, 0.8), luz(1536, 350, 900, 130, 0.55, 'farol')] },
    },
    extras: [
      bandada({ ...BACK, kind: 'murcielago', count: 6, top: 120, bottom: 330, size: 70, speed: -0.9, flaps: 3.4, glide: 0.75, colors: ['#8a5a9a', '#6a3f86', '#a86aa8'] }),
      destellos({ near: 0.74, order: 2.2, box: [60, 560, 3010, 690], count: 7, size: 110 }),
      humo({ near: 0.6, order: 1.35, x: 960, y: 520, rise: 260, size: 90, color: '#ffb0cc', alpha: 0.22, drift: 60 }), humo({ near: 0.6, order: 1.35, x: 2150, y: 520, rise: 240, size: 80, color: '#b8d8ff', alpha: 0.2, drift: -50 }),
      gotas({ near: 0.96, order: 4, box: [380, 750, 2690, 950], count: 34, size: 74 }),
    ],
  },
  templo: {
    depths: { horizon: 500, wall: 690 },
    far: [nube(0, 0, 3072, 300, 30)],
    base: [planta(480, 742, 1000, 780, 9, 0.6)],
    front: [rama(0, 0, 640, 420, 26, 0.8), rama(3072, 0, -640, 420, 26, 0.75)],
    pieces: { medio: { near: 0.72, zones: [luz(2660, 590, 60, 60, 0.5, 'farol')] }, bambu: { near: 0.84, zones: [planta(470, 800, 1040, 860, 24, 0.55), planta(2920, 800, 420, 860, 24, 0.5)] } },
    extras: [
      bandada({ ...BACK, kind: 'grulla', count: 4, top: 120, bottom: 300, size: 120, speed: 0.42, flaps: 0.8, glide: 0.5 }),
      niebla({ near: 0.3, order: 0.6, top: 420, bottom: 760, color: '#e8f4e6', alpha: 0.55 }), niebla({ near: 0.7, order: 1.6, top: 610, bottom: 800, color: '#dcefd8', alpha: 0.3, speed: 0.26 }),
      haz({ near: 0.8, order: 3.4, from: [480, 0, 130], to: [1000, 1000, 250], color: '#f4ffb8', power: 0.13 }), haz({ near: 0.8, order: 3.4, from: [1060, 0, 150], to: [1580, 1000, 280], color: '#f4ffb8', power: 0.12 }), haz({ near: 0.8, order: 3.4, from: [1460, 0, 70], to: [1980, 1000, 150], color: '#f4ffb8', power: 0.1 }),
    ],
  },
  gimnasio: {
    depths: { horizon: 455, wall: 690 }, crowd: 714, stands: 759,
    far: [nube(0, 0, 3072, 260, 30)],
    props: [cuelga(640, 0, 150, 660, 0.035, 0.85)],
    front: [cuelga(60, -20, 220, 860, 0.022, 0.6), cuelga(3010, -20, 220, 860, 0.022, 0.66)],
    base: [luz(560, 236, 40, 34, 0.7, 'farol'), luz(1010, 236, 40, 34, 0.7, 'falla'), luz(2360, 236, 40, 34, 0.7, 'farol'), luz(2850, 236, 40, 34, 0.7, 'farol'), luz(2898, 522, 110, 30, 0.6, 'farol')],
    pieces: { papel: { near: 0.84, order: 1.4, zones: [hilera(-20, 110, 3092, 330, 17, 1.25)] }, sacos: { near: 0.72, order: 1.3, zones: [cuelga(150, 110, 120, 540, 0.03, 0.7), cuelga(1010, 110, 120, 550, 0.034, 0.75), cuelga(2180, 110, 120, 540, 0.03, 0.8)] }, medio: { near: 0.7 } },
    extras: [
      bandada({ ...BACK, kind: 'golondrina', count: 7, top: 210, bottom: 400, size: 46, speed: 1.1, flaps: 2.6, glide: 0.5 }), humo({ near: 0, order: 0.4, x: 1306, y: 424, rise: 270, size: 128, color: '#8a5a92', alpha: 0.5, drift: 130, pace: 0.045, count: 12, spread: 1.4 }), humo({ near: 0, order: 0.41, x: 1300, y: 420, rise: 250, size: 84, color: '#fff0f4', alpha: 0.6, drift: 120, pace: 0.05, count: 11 }),
      haz({ near: 0.75, order: 3.4, from: [560, 230, 80], to: [560, 900, 640], color: '#ffd890', power: 0.10 }), haz({ near: 0.75, order: 3.4, from: [2360, 230, 80], to: [2360, 900, 640], color: '#ffd890', power: 0.10 }), haz({ near: 0.6, order: 3.4, from: [1590, 140, 900], to: [1700, 980, 1250], color: '#ffa8d8', power: 0.08 }),
    ],
  },
  estepa: {
    depths: { horizon: 540, wall: 676 }, stands: 677,
    far: [nube(0, 0, 3072, 620, 90, 1.2)],
    base: [pasto(0, 690, 3072, 770, 4)],
    props: [cuelga(1083, 440, 34, 108, 0.085, 1.5, 10), cuelga(1176, 440, 36, 96, 0.09, 1.7, 10), cuelga(2083, 440, 36, 96, 0.09, 1.6, 10), cuelga(2177, 440, 34, 108, 0.085, 1.4, 10)],
    front: [planta(230, 965, 640, 300, 34, 0.9), planta(2890, 965, 560, 320, 34, 0.85)],
    pieces: {
      manada: { near: 0.4, order: 1.1, run: 0.85, zones: [0, 1, 2, 3, 4, 5, 6].map((i) => flota(1010 + i * 118, 632, 112, 90, 7, 7.5)) }, yurtas: { near: 0.66, order: 1.2 },
      banderas: { near: 0.8, order: 1.3, zones: [tela(1016, 396, 172, 92, 17, 1.25), tela(1134, 450, 140, 70, 14, 1.35), tela(2294, 420, 158, 80, 16, 1.4), tela(2706, 360, 212, 108, 22, 1.15), hilera(2420, 470, 2700, 580, 7, 1.6)] },
      hierba: { near: 'piso', order: 1.4, zones: [pasto(0, 740, 3072, 960, 7)] },
    },
    extras: [bandada({ ...BACK, kind: 'aguila', count: 2, top: 90, bottom: 330, size: 150, speed: 0.38, flaps: 0.7, glide: 0.18 }), bandada({ ...BACK, kind: 'grulla', count: 7, top: 300, bottom: 430, size: 60, speed: -0.55, flaps: 1.2, glide: 0.8 })],
  },
  palestra: {
    depths: { horizon: 540, wall: 694 }, crowd: 704,
    far: [nube(0, 0, 3072, 420, 80, 1.1), planta(1536, 700, 3072, 260, 4, 0.6)],
    front: [rama(0, 0, 620, 460, 24, 0.8), rama(3072, 0, -620, 460, 24, 0.75), planta(230, 965, 420, 190, 16, 0.9), planta(2860, 965, 420, 190, 16, 0.85)],
    pieces: { olivos: { near: 0.59, order: 1.1, zones: [planta(870, 700, 520, 480, 17, 0.75), planta(2300, 700, 440, 420, 15, 0.8)] }, portal: { near: 0.64, order: 1.25 }, coronas: { near: 0.645, order: 1.3, zones: [cuelga(1120, 290, 90, 130, 0.07, 1), cuelga(1960, 290, 90, 130, 0.07, 1.1)] } },
    extras: [bandada({ ...BACK, kind: 'golondrina', count: 9, top: 130, bottom: 420, size: 54, speed: 1.2, flaps: 2.6, glide: 0.45 }), haz({ near: 0.8, order: 3.4, from: [560, 0, 420], to: [130, 1000, 460], color: '#fff2c4', power: 0.09 }), haz({ near: 0.8, order: 3.4, from: [1480, 0, 440], to: [1060, 1000, 480], color: '#fff2c4', power: 0.08 }), haz({ near: 0.8, order: 3.4, from: [2500, 0, 400], to: [2080, 1000, 460], color: '#fff2c4', power: 0.08 })],
  },
  roda: {
    depths: { horizon: 560, wall: 700 }, crowd: 716,
    far: [nube(0, 0, 3072, 430, 80, 1.1), agua(900, 524, 2310, 760, 1, 0, [[1240, 520, 110, 130], [1700, 520, 90, 130], [1960, 520, 100, 130]]), flota(1240, 525, 90, 120, 7, 0.8), flota(1700, 525, 74, 120, 7, 0.7), flota(1960, 525, 84, 120, 7, 0.9)],
    heads: true,
    front: [rama(0, 0, 640, 640, 32, 0.6), rama(3072, 0, -680, 660, 32, 0.55)],
    pieces: { banderines: { near: 0.74, order: 1.2, zones: [hilera(140, 90, 2960, 440, 15, 1.15)] }, palmas: { near: 0.63, order: 1.3, zones: [planta(1000, 710, 520, 570, 30, 0.6), planta(2100, 710, 560, 640, 32, 0.55)] }, medio: { near: 0.6, order: 1.25 } },
    extras: [bandada({ ...BACK, kind: 'gaviota', count: 7, top: 140, bottom: 460, size: 74, speed: 0.62, flaps: 1.1, glide: 0.35 }), destellos({ near: 0.02, order: 0.45, box: [930, 545, 2280, 700], count: 12, size: 44, pace: 0.8, color: '#fff8d8' })],
    shimmer: 0,
  },
  arrozal: {
    depths: { horizon: 560, wall: 700 },
    far: [nube(0, 0, 3072, 430, 70), luz(1536, 90, 1500, 110, 0.5, 'focos')],
    base: [agua(0, 712, 860, 960, 0.8, 0.5), agua(2220, 712, 3072, 960, 0.8, 0.5), pasto(0, 380, 900, 690, 4), pasto(2160, 380, 3072, 690, 4)],
    front: [planta(290, 965, 700, 300, 26, 0.8), planta(2780, 965, 700, 300, 26, 0.75), rama(0, 0, 560, 420, 26, 0.7), rama(3072, 0, -560, 420, 26, 0.65)],
    pieces: { casa: { near: 0.59, order: 1.1, zones: [luz(2440, 532, 210, 46, 0.75, 'farol')] }, bambu: { near: 0.7, order: 1.25, zones: [planta(170, 705, 420, 700, 26, 0.55), planta(2950, 705, 420, 700, 26, 0.5), luz(1290, 566, 50, 50, 0.9, 'farol')] } },
    extras: [
      humo({ near: 0.02, order: 0.45, x: 2084, y: 236, rise: 300, size: 120, color: '#e8b0c8', alpha: 0.5, drift: 130, pace: 0.045, count: 12 }), bandada({ ...BACK, kind: 'grulla', count: 5, top: 230, bottom: 430, size: 100, speed: -0.46, flaps: 0.9, glide: 0.55, colors: ['#ffd8e8', '#ffc8d8', '#f8b8d0'] }),
      niebla({ near: 0.3, order: 0.6, top: 480, bottom: 730, color: '#ffc8c0', alpha: 0.42 }), niebla({ near: 0.75, order: 1.6, top: 650, bottom: 850, color: '#ffd4cc', alpha: 0.22, speed: 0.24 }),
    ],
    shimmer: 0.35,
  },
  arena: {
    depths: { horizon: 455, wall: 716 }, crowd: 728,
    far: [flota(423, 583, 250, 130, 8, 0.6), flota(979, 583, 250, 130, 8, 0.7), flota(2052, 583, 250, 130, 8, 0.65), flota(2661, 583, 250, 130, 8, 0.75), agua(0, 668, 3072, 790, 1), planta(1536, 700, 3072, 380, 7, 0.45)],
    props: [soga(440, 470, 2620, 740, 10)],
    heads: true,
    pieces: { luces: { near: 0.52, order: 1.05, zones: [luz(1536, 218, 470, 80, 0.7, 'focos')] }, mantas: { near: 0.56, order: 1.1, zones: [hilera(240, 250, 960, 580, 14, 0.8), hilera(2110, 250, 2840, 580, 14, 0.75)] }, cuerdas: { near: 0.72, order: 1.8, zones: [soga(1030, 470, 2042, 740, 8)] } },
    extras: [
      ...([[365, 760, '#ff8ad0'], [835, 1080, '#8ad8ff'], [1306, 1180, '#fff0c0'], [1775, 1900, '#ff9ad8'], [2245, 1990, '#a8c8ff'], [2714, 2300, '#fff0c0']] as const).map(([x, to, color], i) => haz({ near: 0.7, order: 3.4, from: [x, 146, 60], to: [to, 900, 520], color, power: 0.17, sweep: 330, pace: 0.33 + i * 0.05 })),
      destellos({ near: 0.72, order: 2.2, box: [40, 550, 3030, 700], count: 12, size: 130, pace: 1.6 }),
    ],
  },
  tatami: {
    depths: { horizon: 455, wall: 676 }, crowd: 708, stands: 735,
    far: [flota(650, 590, 520, 330, 26, 0.38), flota(1600, 590, 640, 360, 30, 0.34), flota(2300, 600, 480, 300, 26, 0.4), agua(0, 620, 3072, 800, 1), luz(1010, 330, 110, 110, 0.18, 'pulso'), planta(1290, 740, 140, 230, 16, 0.5)],
    front: [hilera(-60, -10, 560, 380, 16, 0.7), hilera(2512, -10, 3132, 380, 16, 0.65)],
    base: [caustica(560, 690, 1960, 960, 0.75, true), caustica(0, 130, 540, 560, 0.4), caustica(2030, 90, 3072, 250, 0.35), agua(620, 706, 1980, 760, 0.7), agua(820, 790, 1580, 880, 0.7)],
    pieces: { pilares: { near: 0.63 }, redes: { near: 0.82, order: 1.3, zones: [hilera(10, 122, 530, 360, 13, 0.75), hilera(2050, 122, 2950, 280, 11, 0.8)] }, medio: { near: 0.66, order: 1.1 }, faroles: { near: 0.72, order: 1.35, zones: [cuelga(300, 120, 70, 240, 0.03, 0.9), cuelga(1290, 120, 70, 210, 0.03, 1), cuelga(2060, 120, 70, 170, 0.035, 0.95), cuelga(2890, 120, 70, 240, 0.03, 1.05), luz(300, 326, 40, 50, 0.9, 'farol'), luz(1290, 296, 40, 50, 0.9, 'farol'), luz(2060, 258, 40, 50, 0.9, 'farol'), luz(2890, 326, 40, 50, 0.9, 'farol')] } },
    extras: [destellos({ near: 0.02, order: 0.45, box: [780, 600, 1240, 720], count: 14, size: 40, pace: 0.9, color: '#d8f4ff' }), haz({ near: 0.75, order: 3.4, from: [900, 130, 640], to: [1080, 1000, 900], color: '#a8dcff', power: 0.12 }), haz({ near: 0.75, order: 3.4, from: [1680, 130, 620], to: [1900, 1000, 880], color: '#a8dcff', power: 0.08 })],
    shimmer: 0.5,
  },
  muelle: {
    depths: { horizon: 560, wall: 704 },
    far: [nube(0, 0, 3072, 470, 80, 1.2), agua(0, 606, 3072, 850, 1, 0, [[1109, 580, 170, 140], [1690, 578, 220, 180], [2694, 580, 180, 150], [2360, 580, 330, 90]]), flota(1109, 580, 150, 130, 7, 0.8), flota(1690, 578, 200, 170, 8, 0.7), flota(2694, 580, 160, 140, 7, 0.75)],
    front: [hilera(660, 890, 2420, 965, 8, 0.8)],
    pieces: {
      borda: { near: 0.57, order: 1.05, zones: [hilera(1070, 596, 2020, 668, 5, 0.9)] }, faroles: { near: 0.6, order: 1.1, zones: [cuelga(1219, 340, 60, 62, 0.10, 1), cuelga(1861, 340, 60, 62, 0.10, 1.1), luz(1219, 372, 40, 44, 0.9, 'farol'), luz(1861, 372, 40, 44, 0.9, 'farol')] },
      redes: { near: 0.63, order: 1.15, zones: [hilera(716, 470, 1000, 610, 9, 0.9), hilera(2100, 486, 2350, 620, 9, 0.95)] }, casas: { near: 0.68, order: 1.2, zones: [luz(206, 468, 70, 60, 0.4, 'farol'), luz(2930, 448, 70, 60, 0.4, 'farol')] },
    },
    extras: [bandada({ ...BACK, kind: 'gaviota', count: 9, top: 120, bottom: 460, size: 82, speed: 0.7, flaps: 1.1, glide: 0.35 }), destellos({ near: 0.02, order: 0.45, box: [700, 620, 2400, 700], count: 12, size: 42, pace: 0.8, color: '#ffe8d8' }), haz({ near: 0.05, order: 0.42, from: [2358, 262, 12], to: [1500, 330, 260], color: '#fff0c8', power: 0.35, sweep: 1500, pace: 0.32, shimmer: 0.1 })],
    shimmer: 0.22,
  },
  bosque: {
    depths: { horizon: 540, wall: 706 },
    far: [luz(1660, 220, 120, 120, 0.18, 'pulso')],
    base: [pasto(0, 730, 3072, 960, 3)],
    front: [rama(0, 0, 620, 520, 22, 0.7), rama(3072, 0, -620, 520, 22, 0.65), planta(330, 965, 420, 200, 16, 0.8), planta(2742, 965, 420, 200, 16, 0.75)],
    pieces: {
      troncos: { near: 0.67, order: 1.1, zones: [luz(2388, 360, 30, 14, 1, 'ojos')] }, medio: { near: 0.74, order: 1.2, zones: [luz(1250, 540, 46, 46, 0.9, 'farol'), hilera(1860, 596, 2070, 640, 6, 1.3)] },
      'troncos-cerca': { near: 0.86, order: 1.3, zones: [hilera(60, 190, 1010, 330, 9, 0.6), hilera(2110, 150, 3010, 330, 9, 0.55), luz(452, 300, 30, 14, 1, 'ojos'), luz(2742, 250, 30, 14, 1, 'ojos')] }, copas: { near: 0.93, order: 1.5, zones: [hilera(-20, -10, 3092, 270, 16, 0.7)] },
    },
    extras: [
      bandada({ ...BACK, near: 0.4, order: 0.6, kind: 'murcielago', count: 5, top: 130, bottom: 380, size: 84, speed: 1.1, flaps: 3.6, glide: 0.8, colors: ['#5a7a9a', '#3f5f80', '#4a6a8a'] }),
      niebla({ near: 0.35, order: 0.7, top: 440, bottom: 760, color: '#9fe0d8', alpha: 0.4 }), niebla({ near: 0.85, order: 3.2, top: 640, bottom: 860, color: '#a8e8d8', alpha: 0.24, speed: 0.3 }),
      haz({ near: 0.6, order: 1.05, from: [1640, 0, 120], to: [1480, 1000, 420], color: '#c8fff0', power: 0.16 }), haz({ near: 0.6, order: 1.05, from: [1700, 0, 90], to: [1980, 1000, 380], color: '#c8fff0', power: 0.13 }), haz({ near: 0.6, order: 1.05, from: [1560, 0, 70], to: [1100, 1000, 300], color: '#c8fff0', power: 0.09 }),
    ],
  },
  abismo: {
    depths: { horizon: 470, wall: 708 },
    far: [flota(1000, 340, 1000, 260, 14, 0.5), nube(1500, 300, 3072, 760, 14, 2)],
    base: [caustica(0, 700, 3072, 960, 1.35, true)],
    front: [planta(170, 980, 420, 800, 46, 0.38), planta(2902, 980, 440, 840, 46, 0.36)],
    pieces: {
      estantes: { near: 0.62, order: 1.05, zones: [caustica(0, 140, 700, 700, 0.4), caustica(2400, 140, 3072, 700, 0.4)] }, arco: { near: 0.73, order: 1.15, zones: [caustica(940, 140, 2130, 700, 0.7), luz(1512, 192, 20, 14, 1, 'ojos'), luz(1560, 192, 20, 14, 1, 'ojos')] },
      algas: { near: 0.83, order: 1.3, zones: [[70, 520], [230, 420], [300, 300], [700, 260], [790, 180], [2330, 240], [2560, 330], [2700, 260], [2860, 470], [2990, 340]].map(([x, h]) => planta(x!, 730, 130, h!, 30, 0.42)) },
    },
    extras: [
      bandada({ near: 0.3, order: 0.7, kind: 'pez', count: 16, top: 200, bottom: 560, size: 62, speed: 0.55, flaps: 1.6, glide: 1, colors: ['#bfe8ff', '#8fd0f4', '#ffc070'] }), bandada({ near: 0.72, order: 1.4, kind: 'pez', count: 7, top: 260, bottom: 640, size: 96, speed: -0.42, flaps: 1.3, glide: 1, colors: ['#a8dcff', '#ffb866', '#c8b0ff'] }),
      ...[1140, 1390, 1560, 1760, 2010].map((x, i) => haz({ near: 0.5, order: 3.4, from: [x, -30, 90 + (i % 2) * 60], to: [x + (x - 1536) * 1.1, 1000, 300 + (i % 3) * 90], color: '#a8f0ff', power: 0.15, sweep: 60, pace: 0.4 + i * 0.07 })),
    ],
    shimmer: 1,
  },
  pantano: {
    depths: { horizon: 540, wall: 690 },
    far: [nube(0, 0, 3072, 330, 50), agua(0, 626, 3072, 960, 0.8), planta(1536, 640, 3072, 420, 6, 0.4), luz(2060, 250, 120, 120, 0.16, 'pulso')],
    base: [agua(0, 696, 560, 960, 1), agua(2520, 696, 3072, 960, 1), agua(560, 696, 2520, 744, 1), flota(560, 760, 330, 80, 5, 0.6), flota(1210, 722, 190, 60, 4, 0.7), flota(2080, 730, 240, 60, 4, 0.65), flota(2560, 764, 340, 70, 5, 0.6), flota(980, 742, 250, 50, 4, 0.75)],
    front: [planta(270, 965, 640, 560, 24, 0.6), planta(2810, 965, 600, 560, 24, 0.55)],
    pieces: {
      'mangles-lejos': { near: 0.58, order: 1.05, zones: [hilera(560, 180, 980, 420, 6, 0.6), hilera(2180, 180, 2660, 420, 6, 0.55)] }, mangles: { near: 0.7, order: 1.1, zones: [hilera(0, 0, 720, 330, 9, 0.5), hilera(2390, 0, 3072, 330, 9, 0.55)] },
      techo: { near: 0.82, order: 1.2, zones: [cuelga(1080, 312, 56, 104, 0.12, 1.3), cuelga(1385, 330, 56, 104, 0.12, 1.2), cuelga(1690, 330, 56, 104, 0.12, 1.4), cuelga(1990, 312, 56, 104, 0.12, 1.25), caustica(760, 60, 2310, 240, 0.8)] },
      colgantes: { near: 0.85, order: 1.3, zones: [cuelga(770, 240, 110, 330, 0.04, 0.85), cuelga(2302, 240, 110, 330, 0.04, 0.9), ...[[1000, 470], [2072, 470], [420, 520], [2650, 520]].flatMap(([x, y]) => [cuelga(x!, y! - 120, 96, 180, 0.075, 0.95), luz(x!, y!, 60, 70, 0.8, 'farol')])] },
    },
    extras: [
      bandada({ near: 0.9, order: 3.3, kind: 'libelula', count: 6, top: 380, bottom: 640, size: 46, speed: 0.5, flaps: 8, glide: 1, colors: ['#8af0d0', '#ffd070', '#a8c8ff'] }), niebla({ near: 0.3, order: 0.6, top: 500, bottom: 740, color: '#d0ffe0', alpha: 0.4 }), niebla({ near: 0.8, order: 1.6, top: 640, bottom: 800, color: '#c8f8d8', alpha: 0.24, speed: 0.24 }),
      destellos({ near: 0.6, order: 1.02, box: [60, 700, 3010, 748], count: 10, size: 42, pace: 0.8, color: '#eaffd8' }),
    ],
    shimmer: 0.4,
  },
  club: {
    depths: { horizon: 440, wall: 641, side: 8.2, roof: 6 },
    far: [nube(0, 0, 3072, 470, 90, 1.3)],
    front: [planta(110, 965, 500, 330, 12, 0.7), planta(2962, 965, 500, 330, 12, 0.65)],
    base: [luz(1154, 84, 130, 20, 0.35, 'neon'), luz(1920, 84, 130, 20, 0.35, 'neon'), hilera(1100, 352, 1222, 480, 5, 0.8)],
    pieces: { sacos: { near: 0.91, order: 1.3, zones: [cuelga(596, 0, 120, 650, 0.03, 0.75), cuelga(2476, 0, 120, 650, 0.03, 0.8)] }, bancas: { near: 1.08, order: 1.35 } },
    extras: [bandada({ ...BACK, kind: 'golondrina', count: 5, top: 200, bottom: 420, size: 40, speed: 0.9 }), haz({ near: 0.9, order: 3.4, from: [430, 150, 260], to: [1000, 960, 420], color: '#fff4d0', power: 0.11 }), haz({ near: 0.9, order: 3.4, from: [2640, 150, 260], to: [2070, 960, 420], color: '#fff4d0', power: 0.11 })],
  },
  barco: {
    depths: { horizon: 560, wall: 612, side: (dx) => 0.17 + dx * 0.00012 + dx * dx * 2.9e-7 },
    far: [nube(0, 0, 3072, 480, 90, 1.3), agua(880, 604, 3072, 960, 1)],
    rock: 1,
    front: [hilera(150, 880, 740, 965, 6, 0.8), hilera(2330, 880, 2920, 965, 6, 0.75)],
    base: [luz(930, 545, 34, 44, 0.8, 'farol'), luz(2142, 545, 34, 44, 0.8, 'farol'), luz(250, 652, 44, 54, 0.8, 'farol'), luz(2822, 652, 44, 54, 0.8, 'farol')],
    pieces: { 'vela-mayor': { near: 0.27, order: 1.05, zones: [vela(1536, 104, 760, 380, 22, 0.75), vela(1536, 388, 520, 520, 15, 0.85)] }, carga: { near: 0.8, order: 1.2 }, mastiles: { near: 0.9, order: 1.35, zones: [hilera(236, 118, 900, 214, 15, 0.8), hilera(2172, 118, 2836, 214, 15, 0.75)] } },
    extras: [bandada({ ...BACK, kind: 'gaviota', count: 6, top: 130, bottom: 460, size: 92, speed: 0.55, flaps: 1, glide: 0.3 }), destellos({ near: 0.02, order: 0.45, box: [1000, 625, 2100, 760], count: 14, size: 46, pace: 0.8, color: '#fff0c0' })],
    shimmer: 0.2,
  },
  calle: {
    depths: { horizon: 470, wall: 494, side: 8.4 },
    far: [nube(0, 0, 3072, 260, 40), luz(1536, 460, 1500, 260, 0.35, 'focos')],
    passing: -0.55,
    base: [
      ...([[482, 205, 60, 160], [922, 318, 40, 90], [1145, 332, 30, 60], [1926, 330, 30, 60], [2146, 318, 40, 90], [2590, 205, 60, 160]] as const).map(([x, y, w, h]) => luz(x, y, w, h, 0.7, 'neon')), luz(660, 540, 210, 130, 0.22, 'falla'), luz(100, 600, 140, 180, 0.2, 'pulso'), luz(2960, 600, 140, 180, 0.2, 'pulso'),
      agua(870, 850, 1310, 930, 1), agua(1330, 712, 1700, 764, 1), agua(1720, 778, 2090, 846, 1), agua(2220, 896, 2520, 940, 1),
    ],
    pieces: { farolillos: { near: (_, y) => Math.max(0.25, Math.min(1.25, 1.42 - y * 0.0036)), order: 1.3, zones: [hilera(-20, -10, 3092, 330, 15, 0.75), luz(1536, 140, 1700, 260, 0.5, 'farol')] }, cajas: { near: 0.87, order: 1.2, zones: [luz(720, 400, 150, 60, 0.3, 'farol')] } },
    extras: [humo({ near: 0.87, order: 1.25, x: 800, y: 540, rise: 300, size: 100, color: '#ffe0a0', alpha: 0.26, drift: 70 }), humo({ near: 0.5, order: 1.02, x: 1980, y: 560, rise: 220, size: 70, color: '#c8b8ff', alpha: 0.22, drift: -40 }), gotas({ near: 0.95, order: 4, box: [420, 700, 2660, 950], count: 40, size: 74, color: '#e8d8ff' }), bandada({ ...BACK, kind: 'murcielago', count: 4, top: 90, bottom: 300, size: 60, speed: 0.9, flaps: 3.4, glide: 0.8, colors: ['#7a5ab0', '#5a3f90', '#8a6ac0'] })],
  },
  escalera: {
    depths: { horizon: 159, wall: 230 },
    far: [nube(0, 0, 3072, 400, 70)],
    base: [
      plano(1130, 60, 1310, 350, 0.28, 60), plano(1762, 60, 1942, 350, 0.28, 60), planta(750, 460, 130, 260, 7, 0.8), planta(945, 440, 100, 220, 6, 0.85), planta(2130, 440, 700, 240, 6, 0.75), planta(70, 660, 260, 440, 9, 0.7), planta(215, 610, 160, 380, 8, 0.8), planta(410, 600, 170, 360, 8, 0.75), planta(2760, 610, 340, 380, 9, 0.7),
      ...([[736, 512, 1], [2336, 512, 1], [1108, 345, 0.7], [1962, 345, 0.7], [1296, 260, 0.5], [1775, 260, 0.5]] as const).map(([x, y, k]) => luz(x, y, 50 * k, 50 * k, 0.9, 'farol')),
    ],
    front: [planta(150, 970, 360, 800, 18, 0.6), planta(430, 970, 240, 500, 14, 0.7), planta(2930, 970, 380, 860, 18, 0.55)],
    pieces: { puerta: { near: 0.52, order: 1.1, zones: [cuelga(1290, 88, 46, 180, 0.07, 1.1), cuelga(1536, 100, 46, 180, 0.07, 1), cuelga(1782, 88, 46, 180, 0.07, 1.05)] }, 'puerta-cerca': { near: 0.97, order: 1.3, zones: [cuelga(1056, 20, 76, 350, 0.05, 0.8), cuelga(1536, 26, 76, 350, 0.05, 0.75), cuelga(2016, 20, 76, 350, 0.05, 0.85)] } },
    extras: [niebla({ near: 0.3, order: 1.05, top: 200, bottom: 480, color: '#ffffff', alpha: 0.34, speed: 0.5 }), niebla({ near: 0.9, order: 3.2, top: 700, bottom: 900, color: '#ffffff', alpha: 0.3, speed: 0.8 }), copos({ near: 0.3, order: 0.6, count: 110, size: 8, fall: 0.5, color: '#ffffff', drift: 0.3 }), bandada({ ...BACK, kind: 'cuervo', count: 5, top: 80, bottom: 260, size: 54, speed: 0.6, flaps: 1.6 })],
  },
  pasillo: {
    depths: { horizon: 430, wall: 469, side: 7.2, roof: 5.6 },
    base: [plano(1482, 392, 1594, 528, 0.24, 14), cuelga(1536, 60, 120, 116, 0.09, 0.8), luz(1536, 160, 60, 24, 0.9, 'falla'), luz(1536, 250, 40, 20, 0.8, 'falla'), luz(1536, 440, 70, 80, 0.5, 'pulso'), luz(660, 375, 110, 160, 0.16, 'pulso'), luz(2900, 370, 190, 230, 0.16, 'pulso'), luz(2130, 370, 70, 110, 0.14, 'pulso'), agua(960, 830, 1330, 900, 1), agua(1490, 670, 1700, 720, 1), agua(1900, 760, 2060, 800, 1)],
    pieces: { cajas: { near: 1, order: 1.3 } },
    extras: [haz({ near: 0.9, order: 3.4, from: [1536, 165, 60], to: [1536, 960, 760], color: '#ffe8a0', power: 0.13, sweep: 60, pace: 0.8 }), haz({ near: 0.95, order: 3.4, from: [2900, 250, 330], to: [2200, 960, 520], color: '#8accff', power: 0.11 }), haz({ near: 0.85, order: 3.4, from: [660, 290, 170], to: [1100, 900, 320], color: '#8accff', power: 0.09 }), niebla({ near: 0.8, order: 3.2, top: 640, bottom: 860, color: '#a8d8f0', alpha: 0.13, speed: 0.16 })],
  },
  compuerta: {
    depths: { horizon: 500, wall: 622, side: 8.6 },
    far: [nube(0, 0, 3072, 500, 60)],
    base: [
      luz(424, 30, 34, 40, 1.1, 'alarma'), luz(2646, 30, 34, 40, 1.1, 'alarma'), luz(888, 226, 22, 26, 1.1, 'alarma'), luz(2182, 226, 22, 26, 1.1, 'alarma'),
      caustica(0, 380, 900, 640, 0.55), caustica(2170, 380, 3072, 640, 0.55), caustica(300, 660, 2780, 960, 0.9, true), agua(640, 836, 1340, 940, 1), agua(1270, 700, 1830, 790, 1), agua(1700, 800, 2180, 880, 1), agua(690, 756, 1080, 800, 1), agua(1950, 706, 2140, 750, 1),
    ],
    pieces: { volantes: { near: 0.41, hidden: true }, cajas: { near: 0.78, order: 1.2 } },
    extras: [
      giro({ near: 0.41, order: 1.05, stage: 'compuerta', piece: 'volantes', x: 1192, y: 350, radius: 112, speed: 0.35 }), giro({ near: 0.41, order: 1.06, stage: 'compuerta', piece: 'volantes', x: 1536, y: 350, radius: 150, speed: -0.24 }), giro({ near: 0.41, order: 1.05, stage: 'compuerta', piece: 'volantes', x: 1880, y: 350, radius: 112, speed: 0.35 }),
      chorro({ near: 1.0, order: 1.12, path: [[70, 246], [210, 252], [330, 320], [400, 520], [470, 850]], width: 84 }), chorro({ near: 1.0, order: 1.12, path: [[3002, 246], [2862, 252], [2742, 320], [2672, 520], [2602, 850]], width: 84 }),
      chorro({ near: 0.7, order: 1.1, path: [[650, 190], [720, 192], [790, 230], [830, 350], [880, 600]], width: 50 }), chorro({ near: 0.7, order: 1.1, path: [[2422, 190], [2352, 192], [2282, 230], [2242, 350], [2192, 600]], width: 50 }),
      chorro({ near: 0.4, order: 1.08, path: [[1386, 400], [1410, 500], [1450, 664]], width: 40, speed: 2.6 }), chorro({ near: 0.4, order: 1.08, path: [[1692, 400], [1668, 500], [1620, 664]], width: 40, speed: 2.6 }),
      humo({ near: 1, order: 1.4, x: 470, y: 880, rise: 130, size: 170, color: '#e8fbff', alpha: 0.5, pace: 0.5, spread: 3 }), humo({ near: 1, order: 1.4, x: 2602, y: 880, rise: 130, size: 170, color: '#e8fbff', alpha: 0.5, pace: 0.5, spread: 3 }), humo({ near: 0.42, order: 1.09, x: 1536, y: 690, rise: 80, size: 120, color: '#e8fbff', alpha: 0.4, pace: 0.5, spread: 4 }),
    ],
    shimmer: 0.7,
  },
  boveda: {
    depths: { horizon: 480, wall: 566, side: (dx) => Math.min(0.62, dx / 990) },
    far: [luz(1536, 440, 700, 480, 0.2, 'pulso')],
    front: [cuelga(125, -20, 260, 820, 0.02, 0.6), cuelga(2947, -20, 260, 820, 0.02, 0.65)],
    base: [...[1014, 1138, 1222, 1282].flatMap((x, i) => [luz(x, 335 + i * 16, 34 - i * 5, 50 - i * 8, 0.8, 'pulso'), luz(mirror(x), 335 + i * 16, 34 - i * 5, 50 - i * 8, 0.8, 'pulso')]), luz(1536, 740, 340, 92, 0.25, 'pulso')],
    pieces: { sello: { near: 0.27, order: 1.02, zones: [luz(1536, 426, 170, 170, 0.35, 'pulso')] }, columnas: { near: 0.81, order: 1.2, zones: [luz(816, 290, 44, 70, 0.8, 'pulso'), luz(mirror(816), 290, 44, 70, 0.8, 'pulso')] }, 'columnas-cerca': { near: 1.18, order: 1.35, zones: [luz(146, 190, 60, 100, 0.8, 'pulso'), luz(mirror(146), 190, 60, 100, 0.8, 'pulso')] } },
    extras: [
      giro({ near: 0.27, order: 1.03, stage: 'boveda', piece: 'sello', x: 1536, y: 426, radius: 100, speed: 0.22 }), niebla({ near: 0.6, order: 1.1, top: 520, bottom: 780, color: '#b070ff', alpha: 0.32, speed: 0.22 }), niebla({ near: 1, order: 3.2, top: 740, bottom: 940, color: '#a060ff', alpha: 0.2, speed: -0.3 }),
      haz({ near: 0.4, order: 1.05, from: [1536, 426, 200], to: [1536, 1000, 1100], color: '#c890ff', power: 0.16, sweep: 90, pace: 0.4 }),
    ],
  },
};
