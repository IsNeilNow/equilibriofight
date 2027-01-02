import { readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Plugin } from 'vite';

/** parte-2.js también termina en número, pero es solo la marca de la segunda parte. */
const VOLUME = /^(?!parte-)[a-z]+-(1|2|3|tintes)\.js$/;
const FACES = /^caras-[a-z]+\.js$/;

const bytes = (base64: string): Buffer => Buffer.from(base64, 'base64');
/** Cuatro bytes con el largo del índice, el índice y lo demás seguido: lo lee src/shared/lib/descarga.ts. */
function indexed(index: string, data: Buffer): Buffer {
  const head = Buffer.from(index);
  const length = Buffer.alloc(4);
  length.writeUInt32LE(head.length);
  return Buffer.concat([length, head, data]);
}
function swap(folder: string, file: string, data: Buffer): void {
  writeFileSync(join(folder, file.replace(/\.js$/, '.bin')), data);
  rmSync(join(folder, file));
}
const odd = (file: string): never => { throw new Error(`${file} no tiene la forma de un paquete del juego`); };

/**
 * Aligera lo que se sube a un servidor (GitHub Pages admite 1 GB). Dibujos, caras y sonidos viajan como texto para
 * poder leerse sin servidor; en la web no hace falta: van en binario, una cuarta parte más ligeros y sin descodificar.
 * También quita los paquetes que solo lee JUGAR.html.
 */
export function web(): Plugin {
  let out = '';
  return {
    name: 'version-web',
    apply: 'build',
    configResolved(config) { out = resolve(config.root, config.build.outDir); },
    closeBundle() {
      const art = join(out, 'arte');
      rmSync(join(art, 'imagenes.js'), { force: true });
      for (const folder of ['fondos', 'vinetas']) rmSync(join(art, folder), { recursive: true, force: true });
      for (const file of readdirSync(art)) {
        const text = VOLUME.test(file) || FACES.test(file) ? readFileSync(join(art, file), 'utf8') : '';
        if (VOLUME.test(file)) {
          const [, data] = /^\s*__arte\("[^"]+","([A-Za-z0-9+/=]*)"\);?\s*$/.exec(text) ?? odd(file);
          swap(art, file, bytes(data!));
        } else if (FACES.test(file)) {
          const [, index, data] = /^\s*__caras\("[^"]+",(\{.*\}),"([A-Za-z0-9+/=]*)"\);?\s*$/s.exec(text) ?? odd(file);
          swap(art, file, indexed(index!, bytes(data!)));
        }
      }
      const sound = join(out, 'sonido');
      for (const file of readdirSync(sound)) {
        const [, body] = /^\s*__son\("[^"]+",(\{.*\})\);?\s*$/s.exec(readFileSync(join(sound, file), 'utf8')) ?? odd(file);
        const sounds = Object.entries(JSON.parse(body!) as Record<string, string>).map(([key, data]) => [key, bytes(data)] as const);
        swap(sound, file, indexed(JSON.stringify(Object.fromEntries(sounds.map(([key, data]) => [key, data.length]))), Buffer.concat(sounds.map(([, data]) => data))));
      }
    },
  };
}
