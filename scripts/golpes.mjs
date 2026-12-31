// Junta public/sounds/sfx/*.mp3 en public/sonido/golpes.js, que es lo que se lee al abrir JUGAR.html con doble clic.
// Si cambias un golpe por un archivo tuyo con el mismo nombre, corre `npm run golpes` y también se oirá ahí.
import { readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const from = join(root, 'public/sounds/sfx');
const takes = readdirSync(from).filter((name) => name.endsWith('.mp3')).sort();
const sounds = Object.fromEntries(takes.map((name) => [name.slice(0, -4), readFileSync(join(from, name)).toString('base64')]));
writeFileSync(join(root, 'public/sonido/golpes.js.tmp'), `__son("golpes",${JSON.stringify(sounds)});\n`);
renameSync(join(root, 'public/sonido/golpes.js.tmp'), join(root, 'public/sonido/golpes.js'));
console.log(`golpes.js: ${takes.length} sonidos`);
