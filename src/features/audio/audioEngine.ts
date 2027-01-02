import type { CharacterId, CinemaPanel } from '../characters/types';
import { isStrong } from '../combat/sentencia';
import type { CinematicKind, GameEvent } from '../combat/state';
import type { StageId } from '../rendering/stages';
import { dropPack, soundPack, toBytes } from '../../shared/lib/sonidos';
import { Recent } from '../../shared/lib/recientes';
import { CombatAudio, SFX, type SfxId } from './combatAudio';
import { onsetOf } from './onset';
import { GUARD, SONGS, STAGE_SONG, type SongId } from './songs';

export interface Volumes {
  readonly music: number;
  readonly effects: number;
  readonly voice: number;
}
type Pair = readonly [CharacterId, CharacterId];
interface PlayOptions { readonly x?: number; readonly gain?: number; readonly rate?: number; readonly delay?: number; readonly voice?: boolean }
interface Playing { readonly song: SongId; readonly bus: GainNode; readonly rhythm: GainNode; readonly fury: GainNode; readonly sources: AudioBufferSourceNode[] }

const files = import.meta.glob<string>('../../assets/sonido/**/*.mp3', { eager: true, query: '?url', import: 'default' });
const URLS = new Map(Object.entries(files).map(([path, url]) => [path.replace('../../assets/sonido/', '').replace('.mp3', ''), url]));
const AMBIENCE: Readonly<Partial<Record<StageId, readonly (readonly [string, number])[]>>> = {
  dojang: [['viento', 0.5]], bangkok: [['lluvia', 0.75], ['gente', 0.35]], templo: [['aves', 0.6], ['viento', 0.35]], gimnasio: [['gente', 0.5]], estepa: [['viento', 0.8]],
  tatami: [['mar', 0.8]], palestra: [['viento', 0.4], ['gente', 0.3]], roda: [['mar', 0.45], ['gente', 0.35]], arrozal: [['grillos', 0.7]], arena: [['gente', 0.7]],
  muelle: [['mar', 0.7], ['viento', 0.45]], bosque: [['grillos', 0.6], ['viento', 0.4]], abismo: [['mar', 0.35]],
  pantano: [['grillos', 0.6], ['mar', 0.25]], club: [['gente', 0.25], ['aves', 0.35]], barco: [['mar', 0.8], ['viento', 0.6]], calle: [['lluvia', 0.6], ['gente', 0.5]], escalera: [['viento', 0.8]], pasillo: [['viento', 0.35]], compuerta: [['mar', 1]], boveda: [['viento', 0.3]],
};
const CROWDED: ReadonlySet<StageId> = new Set<StageId>(['bangkok', 'gimnasio', 'palestra', 'roda', 'arena', 'tatami', 'pantano', 'calle', 'club']);
/** Los diálogos están grabados más bajo que la música y que los gritos de la pelea: aquí se ponen por encima. */
const LINE_GAIN = 2.3;
/** Cuánto queda de la música mientras alguien habla. */
const LINE_DUCK = 0.3;
const FADE = 0.7;
const MAX_VOICES = 26;
/** Cuántos segundos más se queda abajo la música después de una frase. */
const TALK_HOLD = 1.1;
/** Las cuatro de una pelea: la del lugar, la última ronda, el remate y la victoria. */
const SONGS_KEPT = 4;
/** Diálogos descodificados y paquetes de voces de la historia que se conservan. */
const LINES_KEPT = 8;
const TALES_KEPT = 3;
/** Cuántas tomas distintas hay de cada cosa que gritan en la pelea. Las primeras cinco de ataque son palabras; las demás, puro esfuerzo. */
const TAKES = { palabra: 5, esfuerzo: 4, dolor: 4, burla: 2, mirada: 2, agonia: 3 } as const;
/** De cada diez golpes con voz, cuántos son esfuerzo sin palabras: nadie anuncia todo lo que tira. */
const WORDLESS = 0.68;
/** Qué grita alguien cuando su cara llena la pantalla, según por qué grita. */
const ROAR: Readonly<Record<CinematicKind, string>> = { super: 'super', ultimate: 'ult', oculto: 'oculto', fatality: 'fatality' };
type Channel = 'a' | 'b' | 'cara-a' | 'cara-b' | 'escena';

