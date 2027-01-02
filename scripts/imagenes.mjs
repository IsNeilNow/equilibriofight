// Las imágenes sueltas viajan una sola vez en el .zip. Las láminas de cada lugar van en su propio archivo
// (public/arte/fondos/<lugar>.js), que el juego lee al llegar ahí; las demás van juntas en public/arte/imagenes.js.
// Las viñetas de las historias van por crónica en public/arte/vinetas/<crónica>.js, que viajan en la tercera parte.
// JUGAR.html las lee de esos archivos; para el código fuente se sacan a src/assets la primera vez.
//   node scripts/imagenes.mjs junta    src/assets/**/*.webp → public/arte/imagenes.js, public/arte/fondos/*.js y public/arte/vinetas/*.js
//   node scripts/imagenes.mjs saca     al revés: las que falten y las que se quedaron de una entrega anterior
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';

const ROOT = 'src/assets';
const PACK = 'public/arte/imagenes.js';
const STAGES = 'public/arte/fondos';
const HEAD = 'window.__imagenes=';
const STAGE_HEAD = 'window.__fondo&&__fondo(';
const PANELS = 'public/arte/vinetas';
const PANEL_HEAD = 'window.__vinetas&&__vinetas(';

function* walk(folder) {
  for (const entry of readdirSync(folder, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) yield* walk(path);
    else if (entry.name.endsWith('.webp')) yield path;
  }
}

/** Las capas del escenario van aparte; su vista completa se usa en menús, así que va con las demás. */
const stageSheet = (name) => (name.startsWith('escenarios/') && !name.endsWith('-vista') ? name.slice('escenarios/'.length) : null);

/** Un archivo por grupo: `cabeza"grupo",{nombre: dibujo});`. */
function writeGroups(folder, head, groups) {
  rmSync(folder, { recursive: true, force: true });
  mkdirSync(folder, { recursive: true });
  for (const [group, sheets] of Object.entries(groups)) writeFileSync(join(folder, `${group}.js`), `${head}${JSON.stringify(group)},${JSON.stringify(sheets)});\n`);
}
function* readGroups(folder, head) {
  if (existsSync(folder)) for (const file of readdirSync(folder).filter((name) => name.endsWith('.js'))) {
    const text = readFileSync(join(folder, file), 'utf8').trim();
    yield [file.slice(0, -3), JSON.parse(text.slice(text.indexOf(',', head.length) + 1, -2))];
  }
}

export function pack() {
  const images = {};
  const stages = {};
  const panels = {};
  for (const path of walk(ROOT)) {
    const name = relative(ROOT, path).split(sep).join('/').replace(/\.webp$/, '');
    const data = readFileSync(path).toString('base64');
    const sheet = stageSheet(name);
    const [, tale, panel] = /^vinetas\/([^/]+)\/(.+)$/.exec(name) ?? [];
    if (tale) (panels[tale] ??= {})[panel] = data;
    else if (sheet) (stages[sheet.split(/[~-]/)[0]] ??= {})[sheet] = data;
    else images[name] = data;
  }
  writeFileSync(`${PACK}.tmp`, `${HEAD}${JSON.stringify(images)};\n`);
  renameSync(`${PACK}.tmp`, PACK);
  writeGroups(STAGES, STAGE_HEAD, stages);
  writeGroups(PANELS, PANEL_HEAD, panels);
  return { images: Object.keys(images).length, stages: Object.keys(stages).length, panels: Object.values(panels).reduce((sum, art) => sum + Object.keys(art).length, 0) };
}

/** Devuelve cuántas imágenes hizo falta sacar. */
export function unpack() {
  if (!existsSync(PACK)) return 0;
  const images = JSON.parse(readFileSync(PACK, 'utf8').trim().slice(HEAD.length, -1));
  for (const [, sheets] of readGroups(STAGES, STAGE_HEAD)) for (const [name, data] of Object.entries(sheets)) images[`escenarios/${name}`] = data;
  for (const [tale, sheets] of readGroups(PANELS, PANEL_HEAD)) for (const [name, data] of Object.entries(sheets)) images[`vinetas/${tale}/${name}`] = data;
  const packed = statSync(PACK).mtimeMs;
  let count = 0;
  for (const [name, data] of Object.entries(images)) {
    const path = join(ROOT, `${name}.webp`);
    // Una imagen retocada después de armar el paquete es del que la está dibujando: no se toca.
    if (existsSync(path) && statSync(path).mtimeMs >= packed) continue;
    const bytes = Buffer.from(data, 'base64');
    if (existsSync(path) && readFileSync(path).equals(bytes)) continue;
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, bytes);
    count++;
  }
  return count;
}

const order = process.argv[1]?.endsWith('imagenes.mjs') ? process.argv[2] : undefined;
if (order === 'junta') { const { images, stages, panels } = pack(); console.log(`${images} imágenes juntas en ${PACK}, ${stages} lugares en ${STAGES} y ${panels} viñetas en ${PANELS}`); }
if (order === 'saca') console.log(`${unpack()} imágenes sacadas a ${ROOT}`);
