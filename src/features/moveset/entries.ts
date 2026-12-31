import { isLoop } from '../animation/dibujos';
import { clipDuration, getMove } from '../characters';
import type { Character, Combo, Command, Fatality, GuardLevel, Move } from '../characters/types';
import { advantageOnBlock, scaledDamage } from '../combat/damage';

export type MovesetTab = 'base' | 'golpes' | 'agarres' | 'combos' | 'especiales' | 'fatalities';

export const TABS: readonly { readonly id: MovesetTab; readonly label: string }[] = [
  { id: 'base', label: 'Movimiento' }, { id: 'golpes', label: 'Golpes' }, { id: 'agarres', label: 'Agarres' },
  { id: 'combos', label: 'Combos' }, { id: 'especiales', label: 'Especiales' }, { id: 'fatalities', label: 'Sentencias' },
];

interface EntryBase {
  readonly id: string;
  readonly name: string;
  readonly tab: MovesetTab;
  readonly commands: readonly Command[];
  readonly iconClip: string;
}

/** Cada variante sabe qué mostrar y cómo previsualizarse. */
export type MovesetEntry =
  | (EntryBase & { readonly kind: 'base'; readonly clips: readonly string[]; readonly note: string })
  | (EntryBase & { readonly kind: 'golpe'; readonly clips: readonly string[]; readonly move: Move })
  | (EntryBase & { readonly kind: 'combo'; readonly clips: readonly string[]; readonly combo: Combo; readonly damage: number })
  | (EntryBase & { readonly kind: 'fatality'; readonly fatality: Fatality; readonly index: 0 | 1 });

const BASE_MOVES: readonly { readonly clip: string; readonly name: string; readonly command: Command; readonly note: string }[] = [
  { clip: 'idle', name: 'Guardia', command: [], note: 'Con daño alto respira agitado y baja los brazos.' },
  { clip: 'walk-f', name: 'Caminar adelante', command: [['F']], note: 'Mantén presionado.' },
  { clip: 'walk-b', name: 'Caminar atrás', command: [['B']], note: 'Más lento que avanzar y con la guardia alta.' },
  { clip: 'crouch', name: 'Agacharse', command: [['D']], note: 'Esquiva los golpes altos.' },
  { clip: 'jump-n', name: 'Salto vertical', command: [['U']], note: 'Puedes golpear una vez en el aire.' },
  { clip: 'jump-f', name: 'Salto adelante', command: [['U', 'F']], note: 'Para caerle encima. Puedes golpear una vez en el aire.' },
  { clip: 'jump-b', name: 'Salto atrás', command: [['U', 'B']], note: 'Repliegue corto, sin dejar de ver al rival.' },
  { clip: 'run', name: 'Carrera', command: [['F'], ['F']], note: 'Dos toques. Se cancela en cualquier ataque.' },
  { clip: 'dash-b', name: 'Dash atrás', command: [['B'], ['B']], note: 'Dos toques.' },
  { clip: 'block', name: 'Bloqueo alto', command: [['BL']], note: 'Detiene altos, medios y overheads. Gasta postura.' },
  { clip: 'block-low', name: 'Bloqueo bajo', command: [['D', 'BL']], note: 'Necesario contra barridas y patadas bajas.' },
  { clip: 'getup', name: 'Levantarse', command: [], note: 'Invulnerable mientras se incorpora.' },
  { clip: 'taunt', name: 'Burla', command: [['TA']], note: 'Carga energía mientras dura.' },
  { clip: 'victory', name: 'Victoria', command: [], note: 'Pose propia al ganar.' },
  { clip: 'derrota', name: 'Derrota', command: [], note: 'Cómo acepta que perdió cuando se acaba el tiempo.' },
];

const UNIVERSAL: readonly { readonly id: string; readonly name: string; readonly command: Command; readonly clip: string; readonly note: string }[] = [
  { id: 'zonas', name: 'Partes heridas', command: [], clip: 'hit-arm', note: 'Donde ya duele entra hasta 40 % más de daño. Si pegas con esa parte, haces hasta 40 % menos. Al romperse se ve el hueso.' },
  { id: 'contra', name: 'Contraataque', command: [['BL'], ['HP']], clip: 'contra', note: 'Bloquea justo antes del golpe y responde con puño fuerte. Si llegas a tiempo, el otro queda vendido.' },
  { id: 'ex', name: 'Versión EX', command: [['BL', 'SP']], clip: 'sp1', note: 'Mantén Bloqueo al lanzar cualquier especial. Cuesta 1 barra: +35 % de daño.' },
  { id: 'max', name: 'Modo MAX', command: [['BL', 'TH']], clip: 'taunt', note: 'Cuesta 1 barra y dura 9 segundos: +20 % de daño y puedes cancelar un especial en otro.' },
  { id: 'breaker', name: 'Combo Breaker', command: [['F', 'BL']], clip: 'block', note: 'Mientras te golpean. Cuesta 2 barras y corta el combo rival.' },
];

const tabOf = (move: Move): MovesetTab => (move.kind === 'agarre' ? 'agarres' : move.kind === 'especial' || move.kind === 'super' || move.kind === 'definitivo' || move.kind === 'oculto' ? 'especiales' : 'golpes');

function comboDamage(character: Character, combo: Combo): number {
  return combo.moveIds.reduce((sum, id, i) => sum + scaledDamage(getMove(character.id, id).damage, i, character.stats.power), 0);
}

