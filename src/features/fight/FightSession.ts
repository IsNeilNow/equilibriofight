import type { PartId } from '../animation/piezas';
import { audio } from '../audio/audioEngine';
import { STAGE_SONG } from '../audio/songs';
import { findMove, getCharacter } from '../characters';
import { fallenLine, helpingHand, pickTake, type FallenLine } from '../characters/caidos';
import type { Tone } from '../characters/tintes';
import type { CharacterId, DamageTierId } from '../characters/types';
import { createAi, thinkAi, type AiMemory, type Difficulty } from '../combat/ai';
import { FPS, INTRO_FRAMES, MAX_FRAMES, STEP_MS } from '../combat/constants';
import { advantageOnBlock, advantageOnHit, damageRatio, getDamageTier } from '../combat/damage';
import { canUseHidden, createMatch, stepMatch } from '../combat/engine';
import { BIT, type InputMask } from '../combat/input';
import { ZONE_IDS, ZONE_LABELS, zoneState, type ZoneId, type ZoneState } from '../combat/anatomy';
import { cueOf, PHASE_TEMPO, SIGN_FRAMES, type SentenceCue, type SentencePhase } from '../combat/sentencia';
import { DEFAULT_RULES } from '../combat/state';
import type { GameEvent, MatchMode, MatchRules, MatchState, Side } from '../combat/state';
import { FightRenderer, type GoreLook, type Look, type Report } from '../rendering/FightRenderer';
import type { Mood } from '../rendering/mood';
import type { StageId, Weather } from '../rendering/stages';
import type { NetPlay } from '../online/duelo';
import { startMetronome } from '../online/metronomo';
import { getSettings, updateSettings } from '../../shared/lib/settings';
import { InputReader, type Bindings } from './bindings';
import { Smoother } from './suavizado';

export type DummyBehavior = 'quieto' | 'agachado' | 'saltar' | 'bloquear' | 'bloquear-tras-golpe' | 'cpu';

export interface FightConfig {
  readonly mode: MatchMode;
  readonly players: readonly [CharacterId, CharacterId];
  readonly stage: StageId;
  /** Quién controla al jugador 2. */
  readonly opponent: 'cpu' | 'humano';
  readonly difficulty: Difficulty;
  readonly roundSeconds: number;
  readonly rules?: MatchRules;
  readonly mood?: Mood;
  readonly weather?: Weather;
  readonly looks?: readonly [Look, Look];
  /** Texto bajo el reloj: «Rival 2 de 3». */
  readonly label?: string;
  /** Pelea entre dos computadoras: con qué arranca y por dónde llegan los botones del otro. */
  readonly online?: { readonly seed: number; readonly net: NetPlay };
  /** Las caídas se cuentan: no se puede volver a empezar desde la pausa. */
  readonly oneTake?: boolean;
}

/** Cómo le fue a quien juega: el lado 1 o, en línea, el que le tocó. */
export interface FightResult {
  readonly winner: Side;
  /** Vida que le quedó, 0..1. */
  readonly life: number;
  readonly roundsLost: number;
  /** El último golpe fue un superespecial. */
  readonly bySuper: boolean;
  /** Nombre del remate con el que terminó, si lo hubo. */
  readonly fatality: string | null;
  /** Cuál de sus frases dijo el vencido; null = hubo sentencia y ya no pudo hablar. */
  readonly said: number | null;
  /** Piezas que perdió el vencido. */
  readonly lost: readonly PartId[];
  /** Agarres que entraron y el combo más largo de quien juega; entre dos personas cuentan los de ambas. */
  readonly throws: number;
  readonly combo: number;
}

export interface FighterHud {
  readonly id: CharacterId;
  readonly tone: Tone;
  readonly name: string;
  /** Quién lo maneja, si se juega en línea. */
  readonly player: string | null;
  readonly hp: number;
  readonly recoverable: number;
  readonly guard: number;
  readonly meter: number;
  readonly wins: number;
  /** Copia de tinta: su cara se ve oscura. */
  readonly ink: boolean;
  /** Modo MAX restante, 0..1. */
  readonly max: number;
  /** El superespecial oculto está disponible ahora mismo. */
  readonly awake: boolean;
  readonly tier: DamageTierId;
  /** Estado de cada zona, en el orden de ZONE_IDS: s sano, h herido, r roto, p perdido. */
  readonly body: string;
  readonly combo: { readonly hits: number; readonly damage: number } | null;
  /** «Brazo lastimado: +20 % de daño». */
  readonly note: string | null;
}

