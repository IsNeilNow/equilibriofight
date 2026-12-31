import type { CSSProperties, ReactNode } from 'react';
import { poseUrl } from '../../shared/lib/assets';
import { Screen } from '../../shared/ui/controls';
import { ROSTER } from '../characters';
import './creditos.css';

const AUTHOR = 'Edgar Marquez Montes';

function Part({ title, wide = false, children }: { title: string; wide?: boolean; children: ReactNode }) {
  return <section className="creditos__parte" data-ancha={wide}><h2>{title}</h2>{children}</section>;
}
/** Un papel y quién lo hizo, como al final de una película. */
function Role({ role, children }: { role: string; children: ReactNode }) {
  return <div className="creditos__papel"><dt>{role}</dt><dd>{children}</dd></div>;
}

export function CreditsScreen({ onBack }: { onBack: () => void }) {
  return (
    <Screen title="Créditos" onBack={onBack}>
      <div className="creditos">
        <header className="creditos__autor">
          <p>Un juego de</p>
          <h2>{AUTHOR}</h2>
          <p>Idea original, historia, diseño de personajes y dibujos</p>
        </header>
        <ul className="creditos__reparto" aria-label="Los once peleadores">
          {ROSTER.map((c, i) => <li key={c.id} style={{ '--aura': c.palette.aura, '--i': i } as CSSProperties}><img src={poseUrl(c.id, 'victoria')} alt="" draggable={false} /><span>{c.name}</span></li>)}
        </ul>
        <div className="creditos__partes">
          <Part title="El juego">
            <dl>
              <Role role="Creador">{AUTHOR}</Role>
              <Role role="Animación, entintado, efectos, música y código">Hechos para este proyecto con React, TypeScript y Three.js</Role>
              <Role role="Juego en línea">PeerJS y Trystero, con sus librerías (MIT)</Role>
            </dl>
          </Part>
          <Part title="Inspiración">
            <p>La Fundación Deportiva Equilibrio, de Colombia: el sistema VIPER, sus símbolos y su lema.</p>
          </Part>
          <Part title="Voces y música">
            <dl>
              <Role role="Voces">Supertonic 3, de Supertone (código MIT, modelo OpenRAIL-M)</Role>
              <Role role="Instrumentos">MuseScore General y FluidR3 (MIT)</Role>
            </dl>
          </Part>
          <Part title="Letras">
            <dl>
              <Role role="Pincel">Propia del juego</Role>
              <Role role="Textos">Barlow Condensed (SIL Open Font)</Role>
              <Role role="Carteles">Charm para el tailandés, Rakkas para el jawi, Anton y Londrina Solid (SIL Open Font)</Role>
              <Role role="Trazos chinos y japoneses">Datos de Make Me a Hanzi (Arphic Public License)</Role>
            </dl>
          </Part>
          <Part title="Gritos de personas de verdad" wide>
            <dl>
              <Role role="CC BY 3.0">Tim Kahn y dersuperanton</Role>
              <Role role="CC0">Cici Fyre, Brandon Song y los demás actores reunidos por AnyRPG, Warfork, pandaplague y UncleSigmund</Role>
              <Role role="Dominio público">NeoPhyTe</Role>
            </dl>
          </Part>
          <Part title="Animales grabados de verdad" wide>
            <dl>
              <Role role="CC BY 3.0">InspectorJ, GoodListener, videog y -sihiL</Role>
              <Role role="CC BY">Ian Fairley</Role>
              <Role role="CC0">Félix Blume, foxen10, schots, straget, dauser, Bidone, frasbr, ibm5155, JoelAudio, SmallQuadruped, J0ck0, ketamineface, killyourpepe, Jordan Irwin y MediaCollege</Role>
              <Role role="Dominio público">U.S. Fish &amp; Wildlife Service, Lisa Redfern e Info-farmer</Role>
            </dl>
            <p className="creditos__nota">Todas las grabaciones se recortaron, se afinaron y se mezclaron para el juego. La lista con enlaces está en scripts/sonido/CREDITOS.md.</p>
          </Part>
        </div>
        <footer className="creditos__cierre"><strong>Gracias por jugar</strong><span>EquilibrioFight, de {AUTHOR}</span></footer>
      </div>
    </Screen>
  );
}
