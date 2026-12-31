import { backdropLayers, brushUrl, coverUrl, uiUrl } from './assets';

const PIECES = ['boton', 'boton-activo', 'boton-oro', 'panel', 'papel', 'marco-retrato', 'marco-vida', 'marco-poder', 'vida', 'vida-baja', 'vida-roja', 'poder', 'poder-max', 'gong', 'ronda-si', 'ronda-no', 'trazo', 'mancha', 'puerta'] as const;
const STROKES = ['brochazo-a', 'brochazo-b', 'brochazo-c', 'bloque', 'sello-rojo', 'asta', 'asta-fondo', 'asta-fina', 'enso', 'tajo', 'tajo-fondo'] as const;

/** Publica las piezas pintadas como variables CSS (`--ui-panel`…): así cada imagen viaja una sola vez. */
export function installTheme(): void {
  const { style } = document.documentElement;
  for (const piece of PIECES) {
    const url = uiUrl(piece);
    if (url) style.setProperty(`--ui-${piece}`, `url("${url}")`);
  }
  for (const stroke of STROKES) style.setProperty(`--${stroke}`, `url("${brushUrl(stroke)}")`);
  style.setProperty('--sello', `url("${coverUrl('emblema')}")`);
  style.setProperty('--fondo-dojang', backdropLayers('dojang').join(' center / cover, '));
}
