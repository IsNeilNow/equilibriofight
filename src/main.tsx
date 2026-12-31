import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/barlow-condensed/latin-500.css';
import '@fontsource/barlow-condensed/latin-700.css';
import { App } from './App';
import { announcer } from './features/audio/announcer';
import { audio } from './features/audio/audioEngine';
import { adoptOldProgress } from './features/progreso/herencia';
import { restoreVaults } from './shared/lib/guardado';
import { getSettings } from './shared/lib/settings';
import { installTheme } from './shared/lib/theme';
import './styles.css';
import './features/story/story.css';
import './features/fundacion/fundacion.css';

installTheme();
const applyVolumes = (): void => { const { music, effects, voice } = getSettings(); audio.setVolumes({ music, effects, voice }); announcer.setVolume(voice); };
applyVolumes();
// El narrador despierta con el primer clic o la primera tecla, y mientras habla la música se agacha.
announcer.listen();
announcer.onSpeak = (seconds) => audio.makeRoom(seconds);
announcer.warm(['titulo']);

const root = document.getElementById('root');
if (!root) throw new Error('Falta el elemento #root');
createRoot(root).render(<StrictMode><App /></StrictMode>);
// Las copias de respaldo llegan un instante después; si son más nuevas, la pantalla se actualiza sola.
void restoreVaults().then(() => { applyVolumes(); adoptOldProgress(); });
