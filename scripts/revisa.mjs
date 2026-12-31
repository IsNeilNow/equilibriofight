// Se corre solo antes de `npm run dev`: avisa si algo falta y lo instala si puede.
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, readFileSync } from 'node:fs';
import { unpack } from './imagenes.mjs';

const [major, minor] = process.versions.node.split('.').map(Number);
const enough = (major === 20 && minor >= 19) || (major === 22 && minor >= 12) || major >= 23;
if (!enough) {
  console.error(`\n  Tienes Node ${process.versions.node} y hace falta la 22.12 o más nueva.\n  Bájala de https://nodejs.org (la que dice LTS), ciérrale a la terminal y vuelve a intentar.\n  Mientras tanto puedes jugar abriendo JUGAR.html con doble clic.\n`);
  process.exit(1);
}
if (!existsSync('public/arte/gato-1.js')) {
  console.error('\n  Falta la carpeta public/arte. Descomprime los dos .zip en el mismo lugar y corre el comando dentro de la carpeta equilibriofight.\n');
  process.exit(1);
}
// La parte 2 pudo quedar en su propia carpeta: si está cerca, se copia a su sitio. Vale solo la de esta misma entrega.
const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
const isPartTwo = (folder) => existsSync(`${folder}/parte-2.js`) && readFileSync(`${folder}/parte-2.js`, 'utf8').includes(`'${version}'`);
if (!isPartTwo('public/arte')) {
  const nearby = ['../../EquilibrioFight-2/equilibriofight', '../equilibriofight 2', '../equilibriofight-2', '../equilibriofight (1)', '../equilibriofight (2)', '../EquilibrioFight-2/equilibriofight', '../../EquilibrioFight-2 (1)/equilibriofight'];
  const found = nearby.map((folder) => `${folder}/public/arte`).find(isPartTwo);
  if (!found) {
    console.error('\n  Falta la parte 2, o es de otra entrega. Descomprime el EquilibrioFight-2.zip que llegó con este en el mismo lugar que el primero (si pregunta, combina las carpetas) y vuelve a correr el comando.\n');
    process.exit(1);
  }
  cpSync(found, 'public/arte', { recursive: true });
  console.log(`\n  Encontré la parte 2 en ${found} y la puse en su sitio.`);
}
const fresh = unpack();
if (fresh > 0) console.log(`\n  Listas ${fresh} imágenes en src/assets.`);
// Una entrega nueva puede traer librerías que la anterior no tenía: se revisan todas, no solo Vite.
const { dependencies, devDependencies } = JSON.parse(readFileSync('package.json', 'utf8'));
const missing = Object.keys({ ...dependencies, ...devDependencies }).filter((name) => !existsSync(`node_modules/${name}/package.json`));
if (missing.length > 0) {
  console.log('\n  Falta algo: instalando lo necesario (tarda un par de minutos)…\n');
  const { status } = spawnSync('npm install --no-fund --no-audit', { stdio: 'inherit', shell: true });
  if (status !== 0) {
    console.error('\n  No se pudo instalar. Revisa tu conexión y corre: npm install\n');
    process.exit(status ?? 1);
  }
}