async function fetchBytes(url: string): Promise<ArrayBuffer> {
  // En JUGAR.html los sonidos viajan dentro de la página y se abren sin servidor.
  if (!url.startsWith('data:')) return (await fetch(url)).arrayBuffer();
  const binary = atob(url.slice(url.indexOf(',') + 1));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}

/** Música en tres capas sincronizadas (tema, ritmo de pelea y furia), voces grabadas, gritos de personas y animales de verdad, y efectos con variación de tono. */
export class AudioEngine {
  /** Los golpes, aparte: cada uno con su fuente propia para que ninguno corte a otro. */
  readonly blows = new CombatAudio();
  private context: AudioContext | null = null;
  private music!: GainNode;
  private duck!: GainNode;
  private effects!: GainNode;
  private voices!: GainNode;
  private talk!: GainNode;
  private ambient!: GainNode;
  private volumes: Volumes = { music: 0.5, effects: 0.8, voice: 0.8 };
  private readonly buffers = new Map<string, Promise<AudioBuffer | null>>();
  private playing: Playing | null = null;
  private wanted: SongId | null = null;
  private fury = false;
  /** Qué tan caliente está la pelea, 0..1: sube con los golpes y se enfría solo. */
  private heat = 0;
  private fighting = false;
  private cooler = 0;
  private readonly turns = new Map<string, number>();
  private readonly speaking = new Map<Channel, { source: AudioBufferSourceNode; level: GainNode }>();
  /** Escucha la voz de la escena para mover la boca al compás. */
  private ear: AnalyserNode | null = null;
  private readonly samples = new Float32Array(512);
  private ambienceOf: StageId | null = null;
  private ambienceSources: AudioBufferSourceNode[] = [];
  private alive = 0;
  private lastTick = 0;
  private lastCry = [0, 0];
  /** La cinemática que está corriendo: de ella depende el grito. */
  private scene: CinematicKind = 'super';

  /** Ya hubo un gesto: puede sonar. */
  private awake = false;
  /** Los navegadores exigen un gesto del usuario antes de sonar. */
  unlock(): void {
    this.awake = true;
    const context = this.open();
    if (context.state === 'suspended' && !document.hidden) void context.resume();
    if (this.wanted && !this.playing) void this.start(this.wanted);
  }

  /** Durante la carga: deja descodificados los efectos y a la mano las voces de pelea. Todavía no suena nada. */
  async prepare(report: (part: number) => void = () => undefined): Promise<void> {
    this.open();
    const keys = [...URLS.keys()].filter((key) => key.startsWith('efectos/') && !key.includes('/amb-'));
    let done = 0;
    const step = (): void => report(++done / (keys.length + 1));
    await Promise.all([...keys.map((key) => this.load(key).then(step)), soundPack('v-pelea').then(step), this.blows.prepare()]);
  }

  private open(): AudioContext {
    if (this.context) return this.context;
    const context = new AudioContext();
    this.context = context;
    const limiter = context.createDynamicsCompressor();
    limiter.threshold.value = -9;
    limiter.ratio.value = 9;
    limiter.attack.value = 0.002;
    limiter.release.value = 0.16;
    limiter.connect(context.destination);
    const bus = (output: AudioNode): GainNode => { const gain = context.createGain(); gain.connect(output); return gain; };
    this.music = bus(limiter);
    this.duck = bus(this.music);
    this.effects = bus(limiter);
    this.blows.plug(context, this.effects);
    this.ambient = bus(this.effects);
    this.ambient.gain.value = 0.3;
    this.voices = bus(limiter);
    // Lo que se platica va por su propio camino: se empareja (ni gritos que revienten ni frases que se pierdan) y suena siempre por encima de la música.
    const even = context.createDynamicsCompressor();
    even.threshold.value = -26;
    even.knee.value = 10;
    even.ratio.value = 3;
    even.attack.value = 0.004;
    even.release.value = 0.22;
    even.connect(limiter);
    this.talk = bus(even);
    this.setVolumes(this.volumes);
    document.addEventListener('visibilitychange', () => { if (this.awake) void (document.hidden ? context.suspend() : context.resume()); });
    return context;
  }

