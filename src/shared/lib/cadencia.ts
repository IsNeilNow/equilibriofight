/**
 * Cada cuánto deja pintar el navegador. Con la batería baja o en «ahorro de energía» entrega treinta cuadros por
 * segundo aunque la computadora pueda con más: saberlo evita bajar la calidad por algo que no es su culpa.
 */
const FULL = 1000 / 60;
/** Con menos cuadros no se puede decir nada. */
const ENOUGH = 20;
const spans: number[] = [];
let beat = FULL;

/** Empieza a escuchar; la función que devuelve deja de hacerlo y saca la cuenta. */
export function listen(): () => void {
  let raf = 0;
  let last = 0;
  const step = (now: number): void => {
    if (last > 0 && !document.hidden) spans.push(now - last);
    last = now;
    raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
  return () => {
    cancelAnimationFrame(raf);
    beat = typicalBeat(spans);
  };
}

/** Los cuadros más rápidos son los que no estorbó ninguna carga: esos dicen el ritmo del navegador. */
export function typicalBeat(list: readonly number[]): number {
  if (list.length < ENOUGH) return FULL;
  const quick = [...list].sort((a, b) => a - b)[Math.floor(list.length * 0.2)]!;
  return quick > FULL * 1.6 ? Math.min(quick, 1000 / 24) : FULL;
}
/** Milisegundos entre cuadro y cuadro, en el mejor de los casos. */
export const cadence = (): number => beat;
