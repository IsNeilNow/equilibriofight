import { useEffect, useState, type ReactNode } from 'react';
import { visitTopic } from '../logros/album';
import { backdropLayers } from '../../shared/lib/assets';
import { Screen, SlantButton } from '../../shared/ui/controls';
import { Cobra, Rosa, YinYang } from './simbolos';

const LEVELS = [
  { name: 'Bienestar', color: '#e8505a', note: 'Lo primero de todo: cuidar el cuerpo, atender las lesiones y adaptar el entrenamiento con ayuda del profesor.' },
  { name: 'Familia', color: '#f0983a', note: 'El segundo escalón. Lo que se aprende en el tatami también se lleva a la casa.' },
  { name: 'Estudio', color: '#f0d03a', note: 'El tercero. Entrenar y estudiar avanzan juntos.' },
  { name: 'Trabajo', color: '#4ab86a', note: 'El cuarto. Lo que uno construye con lo anterior.' },
  { name: 'Equilibrio', color: '#3a8ae0', note: 'El quinto, y el más ancho. Solo se sostiene si los otros cuatro aguantan.' },
] as const;
const NATIVE = [['하나', 'Hana'], ['둘', 'Dul'], ['셋', 'Set'], ['넷', 'Net'], ['다섯', 'Daseot'], ['여섯', 'Yeoseot'], ['일곱', 'Ilgop'], ['여덟', 'Yeodeol'], ['아홉', 'Ahop'], ['열', 'Yeol']] as const;
const SINO = [['일', 'Il'], ['이', 'I'], ['삼', 'Sam'], ['사', 'Sa'], ['오', 'O'], ['육', 'Yuk'], ['칠', 'Chil'], ['팔', 'Pal'], ['구', 'Gu'], ['십', 'Sip']] as const;
const ACTIVITIES = [
  ['Intercambios', 'Entrenamientos con otros clubes para compartir lo aprendido.'], ['Torneos', 'Cada año, en Taekwondo e Intercolegiados.'], ['Artes Marciales por la Paz', 'Iniciativa deportiva y social: el deporte como espacio de convivencia.'],
  ['Acompañamiento psicológico', 'Apoyo para quienes forman parte de la corporación.'], ['Crecimiento personal', 'Talleres cada dos meses orientados por el psicólogo.'], ['Proyección comunitaria', 'Jornadas abiertas para acercar el Taekwondo a la comunidad.'],
] as const;

function Origin() {
  return (
    <>
      <p className="found__motto">Del débil, fuerte.<br />Del fuerte, noble.</p>
      <p>La Fundación Deportiva Equilibrio nació en Colombia el <b>12 de junio de 2009</b>, cuando Nelson Andrés Pérez Zuluaga fundó el club. Es una asociación sin ánimo de lucro que usa el Taekwondo como herramienta social, educativa y competitiva para niños, jóvenes y adultos.</p>
      <dl>
        <div><dt>Misión</dt><dd>Potenciar las capacidades psicosociales y emocionales de cada integrante y formar en valores, disciplina y respeto.</dd></div>
        <div><dt>Visión</dt><dd>Formar líderes, aprovechar el tiempo libre y ofrecer un entorno sano y gratuito para la comunidad.</dd></div>
        <div><dt>Para quién</dt><dd>Para todos, sin importar edad, capacidad, género, estrato social o discapacidad.</dd></div>
      </dl>
    </>
  );
}

function Viper() {
  const [incoming, setIncoming] = useState<'recto' | 'circular'>('recto');
  const straight = incoming === 'recto';
  return (
    <div className="found__split">
      <div className="found__emblem"><Cobra /></div>
      <div>
        <h2>VIPER · 코브라</h2>
        <p>El arte de la cobra: observar, interceptar y convertir la energía del ataque en control. Dos fases que nunca se separan: <b>agarrar</b> (la mordida) y <b>golpear</b> (el veneno). El agarre es el puente, no el objetivo.</p>
        <div className="pair" role="group" aria-label="Cómo viene el ataque">
          <button type="button" aria-pressed={straight} onClick={() => setIncoming('recto')}>El ataque viene recto</button>
          <button type="button" aria-pressed={!straight} onClick={() => setIncoming('circular')}>El ataque viene circular</button>
        </div>
        <svg className="found__paths" viewBox="0 0 420 130" role="img" aria-label={straight ? 'Ataque recto, respuesta circular' : 'Ataque circular, respuesta recta'} key={incoming}>
          <path d={straight ? 'M16 65H196' : 'M16 104C60 4 150 4 196 65'} className="found__in" /><path d={straight ? 'M404 65c-30-74-150-74-176 0 20 56 90 50 104 6' : 'M404 65H226'} className="found__out" />
          <circle cx="211" cy="65" r="11" fill="#ffd12b" stroke="#17121c" strokeWidth="4" />
        </svg>
        <p>{straight ? 'Si el ataque es recto, la respuesta se vuelve circular: se desvía y se busca el agarre.' : 'Si el ataque es circular, la respuesta se vuelve recta: se intercepta y se entra directo.'}</p>
        <p className="found__game">En el juego, Lucy pelea con esta idea: su cuarto y quinto especial son el agarre y el golpe de la cobra.</p>
      </div>
    </div>
  );
}

