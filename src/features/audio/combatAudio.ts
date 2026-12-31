import { soundPack, toBytes } from '../../shared/lib/sonidos';
import type { CharacterId, FatalityStep } from '../characters/types';
import type { HitForce } from '../combat/damage';
import { LEAPS } from '../combat/saltos';
import { isStrong } from '../combat/sentencia';
import type { GameEvent } from '../combat/state';
import { onsetOf } from './onset';
import { synthesize } from './sintesis';

/** Cuántas tomas hay de cada sonido en public/sounds/sfx/: `hit-light.mp3`, `hit-light-2.mp3`… Los hace scripts/sonido/impactos.py. */
export const SFX = {
  'hit-light': 5, 'hit-medium': 5, 'hit-heavy': 5, 'kick-light': 4, 'kick-heavy': 4, crit: 3, counter: 1, bone: 4, blood: 5, gore: 3,
  block: 4, 'block-heavy': 3, 'perfect-block': 2, parry: 2, 'guard-break': 1, grab: 2, fall: 3, wall: 1, 'swing-light': 4, 'swing-heavy': 4, 'ko-impact': 1, 'sentence-hit': 3,
} as const satisfies Readonly<Record<string, number>>;
export type SfxId = keyof typeof SFX;
export const SFX_IDS = Object.keys(SFX) as SfxId[];
export const takeName = (id: SfxId, take: number): string => (take === 1 ? id : `${id}-${take}`);

const SINGLE = import.meta.env.MODE === 'single';
export const sfxUrl = (id: SfxId, take = 1): string => `${SINGLE ? './public/' : import.meta.env.BASE_URL}sounds/sfx/${takeName(id, take)}.mp3`;
/** Los mismos archivos en un solo paquete: es lo que se lee al abrir el juego con doble clic, sin servidor. */
const PACK = 'golpes';

export interface Strike { readonly x?: number; readonly gain?: number; readonly rate?: number; readonly delay?: number }
/** Un sonido por tocar, ya decidido. */
export interface Cue extends Strike { readonly id: SfxId }
type HitEvent = Extract<GameEvent, { type: 'hit' }>;
type BlockEvent = Extract<GameEvent, { type: 'block' }>;

/** Cuánto cambian de tono y de volumen dos golpes iguales: lo bastante para que no suenen a máquina, sin que parezcan otro golpe. */
const PITCH = 0.07;
const LOUDNESS = 0.12;
/** Dentro de un combo cada golpe sube un poco de tono, hasta aquí. */
const CLIMB = 0.012;
const CLIMB_MOST = 0.11;
const COMBO_GAP = 0.9;
/** Los golpes nunca esperan turno ni callan al anterior; de aquí para arriba se calla solo lo que adorna. */
const CROWD = 20;
const MOST = 40;
const ORNAMENT: ReadonlySet<SfxId> = new Set<SfxId>(['swing-light', 'swing-heavy', 'blood']);
/** Dos veces lo mismo en el mismo instante no suma: se estorba. */
const TWIN = 0.016;
/** Desde cuánto daño truena el hueso, y desde cuánta sangre se oye salpicar. */
const BONE_AT = 85;
const BLOOD_AT = 12;
const CRITICAL_AT = 118;

/** El brazo de un cuerpo pesado suena más grave que el de uno ligero. */
export const pitchOf = (by: CharacterId): number => 1 - (LEAPS[by].weight - 1) * 0.22;
const isKick = (moveId: string): boolean => moveId.includes('k');
/** ¿De los que deciden? Un contragolpe fuerte, o uno que se lleva media barra. */
export const isCritical = ({ force, damage, counter }: Pick<HitEvent, 'force' | 'damage' | 'counter'>): boolean => (counter && (force === 'heavy' || force === 'brutal')) || damage >= CRITICAL_AT;

const BODY: Readonly<Record<HitForce, readonly [fist: SfxId, foot: SfxId, gain: number]>> = {
  light: ['hit-light', 'kick-light', 0.85], medium: ['hit-medium', 'kick-light', 0.95], heavy: ['hit-heavy', 'kick-heavy', 1], brutal: ['hit-heavy', 'kick-heavy', 1.15],
};

/** Las capas de un golpe que entró: el cuerpo del impacto y, según lo que hizo, crujido y salpicadura. */
export function hitCues(event: Pick<HitEvent, 'x' | 'force' | 'damage' | 'counter' | 'moveId' | 'blood' | 'sore'>, by: CharacterId): readonly Cue[] {
  const { x, force, damage, moveId, blood, sore, counter } = event;
  const rate = pitchOf(by);
  const [fist, foot, gain] = BODY[force];
  const critical = isCritical(event);
  const cues: Cue[] = critical ? [{ id: 'crit', x, rate }] : [{ id: isKick(moveId) ? foot : fist, x, gain, rate: force === 'medium' && isKick(moveId) ? rate * 0.92 : rate }];
  if (counter) cues.push({ id: 'counter', x, gain: 0.75 });
  // Pegar donde ya está roto suena a hueso suelto.
  if (!critical && (damage >= BONE_AT || (sore > 0.15 && cues[0]!.id.endsWith('heavy')))) cues.push({ id: 'bone', x, gain: 0.5 + sore, delay: 0.02 });
  if (blood > BLOOD_AT) cues.push({ id: 'blood', x, gain: Math.min(1.1, 0.5 + blood / 60), delay: 0.035 });
  return cues;
}
export function blockCues({ x, force, perfect }: Pick<BlockEvent, 'x' | 'force' | 'perfect'>, by: CharacterId): readonly Cue[] {
  if (perfect) return [{ id: 'perfect-block', x }];
  const heavy = force === 'heavy' || force === 'brutal';
  return [{ id: heavy ? 'block-heavy' : 'block', x, gain: heavy ? 1 : 0.9, rate: pitchOf(by) }];
}
/** Un golpe dentro de una escena: en la sentencia, en capas y con su eco. */
export function sceneCues(step: Pick<FatalityStep, 'blood' | 'sever' | 'xray'>, sentence: boolean): readonly Cue[] {
  if (!step.blood && !step.sever) return [];
  const strong = isStrong(step as FatalityStep);
  const cues: Cue[] = [strong ? { id: sentence ? 'sentence-hit' : 'crit', gain: sentence ? 1.1 : 1 } : { id: 'hit-heavy' }];
  if (step.xray) cues.push({ id: 'bone', gain: 1, delay: 0.03 });
  cues.push(step.sever ? { id: 'gore', gain: 1.1, delay: 0.04 } : { id: 'blood', gain: 0.9, delay: 0.04 });
  return cues;
}