  setVolumes(volumes: Volumes): void {
    this.volumes = volumes;
    if (!this.context) return;
    this.music.gain.value = volumes.music ** 1.4 * 0.75;
    this.effects.gain.value = volumes.effects ** 1.4 * 1.05;
    this.voices.gain.value = volumes.voice ** 1.4 * 1.1;
    this.talk.gain.value = volumes.voice ** 1.4 * 1.15;
  }

  private load(key: string): Promise<AudioBuffer | null> {
    let promise = this.buffers.get(key);
    if (promise) return promise;
    const url = URLS.get(key);
    const { context } = this;
    promise = !url || !context ? Promise.resolve(null) : fetchBytes(url).then((bytes) => context.decodeAudioData(bytes)).catch((error: unknown) => {
      console.warn(`No se pudo leer el sonido ${key}`, error);
      return null;
    });
    if (context) this.buffers.set(key, promise);
    return promise;
  }

  /* ───────────── Música ───────────── */

  /** Cambia de tema con un fundido. Pedir el que ya suena no lo reinicia. */
  play(song: SongId): void {
    if (this.wanted === song) return;
    this.wanted = song;
    if (this.awake) void this.start(song);
  }

  /** Silencio dramático: la música se va hasta que se pida otra. */
  hush(): void { this.wanted = null; this.release(); }

  /** Las capas de un tema, descodificadas. */
  private layersOf(song: SongId): Promise<[AudioBuffer | null, AudioBuffer | null, AudioBuffer | null]> {
    const { layers } = SONGS[song];
    const part = (name: string, exists: boolean): Promise<AudioBuffer | null> => (exists ? this.clip(`m-${song}`, name) : Promise.resolve(null));
    return Promise.all([part('base', true), part('ritmo', layers.includes('r')), part('furia', layers.includes('f'))]);
  }
  /** Un minuto de música descodificada ocupa decenas de megas: solo se guardan los temas de los últimos momentos. */
  private readonly recent: SongId[] = [];
  private remember(song: SongId): void {
    const at = this.recent.indexOf(song);
    if (at >= 0) this.recent.splice(at, 1);
    this.recent.push(song);
    while (this.recent.length > SONGS_KEPT) {
      const old = this.recent.shift()!;
      for (const key of this.buffers.keys()) if (key.startsWith(`m-${old}/`)) this.buffers.delete(key);
      dropPack(`m-${old}`);
    }
  }

  /** Todo lo que va a sonar en una pelea: las voces de los dos, la música del lugar y la del final. */
  async prepareFight(players: Pair, stage: StageId): Promise<void> {
    this.open();
    const pack = await soundPack('v-pelea');
    const own = new RegExp(`^(${players.join('|')})-`);
    const songs = [STAGE_SONG[stage], 'ultima', 'acabalo', 'victoria'] as const;
    for (const song of songs) this.remember(song);
    await Promise.all([...Object.keys(pack ?? {}).filter((key) => own.test(key)).map((key) => this.clip('v-pelea', key)), ...songs.map((song) => this.layersOf(song)), ...(AMBIENCE[stage] ?? []).map(([name]) => this.load(`efectos/amb-${name}`))]);
  }

  private async start(song: SongId): Promise<void> {
    this.remember(song);
    const [base, rhythm, fury] = await this.layersOf(song);
    const { context } = this;
    if (!context || !base || this.wanted !== song || this.playing?.song === song) return;
    this.release();
    const at = context.currentTime + 0.05;
    const bus = context.createGain();
    bus.gain.setValueAtTime(0.0001, at);
    bus.gain.exponentialRampToValueAtTime(1, at + FADE * 0.6);
    bus.connect(this.duck);
    const furyGain = context.createGain();
    furyGain.gain.value = this.fury ? 1 : 0;
    furyGain.connect(bus);
    const rhythmGain = context.createGain();
    rhythmGain.gain.value = this.rhythmLevel;
    rhythmGain.connect(bus);
    const loop = (buffer: AudioBuffer, output: AudioNode): AudioBufferSourceNode => {
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.loopStart = GUARD;
      source.loopEnd = GUARD + SONGS[song].seconds;
      source.connect(output);
      source.start(at, GUARD);
      return source;
    };
    this.playing = { song, bus, rhythm: rhythmGain, fury: furyGain, sources: [loop(base, bus), ...(rhythm ? [loop(rhythm, rhythmGain)] : []), ...(fury ? [loop(fury, furyGain)] : [])] };
  }