interface Note { readonly text: string; readonly until: number }
export interface Banner {
  readonly id: number;
  readonly text: string;
  readonly detail?: string;
  readonly tone: 'neutro' | 'sangre' | 'oro' | 'gana' | 'nombre';
  /** Lo mismo en hangul: la firma al final del brochazo. */
  readonly han?: string;
  /** Quien hace la escena: su arte aparece escrito a su lado. */
  readonly artist?: { readonly id: CharacterId; readonly side: Side };
}

export interface MoveReport {
  readonly name: string;
  readonly startup: number;
  readonly active: number;
  readonly recovery: number;
  readonly onBlock: number;
  readonly onHit: number;
  readonly damage: number;
}

/** Lo que alguien dice cuando la pelea ya terminó. */
export interface LastWords { readonly id: CharacterId; readonly name: string; readonly side: Side; readonly text: string; /** El vencido, que habla desde el piso. */ readonly fallen: boolean }

export interface HudState {
  readonly seconds: number | null;
  readonly rounds: number;
  readonly label: string | null;
  readonly fighters: readonly [FighterHud, FighterHud];
  readonly banner: Banner | null;
  readonly words: LastWords | null;
  readonly cinematic: boolean;
  /** Toca dictar sentencia, y la dicta quien juega aquí. */
  readonly finish: boolean;
  /** De qué lado está quien juega en esta pantalla. */
  readonly side: Side;
  readonly bloodRush: number;
  readonly report: MoveReport | null;
  readonly inputs: readonly string[];
  /** Cómo va la conexión con el otro; null si la pelea es en esta computadora. */
  readonly net: { readonly ping: number | null; readonly waiting: boolean; readonly rival: string } | null;
}

export interface TrainingOptions {
  readonly dummy: DummyBehavior;
  readonly boxes: boolean;
  readonly infiniteHealth: boolean;
}

const STATE_CODE: Readonly<Record<ZoneState, string>> = { sano: 's', herido: 'h', roto: 'r', perdido: 'p' };
const LOST_NAMES: Partial<Record<PartId, string>> = { 'antebrazo-a': 'el brazo derecho', 'antebrazo-b': 'el brazo izquierdo', 'pierna-a': 'la pierna derecha', 'pierna-b': 'la pierna izquierda' };
const HUD_EVERY = 3;
/** Lo más que dura la preparación, en milisegundos; después se salta lo que falte, y al rato se empieza pase lo que pase. */
const LONGEST_WAIT = 60_000;
const LAST_CALL = 8_000;
const KO_SLOWMO_FRAMES = 75;
const KO_SPEED = 0.28;
const MAX_CATCH_UP = 5;
/** Cuándo empieza a hablar alguien al terminar: después del letrero y del narrador. */
const WORDS_AT = 2.1 * FPS;
const WORDS_GAP = 0.8 * FPS;
/** La cámara va con quien habla, y el vencido se incorpora, un poco antes de que abra la boca. */
const WORDS_LEAD = 0.8 * FPS;
/** Lo que tarda una frase dicha con calma, más lo que se deja leer. */
const wordsLast = (text: string): number => Math.round(FPS * (1.3 + text.length * 0.068));
const ATTACKS = BIT.LP | BIT.HP | BIT.LK | BIT.HK;
const MASK_NAMES: readonly (readonly [number, string])[] = [
  [BIT.UP, '↑'], [BIT.DOWN, '↓'], [BIT.LEFT, '←'], [BIT.RIGHT, '→'], [BIT.LP, 'LP'], [BIT.HP, 'HP'], [BIT.LK, 'LK'], [BIT.HK, 'HK'], [BIT.BL, 'BL'], [BIT.TH, 'TH'], [BIT.SP, 'SP'],
];

export interface SessionOptions {
  readonly container: HTMLElement;
  readonly config: FightConfig;
  readonly bindings: readonly [Bindings, Bindings];
  readonly onPause: () => void;
  readonly onFinish: (result: FightResult) => void;
  readonly onReady: () => void;
  readonly onProgress: Report;
  readonly dismember: boolean;
  readonly gore: GoreLook;
  readonly fatalities: boolean;
  readonly cinematics: boolean;
}

