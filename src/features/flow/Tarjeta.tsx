import { cardName, isSoftware, measured } from '../../shared/lib/equipo';

type System = 'windows' | 'mac' | 'linux' | 'otro';
function system(): System {
  const { userAgent } = navigator;
  if (/Android|iPhone|iPad/.test(userAgent)) return 'otro';
  return /Windows/.test(userAgent) ? 'windows' : /Mac OS/.test(userAgent) ? 'mac' : /Linux/.test(userAgent) ? 'linux' : 'otro';
}
/** Solo la versión de doble clic trae al lado los archivos que abren el juego con la tarjeta encendida. */
const PACKED = import.meta.env.MODE === 'single';
const LAUNCHERS: Readonly<Record<System, string | null>> = { windows: 'JUGAR en Windows.bat', mac: 'JUGAR en Mac.command', linux: 'JUGAR en Linux.sh', otro: null };

function Steps() {
  const here = system();
  const launcher = PACKED ? LAUNCHERS[here] : null;
  return (
    <ol>
      {launcher && <li>Cierra el juego y abre <b>{launcher}</b>: está en la misma carpeta, junto a JUGAR.html. Le pide al navegador que use tu tarjeta. Tu avance ahí se guarda aparte: llévalo con <b>Opciones → Guardar copia de todo</b>.</li>}
      <li>{launcher ? 'O hazlo a mano: en' : 'En'} Chrome o Edge entra a <b>Configuración → Sistema</b>, enciende <b>«Usar aceleración gráfica cuando esté disponible»</b> y vuelve a abrir el navegador.</li>
      {here === 'windows' && <li>Si tu computadora tiene dos tarjetas: <b>Configuración de Windows → Sistema → Pantalla → Gráficos</b>, elige tu navegador y ponlo en <b>Alto rendimiento</b>.</li>}
    </ol>
  );
}

/** Antes de entrar, si el navegador está pintando con el procesador: por qué se ve peor y cómo se arregla. */
export function CardWarning() {
  return (
    <section className="carga__aviso">
      <h2>Tu navegador no está usando la tarjeta gráfica</h2>
      <p>Está dibujando todo con el procesador. El juego funciona, pero con menos nitidez y menos fluidez de la que tu computadora puede dar. Así se enciende:</p>
      <Steps />
      <p><b>Pulsa cualquier tecla para jugar así.</b></p>
    </section>
  );
}

/** En las opciones: con qué se está pintando. */
export function CardLine() {
  const machine = measured();
  if (!machine) return null;
  const software = isSoftware(machine.card);
  return (
    <details className="tarjeta">
      <summary>{software ? 'Sin tarjeta gráfica: pinta el procesador.' : <>Tarjeta gráfica: <b>{cardName(machine.card)}</b>.</>} Cómo usar otra</summary>
      <Steps />
    </details>
  );
}