function Symbols() {
  return (
    <ul className="found__symbols">
      <li><div className="found__emblem"><Cobra /></div><h2>용기</h2><p><b>La cobra.</b> El escudo de armas: supervivencia y control en dos fases, agarrar y golpear.</p></li>
      <li><div className="found__emblem"><Rosa /></div><h2>강인함</h2><p><b>La rosa.</b> La esencia de la mujer en la Fundación. Los pétalos son belleza, gracia y sensibilidad; las espinas, fuerza, determinación y defensa.</p></li>
      <li><div className="found__emblem"><YinYang /></div><h2>조화</h2><p><b>El yin-yang en movimiento.</b> Rodeado de sus astas, gira hasta volverse gris: el equilibrio también es aceptar el cambio.</p></li>
    </ul>
  );
}

function Pyramid() {
  const [level, setLevel] = useState(0);
  return (
    <div className="found__split">
      <ol className="found__pyramid" aria-label="Pirámide del equilibrio, de la punta a la base">
        {LEVELS.map((l, i) => <li key={l.name} style={{ '--nivel': l.color, '--ancho': `${100 - (LEVELS.length - 1 - i) * 17}%` } as React.CSSProperties}><button type="button" aria-pressed={i === level} onClick={() => setLevel(i)} onFocus={() => setLevel(i)}>{i + 1}. {l.name}</button></li>)}
      </ol>
      <div><h2>{LEVELS[level]!.name}</h2><p>{LEVELS[level]!.note}</p><h2>Uniforme negro</h2><p>El Maestro Sambombi lidera el grupo. Su poder no es dominar a otros: es la responsabilidad de guiar, proteger, enseñar con el ejemplo y decidir en beneficio de la comunidad.</p></div>
    </div>
  );
}

function Counting() {
  const table = (title: string, note: string, words: readonly (readonly [string, string])[]) => <section><h2>{title}</h2><p>{note}</p><ol className="found__count">{words.map(([hangul, sound], i) => <li key={sound}><small>{i + 1}</small><b>{hangul}</b><span>{sound}</span></li>)}</ol></section>;
  return <div className="found__counting">{table('Conteo nativo', 'Para contar repeticiones.', NATIVE)}{table('Conteo sino-coreano', 'Para fechas y cantidades.', SINO)}</div>;
}

function Community() {
  return <ul className="found__acts">{ACTIVITIES.map(([name, note]) => <li key={name}><h2>{name}</h2><p>{note}</p></li>)}</ul>;
}

const TABS: readonly { readonly id: string; readonly label: string; readonly view: () => ReactNode }[] = [
  { id: 'origen', label: 'Origen', view: Origin }, { id: 'viper', label: 'VIPER', view: Viper }, { id: 'simbolos', label: 'Símbolos', view: Symbols }, { id: 'piramide', label: 'Pirámide', view: Pyramid }, { id: 'conteo', label: 'Contar en coreano', view: Counting }, { id: 'comunidad', label: 'Comunidad', view: Community },
];

/** Quiénes son y qué enseñan, contado en el mismo club que aparece en la historia. */
export function FoundationScreen({ onBack }: { onBack: () => void }) {
  const [tab, setTab] = useState(TABS[0]!.id);
  const { view: View } = TABS.find((t) => t.id === tab)!;
  useEffect(() => { visitTopic(tab, TABS.length); }, [tab]);
  return (
    <Screen title="Fundación Equilibrio" onBack={onBack} aside="Colombia, desde 2009">
      <div className="found" style={{ '--club': backdropLayers('club').join(', ') } as React.CSSProperties}>
        <nav className="tabs found__tabs" aria-label="Temas">{TABS.map((t) => <button key={t.id} type="button" autoFocus={t.id === tab} aria-pressed={t.id === tab} onClick={() => setTab(t.id)}>{t.label}</button>)}</nav>
        <article className="found__sheet" key={tab}><View /></article>
        <div className="found__exit"><SlantButton icon="volver" onClick={onBack}>Salir al menú</SlantButton></div>
      </div>
    </Screen>
  );
}
