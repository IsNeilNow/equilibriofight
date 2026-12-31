import { SHEET } from './aire';

/**
 * Zonas de una lámina que se mueven, brillan o están a otra distancia. Todas las medidas van en píxeles de la lámina,
 * con y hacia abajo, tal como se pintó. Cada una dice cuánto le toca a un punto; en la orilla se desvanece.
 */
export interface Zone {
  /** Rectángulo que abarca. */
  readonly box: readonly [x0: number, y0: number, x1: number, y1: number];
  /** Vaivén: cuánto viaja (x, y hacia arriba), en qué momento va y a qué velocidad. Velocidad negativa = solo con los golpes. */
  readonly sway?: (x: number, y: number) => readonly [dx: number, dy: number, phase: number, speed: number];
  readonly glow?: (x: number, y: number) => readonly [amount: number, phase: number, style: number];
  /** Cuánto ondula, cuánta cáustica recibe y si se ve como piso (1) o como pared (0). */
  readonly water?: (x: number, y: number) => readonly [ripple: number, caustic: number, floor: number];
  /** Cercanía: 1 en el plano de pelea, 0 en el infinito. */
  readonly near?: (x: number, y: number, base: number) => number;
}

const smooth = (a: number, b: number, v: number): number => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** 1 entre a y b, y se apaga en `edge` píxeles hacia afuera. */
const band = (v: number, a: number, b: number, edge: number): number => smooth(a - edge, a, v) * (1 - smooth(b, b + edge, v));
const unit = (v: number): number => Math.max(0, Math.min(1, v));
const seed = (x: number, y = 0): number => (x * 0.37 + y * 0.91) % 6.283;
const EDGE = 26;

/** Cuelga de (x, y) y se mece como péndulo. `a` = ángulo en radianes; `edge`, en cuántos píxeles deja de mover a sus vecinos. */
export const cuelga = (x: number, y: number, w: number, h: number, a: number, speed = 1, edge = EDGE): Zone => ({
  box: [x - w / 2 - edge, y, x + w / 2 + edge, y + h + edge],
  sway: (px, py) => { const k = band(px, x - w / 2, x + w / 2, edge) * (1 - smooth(y + h, y + h + edge, py)) * a; return [(py - y) * k, (px - x) * k, seed(x, y), speed * 1.5]; },
});
/** Plantado en (x, y): la punta viaja `a` píxeles y el viento llega primero de un lado. */
export const planta = (x: number, y: number, w: number, h: number, a: number, speed = 1): Zone => ({
  box: [x - w / 2 - 40, y - h - 20, x + w / 2 + 40, y],
  sway: (px, py) => { const t = unit((y - py) / h), k = band(px, x - w / 2, x + w / 2, 40) * (1 - smooth(h, h + 20, y - py)); return [a * t ** 1.5 * k, -a * 0.12 * t * k, seed(x) - px * 0.008, speed * 1.7]; },
});
/** Rama o fronda que sale de (x, y) hacia (x + w, y + h). */
export const rama = (x: number, y: number, w: number, h: number, a: number, speed = 1): Zone => ({
  box: [Math.min(x, x + w), Math.min(y, y + h), Math.max(x, x + w), Math.max(y, y + h)],
  sway: (px, py) => { const t = unit(Math.hypot((px - x) / w, (py - y) / h)); return [a * 0.35 * t, a * t ** 1.4, seed(x) + px * 0.006, speed * 1.5]; },
});
/** Bandera: sujeta en x, ondea hacia x + w. */
export const tela = (x: number, y: number, w: number, h: number, a: number, speed = 1): Zone => ({
  box: [Math.min(x, x + w) - 8, y - 24, Math.max(x, x + w) + 8, y + h + 24],
  sway: (px, py) => { const t = unit((px - x) / w), k = band(py, y, y + h, 24); return [-Math.sign(w) * a * 0.3 * t * k, a * t ** 0.8 * k, seed(x) - t * 4.4, speed * 5]; },
});
/** Hilera que cuelga del borde de arriba: banderines, papel picado, ropa, cintas, velas. */
export const hilera = (x0: number, y0: number, x1: number, y1: number, a: number, speed = 1): Zone => ({
  box: [x0 - EDGE, y0, x1 + EDGE, y1 + EDGE],
  sway: (px, py) => { const t = unit((py - y0) / (y1 - y0)), k = band(px, x0, x1, EDGE) * (1 - smooth(y1, y1 + EDGE, py)); return [a * t * k, a * 0.3 * t * k, seed(x0) - px * 0.011, speed * 2.2]; },
});
/** Vela sujeta a su verga: se infla hacia los lados y el mástil, en `x`, no se mueve. */
export const vela = (x: number, y0: number, w: number, y1: number, a: number, speed = 1): Zone => ({
  box: [x - w / 2 - EDGE, y0, x + w / 2 + EDGE, y1 + EDGE],
  sway: (px, py) => { const u = Math.max(-1, Math.min(1, (px - x) / (w / 2))), t = unit((py - y0) / (y1 - y0)) * (1 - smooth(y1, y1 + EDGE, py)); return [a * u * t, a * 0.7 * Math.abs(u) ** 1.5 * t, seed(x, y0) - Math.abs(u) * 0.9, speed * 2.2]; },
});
/** Soga tensa de un ring: quieta hasta que un golpe la hace vibrar. */
export const soga = (x0: number, y0: number, x1: number, y1: number, a: number): Zone => ({
  box: [x0, y0 - EDGE, x1, y1 + EDGE],
  sway: (px, py) => [0, a * Math.sin(Math.PI * unit((px - x0) / (x1 - x0))) * band(py, y0, y1, EDGE), 0, -17],
});
/** Flota alrededor de (x, y): sube, baja y se ladea un poco. */
export const flota = (x: number, y: number, w: number, h: number, a: number, speed = 1): Zone => ({
  box: [x - w / 2 - EDGE, y - h / 2 - EDGE, x + w / 2 + EDGE, y + h / 2 + EDGE],
  sway: (px, py) => { const k = band(px, x - w / 2, x + w / 2, EDGE) * band(py, y - h / 2, y + h / 2, EDGE); return [-((py - y) / h) * a * 0.7 * k, (a + ((px - x) / w) * a * 0.8) * k, seed(x, y), speed * 1.3]; },
});
/** Se ladea sobre su centro: volantes, ruedas. `a` en radianes. */
export const rueda = (x: number, y: number, r: number, a: number, speed = 1): Zone => ({
  box: [x - r * 1.2, y - r * 1.2, x + r * 1.2, y + r * 1.2],
  sway: (px, py) => { const k = (1 - smooth(r, r * 1.18, Math.hypot(px - x, py - y))) * a; return [(py - y) * k, (px - x) * k, seed(x), speed]; },
});
/** Nubes: un viaje muy lento de ida y vuelta. */
export const nube = (x0: number, y0: number, x1: number, y1: number, a: number, speed = 1): Zone => ({
  box: [x0, y0, x1, y1],
  sway: (_, py) => [a * (1 - smooth(y1 - 120, y1, py)), 0, -1.2, speed * 0.09],
});
/** Campo de hierba: olas de viento que lo cruzan. */
export const pasto = (x0: number, y0: number, x1: number, y1: number, a: number, speed = 1): Zone => ({
  box: [x0 - 40, y0 - 30, x1 + 40, y1 + 30],
  sway: (px, py) => [a * band(px, x0, x1, 40) * band(py, y0, y1, 30), 0, -px * 0.013 + py * 0.02, speed * 2],
});

