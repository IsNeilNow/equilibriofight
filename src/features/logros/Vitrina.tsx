import { useState } from 'react';
import { backdropLayers, plateUrl, poseUrl, worldUrl } from '../../shared/lib/assets';
import { useSettings } from '../../shared/lib/settings';
import { Screen } from '../../shared/ui/controls';
import { Icon } from '../../shared/ui/Icon';
import { ROSTER } from '../characters';
import type { CharacterId } from '../characters/types';
import { useRecord } from '../progreso/desbloqueo';
import { CHRONICLES, chronicleName, endingOf, faceOf, getChronicle, isCampaign, prologue, RANK_NAMES, RANK_NEEDS, RANKS, towerTale, worldOf } from '../story/cronicas';
import { TOWER_SIZES, type ChronicleId, type Film, type Rank, type TowerSize } from '../story/cronicas/tipos';
import { SceneScreen } from '../story/escena/SceneScreen';
import { useSlots } from '../story/partidas';
import { TOWERS } from '../torre/pisos';
import { ALL_ENDINGS, hasEnding, hasTower, seenEndings, useAlbum } from './album';
import { FEATS, progressOfFeat, type Feat } from './logros';
import './logros.css';

type Tab = 'finales' | 'origenes' | 'torres' | 'logros';
interface Showing { readonly film: Film; readonly pack: string; readonly label: string }

/** La sala donde se guarda todo lo conseguido: finales, orígenes, crónicas de la torre y logros. */
export function TrophyRoom({ onBack }: { onBack: () => void }) {
  const album = useAlbum();
  const [tab, setTab] = useState<Tab>('finales');
  const [showing, setShowing] = useState<Showing | null>(null);
  if (showing) return <SceneScreen cinema key={showing.label} chronicle={showing.pack} steps={showing.film.steps} label={showing.label} onDone={() => setShowing(null)} onExit={() => setShowing(null)} />;
  const feats = Object.keys(album.feats).length;
  const tabs: readonly { readonly id: Tab; readonly label: string; readonly count: string }[] = [
    { id: 'finales', label: 'Finales', count: `${seenEndings(album)}/${ALL_ENDINGS}` }, { id: 'origenes', label: 'Orígenes', count: `${album.origins.length}/${ROSTER.length}` },
    { id: 'torres', label: 'Torres', count: `${album.towers.length}/${ROSTER.length * TOWER_SIZES.length}` }, { id: 'logros', label: 'Logros', count: `${feats}/${FEATS.length}` },
  ];
  const total = seenEndings(album) + album.origins.length + album.towers.length + feats;
  return (
    <Screen title="Sala de logros" onBack={onBack} aside={`${Math.round((total / (ALL_ENDINGS + ROSTER.length * 4 + FEATS.length)) * 100)} % reunido`}>
      <div className="vitrina">
        <nav className="tabs" aria-label="Qué ver">{tabs.map((t) => <button key={t.id} type="button" autoFocus={t.id === tab} aria-pressed={t.id === tab} onClick={() => setTab(t.id)}>{t.label} <small>{t.count}</small></button>)}</nav>
        {tab === 'finales' && <Endings onShow={setShowing} />}
        {tab === 'origenes' && <Origins onShow={setShowing} />}
        {tab === 'torres' && <Towers onShow={setShowing} />}
        {tab === 'logros' && <Feats />}
      </div>
    </Screen>
  );
}

function Endings({ onShow }: { onShow: (showing: Showing) => void }) {
  const album = useAlbum();
  const show = (id: ChronicleId, rank: Rank): void => onShow({ film: endingOf(id, rank), pack: id, label: `Final de ${chronicleName(id)}: ${endingOf(id, rank).title}` });
  return (
    <ul className="vitrina__finales">
      {ROSTER.map(({ id, name, palette }) => {
        const any = RANKS.some((rank) => hasEnding(id, rank, album));
        return (
          <li key={id} style={{ '--aura': palette.aura } as React.CSSProperties} data-on={any}>
            <figure><img src={any ? worldUrl(id) : poseUrl(id, 'victoria')} data-mundo={any} alt="" /><figcaption><strong>{name}</strong><span>{any ? worldOf(id) : 'Su mundo todavía no amanece'}</span></figcaption></figure>
            {RANKS.map((rank) => {
              const seen = hasEnding(id, rank, album);
              return <button key={rank} type="button" disabled={!seen} data-rango={rank} onClick={() => show(id, rank)}><b>{'I'.repeat(rank + 1)}</b><span>{seen ? endingOf(id, rank).title : RANK_NAMES[rank]}<small>{seen ? RANK_NAMES[rank] : RANK_NEEDS[rank]}</small></span><Icon name={seen ? 'jugar' : 'candado'} size={18} /></button>;
            })}
          </li>
        );
      })}
      {CHRONICLES.filter(isCampaign).map((id) => {
        const seen = hasEnding(id, 0, album);
        return (
          <li key={id} style={{ '--aura': id === 'marea' ? '#b04cff' : '#ffb43a' } as React.CSSProperties} data-on={seen}>
            <figure style={{ backgroundImage: backdropLayers(id === 'marea' ? 'abismo' : 'pasillo').join(', ') }}><img src={poseUrl(faceOf(id), 'guardia')} alt="" /><figcaption><strong>{chronicleName(id)}</strong><span>Campaña</span></figcaption></figure>
            <button type="button" disabled={!seen} data-rango={1} onClick={() => show(id, 0)}><b>★</b><span>{seen ? endingOf(id, 0).title : 'Su final'}<small>{seen ? 'Volver a verlo' : 'Termina la campaña'}</small></span><Icon name={seen ? 'jugar' : 'candado'} size={18} /></button>
          </li>
        );
      })}
    </ul>
  );
}

