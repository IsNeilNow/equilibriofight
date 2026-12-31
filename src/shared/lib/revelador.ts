import Darkroom from './revelador.worker?worker&inline';
import type { Developed, Job, Matter } from './revelador.worker';

/** Ayudantes que revelan a la vez: siempre queda un procesador para el juego. */
const HANDS = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1));
/** Si uno no contesta en este tiempo, el dibujo sale sin revelar. */
const PATIENCE = 6000;

interface Hand { readonly worker: Worker; busy: number; readonly knows: Set<string> }
let hands: Hand[] | null = null;
let ticket = 0;
const waiting = new Map<number, { readonly done: (bitmap: ImageBitmap | null) => void; readonly hand: Hand; readonly timer: number }>();

function answer(number: number, bitmap: ImageBitmap | null): void {
  const order = waiting.get(number);
  if (!order) { bitmap?.close(); return; }
  waiting.delete(number);
  window.clearTimeout(order.timer);
  order.hand.busy--;
  order.done(bitmap);
}
/** Ya no hay en quién confiar: lo que falte sale tal cual. */
function giveUp(): void {
  hands?.forEach(({ worker }) => worker.terminate());
  hands = [];
  for (const number of [...waiting.keys()]) answer(number, null);
}
function hire(): Hand[] {
  try {
    return Array.from({ length: HANDS }, () => {
      const worker = new Darkroom();
      worker.onmessage = ({ data }: MessageEvent<Developed>) => answer(data.ticket, data.bitmap);
      worker.onerror = giveUp;
      return { worker, busy: 0, knows: new Set<string>() };
    });
  } catch { return []; }
}

/** Un dibujo con su luz ya puesta, o `null` si esta computadora no puede: entonces se usa como venía. */
export function develop(name: string, matter: () => Omit<Matter, 'name'>, order: Omit<Job, 'ticket' | 'name'>): Promise<ImageBitmap | null> {
  hands ??= hire();
  const hand = hands.reduce<Hand | null>((best, one) => (best && best.busy <= one.busy ? best : one), null);
  if (!hand) return Promise.resolve(null);
  if (!hand.knows.has(name)) { hand.knows.add(name); hand.worker.postMessage({ name, ...matter() } satisfies Matter); }
  const number = ++ticket;
  hand.busy++;
  return new Promise((done) => {
    waiting.set(number, { done, hand, timer: window.setTimeout(() => answer(number, null), PATIENCE) });
    hand.worker.postMessage({ ticket: number, name, ...order } satisfies Job);
  });
}
