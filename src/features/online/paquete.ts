import type { InputMask } from '../combat/input';

/**
 * Lo que cruza de una pantalla a otra sesenta veces por segundo. Lleva todas las entradas que el otro aún no confirma:
 * si un paquete se pierde, el siguiente trae lo mismo y nadie espera a que se repita.
 */
export interface Pulse {
  /** De qué pelea es: los paquetes atrasados de la anterior se tiran. */
  readonly bout: number;
  /** Cuadro de la primera entrada. */
  readonly from: number;
  readonly masks: readonly InputMask[];
  /** Ya tengo todas las tuyas hasta este cuadro, sin contarlo. */
  readonly got: number;
  /** Por qué cuadro va mi pelea. */
  readonly frame: number;
  /** Mi reloj al mandarlo; el último tuyo que vi; y hace cuánto lo vi. Con eso se mide la ida y vuelta. */
  readonly sent: number;
  readonly echo: number;
  readonly held: number;
}

const HEAD = 20;
/** Lo más que cabe: con dos segundos de entradas sin confirmar, el problema es otro. */
export const MOST = 120;
/** Los relojes viajan en milisegundos y dan la vuelta cada minuto. */
export const CLOCK = 0x10000;

export function pack({ bout, from, masks, got, frame, sent, echo, held }: Pulse): Uint8Array<ArrayBuffer> {
  const some = masks.slice(0, MOST);
  const bytes = new Uint8Array(HEAD + some.length * 2);
  const view = new DataView(bytes.buffer);
  view.setUint8(0, bout & 0xff);
  view.setUint8(1, some.length);
  view.setUint32(2, from);
  view.setUint32(6, got);
  view.setUint32(10, frame);
  view.setUint16(14, sent % CLOCK);
  view.setUint16(16, echo % CLOCK);
  view.setUint16(18, Math.min(CLOCK - 1, held));
  some.forEach((mask, i) => view.setUint16(HEAD + i * 2, mask));
  return bytes;
}

/** `null` si no es un paquete de los nuestros. */
export function unpack(data: ArrayBuffer): Pulse | null {
  if (data.byteLength < HEAD) return null;
  const view = new DataView(data);
  const count = view.getUint8(1);
  if (data.byteLength !== HEAD + count * 2) return null;
  return {
    bout: view.getUint8(0), from: view.getUint32(2), got: view.getUint32(6), frame: view.getUint32(10), sent: view.getUint16(14), echo: view.getUint16(16), held: view.getUint16(18),
    masks: Array.from({ length: count }, (_, i) => view.getUint16(HEAD + i * 2)),
  };
}
