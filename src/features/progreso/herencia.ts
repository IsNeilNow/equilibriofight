import { getSettings } from '../../shared/lib/settings';
import { ROSTER } from '../characters';
import { adoptEndings, seeEnding } from '../logros/album';
import { CHRONICLES } from '../story/cronicas';
import { getSlot, progressOf, SLOT_INDEXES } from '../story/partidas';
import { getRecord, settle, unlock } from './desbloqueo';

/** Había opciones guardadas al abrir la página: no es la primera vez que se juega aquí. */
const returning = ((): boolean => { try { return localStorage.getItem('equilibriofight') !== null; } catch { return false; } })();

/** Quien ya jugaba con un luchador antes de que tuviera candado lo conserva abierto. */
export function adoptOldProgress(): void {
  const { endings } = getSettings();
  const used = ROSTER.map((c) => c.id).filter((id) => endings.includes(id) || SLOT_INDEXES.some((index) => { const p = progressOf(getSlot(index), id); return p.finished || p.chapter > 0; }));
  settle(returning || used.length > 0);
  adoptEndings(endings);
  for (const index of SLOT_INDEXES) for (const id of CHRONICLES) for (const rank of progressOf(getSlot(index), id).endings) seeEnding(id, rank);
  if (!getRecord().renewed) unlock(used, false);
}