/**
 * Los golpes. Cada uno nace con su propia fuente: por muchos que caigan juntos ninguno corta a otro. Suenan los archivos de
 * public/sounds/sfx/ y, si alguno falta, se hace al momento con osciladores y ruido (`sintesis.ts`).
 */
export class CombatAudio {
  private context: AudioContext | null = null;
  private output: AudioNode | null = null;
  private readonly takes = new Map<string, AudioBuffer>();
  private readonly lastTake = new Map<SfxId, number>();
  private readonly lastAt = new Map<SfxId, number>();
  private loading: Promise<void> | null = null;
  private alive = 0;
  private streak = 0;
  private hitAt = -Infinity;

  /** La conecta a la mesa de sonido. */
  plug(context: AudioContext, output: AudioNode): void { this.context = context; this.output = output; }

  /** Trae y descodifica todas las tomas; las que no estén se quedan sin archivo y se tocan hechas al momento. */
  prepare(report: () => void = () => undefined): Promise<void> {
    this.loading ??= Promise.all(SFX_IDS.map(async (id) => {
      await Promise.all(Array.from({ length: SFX[id] }, (_, i) => this.fetchTake(id, i + 1)));
      report();
    })).then(() => undefined);
    return this.loading;
  }
  private async fetchTake(id: SfxId, take: number): Promise<void> {
    const name = takeName(id, take);
    const bytes = (SINGLE ? null : await fetch(sfxUrl(id, take)).then((answer) => (answer.ok ? answer.arrayBuffer() : null)).catch(() => null)) ?? await soundPack(PACK).then((sounds) => (sounds?.[name] ? toBytes(sounds[name]) : null));
    const buffer = bytes && this.context ? await this.context.decodeAudioData(bytes).catch(() => null) : null;
    if (buffer) this.takes.set(name, buffer);
  }

  /** Una toma distinta de la anterior, de las que sí hay. */
  private pick(id: SfxId): AudioBuffer | null {
    const last = this.lastTake.get(id);
    const there = Array.from({ length: SFX[id] }, (_, i) => i + 1).filter((take) => this.takes.has(takeName(id, take)));
    const fresh = there.length > 1 ? there.filter((take) => take !== last) : there;
    const take = fresh[Math.floor(Math.random() * fresh.length)];
    if (take === undefined) return null;
    this.lastTake.set(id, take);
    return this.takes.get(takeName(id, take))!;
  }

  play(id: SfxId, { x = 0, gain = 1, rate = 1, delay = 0 }: Strike = {}): void {
    const { context, output } = this;
    if (!context || !output || context.state !== 'running') return;
    const now = context.currentTime;
    if (this.alive >= MOST || (this.alive >= CROWD && ORNAMENT.has(id)) || now + delay - (this.lastAt.get(id) ?? -1) < TWIN) return;
    this.lastAt.set(id, now + delay);
    const pan = context.createStereoPanner();
    pan.pan.value = Math.max(-0.7, Math.min(0.7, x / 6));
    const level = context.createGain();
    level.gain.value = gain * (1 + (Math.random() * 2 - 1) * LOUDNESS);
    level.connect(pan).connect(output);
    const pitch = rate * (1 + (Math.random() * 2 - 1) * PITCH);
    const finish = (): void => { this.alive--; pan.disconnect(); };
    this.alive++;
    const buffer = this.pick(id);
    if (!buffer) { window.setTimeout(finish, (delay + synthesize(context, level, id, now + delay, pitch) + 0.1) * 1000); return; }
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = pitch;
    source.connect(level);
    source.onended = finish;
    source.start(now + delay, onsetOf(buffer));
  }
  private all(cues: readonly Cue[], climb = 1): void { for (const { id, ...how } of cues) this.play(id, { ...how, rate: (how.rate ?? 1) * climb }); }

  /** `onHit` y `onHeavyHit`: el golpe que entró. `by` = quién lo dio. */
  hit(event: HitEvent, by: CharacterId): void {
    const now = this.context?.currentTime ?? 0;
    this.streak = now - this.hitAt < COMBO_GAP ? this.streak + 1 : 0;
    this.hitAt = now;
    this.all(hitCues(event, by), 1 + Math.min(CLIMB_MOST, this.streak * CLIMB));
  }
  /** `onBlock`: el que se paró. */
  block(event: BlockEvent, by: CharacterId): void { this.all(blockCues(event, by)); }
  /** `SENTENCIA`, y los golpes de los súper. */
  scene(step: FatalityStep, sentence: boolean): void { this.all(sceneCues(step, sentence)); }
  swing(heavy: boolean, by: CharacterId): void { this.play(heavy ? 'swing-heavy' : 'swing-light', { rate: pitchOf(by), gain: 0.95 }); }
}