  private release(): void {
    const { context, playing } = this;
    if (!context || !playing) return;
    const t = context.currentTime;
    playing.bus.gain.cancelScheduledValues(t);
    playing.bus.gain.setTargetAtTime(0, t, FADE / 4);
    playing.sources.forEach((source) => source.stop(t + FADE * 1.6));
    this.playing = null;
  }

  /** Entra o sale la capa de batería y guitarras, sin perder el compás. */
  setFury(active: boolean): void {
    this.fury = active;
    if (this.context && this.playing) this.playing.fury.gain.setTargetAtTime(active ? 1 : 0, this.context.currentTime, active ? 0.25 : 0.6);
  }

  /** Dentro de la pelea entra la batería; fuera, el tema respira. */
  setFighting(active: boolean): void {
    this.fighting = active;
    this.heat = 0;
    this.mix();
    window.clearInterval(this.cooler);
    if (active) this.cooler = window.setInterval(() => { this.heat = Math.max(0, this.heat - 0.05); this.mix(); }, 700);
  }
  private get rhythmLevel(): number { return this.fighting ? 0.55 + this.heat * 0.55 : 0; }
  private mix(): void { if (this.context && this.playing) this.playing.rhythm.gain.setTargetAtTime(this.rhythmLevel, this.context.currentTime, 0.3); }
  private warmUp(amount: number): void { this.heat = Math.min(1, this.heat + amount); this.mix(); }

  /** La música se agacha un momento para que se oiga el golpe grande. */
  private dip(depth: number, seconds: number, back = 0.35): void {
    const t = this.context!.currentTime;
    this.duck.gain.cancelScheduledValues(t);
    this.duck.gain.setTargetAtTime(depth, t, 0.02);
    this.duck.gain.setTargetAtTime(1, t + seconds, back);
  }

  /** Sonido del lugar: lluvia, viento, mar, gente. */
  async ambience(stage: StageId | null): Promise<void> {
    if (this.ambienceOf === stage) return;
    this.ambienceOf = stage;
    const old = this.ambienceSources;
    this.ambienceSources = [];
    old.forEach((source) => source.stop());
    const { context } = this;
    if (!stage || !context || !this.awake) return;
    for (const [name, level] of AMBIENCE[stage] ?? []) {
      const buffer = await this.load(`efectos/amb-${name}`);
      if (!buffer || this.ambienceOf !== stage) return;
      const source = context.createBufferSource();
      const gain = context.createGain();
      gain.gain.value = level;
      source.buffer = buffer;
      source.loop = true;
      source.loopStart = GUARD;
      source.loopEnd = GUARD + 6;
      source.connect(gain).connect(this.ambient);
      source.start(0, GUARD);
      this.ambienceSources.push(source);
    }
  }

  /* ───────────── Efectos ───────────── */

  effect(name: string, { x = 0, gain = 1, rate = 1, delay = 0, voice = false }: PlayOptions = {}): void {
    const { context } = this;
    if (!context || !this.awake || this.alive >= MAX_VOICES) return;
    const asked = performance.now();
    void this.load(`efectos/${name}`).then((buffer) => {
      // Un golpe que tardó en cargar ya no pinta nada.
      if (!buffer || performance.now() - asked > 250) return;
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.playbackRate.value = rate * (0.96 + Math.random() * 0.08);
      const level = context.createGain();
      level.gain.value = gain;
      const pan = context.createStereoPanner();
      pan.pan.value = Math.max(-0.75, Math.min(0.75, x / 6));
      source.connect(level).connect(pan).connect(voice ? this.voices : this.effects);
      this.alive++;
      source.onended = () => { this.alive--; };
      source.start(context.currentTime + delay, onsetOf(buffer));
    });
  }
  /** Un sonido por su nombre, sea golpe o efecto: así los piden los guiones. */
  sound(name: string): void { if (name in SFX) this.blows.play(name as SfxId); else this.effect(name); }

