import { useEffect, useRef, useState } from 'react';
import { backdropLayers } from '../../shared/lib/assets';
import { SlantButton } from '../../shared/ui/controls';
import { audio } from '../audio/audioEngine';
import type { Tone } from '../characters/tintes';
import type { CharacterId } from '../characters/types';
import { StageScene, type SceneScript } from '../rendering/StageScene';
import { STAGES, type StageId } from '../rendering/stages';

const NOTES: Readonly<Record<StageId, string>> = {
  pantano: 'Un círculo de arcilla entre lirios. El que sale, pierde. Aquí manda Neil.', club: 'Tatami rojo y azul, una cobra en la pared y la puerta siempre abierta.', barco: 'Todo se mueve menos el horizonte. Cuidado con los mástiles.', calle: 'Neones, charcos y puestos de fideos que no cierran nunca.',
  escalera: 'Mil peldaños de nieve hasta el santuario. Nadie los ha contado dos veces igual.', pasillo: 'Una sola puerta al fondo y siempre parece más lejos.', compuerta: 'Del otro lado está todo el río. De este, solo ustedes.', boveda: 'El sello del suelo sigue tibio. No lo pisen.',
  dojang: 'La pared de papel se rompe si lanzas a alguien contra ella.', bangkok: 'Azotea mojada, cables llenos de cuervos y todo el barrio mirando.', templo: 'Bambú, niebla y una puerta redonda. Aquí entrena Pam Pam.',
  gimnasio: 'Papel picado, box los sábados y los volcanes al fondo.', estepa: 'Viento, yurtas y la manada que pasa a lo lejos.', palestra: 'Arena caliente, columnas viejas y olivos. Aquí nadie patea.', roda: 'Casas de colores, el mar abajo y tambores toda la tarde.',
  arrozal: 'Terrazas de agua al amanecer. Si la hierba se mueve, ya es tarde.', arena: 'Función de noche: dos de tres caídas, sin límite de tiempo.', tatami: 'Un dojo sobre el mar, de noche. Aquí espera Maestro Andre.',
  muelle: 'Tablas mojadas, barcos dormidos y olor a sal. De aquí sale el barco de la marea.', bosque: 'Los árboles cambian de lugar. Las cintas rojas no sirven de nada.', abismo: 'La biblioteca hundida. Ocho brazos la construyeron, uno por siglo.',
};
const script = (stage: StageId, [a, b]: readonly [CharacterId, CharacterId], [ta, tb]: readonly [Tone, Tone]): SceneScript => ({
  stage, loop: 600, camera: (t) => ({ x: Math.sin(t * 0.0045) * 2.4, y: 1.72, height: 4.9 - Math.min(1, t / 90) * 0.3, roll: 0 }),
  actors: [{ id: a, tone: ta, play: (t) => ({ clip: 'idle', frame: t, x: -1.5, facing: 1 }) }, { id: b, tone: tb, play: (t) => ({ clip: 'idle', frame: t + 20, x: 1.5, facing: -1 }) }],
});

/** Deja la miniatura en medio de la tira. Solo se mueve la tira, nunca la pantalla. */
function center(button: HTMLElement): void {
  const strip = button.parentElement!;
  strip.scrollTo({ left: button.offsetLeft - (strip.clientWidth - button.offsetWidth) / 2, behavior: 'smooth' });
}

/** Elección de mapa: el escenario se ve en vivo, a pantalla completa, con los dos luchadores ya parados en él. */
export function StageSelect({ players, tones, initial, onBack, onConfirm }: { players: readonly [CharacterId, CharacterId]; tones: readonly [Tone, Tone]; initial: StageId; onBack: () => void; onConfirm: (stage: StageId) => void }) {
  const container = useRef<HTMLDivElement>(null);
  const scene = useRef<StageScene | null>(null);
  const [stage, setStage] = useState<StageId>(initial);
  const [first, second] = players;
  const [mine, theirs] = tones;
  useEffect(() => {
    if (!container.current) return;
    const created = new StageScene(container.current);
    scene.current = created;
    return () => { created.dispose(); scene.current = null; };
  }, []);
  useEffect(() => { void scene.current?.load(script(stage, [first, second], [mine, theirs])); }, [stage, first, second, mine, theirs]);
  const info = STAGES.find((s) => s.id === stage)!;
  const pick = (id: StageId): void => { if (id !== stage) { audio.mapReveal(); setStage(id); } };
  useEffect(() => { void audio.ambience(stage); }, [stage]);
  useEffect(() => () => { void audio.ambience(null); }, []);
  const random = (): void => { const others = STAGES.filter((s) => s.id !== stage); pick(others[Math.floor(Math.random() * others.length)]!.id); };
  return (
    <main className="maps">
      <div className="maps__scene" ref={container} aria-hidden="true" />
      <div className="maps__wipe" key={stage} aria-hidden="true" />
      <header><button type="button" className="back" onClick={onBack}>← Luchadores</button><h1>Elige el mapa</h1></header>
      <section className="maps__info" key={`t-${stage}`}><h2>{info.name}</h2><p>{NOTES[stage]}</p></section>
      <div className="maps__strip" role="group" aria-label="Mapas">
        {STAGES.map((s) => (
          <button key={s.id} type="button" data-sound="propio" aria-label={s.name} aria-pressed={s.id === stage} autoFocus={s.id === initial} onFocus={(e) => { center(e.currentTarget); pick(s.id); }} onMouseEnter={() => pick(s.id)} onDoubleClick={() => onConfirm(s.id)} onClick={(e) => (e.detail === 0 && s.id === stage ? onConfirm(s.id) : pick(s.id))}>
            <i style={{ backgroundImage: backdropLayers(s.id).join(', ') }} />
          </button>
        ))}
        <button type="button" className="maps__random" data-sound="propio" aria-label="Al azar" onClick={random}><i>?</i></button>
      </div>
      <div className="maps__go"><SlantButton icon="jugar" tone="principal" onClick={() => onConfirm(stage)}>Pelear aquí</SlantButton></div>
    </main>
  );
}