/** Une simulación, IA, entrada, render y audio en un bucle de paso fijo. React solo lee su HUD. */
export class FightSession {
  private state: MatchState;
  private readonly ai: AiMemory;
  private readonly renderer: FightRenderer;
  private readonly input: InputReader;
  private readonly listeners = new Set<() => void>();
  private readonly judges = new Set<(cue: SentenceCue) => void>();
  private readonly watchers = new Set<(event: GameEvent) => void>();
  private hud: HudState;
  private paused = false;
  /** En línea no hay pausa: con el menú abierto la pelea sigue y solo se sueltan los botones. */
  private away = false;
  private stopMetronome: (() => void) | null = null;
  /** Tras la pantalla de carga: hasta entonces se dibuja pero no se pelea. */
  private started = false;
  private raf = 0;
  private patience = 0;
  private disposed = false;
  private last = 0;
  private accumulator = 0;
  private readonly smoother = new Smoother();
  /** Entre qué dos cuadros de la pelea se está dibujando: 1 = el último. */
  private part = 1;
  private slowmo = 0;
  /** En qué parte va la sentencia y desde cuándo. Mientras dura, nadie controla a nadie. */
  private sentence: SentencePhase = 'idle';
  private sentencedAt = 0;
  private forced: readonly [InputMask, InputMask] | null = null;
  private endCountdown: number | null = null;
  /** Quién habla al final, qué dice y en qué cuadro empieza. */
  private script: { readonly at: number; readonly until: number; readonly words: LastWords; readonly clip: string; heard: boolean; said: boolean }[] = [];
  private said: number | null = null;
  private endedAt = 0;
  private held = 0;
  private banner: { banner: Banner; until: number } | null = null;
  private bannerId = 0;
  private readonly notes: [Note | null, Note | null] = [null, null];
  private realFrame = 0;
  private sinceHud = 0;
  private bloodRush = 0;
  private report: MoveReport | null = null;
  private inputs: string[] = [];
  private lastMask = 0;
  /** Con qué clase de golpe se hizo el último daño del jugador 1. */
  private fatality: string | null = null;
  private lastKind: 'super' | 'otro' = 'otro';
  private training: TrainingOptions = { dummy: 'quieto', boxes: false, infiniteHealth: true };

  constructor(private readonly options: SessionOptions) {
    const { container, config, bindings, onPause } = options;
    this.state = this.newMatch();
    this.ai = createAi(this.state.seed + 17);
    this.renderer = new FightRenderer({ container, players: config.players, stage: config.stage, dismember: options.dismember, gore: options.gore, onProgress: options.onProgress, ...(config.looks && { looks: config.looks }), ...(config.mood && { mood: config.mood }), weather: config.weather });
    this.renderer.onNoir = (active) => container.parentElement?.classList.toggle('fight--noir', active);
    this.input = new InputReader(bindings, onPause);
    // En otra pestaña el navegador deja de pintar, pero el otro sigue peleando: el compás lo lleva un reloj aparte.
    if (config.online) this.stopMetronome = startMetronome(() => { if (this.started && !this.disposed) this.advance(performance.now()); });
    this.hud = this.readHud();
    audio.unlock();
    audio.play(STAGE_SONG[config.stage]);
    void audio.ambience(config.stage);
    // El combate arranca cuando ya está todo cargado y ensayado. Si algo se atora, se empieza de todos modos: lo que falte aparece en cuanto llegue.
    let begun = false;
    const begin = (): void => { window.clearTimeout(this.patience); if (this.disposed || begun) return; begun = true; this.raf = requestAnimationFrame(this.loop); options.onReady(); };
    this.patience = window.setTimeout(() => { this.renderer.hurry(); this.patience = window.setTimeout(begin, LAST_CALL); }, LONGEST_WAIT);
    const sounds = audio.prepareFight(config.players, config.stage).catch(() => undefined);
    Promise.all([this.renderer.ready, sounds]).then(begin, begin);
  }