  /** Una toma distinta de la anterior: nadie grita dos veces seguidas lo mismo. */
  private another(side: 0 | 1, kind: string, count: number): number {
    const key = `${side}/${kind}`;
    const last = this.lastTake.get(key) ?? 0;
    const take = 1 + ((last + Math.floor(Math.random() * (count - 1))) % count);
    this.lastTake.set(key, take);
    return take;
  }
  private readonly lastTake = new Map<string, number>();
  /** Esfuerzo o quejido del luchador: su voz, con su animal detrás. */
  private grunt(side: 0 | 1, id: CharacterId, kind: 'ataque' | 'dolor' | 'ko', options: PlayOptions = {}): void {
    const take = kind === 'ko' ? 'ko' : kind === 'dolor' ? `dolor-${this.another(side, 'dolor', TAKES.dolor)}`
      : `ataque-${Math.random() < WORDLESS ? TAKES.palabra + this.another(side, 'esfuerzo', TAKES.esfuerzo) : this.another(side, 'palabra', TAKES.palabra)}`;
    this.shout(id, take, side, options);
  }
  /** En las escenas de la historia: un esfuerzo o un quejido suyo, sin palabras. */
  cry(id: CharacterId, kind: 'ataque' | 'dolor', options: PlayOptions = {}): void {
    const take = kind === 'ataque' ? `ataque-${TAKES.palabra + this.another(0, 'escena', TAKES.esfuerzo)}` : `dolor-${this.another(1, 'escena', TAKES.dolor)}`;
    void this.speak(kind === 'ataque' ? 'cara-a' : 'cara-b', 'v-pelea', `${id}-${take}`, options);
  }
  /** Una cara llena la pantalla: quien ataca gruñe entre dientes o ruge según lo que está por hacer; a quien le toca, se queja. */
  private face(panel: CinemaPanel, attacker: 0 | 1, players: Pair): void {
    const side = panel === 'dolor' ? (attacker === 0 ? 1 : 0) : attacker;
    const channel = side === 0 ? 'cara-a' : 'cara-b';
    if (panel === 'mirada') { void this.speak(channel, 'v-pelea', `${players[side]}-cara-mirada-${this.another(side, 'mirada', TAKES.mirada)}`, { gain: 0.95, delay: 0.06 }); return; }
    // La música se agacha y él mismo deja de hablar: solo se oye el grito.
    this.dip(0.16, panel === 'grito' ? 1.1 : 0.7);
    this.quiet(side === 0 ? 'a' : 'b');
    this.lastCry[side] = performance.now() + 500;
    const take = panel === 'grito' ? `cara-grito-${ROAR[this.scene]}` : `cara-dolor-${this.another(side, 'agonia', TAKES.agonia)}`;
    void this.speak(channel, 'v-pelea', `${players[side]}-${take}`, { gain: panel === 'grito' ? 1.25 : 1.15 });
  }

  /* Interfaz */
  tick(): void {
    const now = performance.now();
    if (now - this.lastTick < 35) return;
    this.lastTick = now;
    this.effect('mover');
  }
  click(): void { this.effect('elegir', { gain: 0.8 }); }
  back(): void { this.effect('volver'); }
  toggle(): void { this.effect('mover', { rate: 0.7, gain: 1.7 }); }
  error(): void { this.effect('error'); }
  swoosh(kind: string): void { this.effect(kind === 'puertas' ? 'puerta' : 'pincel'); }
  slam(): void { this.effect('sello'); }
  mapReveal(): void { this.effect('mapa', { gain: 0.8 }); }
  chooseFighter(id: CharacterId): void { this.effect('luchador', { gain: 0.8 }); this.shout(id, `ataque-${TAKES.palabra + this.another(0, 'esfuerzo', TAKES.esfuerzo)}`, 0, { delay: 0.75, gain: 0.8 }); }
  unlockSecret(): void { this.effect('desbloquea'); }
  /** Cae el letrero de la sentencia: un golpe tan grave que se siente más de lo que se oye, y todo lo demás se calla. */
  verdict(stage: StageId): void {
    if (!this.context) return;
    this.dip(0.08, 1.5);
    this.effect('sentencia', { gain: 1.35 });
    this.crowd(stage, 'ovacion', 0.9);
  }

