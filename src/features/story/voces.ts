import type { Step } from './cronicas/tipos';

/** Huella corta de un texto (FNV-1a): la misma cuenta que hace scripts/sonido/voces.py al grabar. */
export function voiceKey(who: string, text: string): string {
  let hash = 0x811c9dc5;
  const full = `${who}|${text}`;
  for (let i = 0; i < full.length; i++) hash = Math.imul(hash ^ full.charCodeAt(i), 0x01000193) >>> 0;
  return hash.toString(16).padStart(8, '0');
}
/** Quién dice la línea, tal como aparece en el guion: el actor, «@voz fuera de cuadro» o el narrador. */
export const whoSays = (step: Extract<Step, { do: 'dice' | 'narra' }>): string => (step.do === 'narra' ? 'narra' : step.slot ?? `@${step.name}`);
