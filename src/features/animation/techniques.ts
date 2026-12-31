import type { HitBox } from '../characters/types';

/** Alcance de cada técnica; los dibujos salen del motor de arte, con el mismo nombre que el movimiento. */
export interface Technique { readonly hit: HitBox }
const hit = (x: number, y: number, w = 0.6, h = 0.45, rot = 0): Technique => ({ hit: { x, y, w, h, rot } });

/* ───────────── Puños ───────────── */
export const jab = (reach = 0.8, h = 0.08) => hit(reach + 0.12, 1.2 + h);
export const cross = (reach = 0.95, h = 0.1) => hit(reach + 0.15, 1.2 + h, 0.7, 0.45);
export const hook = (_side: 'l' | 'r' = 'r', h = 0.18) => hit(0.78, 1.2 + h, 0.65, 0.5);
export const uppercut = (_rise = 0.18) => hit(0.62, 1.45, 0.6, 1.1);
export const lowPunch = (reach = 0.8) => hit(reach + 0.1, 0.72, 0.65, 0.4);
export const hammer = () => hit(0.8, 1.05, 0.7, 1.0, -20);
export const backfist = () => hit(0.86, 1.32, 0.75, 0.45);
/* ───────────── Codos, palmas y cuerpo ───────────── */
export const elbow = (h = 0.16) => hit(0.72, 1.2 + h, 0.55, 0.5);
export const risingElbow = () => hit(0.64, 1.5, 0.55, 0.95);
export const palm = (reach = 0.9) => hit(reach + 0.14, 1.12, 0.7, 0.55);
export const doublePalm = (reach = 0.9) => hit(reach + 0.18, 1.15, 0.8, 0.75);
export const headbutt = () => hit(0.78, 1.25, 0.65, 0.6);
export const shoulderRush = () => hit(0.64, 1.0, 0.75, 0.9);
export const forearm = (h = 0.16) => hit(0.86, 1.2 + h, 0.75, 0.55);
export const hipCheck = () => hit(0.62, 0.9, 0.75, 0.8);
export const claw = (h = 0.1, reach = 0.9) => hit(reach, 1.15 + h, 0.75, 0.7, -25);
export const clothesline = () => hit(0.82, 1.35, 0.8, 0.5);
/* ───────────── Rodillas y patadas ───────────── */
export const knee = (h = 0) => hit(0.7, 1.05 + h, 0.6, 0.6);
export const lowKick = (reach = 0.86) => hit(reach, 0.36, 0.65, 0.4);
export const frontKick = (reach = 1.0, h = 1.05) => hit(reach - 0.02, h, 0.7, 0.5);
export const highKick = (reach = 0.96, h = 1.5) => hit(reach - 0.02, h, 0.75, 0.55, 25);
export const roundhouse = (reach = 1.0, h = 1.25) => hit(reach, h, 0.75, 0.5);
export const backKick = (reach = 1.08, h = 1.0) => hit(reach + 0.02, h, 0.8, 0.5);
export const spinKick = (reach = 1.04, h = 1.4) => hit(reach, h, 0.85, 0.5);
export const axeKick = (reach = 0.86) => hit(reach, 1.15, 0.65, 1.1);
export const crouchKick = (reach = 0.96) => hit(reach - 0.05, 0.3, 0.7, 0.36);
export const sweep = (reach = 1.0) => hit(reach - 0.05, 0.18, 0.95, 0.34);
export const compass = (h = 1.35) => hit(0.98, h, 0.9, 0.55);
/* ───────────── Aéreos y vuelos ───────────── */
export const airPunch = () => hit(0.7, 0.85, 0.7, 0.6, -30);
export const airKick = (reach = 1.02, h = 0.6) => hit(reach - 0.02, h, 0.75, 0.5);
export const flyingSideKick = () => hit(1.0, 0.86, 0.9, 0.55);
export const cycloneKick = (_turns = 3) => hit(0.75, 1.2, 1.3, 0.6);
export const flipKick = () => hit(0.6, 1.4, 0.8, 1.2);
export const flyingKnee = () => hit(0.62, 1.15, 0.7, 0.85);
export const cartwheel = () => hit(0.78, 1.0, 0.95, 1.2);
export const handstandKick = () => hit(0.74, 1.35, 0.8, 1.3);
export const pounce = () => hit(0.85, 0.95, 0.95, 0.9);
export const scissors = () => hit(0.86, 0.5, 0.95, 0.8);
export const dive = (h = 0.95) => hit(0.9, h, 1.0, 0.65);
export const dropkick = () => hit(1.0, 1.05, 0.85, 0.6);
export const corkscrew = () => hit(0.8, 1.1, 1.05, 0.9);
/* ───────────── Ráfagas, proyectiles y posturas ───────────── */
export const flurry = (box: HitBox): Technique => ({ hit: box });
export const cast = () => hit(0.9, 1.1, 0.5, 0.5);
export const throwWave = () => hit(0.9, 1.0, 0.5, 0.5);
export const parryStance = () => hit(0.6, 1.0, 0.8, 1.2);
export const stomp = () => hit(0.95, 0.22, 1.7, 0.44);
export const whipStrike = (h = 0.1) => hit(1.15, 1.1 + h, 1.1, 0.6);
/* ───────────── Agarres ───────────── */
export const grabForward = () => hit(0.6, 1.0, 0.6, 1.0);
export const grabBack = () => hit(0.6, 1.0, 0.6, 1.0);
export const suplex = () => hit(0.6, 1.0, 0.65, 1.0);
export const tongueLash = () => hit(1.05, 1.15, 1.5, 0.6);
export const palmStrike = palm;
export const bearHug = () => hit(0.6, 1.05, 0.65, 1.0);
export const hurricanrana = () => hit(0.65, 1.2, 0.7, 1.0);