  /* ───────────── Voces grabadas ───────────── */

  /** Cada diálogo se oye una vez: guardarlos todos descodificados llenaba la memoria a las dos o tres crónicas. */
  private readonly heard = new Recent(LINES_KEPT, (id) => { this.buffers.delete(id); });
  private readonly tales = new Recent(TALES_KEPT, dropPack);
  /** Prepara las voces de la pelea; se llama en cuanto hay audio. */
  private async clip(pack: string, key: string): Promise<AudioBuffer | null> {
    const id = `${pack}/${key}`;
    let ready = this.buffers.get(id);
    if (ready) return ready;
    const { context } = this;
    if (!context) return null;
    ready = soundPack(pack).then((sounds) => { const data = sounds?.[key]; return data ? context.decodeAudioData(toBytes(data)) : null; }).catch(() => null);
    this.buffers.set(id, ready);
    if (pack.startsWith('v-') && pack !== 'v-pelea') this.heard.keep(id);
    return ready;
  }
  /** Una sola voz por canal: la nueva calla a la anterior. Devuelve cuántos segundos dura, o 0 si no hay grabación. */
  private async speak(channel: Channel, pack: string, key: string, { x = 0, gain = 1, rate = 1, delay = 0 }: PlayOptions = {}): Promise<number> {
    const turn = (this.turns.get(channel) ?? 0) + 1;
    this.turns.set(channel, turn);
    const buffer = await this.clip(pack, key);
    const { context } = this;
    if (!buffer || !context || !this.awake || this.turns.get(channel) !== turn) return 0;
    this.quiet(channel);
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    const level = context.createGain();
    level.gain.value = gain;
    const pan = context.createStereoPanner();
    pan.pan.value = Math.max(-0.5, Math.min(0.5, x / 8));
    source.connect(level).connect(pan).connect(channel === 'escena' ? this.talk : this.voices);
    if (channel === 'escena') {
      if (!this.ear) { this.ear = context.createAnalyser(); this.ear.fftSize = 512; }
      source.connect(this.ear);
    }
    const onset = onsetOf(buffer);
    source.start(context.currentTime + delay, onset);
    if (channel === 'escena') this.lineEnds = context.currentTime + delay + (buffer.duration - onset) / rate;
    this.speaking.set(channel, { source, level });
    return buffer.duration / rate;
  }
  private quiet(channel: Channel): void {
    const old = this.speaking.get(channel);
    if (!old || !this.context) return;
    old.level.gain.setTargetAtTime(0, this.context.currentTime, 0.02);
    old.source.stop(this.context.currentTime + 0.12);
    this.speaking.delete(channel);
    if (channel === 'escena') this.lineEnds = 0;
  }
  /** Habla el narrador (`announcer`): la música se agacha mientras dura. */
  makeRoom(seconds: number): void { if (this.context) this.dip(0.32, seconds); }
  /** El propio luchador habla: nombre de su técnica, entrada, burla o victoria. */
  shout(id: CharacterId, key: string, side: 0 | 1 = 0, options?: PlayOptions): void { void this.speak(side === 0 ? 'a' : 'b', 'v-pelea', `${id}-${key}`, options); }
  /** Diálogo de la historia. Resuelve con la duración para mover la boca y avanzar solo. */
  async line(chronicle: string, key: string): Promise<number> {
    const seconds = await this.speak('escena', `v-${chronicle}`, key, { gain: LINE_GAIN });
    // La música se queda abajo mientras dura la plática, también en el respiro entre una frase y la que sigue.
    if (seconds > 0) this.dip(LINE_DUCK, seconds + TALK_HOLD, 0.7);
    return seconds;
  }
  private lineEnds = 0;
  /** Segundos que le faltan al diálogo que suena; 0 si ya acabó o no hay. Va con el reloj del audio: si se detiene, espera. */
  get lineLeft(): number { return this.context ? Math.max(0, this.lineEnds - this.context.currentTime) : 0; }
  /** Qué tan abierta va la boca ahora mismo, 0..1; null si no suena ninguna voz de la escena. */
  get mouth(): number | null {
    if (!this.ear || !this.speaking.has('escena')) return null;
    this.ear.getFloatTimeDomainData(this.samples);
    let sum = 0;
    for (const v of this.samples) sum += v * v;
    return Math.min(1, Math.sqrt(sum / this.samples.length) / 0.2);
  }
  hushLine(): void { this.turns.set('escena', (this.turns.get('escena') ?? 0) + 1); this.quiet('escena'); }
  warmStory(chronicle: string): void { this.tales.keep(`v-${chronicle}`); void soundPack(`v-${chronicle}`); }

