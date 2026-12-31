import { clamp } from '../../shared/lib/math';
import type { DamageTier, FrameData } from '../characters/types';
import { SCALING_FLOOR, SCALING_PER_HIT } from './constants';

/** Niveles de deterioro. El renderizador interpola entre ellos para que el cambio sea gradual. */
export const DAMAGE_TIERS: readonly DamageTier[] = [
  { id: 'ileso', label: 'Ileso', minDamage: 0, blood: 0, bruises: 0, tears: 0, fatigue: 0 },
  { id: 'bajo', label: 'Bajo', minDamage: 0.15, blood: 0.2, bruises: 0.25, tears: 0.1, fatigue: 0.15 },
  { id: 'medio', label: 'Medio', minDamage: 0.4, blood: 0.45, bruises: 0.5, tears: 0.4, fatigue: 0.4 },
  { id: 'alto', label: 'Alto', minDamage: 0.65, blood: 0.72, bruises: 0.8, tears: 0.7, fatigue: 0.7 },
  { id: 'critico', label: 'Crítico', minDamage: 0.85, blood: 1, bruises: 1, tears: 1, fatigue: 1 },
];

export const damageRatio = (health: number, maxHealth: number): number => clamp(1 - health / maxHealth, 0, 1);

export function getDamageTier(ratio: number): DamageTier {
  let current = DAMAGE_TIERS[0]!;
  for (const tier of DAMAGE_TIERS) if (ratio >= tier.minDamage) current = tier;
  return current;
}

export const comboScaling = (previousHits: number): number => Math.max(SCALING_FLOOR, 1 - SCALING_PER_HIT * previousHits);

export function scaledDamage(base: number, previousHits: number, power: number): number {
  return Math.max(1, Math.round(base * power * comboScaling(previousHits)));
}

/** Frames que tarda en recuperarse el atacante tras el primer frame activo. */
const attackerCommitment = ({ active, recovery }: FrameData): number => active + recovery;

export const advantageOnBlock = (move: { frames: FrameData; blockstun: number }): number => move.blockstun - attackerCommitment(move.frames);
export const advantageOnHit = (move: { frames: FrameData; hitstun: number }): number => move.hitstun - attackerCommitment(move.frames);

/** Con cuánta fuerza entró un golpe. La pausa, el sonido y la sangre salen de aquí: los tres dicen lo mismo. */
export type HitForce = 'light' | 'medium' | 'heavy' | 'brutal';
export const forceOf = (damage: number): HitForce => (damage >= 95 ? 'brutal' : damage >= 65 ? 'heavy' : damage >= 40 ? 'medium' : 'light');

/** Gotas de sangre que suelta un impacto: crece con el daño del golpe y con el deterioro previo. */
export function bloodAmount(damage: number, ratio: number): number {
  return Math.round(clamp(damage / 9, 2, 26) * (0.5 + ratio * 1.9));
}