/** `discovered`: si ya se hizo el superespecial oculto, se muestra entero; si no, solo una pista. */
export function buildMoveset(character: Character, discovered: boolean): MovesetEntry[] {
  const base = BASE_MOVES.map((m): MovesetEntry => ({ kind: 'base', id: m.clip, name: m.name, tab: 'base', commands: m.command.length ? [m.command] : [], iconClip: m.clip, clips: [m.clip], note: m.note }));
  const universal = UNIVERSAL.map((m): MovesetEntry => ({ kind: 'base', id: m.id, name: m.name, tab: 'especiales', commands: [m.command], iconClip: m.clip, clips: [m.clip], note: m.note }));
  const moves = character.moves.filter((m) => m.kind !== 'remate' && m.kind !== 'oculto').map((move): MovesetEntry => ({ kind: 'golpe', id: move.id, name: move.name, tab: tabOf(move), commands: [move.command], iconClip: move.id, clips: [move.id], move }));
  const hidden = character.moves.flatMap((move): MovesetEntry[] => {
    if (move.kind !== 'oculto') return [];
    if (discovered) return [{ kind: 'golpe', id: move.id, name: move.name, tab: 'especiales', commands: [move.command], iconClip: 'ult', clips: [move.id], move }];
    return [{ kind: 'base', id: 'oculto', name: '¿ ? ?', tab: 'especiales', commands: [], iconClip: 'secreto', clips: ['charge'], note: `Superespecial oculto. Pide el modo MAX encendido, dos barras y la vida en rojo. Pista: ${move.hint}` }];
  });
  const combos = character.combos.map((combo): MovesetEntry => ({
    kind: 'combo', id: combo.id, name: combo.name, tab: 'combos', commands: combo.inputs, iconClip: combo.moveIds[combo.moveIds.length - 1]!, clips: combo.moveIds, combo, damage: comboDamage(character, combo),
  }));
  const fatalities = character.fatalities.map((fatality, i): MovesetEntry => ({
    kind: 'fatality', id: fatality.id, name: fatality.name, tab: 'fatalities', commands: [fatality.command], iconClip: fatality.id, fatality, index: i as 0 | 1,
  }));
  return [...base, ...moves, ...combos, ...universal, ...hidden, ...fatalities];
}

export const LEVEL_LABELS: Readonly<Record<GuardLevel, string>> = {
  alto: 'Alto', medio: 'Medio', bajo: 'Bajo', overhead: 'Overhead', imbloqueable: 'Imbloqueable',
};

export interface Stat { readonly label: string; readonly value: string }

const signed = (n: number): string => (n > 0 ? `+${n}` : `${n}`);

export function entryStats(character: Character, entry: MovesetEntry): Stat[] {
  if (entry.kind === 'base') return [];
  if (entry.kind === 'fatality') return [{ label: 'Resultado', value: 'Letal' }, { label: 'Pasos', value: `${entry.fatality.steps.length}` }, { label: 'Duración', value: `${(entry.fatality.duration / 60).toFixed(1)} s` }];
  if (entry.kind === 'combo') return [{ label: 'Daño', value: `${entry.damage}` }, { label: 'Golpes', value: `${entry.combo.moveIds.length}` }];
  const { move } = entry;
  const damage = Math.round(move.damage * character.stats.power);
  const cost = move.kind === 'super' ? '1 barra' : move.kind === 'definitivo' ? '3 barras' : move.kind === 'oculto' ? 'MAX + 2 barras' : null;
  return [
    ...(cost ? [{ label: 'Costo', value: cost }] : []), { label: 'Daño', value: `${damage}` }, { label: 'Nivel', value: LEVEL_LABELS[move.level] },
    { label: 'Inicio', value: `${move.frames.startup}` }, { label: 'Activo', value: `${move.frames.active}` }, { label: 'Recuperación', value: `${move.frames.recovery}` },
    ...(move.level === 'imbloqueable' ? [] : [{ label: 'En bloqueo', value: signed(advantageOnBlock(move)) }]),
    { label: 'Aturdimiento', value: `${move.hitstun}` },
  ];
}

const HOLD_FRAMES = 26;
const LOOPED_HOLD = 90;
/** Al encadenar, cada golpe se corta en su ventana de cancelación, igual que en combate. */
const CHAIN_EXTRA = 7;

/** Qué clip y frame toca en el instante `t` de la vista previa. */
export function samplePreview(character: Character, clips: readonly string[], t: number): { clip: string; frame: number } {
  const segments = clips.map((clip, i) => {
    const move = character.moves.find((m) => m.id === clip);
    const chained = i < clips.length - 1 && move;
    const total = chained ? move.frames.startup + move.frames.active + CHAIN_EXTRA : clipDuration(character.id, clip);
    const looped = isLoop(character.id, clip);
    return { clip, frames: looped ? Math.max(LOOPED_HOLD, total * 2) : total };
  });
  const holds = clips.length > 1 || character.moves.some((m) => m.id === clips[0]) || !segments.every((s) => s.frames >= LOOPED_HOLD);
  const total = segments.reduce((sum, s) => sum + s.frames, 0);
  let time = t % (total + (holds ? HOLD_FRAMES : 0));
  for (const segment of segments) {
    if (time < segment.frames) return { clip: segment.clip, frame: time };
    time -= segment.frames;
  }
  return { clip: 'idle', frame: time };
}