  /* ───────────── Combate ───────────── */

  handle(events: readonly GameEvent[], players: Pair, stage: StageId): void {
    if (!this.context) return;
    for (const event of events) this.handleEvent(event, players, stage);
  }

  /** Quejido con descanso: una ráfaga de golpes no se convierte en una ráfaga de gritos. */
  private hurt(side: 0 | 1, id: CharacterId, x: number, gain: number): void {
    const now = performance.now();
    if (now - this.lastCry[side]! < 420) return;
    this.lastCry[side] = now;
    this.grunt(side, id, 'dolor', { x, gain, delay: 0.03 });
  }

  private hit(event: Extract<GameEvent, { type: 'hit' }>, players: Pair): void {
    const { x, heavy, force, victim } = event;
    this.warmUp(heavy ? 0.16 : 0.07);
    this.blows.hit(event, players[victim === 0 ? 1 : 0]);
    // La música se hace a un lado un instante: el golpe fuerte se queda solo.
    if (heavy) this.dip(force === 'brutal' ? 0.45 : 0.62, force === 'brutal' ? 0.16 : 0.09);
    if (heavy || Math.random() < 0.3) this.hurt(victim, players[victim], x, heavy ? 1 : 0.7);
  }

  private handleEvent(event: GameEvent, players: Pair, stage: StageId): void {
    switch (event.type) {
      case 'hit': this.hit(event, players); break;
      case 'swing':
        this.blows.swing(event.heavy, players[event.by]);
        if (Math.random() < (event.heavy ? 0.7 : 0.22)) this.grunt(event.by, players[event.by], 'ataque', { gain: event.heavy ? 0.9 : 0.6 });
        break;
      case 'block': this.blows.block(event, players[event.victim === 0 ? 1 : 0]); break;
      case 'parry': this.blows.play('parry', { x: event.x }); break;
      case 'riposte': this.blows.play('parry', { x: event.x, gain: 0.8, rate: 1.12 }); this.grunt(event.by, players[event.by], 'ataque', { delay: 0.05 }); break;
      case 'throwTech': this.blows.play('grab', { x: event.x }); this.blows.play('block-heavy', { x: event.x, gain: 0.7 }); break;
      case 'guardBreak': this.dip(0.5, 0.2); this.blows.play('guard-break', { x: event.x }); break;
      case 'breaker': this.effect('breaker', { x: event.x }); break;
      case 'taunt': this.shout(players[event.by], `burla-${this.another(event.by, 'burla', TAKES.burla)}`, event.by, { delay: 0.15 }); break;
      case 'max': this.dip(0.4, 0.5); this.effect('max', { x: event.x }); this.warmUp(0.5); this.shout(players[event.by], 'cara-grito-super', event.by, { delay: 0.12 }); break;
      case 'charge': this.effect('carga', { gain: event.ex ? 0.9 : 0.6, rate: 1.35 }); this.shout(players[event.by], `m-${event.moveId}`, event.by); break;
      case 'armor': this.blows.play('block-heavy', { x: event.x, rate: 0.72 }); break;
      case 'super': this.dip(0.3, 0.7); this.effect('super'); this.effect(`sp-${players[event.by]}`, { delay: 0.15 }); this.warmUp(1); this.shout(players[event.by], `m-${event.moveId}`, event.by, { delay: 0.12, gain: 1.15 }); break;
      case 'special':
        this.effect(`sp-${players[event.by]}`, { gain: event.ex ? 1.1 : 0.85 });
        // El golpe definitivo se anuncia al salir, no cuando conecta.
        if (event.moveId === 'ult') { this.dip(0.3, 0.7); this.shout(players[event.by], 'm-ult', event.by, { delay: 0.08, gain: 1.15 }); }
        break;
      // Un cuerpo pesado suena grave y fuerte; uno ligero, apenas.
      case 'jump': this.effect('salto', { x: event.x, rate: 1.32 - event.weight * 0.3, gain: 0.8 }); break;
      case 'land': this.effect('aterriza', { x: event.x, rate: 1.42 - event.weight * 0.42, gain: Math.min(1.5, 0.3 + event.weight ** 2 * 0.62) }); break;
      case 'fall': this.blows.play('fall', { x: event.x, rate: 1.24 - event.weight * 0.24, gain: 0.75 + event.weight * 0.25 }); break;
      case 'wall': this.blows.play('wall', { x: event.x }); this.crowd(stage, 'uy', 0.7); break;
      case 'round': this.play(event.final && event.round > 1 ? 'ultima' : STAGE_SONG[stage]); this.setFury(event.final && event.round > 1); this.effect('gong', { gain: 0.6 }); break;
      case 'fight': this.effect('campana'); this.setFighting(true); this.crowd(stage, 'ovacion', 0.5); break;
      case 'finishHim': this.play('acabalo'); this.effect('latido'); this.crowd(stage, 'uy', 0.8); break;
      case 'ko':
        this.dip(0.15, 1.1);
        if (!event.timeUp) this.blows.play('ko-impact', { gain: 1.1 });
        if (!event.timeUp) this.grunt(event.loser, players[event.loser], 'ko', { delay: 0.05 });
        this.crowd(stage, 'ovacion', 0.9);
        break;
      case 'cinematicStart':
        this.scene = event.cinematic;
        this.dip(0.35, 0.8);
        this.effect('super', { gain: 0.9 });
        // El nombre de la técnica se oyó al lanzarla; el remate no se anuncia: se entra rugiendo.
        if (event.cinematic === 'fatality') void this.speak(event.attacker === 0 ? 'cara-a' : 'cara-b', 'v-pelea', `${players[event.attacker]}-cara-grito-fatality`, { delay: 0.12, gain: 1.15 });
        break;
      case 'sever': this.dip(0.2, 0.8); this.blows.play('gore', { gain: 1.1 }); this.blows.play('bone', { delay: 0.03 }); this.hurt(event.victim, players[event.victim], 0, 1); this.crowd(stage, 'uy', 1); break;
      case 'broken': this.blows.play('bone', { x: event.x, gain: 1.1 }); this.crowd(stage, 'uy', 0.5); break;
      case 'cinematicStep': this.cinematicStep(event, players, stage); break;
      case 'matchEnd': this.setFighting(false); this.play('victoria'); if (event.fatality) this.winnerSpeaks(players[event.winner], event.winner, 1.3); this.crowd(stage, 'ovacion', 1); break;
      default: break;
    }
  }

