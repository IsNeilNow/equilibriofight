const native = (Uint8Array as unknown as { fromBase64?: (text: string) => Uint8Array<ArrayBuffer> }).fromBase64;
/** El navegador trae una función rápida para esto; en los más viejos se hace letra por letra. */
export const HAS_FAST_DECODE = native !== undefined;

/** Suelta ya la memoria de un trozo que no se va a volver a leer. Son megas por dibujo: esperar a que el navegador recoja la basura llenaría la computadora. */
export function free(...used: readonly (ArrayBufferView | null | undefined)[]): void {
  for (const data of used) (data?.buffer as (ArrayBuffer & { transfer?: (length: number) => ArrayBuffer }) | undefined)?.transfer?.(0);
}

/** De texto base64 a bytes. */
export function decode(text: string): Uint8Array<ArrayBuffer> {
  if (native) return native.call(Uint8Array, text);
  const raw = atob(text);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}
