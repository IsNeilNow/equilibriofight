import { useRef, useState, type ChangeEvent } from 'react';
import { currentTier, forgive, type Tier } from '../../shared/lib/equipo';
import { canSave, exportAll, importAll } from '../../shared/lib/guardado';
import { updateSettings, useSettings, type Blood, type Intensity, type Quality, type Reading } from '../../shared/lib/settings';
import { Choices, Slider } from '../../shared/ui/controls';
import { announcer } from '../audio/announcer';
import { audio, type Volumes } from '../audio/audioEngine';
import { CHOICES, DIFFICULTIES } from '../combat/ai';
import { CardLine } from '../flow/Tarjeta';
import { startOver } from '../progreso/desbloqueo';

const DIFFICULTY_OPTIONS = CHOICES.map((value) => ({ value, label: DIFFICULTIES[value].label }));
const TIME_OPTIONS = [{ value: 60, label: '60 s' }, { value: 99, label: '99 s' }, { value: 0, label: 'Sin límite' }] as const;
const QUALITY_OPTIONS: readonly { value: Quality; label: string }[] = [{ value: 'auto', label: 'Automática' }, { value: 'minima', label: 'Mínima' }, { value: 'baja', label: 'Baja' }, { value: 'media', label: 'Media' }, { value: 'alta', label: 'Alta' }];

const TIER_NAMES: Readonly<Record<Tier, string>> = { minima: 'mínima', baja: 'baja', media: 'media', alta: 'alta' };
/** Qué se ve con cada calidad, dicho para quien juega. */
const QUALITY_TEXT: Readonly<Record<Quality, string>> = {
  auto: 'El juego mide tu computadora cada vez que lo abres y elige. En todas las calidades pinta a la nitidez de tu pantalla.',
  minima: 'Para computadoras sin tarjeta de video: el mismo dibujo, sin efectos de luz.',
  baja: 'Ligera: fondos vivos y sombras sencillas.',
  media: 'Sombras suaves, oclusión ambiental y luz del agua sobre el piso y los luchadores.',
  alta: 'Todo lo anterior, con resplandor y mapeo de tono.',
};

const BLOOD_OPTIONS: readonly { value: Blood; label: string }[] = [{ value: 'nada', label: 'Nada' }, { value: 'poca', label: 'Poca' }, { value: 'normal', label: 'Normal' }, { value: 'mucha', label: 'Mucha' }];
const INTENSITY_OPTIONS: readonly { value: Intensity; label: string }[] = [{ value: 'suave', label: 'Suave' }, { value: 'normal', label: 'Normal' }, { value: 'brutal', label: 'Brutal' }];
const TOGGLES = [
  { key: 'dismember', label: 'Desmembramientos' }, { key: 'bodyDamage', label: 'Daño visible en el cuerpo' }, { key: 'fatalities', label: 'Sentencias (el remate final)' }, { key: 'cinematics', label: 'Escenas de los definitivos' },
] as const;
const READING_OPTIONS: readonly { value: Reading; label: string }[] = [{ value: 'auto', label: 'Automático' }, { value: 'clic', label: 'Con clic' }];
const YES_NO = [{ value: 'si', label: 'Sí' }, { value: 'no', label: 'No' }] as const;

/** Todo lo guardado (partidas, peleadores abiertos y ajustes) en un solo archivo. */
function Backup() {
  const file = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState('');
  /** Pregunta antes: cerrar a todos no se deshace. */
  const [asking, setAsking] = useState(false);
  const download = (): void => {
    const url = URL.createObjectURL(new Blob([exportAll()], { type: 'application/json' }));
    const link = Object.assign(document.createElement('a'), { href: url, download: 'EquilibrioFight-todo.json' });
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMessage('Copia guardada en tus descargas.');
  };
  const read = (event: ChangeEvent<HTMLInputElement>): void => {
    const chosen = event.target.files?.[0];
    event.target.value = '';
    if (chosen) void chosen.text().then((text) => { const ok = importAll(text); setMessage(ok ? 'Listo: se recuperó todo.' : 'Ese archivo no es una copia de EquilibrioFight.'); if (!ok) audio.error(); });
  };
  return (
    <section>
      <fieldset className="choices"><legend>Tu progreso</legend><div><button type="button" onClick={download}>Guardar copia de todo</button><button type="button" onClick={() => file.current?.click()}>Recuperar una copia</button><button type="button" aria-expanded={asking} onClick={() => setAsking(!asking)}>Volver a cerrar a los peleadores</button></div></fieldset>
      {asking && <fieldset className="choices"><legend>Vuelven los cuatro del principio y los demás se ganan otra vez, de uno en uno. La historia no se borra. ¿Seguro?</legend><div><button type="button" onClick={() => { startOver(); setAsking(false); setMessage('Listo: a ganárselos otra vez.'); audio.back(); }}>Sí, cerrarlos</button><button type="button" onClick={() => setAsking(false)}>No</button></div></fieldset>}
      <p>{canSave() ? 'Se guarda solo en este navegador, con dos copias de respaldo. La copia en archivo sirve para llevártelo a otra computadora.' : 'Este navegador no está dejando guardar. Usa la copia en archivo.'}</p>
      <p role="status">{message}</p>
      <input ref={file} type="file" accept=".json,application/json" hidden onChange={read} />
    </section>
  );
}

export function OptionsPanel() {
  const settings = useSettings();
  const setVolume = (patch: Partial<Volumes>): void => {
    updateSettings(patch);
    audio.setVolumes({ music: settings.music, effects: settings.effects, voice: settings.voice, ...patch });
    announcer.setVolume(patch.voice ?? settings.voice);
  };
  return (
    <div className="options">
      <section>
        <Slider label="Música" value={settings.music} onChange={(music) => setVolume({ music })} />
        <Slider label="Golpes y efectos" value={settings.effects} onChange={(effects) => setVolume({ effects })} />
        <Slider label="Voces" value={settings.voice} onChange={(voice) => setVolume({ voice })} />
      </section>
      <section>
        <Choices label="Dificultad de la CPU" options={DIFFICULTY_OPTIONS} value={settings.difficulty} onChange={(difficulty) => updateSettings({ difficulty })} />
        <Choices label="Tiempo por combate" options={TIME_OPTIONS} value={settings.roundSeconds} onChange={(roundSeconds) => updateSettings({ roundSeconds })} />
        <Choices label="Las historias avanzan" options={READING_OPTIONS} value={settings.reading ?? 'auto'} onChange={(reading) => updateSettings({ reading })} />
        <Choices label="Calidad gráfica" options={QUALITY_OPTIONS} value={settings.quality} onChange={(quality) => { forgive(); updateSettings({ quality }); }} />
        <p>{QUALITY_TEXT[settings.quality]}{settings.quality === 'auto' && ` Ahora usa: ${TIER_NAMES[currentTier()]}.`}</p>
        <CardLine />
        <p>Los cambios se aplican en el siguiente combate.</p>
      </section>
      <section>
        <Choices label="Sangre" options={BLOOD_OPTIONS} value={settings.blood} onChange={(blood) => updateSettings({ blood })} />
        <Choices label="Intensidad de efectos" options={INTENSITY_OPTIONS} value={settings.intensity} onChange={(intensity) => updateSettings({ intensity })} />
        {TOGGLES.map(({ key, label }) => (
          <Choices key={key} label={label} options={YES_NO} value={settings[key] ? 'si' : 'no'} onChange={(v) => updateSettings({ [key]: v === 'si' })} />
        ))}
      </section>
      <Backup />
    </div>
  );
}
