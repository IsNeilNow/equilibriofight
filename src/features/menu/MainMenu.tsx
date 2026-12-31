import { useEffect, useRef, useState } from 'react';
import { uiUrl } from '../../shared/lib/assets';
import { Icon, type IconName } from '../../shared/ui/Icon';
import { Seal } from '../../shared/ui/Seal';
import { audio } from '../audio/audioEngine';
import { StageScene } from '../rendering/StageScene';
import { MENU_SCENES } from './menuScripts';

export type MenuTarget = 'historia' | 'torre' | 'infierno' | 'versus' | 'linea' | 'practica' | 'movimientos' | 'controles' | 'galeria' | 'opciones' | 'fundacion' | 'creditos';

const ITEMS: readonly { readonly id: MenuTarget; readonly label: string; readonly icon: IconName; readonly note: string }[] = [
  { id: 'historia', label: 'Modo historia', icon: 'historia', note: 'Once vidas, y tres finales para cada una.' },
  { id: 'torre', label: 'Las torres', icon: 'torre', note: 'De 5, 9 y 11 pisos. Cada una se sueña distinto.' },
  { id: 'infierno', label: 'Infierno', icon: 'fuego', note: 'Debajo de todos los finales hay una puerta.' },
  { id: 'versus', label: 'Versus local', icon: 'versus', note: 'Contra la computadora o dos personas en el mismo equipo.' },
  { id: 'linea', label: 'Jugar en línea', icon: 'enlace', note: 'Una sala con código: cada quien en su pantalla, donde esté.' },
  { id: 'practica', label: 'Modo práctica', icon: 'practica', note: 'Ensaya combos con vida infinita y datos de cada golpe.' },
  { id: 'movimientos', label: 'Lista de movimientos', icon: 'lista', note: 'Cada golpe, combo y sentencia, con las teclas exactas.' },
  { id: 'controles', label: 'Controles', icon: 'controles', note: 'Qué hace cada tecla y cada botón del control.' },
  { id: 'galeria', label: 'Sala de logros', icon: 'galeria', note: 'Tus finales, orígenes, torres y logros.' },
  { id: 'opciones', label: 'Opciones', icon: 'opciones', note: 'Dificultad, sonido, gráficos y violencia.' },
  { id: 'fundacion', label: 'Fundación Equilibrio', icon: 'corazon', note: 'De dónde viene la idea: VIPER, los símbolos y la pirámide.' },
  { id: 'creditos', label: 'Créditos', icon: 'creditos', note: 'Quién hizo este juego.' },
];
const WIPE_MS = 260;
const CHOOSE_MS = 260;

export function MainMenu({ initial, onSelect }: { initial: MenuTarget; onSelect: (target: MenuTarget) => void }) {
  const container = useRef<HTMLDivElement>(null);
  const scene = useRef<StageScene | null>(null);
  const [active, setActive] = useState<MenuTarget>(initial);
  const [wipe, setWipe] = useState(0);
  const [chosen, setChosen] = useState<MenuTarget | null>(null);

  useEffect(() => {
    if (!container.current) return;
    const created = new StageScene(container.current);
    scene.current = created;
    return () => { created.dispose(); scene.current = null; };
  }, []);

  // La primera escena entra directa; las siguientes cambian cuando la pincelada tapa la pantalla.
  const shown = useRef<MenuTarget | null>(null);
  useEffect(() => {
    if (shown.current === null) {
      shown.current = active;
      void scene.current?.load(MENU_SCENES[active]);
      return;
    }
    if (shown.current === active) return;
    setWipe((n) => n + 1);
    const timer = window.setTimeout(() => { shown.current = active; void scene.current?.load(MENU_SCENES[active]); }, WIPE_MS);
    return () => window.clearTimeout(timer);
  }, [active]);
  // StrictMode vuelve a montar la escena en desarrollo: hay que cargarla otra vez.
  useEffect(() => () => { shown.current = null; }, []);

  const focus = (id: MenuTarget): void => {
    if (id === active) return;
    audio.tick();
    setActive(id);
  };
  /** La opción elegida parpadea un instante antes de cambiar de pantalla. */
  const choose = (id: MenuTarget): void => {
    if (chosen) return;
    setChosen(id);
    window.setTimeout(() => onSelect(id), CHOOSE_MS);
  };
  const current = ITEMS.find((item) => item.id === active)!;
  return (
    <main className="menu">
      <div className="menu__scene" ref={container} aria-hidden="true" />
      {wipe > 0 && <div className="menu__wipe" key={wipe} aria-hidden="true" />}
      <div className="menu__ink" aria-hidden="true" />
      <Seal className="menu__seal" />
      <div className="menu__panel">
        <h1 className="logo"><img src={uiUrl('logo')} alt="EquilibrioFight" /></h1>
        <nav aria-label="Menú principal">
          {ITEMS.map((item, i) => (
            <button key={item.id} type="button" className="choice" data-active={item.id === active} style={{ animationDelay: `${120 + i * 45}ms` }} autoFocus={item.id === initial}
              data-chosen={chosen === item.id} data-dim={chosen !== null && chosen !== item.id}
              onMouseEnter={(e) => e.currentTarget.focus()} onFocus={() => focus(item.id)} onClick={() => choose(item.id)}>
              <Icon name={item.icon} /><span>{item.label}</span>
            </button>
          ))}
        </nav>
        <p className="menu__note" key={active}>{current.note}</p>
      </div>
    </main>
  );
}