function Origins({ onShow }: { onShow: (showing: Showing) => void }) {
  const album = useAlbum();
  return (
    <ul className="vitrina__cartas">
      <li className="vitrina__prologo"><button type="button" style={{ '--aura': '#ffd12b', backgroundImage: `url("${plateUrl('pulpo', 'origen')}")` } as React.CSSProperties} onClick={() => onShow({ film: prologue(), pack: 'prologo', label: `Prólogo: ${prologue().title}` })}><strong>{prologue().title}</strong><span>El prólogo</span></button></li>
      {ROSTER.map(({ id, name, palette }) => {
        const film = getChronicle(id).origin!;
        const seen = album.origins.includes(id);
        return (
          <li key={id}><button type="button" disabled={!seen} style={{ '--aura': palette.aura, ...(seen && { backgroundImage: `url("${plateUrl(id, 'origen')}")` }) } as React.CSSProperties} onClick={() => onShow({ film, pack: id, label: `Origen de ${name}: ${film.title}` })}>
            {!seen && <img src={poseUrl(id, 'guardia')} alt="" />}<strong>{seen ? film.title : name}</strong><span>{seen ? `El origen de ${name}` : <><Icon name="candado" size={16} /> Empieza su crónica</>}</span>
          </button></li>
        );
      })}
    </ul>
  );
}

function Towers({ onShow }: { onShow: (showing: Showing) => void }) {
  const album = useAlbum();
  const show = (id: CharacterId, size: TowerSize): void => { const tale = towerTale(id, size); onShow({ film: { title: tale.title, subtitle: tale.question, steps: [...tale.intro, ...tale.end] }, pack: `torre-${id}`, label: `${TOWERS[size].name}: ${tale.title}` }); };
  return (
    <ul className="vitrina__finales vitrina__torres">
      {ROSTER.map(({ id, name, palette }) => (
        <li key={id} style={{ '--aura': palette.aura } as React.CSSProperties} data-on={TOWER_SIZES.some((size) => hasTower(id, size, album))}>
          <figure><img src={poseUrl(id, 'especial')} alt="" /><figcaption><strong>{name}</strong><span>{TOWER_SIZES.filter((size) => hasTower(id, size, album)).length} de 3 sueños</span></figcaption></figure>
          {TOWER_SIZES.map((size) => {
            const seen = hasTower(id, size, album);
            return <button key={size} type="button" disabled={!seen} data-rango={TOWER_SIZES.indexOf(size)} onClick={() => show(id, size)}><b>{size}</b><span>{seen ? towerTale(id, size).title : TOWERS[size].name}<small>{towerTale(id, size).question}</small></span><Icon name={seen ? 'jugar' : 'candado'} size={18} /></button>;
          })}
        </li>
      ))}
    </ul>
  );
}

const GROUPS: readonly { readonly id: Feat['group']; readonly name: string }[] = [{ id: 'pelea', name: 'En la pelea' }, { id: 'historia', name: 'En la historia' }, { id: 'torre', name: 'En las torres' }, { id: 'infierno', name: 'Allá abajo' }, { id: 'oculto', name: 'Ocultos' }];
const day = (time: number): string => new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short', year: 'numeric' }).format(time);

function Feats() {
  const { feats } = useAlbum();
  useRecord(); useSettings(); useSlots();
  return (
    <div className="vitrina__logros" tabIndex={-1}>
      {GROUPS.map((group) => {
        const list = FEATS.filter((feat) => feat.group === group.id);
        return (
          <section key={group.id}>
            <h2>{group.name} <small>{list.filter((feat) => feat.id in feats).length} de {list.length}</small></h2>
            <ul>
              {list.map((feat) => {
                const at = feats[feat.id];
                const secret = feat.group === 'oculto' && at === undefined;
                const [have, need] = progressOfFeat(feat);
                return (
                  <li key={feat.id} data-on={at !== undefined} data-oculto={feat.group === 'oculto'}>
                    <button type="button" data-tinta="no" data-sound="propio">
                      <i className="medalla" aria-hidden="true" />
                      <span><strong>{secret ? '¿ ? ?' : feat.name}</strong><small>{secret ? feat.hint : feat.how}</small>
                        {at !== undefined ? <em>{day(at)}</em> : !secret && need > 1 && <span className="logro__barra"><i style={{ width: `${(have / need) * 100}%` }} /><b>{have}/{need}</b></span>}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
