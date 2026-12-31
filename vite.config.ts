import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { web } from './scripts/web.ts';

/**
 * Si JUGAR.html se abrió suelto (por ejemplo, desde dentro del .zip), no hay imágenes con qué pintar
 * el juego: en vez de una pantalla vacía sale qué hacer. No usa nada que dependa del paquete.
 */
const LOOSE_NOTICE = `addEventListener('DOMContentLoaded', function () {
  if (window.__imagenes) return;
  document.body.innerHTML = '<div class="missing" role="alert"><h2>Abriste el juego sin su carpeta</h2><ol><li>Descomprime <b>EquilibrioFight-1.zip</b>, <b>EquilibrioFight-2.zip</b> y <b>EquilibrioFight-3.zip</b> en el mismo lugar: clic derecho, «Extraer todo». No basta con abrirlos.</li><li>Entra a la carpeta <b>equilibriofight</b> que se crea.</li><li>Abre <b>JUGAR.html</b> desde ahí.</li></ol></div>';
});`;
/** JUGAR.html toma las imágenes del paquete que tiene al lado, igual que los fotogramas. */
const imagePack = (): Plugin => ({
  name: 'paquete-de-imagenes',
  transformIndexHtml: () => [
    // Diferido: la página alcanza a enseñar algo mientras se lee; el juego, que es un módulo, espera su turno detrás.
    { tag: 'script', attrs: { src: './public/arte/imagenes.js', defer: true }, injectTo: 'head-prepend' },
    { tag: 'script', children: LOOSE_NOTICE, injectTo: 'head' },
  ],
});

/** `--mode single` genera un único HTML que se abre con doble clic, sin servidor. */
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: mode === 'single' ? [react(), imagePack(), viteSingleFile()] : [react(), web()],
  server: { port: 5173, open: true },
  // Sin esto, el servidor también rastrea JUGAR.html (6 MB de código ya compilado) y la primera carga tarda minutos.
  optimizeDeps: { entries: ['index.html'] },
  build: {
    outDir: mode === 'single' ? 'dist-single' : 'dist',
    assetsInlineLimit: mode === 'single' ? 100_000_000 : 4096,
    chunkSizeWarningLimit: 2000,
    // JUGAR.html lee lo que ya está en public/: copiarlo a dist-single solo ocupaba otro gigabyte de disco.
    copyPublicDir: mode !== 'single',
  },
}));
