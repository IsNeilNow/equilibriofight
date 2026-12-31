/** Un dibujo y cómo se coloca. Unidades del escenario; ángulos en grados (positivo = hacia delante). */
export interface SpriteState {
  /** Número del dibujo en la colección del luchador. */
  readonly frame: number;
  readonly x: number;
  readonly y: number;
  /** Inclinación apoyada en los pies. */
  readonly tilt: number;
  /** Giro alrededor del centro del cuerpo (volteretas, caídas), en grados: negativo, de cabeza hacia el frente; positivo, hacia atrás. */
  readonly rot: number;
  readonly sx: number;
  readonly sy: number;
  /** Curva del cuerpo: positivo = arqueado hacia delante. */
  readonly bend: number;
  /** Cuánto se ve de lado a lado cuando alguien lo lleva dando vueltas: 1 = de costado, -1 = del otro lado. */
  readonly yaw: number;
}

export const NEUTRAL: SpriteState = { frame: 0, x: 0, y: 0, tilt: 0, rot: 0, sx: 1, sy: 1, bend: 0, yaw: 1 };

/** Convierte el frame actual de un ataque a tiempo normalizado: 0 inicio, 1 impacto, 2 fin de frames activos, 3 recuperado. */
export function attackTime(frame: number, frames: { startup: number; active: number; recovery: number }): number {
  if (frame < frames.startup) return frame / frames.startup;
  const active = frame - frames.startup;
  if (active < frames.active) return 1 + active / frames.active;
  return Math.min(3, 2 + (active - frames.active) / frames.recovery);
}