  private newMatch(): MatchState {
    const { config, dismember, gore, fatalities, cinematics } = this.options;
    const rules = config.rules ?? DEFAULT_RULES;
    // En línea las reglas y la semilla ya vienen puestas: las dos computadoras parten de lo mismo.
    if (config.online) return createMatch({ players: config.players, mode: config.mode, seed: config.online.seed, roundSeconds: config.roundSeconds, rules });
    // En las peleas «limpias» de la historia nadie pierde partes.
    return createMatch({ players: config.players, mode: config.mode, seed: (Date.now() & 0xffff) + 1, roundSeconds: config.roundSeconds, rules: { ...rules, dismember: dismember && gore.damage && !rules.merciful, fatalities, cinematics } });
  }

  /* ───────────── API para React ───────────── */

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };
  readonly getHud = (): HudState => this.hud;

  /** Avisos para quien lleva la sentencia (`useSentenceSequence`). */
  readonly onSentence = (listener: (cue: SentenceCue) => void): (() => void) => {
    this.judges.add(listener);
    return () => { this.judges.delete(listener); };
  };
  /** Todo lo que va pasando en la pelea, en orden (`useAnnouncer`). */
  readonly onEvent = (listener: (event: GameEvent) => void): (() => void) => {
    this.watchers.add(listener);
    return () => { this.watchers.delete(listener); };
  };
  /** Cuadros de pelea que se han visto; en pausa no corren. */
  get frame(): number { return this.realFrame; }
  /** En qué fase va la sentencia: de ella dependen el ritmo y la cámara. Fuera de `idle`, los controles no hacen nada. */
  direct(phase: SentencePhase): void {
    if (phase === this.sentence) return;
    if (phase === 'idle' || this.sentence === 'idle') this.input.clear();
    this.sentence = phase;
    this.sentencedAt = this.realFrame;
    if (PHASE_TEMPO[phase] < 1) this.slowmo = 0;
    this.renderer.judge(phase);
  }

  begin(): void { this.started = true; }

  setPaused(paused: boolean): void {
    if (this.net) this.away = paused; else this.paused = paused;
    this.input.clear();
  }

  setTraining(training: TrainingOptions): void {
    this.training = training;
    this.renderer.showBoxes = training.boxes;
    this.state.infiniteHealth = training.infiniteHealth;
  }

  restart(): void {
    if (this.net) return;
    this.state = this.newMatch();
    this.state.infiniteHealth = this.training.infiniteHealth;
    this.endCountdown = null;
    this.fatality = null;
    this.script = [];
    this.said = null;
    this.renderer.listen(null);
    this.banner = null;
    this.judges.forEach((judge) => judge({ type: 'corta' }));
    this.publish();
  }

  /** Acceso de solo lectura para pruebas automáticas. */
  get debugState(): MatchState {
    return this.state;
  }

  /** Para pruebas automáticas: detiene el reloj y avanza un cuadro con estas entradas. */
  debugStep(p1: InputMask, p2: InputMask): void {
    cancelAnimationFrame(this.raf);
    this.started = true;
    this.forced = [p1, p2];
    this.tick();
    this.renderer.render(this.state, 1, 1);
    this.realFrame += 1;
    this.publish();
  }

  dispose(): void {
    this.disposed = true;
    window.clearTimeout(this.patience);
    cancelAnimationFrame(this.raf);
    this.stopMetronome?.();
    audio.setFighting(false);
    this.input.dispose();
    this.renderer.dispose();
  }

  /* ───────────── Bucle ───────────── */

  private readonly loop = (now: number): void => {
    this.raf = requestAnimationFrame(this.loop);
    if (this.paused || !this.started) {
      const realDelta = this.elapsed(now) / STEP_MS;
      // En pausa no avanza nada: las viñetas y la cámara de un especial siguen donde se quedaron.
      this.paint(0, this.paused ? 0 : realDelta);
      return;
    }
    const { realDelta, speed } = this.advance(now);
    // Al animar se usa el tiempo real escalado: la cámara lenta se ve fluida aunque la lógica vaya a saltos.
    this.part = this.smoother.helps(speed) ? this.accumulator / STEP_MS : 1;
    this.paint(realDelta * speed, realDelta);
    if (this.sinceHud < HUD_EVERY) return;
    this.sinceHud = 0;
    this.publish();
  };

  private paint(delta: number, realDelta: number): void {
    this.smoother.between(this.state, this.part, () => this.renderer.render(this.state, delta, realDelta));
  }

  /** Milisegundos desde la última vez. */
  private elapsed(now: number): number {
    const elapsed = Math.min(100, now - (this.last || now));
    this.last = now;
    return elapsed;
  }

  /** Pelea los cuadros que caben en el tiempo que pasó. En línea, solo los que ya tienen los botones de los dos. */
  private advance(now: number): { readonly realDelta: number; readonly speed: number } {
    const elapsed = this.elapsed(now);
    const realDelta = elapsed / STEP_MS;
    const tempo = PHASE_TEMPO[this.sentence];
    const speed = (tempo < 1 ? tempo : this.slowmo > 0 ? KO_SPEED : 1) * (this.net?.pace ?? 1);
    this.slowmo = Math.max(0, this.slowmo - realDelta);
    // En línea cada quien lleva su reloj: ahí no se redondea.
    const beat = this.smoother.beat(elapsed, STEP_MS);
    this.accumulator = Math.min(this.accumulator + (this.net ? elapsed : beat) * speed, STEP_MS * MAX_CATCH_UP);
    let stalled = false;
    while (this.accumulator >= STEP_MS) {
      if (!this.tick()) { stalled = true; this.accumulator = STEP_MS; break; }
      this.accumulator -= STEP_MS;
    }
    this.realFrame += realDelta;
    this.bloodRush = Math.max(0, this.bloodRush - realDelta * 0.02);
    this.sinceHud += realDelta;
    return { realDelta, speed: stalled ? 0 : speed };
  }

  private get net(): NetPlay | null { return this.options.config.online?.net ?? null; }
  /** De qué lado está quien juega en esta pantalla. */
  private get me(): Side { return this.net?.side ?? 0; }
  /** Entre dos personas en el mismo equipo, los dos lados son de casa. */
  private isMine(side: Side): boolean { return side === this.me || (this.options.config.opponent === 'humano' && !this.net); }

  /** Los botones de los dos para el cuadro que sigue; null si falta que lleguen los del otro. */
  private hands(): readonly [InputMask, InputMask] | null {
    const { net } = this;
    if (net) {
      net.feed(this.away ? 0 : this.forced ? this.forced[0] : this.input.read(0));
      // Ya acabó todo y el otro se fue: lo que falta es puro final, y se ve igual sin sus botones.
      return net.take() ?? (this.state.phase.kind === 'matchEnd' && net.waiting ? [0, 0] : null);
    }
    if (this.forced) return this.forced;
    return this.sentence !== 'idle' ? [0, 0] : [this.input.read(0), this.opponentInput()];
  }

  /** Lo que acaba de pasar llega a todos: pantalla, sonido, marcador, sentencia y narrador. */
  private tell(events: readonly GameEvent[]): void {
    if (events.length === 0) return;
    const { players, stage } = this.options.config;
    this.renderer.handle(events, this.state);
    audio.handle(events, players, stage);
    for (const event of events) {
      this.react(event);
      const cue = cueOf(event, this.state, this.realFrame);
      if (cue) this.judges.forEach((judge) => judge(cue));
      this.watchers.forEach((watch) => watch(event));
    }
  }

  /** Un cuadro de pelea. Falso si hubo que esperar. */
  private tick(): boolean {
    const hands = this.hands();
    if (!hands) return false;
    const [p1, p2] = hands;
    this.recordInputs(p1);
    this.smoother.remember(this.state);
    this.tell(stepMatch(this.state, hands));
    const fixed = this.net?.settle(this.state);
    if (fixed) this.adopt(fixed);
    this.countFeats();
    this.lastWords(p1 | (this.options.config.opponent === 'humano' ? p2 : 0));
    if (this.endCountdown === null || --this.endCountdown > 0) return true;
    this.endCountdown = null;
    if (this.state.phase.kind === 'matchEnd') this.options.onFinish(this.result(this.state.phase.winner));
    return true;
  }

  /** Las dos peleas se separaron por algo y llegó la buena: se sigue desde ahí. */
  private adopt(state: MatchState): void {
    this.state = state;
    if (state.phase.kind === 'matchEnd' && this.endCountdown === null) this.tell([{ type: 'matchEnd', winner: state.phase.winner, fatality: state.phase.fatality }]);
  }

  private readonly feats: { throws: number; combo: number; holds: [unknown, unknown] } = { throws: 0, combo: 0, holds: [null, null] };
  private countFeats(): void {
    const { feats, state: { fighters } } = this;
    for (const side of [0, 1] as const) {
      if (!this.isMine(side)) continue;
      const { action } = fighters[side];
      // El mismo agarre se ve durante muchos cuadros: cuenta una vez.
      if (action.kind === 'attack' && action.grabbed && feats.holds[side] !== action) { feats.holds[side] = action; feats.throws++; }
      feats.combo = Math.max(feats.combo, fighters[side === 0 ? 1 : 0].comboTaken);
    }
  }

  /** Sin sentencia, el vencido todavía tiene algo que decir. Con un botón se pasa de largo. */
  private closing(winner: Side): void {
    const { state, options: { config } } = this;
    const loser = winner === 0 ? 1 : 0;
    this.endedAt = this.realFrame;
    this.endCountdown = 3 * FPS;
    // Una copia de tinta no tiene voz: ahí habla quien ganó, como siempre.
    if (config.looks?.[loser].ink || config.mode === 'practica') { audio.winnerSpeaks(state.fighters[winner].id, winner); return; }
    let at = WORDS_AT;
    const add = (side: Side, line: FallenLine, fallen: boolean): void => {
      const { id } = state.fighters[side];
      const until = at + wordsLast(line.text);
      this.script.push({ at, until, clip: line.clip, heard: false, said: false, words: { id, name: getCharacter(id).name, side, text: line.text, fallen } });
      at = until + WORDS_GAP;
    };
    const hand = config.looks?.[winner].ink ? null : helpingHand(state.fighters[winner].id);
    if (hand) add(winner, hand, false);
    this.said = pickTake(state.fighters[loser].id, config.online && state.seed);
    add(loser, fallenLine(state.fighters[loser].id, this.said), true);
    this.endCountdown = at + 0.2 * FPS;
  }
  private get talking(): (typeof this.script)[number] | null {
    const t = this.realFrame - this.endedAt;
    return this.script.find((s) => t >= s.at && t < s.until) ?? null;
  }
  private lastWords(mask: InputMask): void {
    const pressed = mask & ATTACKS & ~this.held;
    this.held = mask;
    if (this.script.length === 0 || this.endCountdown === null) return;
    const t = this.realFrame - this.endedAt;
    if (pressed && t > 50) { this.endCountdown = 0; return; }
    // El ritmo lo lleva la pantalla: la cuenta acaba con la última frase aunque el juego vaya a otro paso.
    this.endCountdown = this.script.at(-1)!.until + 0.5 * FPS - t;
    const next = this.script.find((s) => !s.heard && t >= s.at - WORDS_LEAD);
    if (next) { next.heard = true; this.renderer.listen(next.words.side); }
    const now = this.talking;
    if (!now || now.said) return;
    now.said = true;
    audio.lastWords(now.words.id, now.clip, now.words.side);
  }

  private result(winner: Side): FightResult {
    const me = this.me;
    const hero = this.state.fighters[me];
    const rival = this.state.fighters[me === 0 ? 1 : 0];
    return { winner, life: Math.max(0, hero.hp / hero.maxHp), roundsLost: rival.wins, bySuper: winner === 0 && this.lastKind === 'super', fatality: this.fatality, said: this.said, throws: this.feats.throws, combo: this.feats.combo, lost: this.state.fighters[winner === 0 ? 1 : 0].lost };
  }

  private opponentInput(): InputMask {
    const { config } = this.options;
    if (config.opponent === 'humano') return this.input.read(1);
    if (config.mode !== 'practica') return thinkAi(this.ai, this.state, 1, config.difficulty);
    const dummy = this.state.fighters[1];
    switch (this.training.dummy) {
      case 'quieto': return 0;
      case 'agachado': return BIT.DOWN;
      case 'saltar': return BIT.UP;
      case 'bloquear': return BIT.BL;
      case 'bloquear-tras-golpe': return dummy.sinceHurt < 70 ? BIT.BL : 0;
      case 'cpu': return thinkAi(this.ai, this.state, 1, config.difficulty);
    }
  }

  private recordInputs(mask: InputMask): void {
    if (mask === this.lastMask) return;
    this.lastMask = mask;
    if (mask === 0) return;
    const text = MASK_NAMES.filter(([bit]) => mask & bit).map(([, name]) => name).join('+');
    this.inputs = [text, ...this.inputs].slice(0, 9);
  }

  private show(text: string, tone: Banner['tone'], frames: number, { detail, artist, han }: Pick<Banner, 'detail' | 'artist' | 'han'> = {}): void {
    this.banner = { banner: { id: ++this.bannerId, text, tone, ...(detail && { detail }), ...(artist && { artist }), ...(han && { han }) }, until: this.realFrame + frames };
  }

  /** Aviso corto junto a la barra de vida de cada quien. */
  private note(side: Side, text: string): void { this.notes[side] = { text, until: this.realFrame + 80 }; }

  private react(event: GameEvent): void {
    const { config } = this.options;
    switch (event.type) {
      case 'round': this.show(event.final ? 'COMBATE FINAL' : `COMBATE ${event.round}`, 'oro', INTRO_FRAMES - 15, { han: '대결' }); break;
      case 'fight': this.show('¡INICIEN!', 'sangre', 45, { han: '시작' }); break;
      case 'tier': if (event.tier === 'critico') audio.setFury(true); break;
      case 'hit': {
        if (event.heavy) this.bloodRush = Math.min(1, this.bloodRush + event.blood / 90);
        if (event.victim === 1) this.lastKind = ['super', 'definitivo', 'oculto'].includes(findMove(config.players[0], event.moveId)?.kind ?? '') ? 'super' : 'otro';
        if (event.victim === 1) this.report = this.describeMove(event.moveId, event.damage);
        // Se avisa solo cuando de verdad se nota.
        if (event.sore >= 0.12) this.note(event.victim, `${ZONE_LABELS[event.zone]} ya herida: duele +${Math.round(event.sore * 100)} %`.replace(/(Cuello|Torso|Abdomen|Brazo \S+|Antebrazo \S+|Pie \S+) ya herida/, '$1 ya herido'));
        if (event.weak >= 0.12) this.note(event.victim === 0 ? 1 : 0, `Golpe débil por ${ZONE_LABELS[event.weakZone].toLowerCase()}: −${Math.round(event.weak * 100)} %`);
        break;
      }
      case 'ko':
        this.slowmo = event.timeUp ? 0 : KO_SLOWMO_FRAMES;
        this.show(event.timeUp ? (config.rules?.timeWinner === 0 ? '¡AGUANTASTE!' : '¡TIEMPO!') : event.double ? '¡DOBLE CAÍDA!' : '¡FUERA DE COMBATE!', 'sangre', 130, event.timeUp ? {} : { han: '끝' });
        break;
      case 'finishHim': this.show('¡EJECÚTALO!', 'sangre', 110, { han: '최후' }); break;
      case 'cinematicStart': {
        if (event.attacker === 0) this.lastKind = 'super';
        const artist = { id: this.state.fighters[event.attacker].id, side: event.attacker };
        if (event.cinematic === 'super') { const move = findMove(artist.id, 'super'); if (move) this.show(move.name, 'nombre', 70, { artist }); break; }
        // De la sentencia se encargan su propia pantalla y el narrador.
        if (event.cinematic === 'fatality') { this.fatality = event.title; this.banner = null; break; }
        const { id } = artist;
        const detail = findTagline(id, event.cinematic === 'oculto' ? 'oculto' : 'definitivo');
        this.show(event.title, event.cinematic === 'ultimate' ? 'oro' : 'sangre', event.cinematic === 'oculto' ? 95 : 75, { artist, ...(detail && { detail }) });
        const { secrets } = getSettings();
        if (event.cinematic === 'oculto' && this.isMine(event.attacker) && !secrets.includes(id)) { updateSettings({ secrets: [...secrets, id] }); audio.unlockSecret(); }
        break;
      }
      case 'charge': {
        const move = findMove(this.state.fighters[event.by].id, event.moveId);
        if (move) this.show(event.ex ? `${move.name} EX` : move.name, 'nombre', event.ex ? 58 : 44);
        break;
      }
      case 'armor': this.note(event.victim, 'Aguantó el golpe'); break;
      case 'super': {
        const move = findMove(this.state.fighters[event.by].id, event.moveId);
        if (move?.kind === 'super') this.show(move.name, 'nombre', 52);
        break;
      }
      case 'sever':
        this.slowmo = 30 * this.options.gore.intensity;
        this.bloodRush = 1;
        this.show(`¡Pierde ${LOST_NAMES[event.parts[0]!] ?? 'un miembro'}!`, 'sangre', 70);
        break;
      case 'broken': this.show(`${ZONE_LABELS[event.zone]}: ¡crac!`, 'nombre', 42); break;
      case 'cinematicStep':
        // Cada corte se saborea: cámara lenta breve, más larga en el definitivo.
        if (event.step.sever) this.slowmo = event.step.sever.includes('todo') || event.step.sever.includes('cabeza') ? 48 : 26;
        if (event.step.blood) this.bloodRush = Math.min(1, this.bloodRush + event.step.blood / 170);
        break;
      case 'matchEnd':
        if (event.fatality) {
          // El letrero ya está puesto desde el último golpe: solo se espera a que se haya podido leer.
          this.endCountdown = Math.max(FPS * 0.8, SIGN_FRAMES - (this.sentence === 'victory' ? this.realFrame - this.sentencedAt : 0));
          break;
        }
        this.show(`GANA ${getCharacter(this.state.fighters[event.winner].id).name.toUpperCase()}`, 'gana', 170, { artist: { id: this.state.fighters[event.winner].id, side: event.winner } });
        this.closing(event.winner);
        break;
      default: break;
    }
  }

  private describeMove(moveId: string, damage: number): MoveReport | null {
    const move = findMove(this.options.config.players[0], moveId);
    if (!move) return null;
    return { name: move.name, ...move.frames, onBlock: advantageOnBlock(move), onHit: advantageOnHit(move), damage };
  }

  private readHud(): HudState {
    const { state } = this;
    const read = (side: Side): FighterHud => {
      const f = state.fighters[side];
      const rival = state.fighters[side === 0 ? 1 : 0];
      const ink = this.options.config.looks?.[side].ink ?? false;
      return {
        id: f.id, tone: this.options.config.looks?.[side].tone ?? 0, ink, name: `${ink ? 'Sombra: ' : ''}${getCharacter(f.id).name}`, player: this.net?.names[side] ?? null, hp: f.hp / f.maxHp, recoverable: Math.max(0, f.recoverable) / f.maxHp, guard: f.guard / 100, meter: f.meter, wins: f.wins, max: f.max / MAX_FRAMES, awake: canUseHidden(f),
        tier: getDamageTier(damageRatio(f.hp, f.maxHp)).id, body: ZONE_IDS.map((zone: ZoneId) => STATE_CODE[zoneState(f, zone)]).join(''),
        note: (this.notes[side]?.until ?? 0) > this.realFrame ? this.notes[side]!.text : null,
        combo: rival.comboTaken >= 2 ? { hits: rival.comboTaken, damage: Math.round(rival.comboDamage) } : null,
      };
    };
    if (this.banner && this.realFrame > this.banner.until) this.banner = null;
    return {
      rounds: state.rules.rounds, label: this.options.config.label ?? null,
      seconds: state.timerEnabled ? Math.max(0, Math.ceil(state.timer / FPS)) : null, fighters: [read(0), read(1)], banner: this.banner?.banner ?? null, words: this.talking?.words ?? null,
      cinematic: state.phase.kind === 'cinematic', finish: state.phase.kind === 'finish' && this.isMine(state.phase.winner), side: this.me, bloodRush: this.bloodRush, report: this.report, inputs: this.inputs,
      net: this.net && { ping: this.net.ping, waiting: this.net.waiting, rival: this.net.names[this.net.side === 0 ? 1 : 0] },
    };
  }

  private publish(): void {
    this.hud = this.readHud();
    this.listeners.forEach((notify) => notify());
  }
}

const findTagline = (id: CharacterId, kind: 'definitivo' | 'oculto'): string | undefined => {
  const move = getCharacter(id).moves.find((m) => m.kind === kind);
  return move && 'tagline' in move ? move.tagline : undefined;
};

