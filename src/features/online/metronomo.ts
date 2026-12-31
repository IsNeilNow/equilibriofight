/**
 * Con la pestaña escondida el navegador casi detiene los relojes de la página. Los de un trabajador aparte no: mientras no
 * se vea el juego, desde ahí llega el aviso de cada cuadro. Devuelve cómo pararlo.
 */
export function startMetronome(beat: () => void): () => void {
  let worker: Worker | null = null;
  let spare = 0;
  const stop = (): void => { worker?.terminate(); worker = null; window.clearInterval(spare); };
  const listen = (): void => {
    stop();
    if (!document.hidden) return;
    try {
      const url = URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 16)'], { type: 'text/javascript' }));
      worker = new Worker(url);
      URL.revokeObjectURL(url);
      worker.onmessage = beat;
    } catch { spare = window.setInterval(beat, 100); }
  };
  document.addEventListener('visibilitychange', listen);
  return () => { document.removeEventListener('visibilitychange', listen); stop(); };
}
