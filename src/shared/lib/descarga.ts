/** La versión compilada para la web trae dibujos, caras y sonidos ya en binario (scripts/web.ts); JUGAR.html y el servidor local, como scripts. */
export const BINARY = import.meta.env.PROD && import.meta.env.MODE !== 'single';

const RETRY_MS: readonly number[] = [500, 1500, 3000];
/**
 * Un corte momentáneo de la conexión no deja a nadie sin dibujos ni voces. Llega en bytes y no como Blob: Chrome solo guarda
 * unos 2 GB de Blobs, tarda en soltar los que ya nadie usa y, al llenarse, toda descarga falla hasta recargar la página.
 */
export async function download(url: string): Promise<ArrayBuffer> {
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`No encuentro ${url}`);
      return await response.arrayBuffer();
    } catch (error) {
      const wait = RETRY_MS[attempt];
      if (wait === undefined) throw error;
      await new Promise((resolve) => { setTimeout(resolve, wait); });
    }
  }
}

/** Paquete binario con índice: cuatro bytes con el largo del índice, el índice en JSON y lo demás seguido. */
export async function downloadIndexed<Index>(url: string): Promise<readonly [index: Index, data: Uint8Array<ArrayBuffer>]> {
  const whole = await download(url);
  const length = new DataView(whole).getUint32(0, true);
  const index = JSON.parse(new TextDecoder().decode(new Uint8Array(whole, 4, length))) as Index;
  return [index, new Uint8Array(whole, 4 + length)];
}