  winnerSpeaks(id: CharacterId, side: 0 | 1, delay = 1.7): void { this.shout(id, `gana-${1 + Math.floor(Math.random() * 2)}`, side, { delay }); }
  /** Lo que se dice cuando ya todo acabó: la música y el público se agachan para oírlo. */
  lastWords(id: CharacterId, clip: string, side: 0 | 1 = 0): void { this.makeRoom(3.4); this.shout(id, clip, side, { gain: 1.1 }); }

  private cinematicStep({ step, attacker }: Extract<GameEvent, { type: 'cinematicStep' }>, players: Pair, stage: StageId): void {
    if (step.prop) this.effect('carga', { gain: 0.7 });
    if (step.panel) this.face(step.panel, attacker, players);
    if (!step.blood) return;
    const victim = attacker === 0 ? 1 : 0;
    this.blows.scene(step, this.scene === 'fatality');
    if (isStrong(step)) this.dip(0.2, 0.6);
    if (step.sever) this.crowd(stage, 'uy', 1);
    if (step.sever?.some((part) => part === 'cabeza' || part === 'todo')) this.grunt(victim, players[victim], 'ko', { gain: 0.9 });
    else if (step.panel !== 'dolor') this.hurt(victim, players[victim], 0, 1);
  }

  private crowd(stage: StageId, reaction: 'ovacion' | 'uy', gain: number): void {
    if (CROWDED.has(stage)) this.effect(reaction, { gain: gain * 0.7, delay: 0.12 });
  }
}

export const audio = new AudioEngine();