/** Superficie de agua: tiembla y echa destellos, menos cuanto más cerca del horizonte. `boats` = lo que flota encima y no debe deshacerse. */
export const agua = (x0: number, y0: number, x1: number, y1: number, k = 1, caustic = 0, boats: readonly (readonly [x: number, y: number, w: number, h: number])[] = []): Zone => ({
  box: [x0 - EDGE, y0 - 12, x1 + EDGE, y1 + 12],
  water: (px, py) => {
    const w = band(px, x0, x1, EDGE) * band(py, y0, y1, 12);
    const dry = boats.reduce((left, [x, y, bw, bh]) => left * (1 - band(px, x - bw / 2, x + bw / 2, 18) * band(py, y - bh / 2, y + bh / 2, 14)), 1);
    return [k * w * dry * (0.3 + 0.7 * unit((py - y0) / 110)), caustic * w, 1];
  },
});
/** Luz que el agua dibuja sobre el piso (`floor`) o sobre una pared. */
export const caustica = (x0: number, y0: number, x1: number, y1: number, k: number, floor = false): Zone => ({
  box: [x0 - 90, y0 - 60, x1 + 90, y1 + 60],
  water: (px, py) => [0, k * band(px, x0, x1, 90) * band(py, y0, y1, 60), floor ? 1 : 0],
});

export const LUCES = { farol: 0, neon: 1, focos: 2, alarma: 3, pulso: 4, falla: 5, ojos: 6 } as const;
/** Luz propia alrededor de (x, y): solo enciende lo que ya es claro en el dibujo. */
export const luz = (x: number, y: number, rx: number, ry: number, k: number, style: keyof typeof LUCES = 'farol'): Zone => ({
  box: [x - rx * 1.3, y - ry * 1.3, x + rx * 1.3, y + ry * 1.3],
  glow: (px, py) => [k * (1 - smooth(1, 1.3, Math.hypot((px - x) / rx, (py - y) / ry))), seed(x, y), LUCES[style]],
});
/** Está más cerca o más lejos que lo que tiene alrededor. */
export const plano = (x0: number, y0: number, x1: number, y1: number, near: number, edge = 44): Zone => ({
  box: [x0 - edge, y0 - edge, x1 + edge, y1 + edge],
  near: (px, py, base) => base + (near - base) * band(px, x0, x1, edge) * band(py, y0, y1, edge),
});

/** Cómo se aleja un lugar: la línea del horizonte, dónde empieza la pared y, si es un cuarto, sus medidas. */
export interface Depths {
  /** Altura del horizonte en la lámina. */
  readonly horizon: number;
  /** Donde el piso toca la pared del fondo. */
  readonly wall: number;
  /** Cuarto o calle en perspectiva: media anchura entre paredes y altura del techo, en unidades. */
  readonly side?: number | ((away: number) => number);
  readonly roof?: number;
}
/** Cercanía de un punto de la lámina, según el piso, las paredes, el techo y el fondo. */
export function nearness(d: Depths, px: number, py: number): number {
  const reach = SHEET.ground - d.horizon;
  const floor = (py - d.horizon) / reach;
  const back = (d.wall - d.horizon) / reach;
  const away = Math.abs(px - SHEET.middle);
  const side = typeof d.side === 'function' ? d.side(away) : d.side ? away / (d.side * SHEET.scale) : 0;
  const roof = d.roof ? (d.horizon - py) / (SHEET.scale * d.roof - reach) : 0;
  return Math.max(0, floor, back, side, roof);
}
