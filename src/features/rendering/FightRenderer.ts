import * as THREE from 'three';
import { holdGraphics } from '../../shared/lib/equipo';
import { clamp, lerp } from '../../shared/lib/math';
import { PART_IDS, type PartId } from '../animation/piezas';
import { getCharacter, getMove, poseAt } from '../characters';
import type { CameraShot, CharacterId, FatalityProp, FatalityStep } from '../characters/types';
import { expandCut, strikingLimb, wearOf, zoneState, type ZoneId } from '../combat/anatomy';
import { cinematicSpeed } from '../combat/cinematic';
import { firstHolds, holdOf } from '../combat/llaves';
import { bloodAmount, damageRatio } from '../combat/damage';
import { createAi, thinkAi } from '../combat/ai';
import { activeHitBox, animationOf, createMatch, fighterHurtBoxes, stepMatch } from '../combat/engine';
import type { FighterState, GameEvent, MatchState } from '../combat/state';
import { Backdrop, VIEW_LIMIT } from './Backdrop';
import type { View } from './campo';
import { SUPER_FREEZE, ULTIMATE_FREEZE } from '../combat/constants';
import { partCenter } from '../animation/dibujos';
import { Cinema } from './cinema';
import { Debris } from './debris';
import { GIVE, Lunge, missOf, type Body } from './alcance';
import { Footing } from './apoyo';
import { Apron } from './delantal';
import { Effects, warmWords, wordTextures, type WordId } from './effects';
import { SuperScreen, Sweeps } from './energia';
import { createFatalityProp, type PropView } from './fatalityProps';
import { Gibs } from './gibs';
import { AIM, heading, HitEffects } from './HitEffects';
import { CELEBRATION, FALLEN } from './podio';
import { ProjectileViews } from './projectiles';
import { auraOf, type Tone } from '../characters/tintes';
import { gibTextures, type Part } from './carrete';
import { scenesOf, score, staged, TAIL, type Scene } from './ensayo';
import { breathe } from './lienzos';
import { SpriteFighter, type Mood, type Radiography } from './SpriteFighter';
import { SoftSpot, type Lamp } from './sombras';
import { SuperShows } from './supers';
import { NEON_BY_MOOD, skyOf, type Mood as Daylight } from './mood';
import { setNoir } from './noir';
import { ImpactPlate } from './impacto';
import { stamp } from './estampa';
import { everyKind } from './muestras';
import { getStage, type StageId, type Weather } from './stages';
import { allSettled } from './textures';
import { SentenceCamera, type Head } from './camaraSentencia';
import { lastBlow, type SentencePhase } from '../combat/sentencia';
import { Spotlight } from './foco';
import { FlatView, type Framing } from './view';

const MIN_HEIGHT = 4.05;
const MAX_HEIGHT = 5.4;
/** Avance de la carga, de 0 a 1, y qué se está haciendo. */
export type Report = (part: number, what: string) => void;
/** Una escena que puede pasar: quién la hace y qué enseña cada quien. */
interface Take { readonly by: 0 | 1; readonly scene: Scene; readonly parts: readonly [Part, Part] }
/** Cuánto pesa cada paso de la carga: hasta dónde llega la barra al terminarlo. */
const STEPS = { art: 0.6, shaders: 0.72, upload: 0.82, rehearsal: 0.97 } as const;
/** En el ensayo se pinta uno de cada tantos cuadros. */
const SKIP = 7;
/** Lo que se finge pelear, en cuadros, para estrenar golpes, polvo, sangre y proyectiles. */
const SPARRING = 720;
const ALL_WORDS: readonly WordId[] = ['toc', 'tonk', 'pumba', 'cataplum', 'contra', 'perfecto', 'parry', 'guardia', 'breaker', 'max', 'crash', 'splash', 'raj', 'chof'];
const LIGHT_WORDS: readonly WordId[] = ['paf', 'tac', 'pum'];
/** Objetos de un remate que pasan por delante de los dos. */
const COVERING: ReadonlySet<FatalityProp> = new Set(['zarpas', 'columna']);
const PUNCH_WORDS: readonly WordId[] = ['crack', 'bam', 'pom', 'tras'];
const KICK_WORDS: readonly WordId[] = ['zas', 'slam', 'fuaa'];
/** Lo que se le escapa a cada animal cuando le duele de verdad. */
const CRIES: Readonly<Record<CharacterId, WordId>> = { gato: 'miau', cuervo: 'craa', panda: 'grumf', caballo: 'hiin', perro: 'auu', pulpo: 'glub', oso: 'groar', mono: 'uhah', tigre: 'graa', ajolote: 'plop', rana: 'croac' };

const CINEMATIC_ZONES: readonly ZoneId[] = ['cabeza', 'torso', 'abdomen', 'brazo-b', 'muslo-b', 'torso', 'cuello'];
const HURT_ZONE: Readonly<Record<string, ZoneId>> = { 'hit-high': 'cabeza', headless: 'cabeza', launched: 'torso', 'hit-mid': 'torso', 'hit-belly': 'abdomen', folded: 'abdomen', 'hit-leg': 'muslo-b', 'hit-low': 'pierna-b' };
const STUMPS: readonly PartId[] = ['cabeza', 'antebrazo-a', 'antebrazo-b', 'pierna-a', 'pierna-b'];
interface ShotSpec { readonly target: 'medio' | 'atacante' | 'victima'; readonly dx: number; readonly y: number; readonly height: number; readonly roll: number }
/** Encuadres de viñeta: plano, acercamiento e inclinación (en grados). */
const SHOTS: Readonly<Record<CameraShot, ShotSpec>> = {
  normal: { target: 'medio', dx: 0, y: 1.35, height: 3.7, roll: 0 },
  cerca: { target: 'medio', dx: 0.1, y: 1.2, height: 3.1, roll: 3 },
  rostro: { target: 'atacante', dx: 0.1, y: 1.4, height: 1.75, roll: -5 },
  victima: { target: 'victima', dx: 0, y: 1.05, height: 2.8, roll: 5 },
  bajo: { target: 'atacante', dx: 0.35, y: 1.3, height: 2.9, roll: -9 },
  cenital: { target: 'victima', dx: 0, y: 0.8, height: 3.1, roll: 10 },
  orbita: { target: 'medio', dx: 0, y: 1.3, height: 3.1, roll: -6 },
  lejos: { target: 'medio', dx: 0, y: 1.7, height: 4.6, roll: 0 },
  impacto: { target: 'victima', dx: -0.35, y: 1.2, height: 2.35, roll: 8 },
  vuelo: { target: 'medio', dx: 0, y: 0.95, height: 3.5, roll: -12 },
  duelo: { target: 'medio', dx: 0, y: 1.25, height: 3.4, roll: 0 },
};

/** Cuánto puede abrirse el plano para seguir a quien salta. */
const HEADROOM = 1.8;
/** Del centro del cuadro hacia arriba, la parte que las barras de vida dejan libre. */
const UNDER_BARS = 0.36;
/**
 * Cómo habla quien ya perdió: hasta qué cuadro de «levantarse» llega y a qué paso. Los que se paran de un brinco
 * alcanzan a ponerse de pie y ahí las piernas no les dan: caen hasta el cuadro `falls` de «derrota».
 */
const HALF_RISEN: Readonly<Record<CharacterId, { readonly up: number; readonly pace: number; readonly falls?: number }>> = {
  gato: { up: 22, pace: 0.8, falls: 23 }, cuervo: { up: 4.6, pace: 0.16 }, panda: { up: 34, pace: 1, falls: 55 }, caballo: { up: 5.4, pace: 0.18 }, perro: { up: 14, pace: 0.36 }, oso: { up: 7, pace: 0.2 },
  mono: { up: 3.5, pace: 0.14 }, tigre: { up: 3.9, pace: 0.15 }, ajolote: { up: 15.4, pace: 0.6 }, rana: { up: 25, pace: 0.8, falls: 48 }, pulpo: { up: 34, pace: 1, falls: 30 },
};
/** Pieza dibujada que corresponde a una zona. */
const partOf = (zone: ZoneId): PartId => (zone === 'cuello' || zone === 'abdomen' ? 'torso' : zone);
/** Una rotura se ve de cuerpo entero; un golpe donde ya dolía, solo por la lente. */
interface Radio { readonly side: 0 | 1; readonly part: PartId; readonly whole: boolean; readonly life: number; age: number; snapped: boolean }
const BREAK_VIEW = 44;
const LENS_VIEW = 24;
/** Frame de la radiografía en que el hueso cede. */
const SNAP_AT = 11;

export interface FightRendererOptions {
  readonly container: HTMLElement;
  readonly players: readonly [CharacterId, CharacterId];
  readonly stage: StageId;
  /** Tope de nitidez, para lienzos chicos. */
  readonly sharpest?: number;
  /** false = las fatalities no separan piezas. */
  readonly dismember?: boolean;
  readonly gore?: GoreLook;
  readonly looks?: readonly [Look, Look];
  readonly mood?: Daylight;
  readonly weather?: Weather | undefined;
  /** Solo va a verse esta escena, una y otra vez, hecha por el lado 1: se carga entera y nada más. */
  readonly play?: Scene;
  /** Ensayo general sin luchadores: al abrir el juego, para que la tarjeta aprenda a pintar todo. No trae ningún dibujo. */
  readonly dry?: boolean;
  readonly onProgress?: Report;
}

/** Lo que se ve de la violencia: 0 = sin sangre, 1 = normal. `intensity` escala sacudidas, líneas y destellos. */
export interface GoreLook { readonly blood: number; readonly damage: boolean; readonly intensity: number }

/** Luz del choque: blanco cálido. */
const SPARK = new THREE.Color(1, 0.84, 0.6);
/** Cuánto le falta al cuerpo, cuadro tras cuadro, para acomodarse sobre el pie que pisa. */
const GLIDE = 0.78;
/** Con cuántos cuadros de ventaja se piden los dibujos de una escena. */
const FORESIGHT = 75;
/** Orden de la energía de los dos: detrás de cualquier cuerpo, delante del telón oscurecido. */
const GLOW = 9.5;

/** Dibuja el estado del combate. Solo lee: nunca modifica la simulación. */
/** Cómo se ve cada peleador: `ink` = copia de tinta, `tone` = con cuál de sus colores sale, `scale` = tamaño. */
export interface Look { readonly ink?: boolean; readonly tone?: Tone; readonly scale?: number }

export class FightRenderer {
  showBoxes = false;
  /** Se cumple cuando todo está cargado, traducido, subido a la tarjeta y ensayado. */
  readonly ready: Promise<void>;
  /** Toda la pelea con la misma calidad, aunque se cambie en las opciones a media jugada. */
  private readonly letGo = holdGraphics();
  private readonly view: FlatView;
  private readonly fighters: readonly [SpriteFighter, SpriteFighter];
  /** Sombras sencillas, solo para la calidad baja: en las otras la sombra sale de la silueta. */
  private readonly shadows: readonly SoftSpot[];
  /** Destellos de golpes que todavía alumbran. */
  private readonly sparks: { x: number; y: number; power: number; readonly color: THREE.Color }[] = [];
  private readonly auraTints: readonly [THREE.Color, THREE.Color];
  private readonly effects: Effects;
  /** Lo que salta en el punto exacto de cada golpe. */
  private readonly impacts: HitEffects;
  /** Quien recibe tiembla mientras todo está detenido: cuánto, y cuántos cuadros iba a durar la pausa. */
  private readonly tremble = [{ much: 0, of: 1 }, { much: 0, of: 1 }];
  /** Empujón de la cámara hacia donde iba el golpe. */
  private readonly kick = { x: 0, y: 0 };
  private readonly gibs: Gibs;
  private readonly debris: readonly [Debris, Debris];
  /** El delantal de la entrada, para cada lado que lleve a Neil. */
  /** Quien apoya un pie o una mano no patina. */
  private readonly footings: readonly [Footing, Footing];
  /** Lo que ya se corrió el cuerpo por sus apoyos: llega de a poco, para que caminar sea parejo y no a tirones con cada dibujo. */
  private readonly glide: [number, number] = [0, 0];
  /** El último paso para que el golpe toque, sea del tamaño que sea el rival. */
  private readonly lunges: readonly [Lunge, Lunge] = [new Lunge(), new Lunge()];
  private readonly aprons: readonly (Apron | null)[];
  private readonly players: readonly [CharacterId, CharacterId];
  /** Escenas de cada quien, con lo que hace falta para verlas. */
  private takes: readonly Take[] = [];
  private readonly dry: boolean;
  private closed = false;
  /** Se acabó la paciencia: se salta lo que falte de la preparación. */
  private hasty = false;
  private readonly dismember: boolean;
  private readonly gore: GoreLook;
  private readonly looks: readonly [Look, Look];
  /** Energía de cada lado: depende del color con que salió. */
  private readonly auras: readonly [string, string];
  private readonly projectiles = new ProjectileViews();
  private readonly backdrop: Backdrop;
  private readonly props: { view: PropView; kind: FatalityProp; t: number }[] = [];
  private readonly screen: SuperScreen;
  private readonly sweeps = new Sweeps();
  private readonly shows: SuperShows;
  private readonly cinema: Cinema;
  /** Cuánto se fue el color: 0 normal, 1 tinta y papel. */
  private noir = 0;
  /** Le avisa a la interfaz que también pierda el color. */
  onNoir: ((active: boolean) => void) | null = null;
  /** Golpes que ya entraron del súper en curso. */
  private superHits = 0;
  private radio: Radio | null = null;
  /** Oscurece el escenario mientras se carga un especial o se ve una radiografía. */
  private readonly dimmer = stamp(1, 1, { color: '#050816', opacity: 0, plain: true }, 9.2);
  private dim = 0;
  /** Quién soltó el súper que tiene la pantalla. */
  private caster: 0 | 1 = 0;
  private readonly boxes: THREE.LineSegments;
  private readonly framing: Framing = { x: 0, y: 1.4, height: 4.2, roll: 0 };
  /** Filma las sentencias girando alrededor de los dos. */
  private readonly film = new SentenceCamera();
  private readonly spotlight = new Spotlight();
  private readonly flashAmount = [0, 0];
  private readonly lean = [0, 0];
  /** Quién va delante: el último que atacó o sujetó. */
  private front: 0 | 1 = 1;
  private readonly slashed: (string | null)[] = [null, null];
  /** Frames que quedan de «cuadro de impacto»: fondo blanco y luchadores en silueta. */
  private impact = 0;
  private impactCooldown = 0;
  private readonly impactPlate = new ImpactPlate();
  /** Todo lo que está en el lugar de la pelea; aparte va lo que se le pone encima. */
  private readonly arena = new THREE.Group();
  private readonly dripClock = [0, 0];
  private readonly stumpClock = [0, 0];
  private shake = 0;
  private punch = 0;
  private clock = 0;
  private wordCursor = 0;

  constructor({ container, players, stage, sharpest, dismember = true, gore = { blood: 1, damage: true, intensity: 1 }, looks = [{}, {}], mood = 'dia', weather, play, dry = false, onProgress = () => undefined }: FightRendererOptions) {
    this.players = players;
    const parts = play ? score(players, 0, play) : null;
    this.dismember = dismember;
    this.gore = gore;
    this.view = new FlatView(container, sharpest === undefined ? {} : { sharpest });
    this.view.shelf.dock.frozen = this.dry = dry;
    const info = getStage(stage);
    const sky = skyOf(info, mood);
    this.backdrop = new Backdrop({ ...info, weather: weather ?? info.weather }, this.view.rack, this.view.light);
    this.backdrop.relight(sky.layers);
    this.looks = looks;
    const tones = [looks[0].tone ?? 0, looks[1].tone ?? 0] as const;
    this.auras = [auraOf(players[0], tones[0]), auraOf(players[1], tones[1])];
    this.auraTints = [new THREE.Color(this.auras[0]).convertLinearToSRGB(), new THREE.Color(this.auras[1]).convertLinearToSRGB()];
    this.effects = new Effects(info.dust, gore, (info.floor?.gloss ?? 0) > 0.45 ? 0.6 : 1);
    this.effects.illuminate(sky.light);
    this.impacts = new HitEffects(this.effects);
    const words = [...LIGHT_WORDS, ...PUNCH_WORDS, ...KICK_WORDS, ...ALL_WORDS, CRIES[players[0]], CRIES[players[1]]];
    this.gibs = new Gibs(this.effects);
    this.debris = [new Debris(players[0], tones[0]), new Debris(players[1], tones[1])];
    this.footings = [new Footing(players[0]), new Footing(players[1])];
    this.aprons = players.map((id) => (id === 'rana' ? new Apron(16) : null));
    this.fighters = [new SpriteFighter(players[0], this.view.shelf, 10, tones[0], parts?.[0]), new SpriteFighter(players[1], this.view.shelf, 13, tones[1], parts?.[1])];
    // Sus pedazos se traen de una vez: en pleno remate no hay tiempo.
    const loose = dismember ? [...players.flatMap((id, i) => [...gibTextures(id, tones[i]).values()]), ...gibTextures('visceras').values()] : [];
    this.fighters.forEach((f, i) => {
      f.showDamage = gore.damage;
      f.showBlood = gore.blood > 0;
      f.illuminate(sky.light);
      f.wind = info.wind ?? 0;
      f.neonize(info, { strength: NEON_BY_MOOD[mood], mirror: true });
      const look = looks[i]!;
      if (look.ink) f.becomeInk();
      f.layer(i === this.front ? 13 : 10, GLOW);
    });
    this.cinema = new Cinema(players, gore.blood, tones);
    this.screen = new SuperScreen(players, tones, this.auras);
    this.shows = new SuperShows(players, this.view.shelf);
    this.shadows = this.view.light ? [] : [new SoftSpot(), new SoftSpot()];
    this.fighters[0].coveredBy(this.fighters[1]);
    this.boxes = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ vertexColors: true, depthTest: false, transparent: true }));
    this.boxes.renderOrder = 50;
    this.boxes.frustumCulled = false;
    this.view.horizon = this.backdrop.horizon;
    this.film.walls = this.backdrop.walls;
    this.view.glass.add(this.dimmer, this.impactPlate.mesh, this.effects.glass);
    this.view.hang(this.screen.distance, this.cinema.distance, this.backdrop.blazeCloth, this.backdrop.distance);
    this.arena.add(this.backdrop.group, this.effects.group, this.impacts.mesh, this.gibs.group, ...this.debris.map((d) => d.mesh), ...this.aprons.flatMap((a) => (a ? [a.mesh] : [])), this.projectiles.group, this.sweeps.group, this.screen.group, this.shows.group, this.view.glass, this.spotlight.mesh, this.boxes, ...this.shadows.map((s) => s.mesh), ...this.fighters.map((f) => f.root));
    this.view.scene.add(this.arena, this.cinema.group);
    const grips = play ? [] : this.fighters.map((f, i) => f.expect(firstHolds(players[i === 0 ? 1 : 0])));
    const art = [...this.fighters.map((f) => f.ready), ...grips, this.cinema.ready, this.screen.ready, this.backdrop.ready, warmWords(words)];
    this.ready = this.prepare(art, () => [...this.backdrop.textures, ...this.cinema.textures, ...this.screen.textures, ...wordTextures(words), ...this.effects.textures, this.spotlight.texture, ...loose], play && parts ? { by: 0, scene: play, parts } : null, onProgress);
  }

  /* ───────────── Preparación ───────────── */

  /**
   * Todo lo que puede detener una pelea se hace antes: traer los dibujos, traducir los sombreados, subir las imágenes a la
   * tarjeta y ensayar cada escena en un lienzo diminuto. Al final se mide cuánto alcanza esta computadora.
   */
  private async prepare(art: readonly Promise<unknown>[], textures: () => readonly THREE.Texture[], only: Take | null, report: Report): Promise<void> {
    const { view } = this;
    const { dock } = view.shelf;
    dock.hurry = true;
    const trip = window.setInterval(() => report(STEPS.art * (dock.tally.done / Math.max(1, dock.tally.asked)), 'Trayendo los dibujos'), 80);
    try {
      this.takes = only ? [only] : ([0, 1] as const).flatMap((by) => scenesOf(this.players[by]).map((scene): Take => ({ by, scene, parts: score(this.players, by, scene) })));
      // Los objetos de los remates se crean ahora para que pidan sus imágenes.
      for (const kind of new Set(this.takes.flatMap(({ scene }) => scene.steps.flatMap((step) => step.prop ?? [])))) createFatalityProp(kind, view.shelf);
      await Promise.all([...art, ...(only ? [] : this.fighters.map((f) => f.prepare()))]);
      await allSettled();
    } finally { window.clearInterval(trip); }
    const going = (): boolean => !this.closed && !this.hasty;
    if (going()) {
      report(STEPS.art, 'Preparando la tarjeta gráfica');
      await view.warm(this.dry ? everyKind() : undefined);
    }
    if (going()) await view.upload(textures(), (part) => report(STEPS.shaders + (STEPS.upload - STEPS.shaders) * part, 'Subiendo las imágenes'), going);
    if (!this.closed) { this.cinema.develop(view.renderer); this.backdrop.prepare(true); }
    if (going()) await this.rehearse(only !== null, (part) => report(STEPS.upload + (STEPS.rehearsal - STEPS.upload) * part, 'Ensayando los golpes'), going);
    if (going() && !this.dry) {
      const { state } = staged(this.players, 0, this.takes[0]!.scene);
      this.render(only ? state : createMatch({ players: this.players, mode: 'versus' }), 0, 0);
      await view.measure(this.framing);
    }
    if (this.closed) return;
    dock.hurry = false;
    report(1, 'Listo');
  }
  /** Quien espera ya no puede esperar más. */
  hurry(): void { this.hasty = true; }

  /** Pasa por todo lo que puede verse, sin sonido y a toda velocidad: así nada se estrena en plena pelea. */
  private async rehearse(scenesOnly: boolean, report: (part: number) => void, going: () => boolean): Promise<void> {
    const { view, players } = this;
    const { dock } = view.shelf;
    const audience = this.onNoir;
    this.onNoir = null;
    dock.frozen = true;
    view.rehearsing(true);
    const length = this.takes.reduce((sum, { scene }) => sum + scene.duration + TAIL, scenesOnly ? 0 : SPARRING);
    let done = 0;
    let since = 0;
    let started = performance.now();
    /** Un cuadro de la partida; se pinta cada tanto, y siempre que pase algo. */
    const step = async (state: MatchState, keys: readonly [number, number]): Promise<void> => {
      const news = stepMatch(state, keys);
      this.handle(news, state);
      since++;
      done++;
      if (since < SKIP && !news.some(({ type }) => type === 'cinematicStep' || type === 'hit' || type === 'super')) return;
      this.render(state, since, since);
      since = 0;
      if (performance.now() - started < 14) return;
      report(done / length);
      await breathe();
      started = performance.now();
    };
    try {
      for (const { by, scene } of this.takes) {
        const { state, events } = staged(players, by, scene);
        this.handle(events, state);
        for (let t = 0; t < scene.duration + TAIL && going(); t++) await step(state, [0, 0]);
        if (this.closed) return;
        this.reset();
      }
      if (scenesOnly) return;
      const state = createMatch({ players, mode: 'versus', seed: 7 });
      const minds = [createAi(3), createAi(11)] as const;
      for (let t = 0; t < SPARRING && going(); t++) {
        // Con la energía llena sale de todo.
        for (const f of state.fighters) f.meter = Math.max(f.meter, 150);
        await step(state, [thinkAi(minds[0], state, 0, 'dificil'), thinkAi(minds[1], state, 1, 'dificil')]);
      }
    } finally {
      if (!this.closed) {
        this.reset();
        dock.frozen = this.dry;
        view.rehearsing(false);
        this.onNoir = audience;
      }
    }
  }

  /** Lo que probablemente sigue se va trayendo antes de que empiece. */
  private anticipate(by: 0 | 1, soon: boolean, wanted: (scene: Scene) => boolean): void {
    for (const take of this.takes) if (take.by === by && wanted(take.scene)) this.fighters.forEach((f, side) => f.anticipate(take.parts[side as 0 | 1], soon));
  }

  /* ───────────── Eventos ───────────── */

  handle(events: readonly GameEvent[], state: MatchState): void {
    for (const event of events) {
      this.backdrop.onEvent(event);
      this.handleEvent(event, state);
    }
  }

  private handleEvent(event: GameEvent, state: MatchState): void {
    const { effects } = this;
    switch (event.type) {
      case 'hit':
        this.strike(event, state);
        this.bleed(event, state);
        this.debris[event.victim].emit(event.x, event.y, event.dir, clamp(event.damage / 110, 0, 1));
        this.flashAmount[event.victim] = 0.75;
        this.sparks.push({ x: event.x, y: event.y, power: event.heavy ? 1.15 : 0.6, color: SPARK });
        if (state.phase.kind !== 'cinematic') this.connect(state, event.victim === 0 ? 1 : 0, false);
        this.hitWord(event, state);
        this.superHit(event, state);
        this.lookInside(event, state);
        break;
      case 'armor':
        this.flashAmount[event.victim] = 0.6;
        effects.burst('bloqueo', event.x, event.y, 1.7);
        this.impacts.scatter(event.x, event.y, state.fighters[event.victim].facing > 0 ? 0.5 : Math.PI - 0.5, 12, 'gold');
        effects.ring(event.x, event.y, this.auras[event.victim]);
        this.shake = Math.max(this.shake, 0.06);
        break;
      case 'charge': {
        const f = state.fighters[event.by];
        // El mundo se apaga un instante: solo se ve quién carga y hacia dónde.
        this.dim = event.ex ? 1 : 0.8;
        effects.focusLines(event.ex ? 0.95 : 0.7);
        // El destello va en el propio cuerpo: nada delante que tape la pose.
        this.flashAmount[event.by] = 0.8;
        effects.ring(f.x, f.y + 1, this.auras[f.side]);
        if (event.ex) effects.ring(f.x, f.y + 1, '#ffffff');
        this.punch = event.ex ? 0.11 : 0.07;
        break;
      }
      case 'block':
        this.impacts.block(event);
        if (event.perfect) effects.word('perfecto', event.x, event.y + 0.8, 2.1); else if (this.wordCursor++ % 3 === 0) effects.word(this.wordCursor % 2 ? 'toc' : 'tonk', event.x, event.y + 0.55, 1.15); this.shake = Math.max(this.shake, 0.02); break;
      case 'parry':
        effects.burst('parry', event.x, event.y, 1.6);
        this.impacts.scatter(event.x, event.y, state.fighters[event.by].facing > 0 ? 0.6 : Math.PI - 0.6, 26, 'lucky', 0.24);
        this.impacts.glint(event.x, event.y, 0.5, 1.2, 'lucky');
        effects.ring(event.x, event.y, '#9dff57');
        effects.word('parry', event.x, event.y + 0.8, 2.2);
        break;
      case 'riposte':
        effects.burst('parry', event.x, event.y, 1.3);
        this.impacts.scatter(event.x, event.y, state.fighters[event.by].facing > 0 ? 0.4 : Math.PI - 0.4, 14, 'lucky', 0.22);
        effects.ring(event.x, event.y, this.auras[event.by]);
        effects.word('contra', event.x, event.y + 0.85, 2.1);
        this.flashAmount[event.by] = 0.8;
        this.punch = 0.05;
        break;
      case 'guardBreak':
        effects.burst('fuerte', event.x, event.y, 1.8);
        this.impacts.scatter(event.x, event.y, Math.PI / 2, 34, 'gold', 0.27);
        this.impacts.gust(event.x, event.y, state.fighters[event.victim].facing > 0 ? Math.PI : 0, 1.2, 3);
        effects.word('guardia', event.x, event.y + 0.8, 2.9);
        this.shake = 0.16;
        break;
      case 'breaker':
        effects.ring(event.x, event.y, '#4aa8ff');
        effects.burst('bloqueo', event.x, event.y, 2.2);
        effects.word('breaker', event.x, event.y + 0.9, 2.6);
        this.shake = 0.15;
        break;
      case 'throwTech': effects.burst('bloqueo', event.x, event.y, 1.2); this.impacts.scatter(event.x, event.y, Math.PI / 2, 12, 'cold'); break;
      // Ya se sabe quién va a rematar: sus dos remates vienen en camino mientras decide.
      case 'finishHim': if (state.phase.kind === 'finish') this.anticipate(state.phase.winner, false, (scene) => scene.type === 'fatality'); break;
      case 'max':
        effects.ring(event.x, event.y, '#ffcf3a');
        effects.ring(event.x, event.y, '#ff5a2a');
        effects.burst('parry', event.x, event.y, 1.8);
        effects.word('max', event.x, event.y + 0.9, 2.5);
        effects.focusLines(0.8);
        this.shake = 0.12;
        this.punch = 0.08;
        break;
      case 'super': {
        const f = state.fighters[event.by];
        effects.ring(f.x, f.y + 1, this.auras[f.side]);
        this.announce(event.by, f, getMove(f.id, event.moveId).kind === 'oculto' ? 0 : SUPER_FREEZE);
        break;
      }
      case 'special': {
        const f = state.fighters[event.by];
        if (event.moveId === 'ult') { this.announce(event.by, f, ULTIMATE_FREEZE); break; }
        effects.dust(f.x, 5);
        if (event.ex) { effects.ring(f.x, f.y + 1, this.auras[f.side]); effects.focusLines(0.6); }
        break;
      }
      case 'fall': {
        this.fighters[event.by].bump(0.08);
        effects.dust(event.x, Math.round(9 + event.weight * 6));
        this.shake = Math.max(this.shake, 0.03 + event.weight * 0.055);
        const f = state.fighters[event.by];
        const ratio = damageRatio(f.hp, f.maxHp);
        // Con el letrero de la sentencia puesto, ninguna letra más.
        if (state.phase.kind !== 'matchEnd') effects.word(this.wordCursor++ % 3 ? 'pumba' : 'cataplum', event.x, 0.75, 1.7);
        if (ratio > 0.75) effects.pool(event.by, f.x, 0.35 + ratio * 0.75);
        if (ratio > 0.3) effects.blood(event.x, 0.3, f.facing, bloodAmount(40, ratio), 0.5);
        if (ratio > 0.6) effects.splat(event.x, 0.1, 0.7 + ratio);
        break;
      }
      case 'jump': effects.dust(event.x, Math.round(2 + event.weight * 3)); this.fighters[event.by].bump(-0.05); break;
      // El que pesa levanta más polvo, se aplasta más y hace temblar el piso; el ligero apenas se nota.
      case 'land': {
        const extra = Math.max(0, event.weight - 1);
        effects.dust(event.x, Math.round(4 * event.weight ** 2 + extra * 14));
        this.fighters[event.by].bump(0.04 + event.weight ** 2 * 0.05);
        if (extra > 0.05) this.shake = Math.max(this.shake, extra * 0.17);
        if (extra > 0.3) effects.word('pumba', event.x, 0.55, 0.9 + extra * 0.7);
        break;
      }
      case 'wall': effects.burst('fuerte', event.x - event.dir * 0.2, event.y, 1.7); effects.word('crash', event.x - event.dir * 0.7, event.y + 0.7, 2.6, -event.dir); this.shake = 0.2; break;
      case 'ko':
        this.shake = 0.24;
        this.punch = 0.16;
        if (!event.timeUp) this.strikeImpact(4);
        break;
      case 'cinematicStart': {
        // Los remates van a oscuras; los súper, en tinta y papel: en los dos manda la sangre.
        this.anticipate(event.attacker, true, (scene) => scene.type === event.cinematic && scene.title === event.title);
        this.foreseen = 0;
        effects.clearDust();
        this.shows.finish();
        this.screen.stop();
        break;
      }
      case 'sever': this.severInFight(event.parts, state.fighters[event.victim], event.dir); break;
      case 'broken':
        // Fuera letreros y destellos: ahora manda el hueso.
        effects.clearFlashes();
        this.radio = { side: event.victim, part: partOf(event.zone), whole: true, life: BREAK_VIEW, age: 0, snapped: false };
        break;
      case 'cinematicStep':
        if ((event.step.blood ?? 0) > 0 && !event.step.hold) this.connect(state, event.attacker, true);
        this.cinematicStep(event, state);
        break;
      case 'round':
        effects.clearBlood();
        this.fighters.forEach((f) => { f.clearWounds(); f.restore(); });
        this.gibs.clear();
        this.clearProps();
        this.cinema.clear();
        this.backdrop.setEnergy(null);
        this.film.reset();
        break;
      case 'matchEnd':
        this.clearProps();
        this.backdrop.setEnergy(null);
        if (!event.fatality) this.fighters[event.winner === 0 ? 1 : 0].carry(['getup', 'derrota']);
        // Mientras celebra se va trayendo lo que enseña la pantalla de victoria: al abrirse ya lo tiene.
        if (state.mode === 'versus') this.fighters.forEach((f, side) => f.carry(side === event.winner ? CELEBRATION[f.id] : [FALLEN]));
        break;
      default: break;
    }
  }

  /** Súper: congela, tiñe de azul y presenta a quien ataca. */
  private announce(by: 0 | 1, f: FighterState, freeze: number): void {
    if (freeze === 0) return;
    this.caster = by;
    this.superHits = 0;
    if (this.gore.intensity > 0.3) this.shows.start(f.id, f.facing, freeze);
    this.screen.fire(by, f.id, f.facing, freeze, freeze > SUPER_FREEZE ? 60 : 150, this.auras[by], this.gore.intensity > 0.3);
    this.effects.focusLines(0.9);
    this.punch = 0.1;
  }

  /** Cada golpe del súper empuja la cámara; el último revienta la pantalla. */
  private superHit(event: Extract<GameEvent, { type: 'hit' }>, state: MatchState): void {
    const attacker = state.fighters[event.victim === 0 ? 1 : 0];
    const move = getCharacter(attacker.id).moves.find((m) => m.id === event.moveId);
    if (!move || (move.kind !== 'super' && move.kind !== 'definitivo' && move.kind !== 'oculto')) return;
    this.superHits++;
    this.shake = Math.max(this.shake, 0.11);
    this.punch = Math.max(this.punch, 0.05);
    if (this.superHits < move.hits) return;
    this.shows.shatter();
    this.strikeImpact(5);
    this.fighters.forEach((f) => f.gust(-0.011, 0.006));
    this.effects.ring(event.x, event.y, '#ffffff');
    this.effects.ring(event.x, event.y, this.auras[attacker.side]);
    this.effects.focusLines(1);
    this.shake = 0.3;
    this.punch = 0.16;
  }

  /** Pegar donde ya duele deja ver el hueso o el órgano lastimado a través de una lente. */
  private lookInside(event: Extract<GameEvent, { type: 'hit' }>, state: MatchState): void {
    const victim = state.fighters[event.victim];
    const wear = wearOf(victim, event.zone);
    if (wear > 0.35) this.fighters[event.victim].braceBones();
    if (!this.gore.damage || this.gore.blood === 0 || wear < 0.5 || event.damage < 45 || this.radio || victim.lost.length > 0 || state.phase.kind !== 'fight') return;
    this.radio = { side: event.victim, part: partOf(event.zone), whole: false, life: LENS_VIEW, age: 0, snapped: true };
  }

  /** Avanza la radiografía: primero entero, después el crujido. */
  private stepRadio(state: MatchState, realDelta: number): void {
    const { radio, effects } = this;
    // La lente espera a que termine el cuadro manga: una sola cosa a la vez.
    if (!radio || this.impact > 0) return;
    radio.age += realDelta;
    if (!radio.snapped && radio.age >= SNAP_AT) {
      radio.snapped = true;
      const f = state.fighters[radio.side];
      const { x, y } = this.fighters[radio.side].partPosition(radio.part);
      const soft = radio.part === 'torso';
      effects.word(soft ? 'chof' : 'crack', x - f.facing * 0.5, y + 0.55, 1.35, -f.facing);
      effects.burst('golpe', x, y, 0.7);
      effects.ring(x, y, soft ? '#ff4a5a' : '#fff2d8');
      effects.spray(x, y, -f.facing as 1 | -1, 0.8);
      this.shake = Math.max(this.shake, 0.16);
      this.punch = 0.10;
    }
    if (radio.age >= radio.life || state.phase.kind === 'cinematic') this.radio = null;
  }

  private cinematicStep({ step, attacker }: Extract<GameEvent, { type: 'cinematicStep' }>, state: MatchState): void {
    const victim = state.fighters[attacker === 0 ? 1 : 0];
    const { facing } = state.fighters[attacker];
    const film = state.phase.kind === 'cinematic' && state.phase.type !== 'fatality';
    // En la sentencia todo se mide contra el plano: de cerca, un estallido de tamaño completo taparía a los dos.
    const near = film ? 1 : clamp(this.framing.height / 3.5, 0.45, 1);
    const final = !film && state.phase.kind === 'cinematic' && step === lastBlow(state.phase.steps);
    if (state.phase.kind === 'cinematic' && film) this.direct(step, state.fighters[attacker], victim, state.phase.dir);
    if (step.shake) this.shake = Math.max(this.shake, step.shake * 0.2);
    if (step.blood) {
      // El golpe se ve donde pega: en lo que se corta o en la parte que acusa la reacción.
      const cut = step.sever?.find((part): part is Exclude<PartId, 'cola'> => part !== 'cola' && part !== 'todo');
      const aimed = cut ?? HURT_ZONE[step.victim ?? ''];
      const zone: ZoneId = aimed ?? CINEMATIC_ZONES[step.at % CINEMATIC_ZONES.length]!;
      const reaction = poseAt(victim.id, cut ? 'hit-high' : step.victim ?? 'hit-mid', 3);
      const center = aimed ? partCenter(victim.id, reaction.frame, partOf(zone)) : null;
      // Lo que se corta se ve donde está dibujado en ese momento, no donde estaría de pie.
      const sprite = this.fighters[victim.side];
      const spot = cut && !step.cut && !sprite.isGone(cut) ? sprite.partPosition(cut) : center ? { x: victim.x + center[0] * victim.facing, y: victim.y + reaction.y + center[1] } : { x: victim.x, y: victim.y + 1.08 };
      // En blanco y negro el rojo es el protagonista: sale más. En la sentencia la cámara lenta lo deja colgado en el aire: menos gotas y más abiertas.
      this.effects.blood(spot.x, spot.y, facing, step.blood * (film ? 1.5 : 0.36), (film ? 0.8 : 1) + step.blood / 210);
      this.impacts.scene(spot.x, spot.y, facing, step.blood, near);
      this.effects.burst('fuerte', spot.x, spot.y, Math.min(1.25, 0.7 + step.blood / 300) * near);
      this.punch = 0.05 + step.blood / 1800;
      this.fighters[victim.side].wound(zone, step.blood * 1.4);
      this.effects.spray(spot.x, spot.y, facing, Math.min(1.4, 0.6 + step.blood / 130) * near ** 1.5);
      if (step.blood >= 35) this.effects.spurt(spot.x, spot.y, facing, 8 + step.blood / 9, 0.9);
      if (step.blood >= 70 && film) this.effects.focusLines(1);
      if (step.blood >= 70) {
        this.effects.lensSplash(step.blood >= 160 ? 5 : 2);
        if (final) this.strikeImpact(6);
      }
      if (step.blood > 100) for (let i = 0; i < 9; i++) this.effects.splat(victim.x + Math.cos(i * 2.4) * i * 0.15, Math.sin(i * 2.4) * i * 0.1, 0.8 + (i % 3) * 0.5);
      this.flashAmount[victim.side] = 0.6;
      if (!step.sever && step.blood >= 30) this.effects.word(PUNCH_WORDS[this.wordCursor++ % PUNCH_WORDS.length]!, spot.x + facing * 1.1 * near, spot.y + 0.55 * near, 1.05 * near, facing);
    }
    if (step.sever) this.severParts(step.sever, victim, facing, film || final, near);
    if (!step.prop) return;
    const view = createFatalityProp(step.prop, this.view.shelf);
    this.view.scene.add(view.group);
    this.props.push({ view, kind: step.prop, t: 0 });
  }

  /** Dirección de cine de un súper: fondo, primer plano, espectáculo y mancha. */
  private direct(step: FatalityStep, attacker: FighterState, victim: FighterState, dir: 1 | -1): void {
    const { cinema, effects } = this;
    if (step.world) cinema.go(step.world, dir);
    if (step.world === 'lugar') this.clearProps();
    const face = step.panel === 'dolor' ? victim : attacker;
    cinema.show(step.panel ?? null, face.id, dir, this.looks[face.side].tone ?? 0);
    if (step.show && this.gore.intensity > 0.3) this.shows.start(attacker.id, dir, 0);
    else if (step.world) this.shows.finish();
    if (step.splash) {
      cinema.stamp(victim.x + dir * 0.25, (step.victimTo?.[1] ?? victim.y) + 1.05, step.splash);
      effects.lensSplash(5);
      this.shows.shatter(16);
    }
    if (step.panel) effects.clearFlashes();
    if (step.cut || step.panel) effects.clearDust();
  }

  /** Tinta y papel mientras manda un súper; el color vuelve cuando la escena regresa al lugar. */
  private updateNoir(state: MatchState, realDelta: number): void {
    const { phase } = state;
    const casting = this.screen.strength > 0 && this.screen.settled;
    const filming = phase.kind === 'cinematic' && phase.type !== 'fatality' && (this.cinema.covering || this.cinema.paneling || phase.t < phase.duration * 0.5);
    const goal = this.gore.intensity > 0 && (casting || filming) ? 1 : 0;
    this.noir = goal > this.noir ? Math.min(goal, this.noir + realDelta * 0.16) : Math.max(goal, this.noir - realDelta * 0.035);
    setNoir(this.view.renderer, this.noir);
    this.onNoir?.(this.noir > 0.5 || this.impact > realDelta);
  }

  /** Desprende piezas del cuerpo: chorro en cada corte, salpicadura en pantalla y cuadro de impacto. */
  private severParts(cut: readonly (PartId | 'todo')[], victim: FighterState, facing: 1 | -1, stamped: boolean, near: number): void {
    if (!this.dismember) {
      if (cut.includes('todo')) this.fighters[victim.side].sever(PART_IDS);
      return;
    }
    const sprite = this.fighters[victim.side];
    const parts = expandCut(cut).filter((part) => !sprite.isGone(part));
    if (parts.length === 0) return;
    const at = sprite.placement;
    // El chorro sale de donde estaba la pieza; el de la cabeza, del cuello.
    const main = cut.includes('todo') ? 'torso' : cut.includes('cabeza') ? 'cabeza' : parts[0]!;
    const { y } = sprite.partPosition(main);
    const height = main === 'cabeza' ? y - 0.24 : y;
    this.gibs.spawn(sprite, parts, at, facing, cut.includes('todo') ? 1.25 : 1);
    sprite.sever(parts);
    const { effects } = this;
    if (cut.includes('todo')) this.gibs.spill(at.x, at.y + 1, facing, ['costillar', 'tripa', 'corazon', 'higado', 'pulmon', 'craneo', 'ojo', 'hueso', 'hueso'], 1.2);
    else if (cut.includes('torso')) this.gibs.spill(at.x, at.y + 1, facing, ['tripa', 'higado', 'hueso'], 0.9);
    else if (cut.includes('cabeza')) this.gibs.spill(at.x, at.y + 1.5, facing, ['ojo'], 0.8);
    effects.spray(at.x, height, facing, 1.3 * near ** 1.5);
    effects.spurt(at.x, height, facing, cut.includes('cabeza') ? 70 : 34, cut.includes('cabeza') ? 1.5 : 1.1);
    effects.word(cut.includes('todo') ? 'splash' : cut.includes('cabeza') ? 'raj' : 'chof', at.x + facing * 1.3 * near, height + 1.15 * near, 1.15 * near, facing);
    effects.lensSplash(cut.includes('todo') ? 6 : 2);
    if (stamped) this.strikeImpact(3);
    this.shake = Math.max(this.shake, 0.22);
    this.punch = 0.12;
  }

  /** Miembro perdido en plena pelea: sale de su sitio y el combate sigue. */
  private severInFight(parts: readonly PartId[], victim: FighterState, dir: 1 | -1): void {
    const sprite = this.fighters[victim.side];
    const fresh = parts.filter((part) => !sprite.isGone(part));
    if (fresh.length === 0) return;
    const { x, y } = sprite.partPosition(fresh[0]!);
    this.gibs.spawn(sprite, fresh, sprite.placement, dir, 1, { x, y });
    sprite.sever(fresh);
    this.effects.spray(x, y, dir, 1.1);
    this.effects.spurt(x, y, dir, 40, 1.1);
    this.effects.word('raj', x + dir * 0.4, y + 0.8, 2, dir);
    this.effects.lensSplash(2);
    this.strikeImpact(4);
    this.shake = Math.max(this.shake, 0.2);
    this.punch = 0.13;
  }

  /** El escenario como recién abierto: para repetir una escena o para empezar después del ensayo. */
  reset(): void {
    this.gibs.clear();
    this.fighters.forEach((f) => f.wipe());
    this.effects.wipe();
    this.impacts.wipe();
    this.debris.forEach((d) => d.wipe());
    this.aprons.forEach((a) => a?.wipe());
    this.sweeps.wipe();
    this.screen.wipe();
    this.shows.wipe();
    this.cinema.clear();
    this.projectiles.sync([]);
    this.clearProps();
    this.backdrop.setEnergy(null);
    this.backdrop.calm();
    this.impactPlate.hide();
    this.radio = null;
    this.sparks.length = 0;
    this.flashAmount.fill(0);
    this.lean.fill(0);
    this.slashed.fill(null);
    this.dripClock.fill(0);
    this.stumpClock.fill(0);
    this.noir = this.dim = this.shake = this.punch = this.impact = this.impactCooldown = this.foreseen = this.superHits = 0;
    this.kick.x = this.kick.y = 0;
    this.tremble.forEach((item) => { item.much = 0; });
    this.film.reset();
    Object.assign(this.framing, { x: 0, y: 1.4, height: 4.2, roll: 0, orbit: null });
  }

  /** Rótulo del golpe: puño, patada o toque ligero; de vez en cuando, el grito del que lo recibe. */
  private hitWord(event: Extract<GameEvent, { type: 'hit' }>, state: MatchState): void {
    const { effects } = this;
    const { x, y, dir, heavy, counter, moveId, damage, victim } = event;
    this.wordCursor++;
    if (counter) {
      effects.word('contra', x, y + 0.85, 2.5, dir);
      effects.ring(x, y, '#7ff0ff');
      this.punch = 0.1;
      return;
    }
    if (!heavy) {
      if (this.wordCursor % 3 === 0) effects.word(LIGHT_WORDS[this.wordCursor % LIGHT_WORDS.length]!, x + dir * 0.1, y + 0.5, 1.15, dir);
      return;
    }
    this.punch = 0.07;
    const f = state.fighters[victim];
    // De vez en cuando, en lugar del golpe se rotula el quejido: nunca los dos encimados.
    if (damage >= 80 && this.wordCursor % 3 === 0) { effects.word(CRIES[f.id], f.x + dir * 0.75, f.y + 1.95, 1.35, dir); return; }
    const pool = moveId.includes('k') ? KICK_WORDS : PUNCH_WORDS;
    effects.word(pool[this.wordCursor % pool.length]!, x + dir * 0.15, y + 0.98, 1.55 + Math.min(0.6, damage / 220), dir);
  }

  /** El contacto: destello, sangre hacia donde iba el puño, cámara que se deja llevar y un temblor en quien lo recibe. */
  private strike(event: Extract<GameEvent, { type: 'hit' }>, state: MatchState): void {
    const victim = state.fighters[event.victim];
    const { shake, kick, tremble } = this.impacts.hit(event, damageRatio(victim.hp, victim.maxHp));
    const angle = heading(event.dir, event.from);
    this.shake = Math.max(this.shake, shake);
    Object.assign(this.kick, { x: Math.cos(angle) * kick, y: Math.sin(angle) * kick * 0.7 });
    Object.assign(this.tremble[event.victim]!, { much: tremble, of: Math.max(1, state.hitstop) });
    if (event.heavy) this.fighters[event.victim].bump(event.from === 'arriba' ? -0.03 : 0.028);
  }

  /** Lo que deja un golpe que ya entró: heridas, ropa sacudida y, si fue fuerte, el abanico grande, el chorro y la mancha en la lente. */
  private bleed(event: Extract<GameEvent, { type: 'hit' }>, state: MatchState): void {
    const { effects } = this;
    const victim = state.fighters[event.victim];
    const ratio = damageRatio(victim.hp, victim.maxHp);
    const upward = event.from === 'arriba';
    // El golpe también sacude la ropa y el pelo de los dos.
    const shock = Math.min(0.012, 0.004 + event.damage / 14000);
    this.fighters[event.victim].gust(event.dir * victim.facing * shock, upward ? shock : shock * 0.4);
    this.fighters[event.victim === 0 ? 1 : 0].gust(shock * 0.4);
    if (event.damage >= 24) this.fighters[event.victim].wound(event.zone, event.damage);
    if (!event.heavy) return;
    effects.spray(event.x, event.y + (upward ? 0.25 : 0), event.dir, Math.min(1.2, 0.45 + event.damage / 190 + ratio * 0.4), AIM[event.from] * 0.55);
    effects.focusLines(Math.min(0.9, 0.35 + event.damage / 200));
    if (ratio > 0.45) effects.spurt(event.x, event.y, event.dir, 5 + ratio * 12, upward ? 1.25 : 0.9);
    if (ratio > 0.7 && event.damage >= 70) effects.lensSplash(1 + Math.floor(ratio * 2));
    // Cabe dentro de la pausa del golpe: se alcanza a leer sin frenar la pelea.
    if (event.damage >= 88 || event.counter) this.strikeImpact(7);
  }

  /** Cuadro de impacto en blanco y negro, con pausa mínima entre uno y otro para no cansar la vista. */
  private strikeImpact(frames: number): void {
    if (this.gore.intensity < 0.6 || this.impactCooldown > 0) return;
    this.impact = frames;
    this.impactCooldown = 45;
  }

  private clearProps(): void {
    for (const { view } of this.props) this.view.scene.remove(view.group);
    this.props.length = 0;
  }

  /* ───────────── Cuadro ───────────── */

  /** `delta` = frames de simulación transcurridos (0 en hitstop o pausa). */
  render(state: MatchState, delta: number, realDelta: number): void {
    // La cámara lenta de las escenas también frena sangre, piezas y objetos.
    if (state.phase.kind === 'cinematic') delta *= cinematicSpeed(state.phase.steps, state.phase.t);
    this.clock += delta;
    this.view.shelf.dock.fighting = state.phase.kind === 'fight';
    this.stepRadio(state, realDelta);
    if (state.phase.kind === 'fight') { this.backdrop.setEnergy(null); if (this.props.length > 0) this.clearProps(); if (this.cinema.covering || this.cinema.paneling) { this.cinema.go('lugar', 1); this.cinema.show(null, 'gato', 1); } }
    this.foresee(state);
    this.arrangeLayers(state);
    state.fighters.forEach((f, i) => this.updateFighter(state, f, i as 0 | 1, delta, realDelta));
    this.projectiles.sync(state.projectiles);
    this.updateProps(state, delta, realDelta);
    this.updateFraming(state, realDelta);
    this.turnAround(state, realDelta);
    const view = this.view.frame(this.framing);
    const caster = state.fighters[this.caster];
    if (caster.action.kind !== 'attack' && state.hitstop === 0) this.screen.stop();
    this.screen.update(realDelta, view, { x: caster.x, y: caster.y + 1.1 });
    if (this.shows.playing && caster.action.kind !== 'attack' && state.hitstop === 0 && state.phase.kind !== 'cinematic') this.shows.finish();
    // En las escenas el espectáculo queda detrás, para que se lea la pelea.
    this.shows.veil = state.phase.kind !== 'cinematic';
    this.shows.update(state.hitstop > 0 && this.screen.strength < 1 ? realDelta * 0.35 : realDelta, view);
    this.cinema.update(delta, realDelta, view);
    this.backdrop.group.visible = this.effects.floor.visible = !this.cinema.covering && !this.screen.filling;
    // Detrás de un primer plano que llena la pantalla no hace falta pintar nada.
    this.arena.visible = !this.cinema.filling;
    this.screen.masked = this.cinema.filling;
    this.updateNoir(state, realDelta);
    this.updateDimmer(state, realDelta);
    this.sweeps.update(state.hitstop > 0 ? realDelta * 0.3 : delta);
    const pace = this.radio?.whole ? realDelta : state.hitstop > 0 ? realDelta * 0.4 : delta;
    this.effects.update(pace, view);
    this.impacts.update(pace, view);
    this.gibs.update(delta, state.fighters);
    this.debris.forEach((d) => d.update(delta));
    this.aprons.forEach((a) => a?.update(delta));
    const lamps = this.view.light && this.noir < 0.5 ? this.gatherLamps(state, realDelta) : [];
    this.fighters.forEach((f, i) => f.lightBy(lamps.filter((lamp) => lamp.by !== i).slice(0, 3)));
    this.backdrop.update(this.clock, delta, view, lamps.slice(0, 3));
    this.updateImpact(realDelta, view);
    this.boxes.visible = this.showBoxes && state.phase.kind !== 'cinematic';
    if (this.boxes.visible) this.drawBoxes(state);
    this.view.render(this.shaken());
  }

  /** Fuego, energía y destellos que alumbran a los luchadores y al piso en este cuadro; primero lo más fuerte. */
  private gatherLamps(state: MatchState, realDelta: number): readonly (Lamp & { readonly by?: 0 | 1 })[] {
    const lamps: (Lamp & { by?: 0 | 1 })[] = state.projectiles.map((p) => ({ x: p.x, y: p.y, reach: p.ex ? 3.1 : 2.5, power: p.ex ? 1.25 : 0.95, color: this.auraTints[p.owner] }));
    for (const spark of this.sparks) {
      lamps.push({ x: spark.x, y: spark.y, reach: 2.4, power: spark.power, color: spark.color });
      spark.power -= realDelta * 0.12;
    }
    while (this.sparks.length > 0 && this.sparks[0]!.power <= 0) this.sparks.shift();
    this.fighters.forEach((sprite, i) => {
      const side = i as 0 | 1;
      const f = state.fighters[side];
      if (f.hidden || sprite.isGone('torso') || sprite.glow < 0.3) return;
      lamps.push({ x: f.x, y: f.y + 1, reach: 2.7, power: sprite.glow * (sprite.blazing ? 0.95 : 0.6), color: this.auraTints[side], by: side });
    });
    return lamps.sort((a, b) => b.power - a.power);
  }

  private updateDimmer(state: MatchState, realDelta: number): void {
    const { radio } = this;
    const looking = radio?.whole ? Math.min(1, radio.age / 4) * Math.min(1, (radio.life - radio.age) / 8) : 0;
    if (state.hitstop === 0) this.dim = Math.max(0, this.dim - realDelta * 0.055);
    const amount = Math.max(this.dim * 0.72, looking * 0.88, this.film.veil);
    this.dimmer.visible = amount > 0.01;
    this.dimmer.material.opacity = amount;
    const { x, y, height } = this.framing;
    this.dimmer.position.set(x, y, 0);
    this.dimmer.scale.set(height * this.view.aspect * 1.3, height * 1.3, 1);
  }

  private updateImpact(realDelta: number, view: View): void {
    this.impact -= realDelta;
    this.impactCooldown -= realDelta;
    const active = this.impact > 0;
    if (active) this.impactPlate.show(view); else this.impactPlate.hide();
    this.fighters.forEach((f) => f.silhouette(active));
    // El cuadro manga es tinta, papel y sangre: sin letras, sin lluvia y sin otro color que el rojo.
    this.effects.hush(active);
    this.backdrop.hush(active);
    if (!active) return;
    // La lámina de papel tapa todo el lugar: no hace falta pintarlo.
    this.backdrop.group.visible = false;
    setNoir(this.view.renderer, 1);
  }

  /** Gotas que caen de las heridas cuando el daño ya es serio. */
  private dripFrom(f: FighterState, index: 0 | 1, delta: number): void {
    const ratio = damageRatio(f.hp, f.maxHp);
    this.dripFromStumps(f, index, delta);
    if (ratio < 0.55 || f.hidden) return;
    this.dripClock[index]! += delta * (ratio - 0.35);
    if (this.dripClock[index]! < 13) return;
    this.dripClock[index] = 0;
    const phase = Math.sin(this.clock * 1.7 + index);
    this.effects.drip(f.x + phase * 0.22, f.y + (f.action.kind === 'down' ? 0.25 : 0.75 + Math.abs(phase) * 0.55));
  }

  /** De cada muñón cae un hilo que deja rastro en el suelo. */
  private dripFromStumps(f: FighterState, index: 0 | 1, delta: number): void {
    if (f.lost.length === 0 || f.hidden) return;
    this.stumpClock[index]! += delta;
    if (this.stumpClock[index]! < 7) return;
    this.stumpClock[index] = 0;
    for (const part of f.lost) {
      if (!STUMPS.includes(part)) continue;
      const { x, y } = this.fighters[index].partPosition(part);
      this.effects.drip(x, y);
      if (this.clock % 3 < 1) this.effects.blood(x, y, f.facing, 1, 0.4);
    }
  }

  /** Polvo de pasos y arrancadas. */
  private kickDust(f: FighterState): void {
    if (f.y > 0) return;
    if (f.action.kind === 'dash' && f.action.t === 1) this.effects.dust(f.x - f.vx * 2, 5);
    if (f.action.kind === 'walk' && f.action.t % 13 === 6) this.effects.dust(f.x - Math.sign(f.vx) * 0.2, 1);
    if (f.action.kind === 'attack' && f.action.t === 3 && Math.abs(f.vx) > 0.07) this.effects.dust(f.x, 6);
  }

  /** La escena se va trayendo un poco antes de que se vea: toda junta no cabría. */
  private foreseen = 0;
  private foresee({ phase }: MatchState): void {
    if (phase.kind !== 'cinematic') return;
    const [hero, foe] = [this.fighters[phase.attacker], this.fighters[phase.attacker === 0 ? 1 : 0]];
    for (let step = phase.steps[this.foreseen]; step && step.at < phase.t + FORESIGHT; step = phase.steps[++this.foreseen]) {
      if (step.attacker) { hero.warm(step.attacker); this.brace(hero.id, step.attacker, foe); }
      if (step.victim) foe.warm(step.victim);
    }
  }
  /** Posturas que va a necesitar quien reciba esa llave. */
  private brace(attacker: CharacterId, moveId: string, victim: SpriteFighter): void {
    for (const { body } of holdOf(attacker, moveId)?.grips ?? []) victim.warm(body);
  }

  /**
   * En un agarre el rival queda entre los dos brazos de quien lo tiene: tapa su cuerpo, y el brazo de este lado lo cruza por delante.
   * La energía de los dos arde siempre detrás: no esconde a nadie.
   */
  private arrangeLayers(state: MatchState): void {
    const { phase, fighters: [a, b] } = state;
    const busy = (f: FighterState): boolean => (phase.kind === 'cinematic' ? phase.attacker === f.side : f.action.kind === 'attack');
    const cover = [a, b].map(({ action }) => ('view' in action ? action.view?.cover : undefined));
    const held = cover[0] !== undefined || a.action.kind === 'held' ? 0 : cover[1] !== undefined || b.action.kind === 'held' ? 1 : null;
    const over = held === null ? 'todo' : cover[held] ?? 'todo';
    this.fighters.forEach((sprite, i) => { sprite.clutch(held !== null && i !== held && typeof over !== 'string' ? over : []); });
    const front: 0 | 1 = held !== null ? ((over === 'todo') === (held === 0) ? 1 : 0) : busy(a) !== busy(b) ? (busy(a) ? 0 : 1) : this.front;
    if (front === this.front) return;
    this.front = front;
    this.fighters.forEach((sprite, i) => { sprite.layer(i === front ? 13 : 10, GLOW); sprite.coveredBy(i === front ? null : this.fighters[front]); });
  }

  /** Un luchador como se está viendo, para medir distancias entre dibujos. */
  private seen(f: FighterState): Body {
    const { clip, frame } = animationOf(f);
    return { id: f.id, pose: poseAt(f.id, clip, frame), x: f.x, y: f.y, facing: f.facing, lost: f.lost };
  }
  /** Entró un golpe: quien pega se acomoda hasta tocar de verdad a este rival; si aún le falta, el otro se le viene encima. */
  private connect(state: MatchState, by: 0 | 1, scene: boolean): void {
    const other = by === 0 ? 1 : 0;
    const striker = state.fighters[by];
    const victim = state.fighters[other];
    if (striker.hidden || victim.hidden || victim.action.kind === 'held') return;
    const { clip } = animationOf(striker);
    const move = getCharacter(striker.id).moves.find((m) => m.id === clip);
    if (!scene && (!move || striker.action.kind !== 'attack' || striker.action.grabbed)) return;
    if (move?.kind === 'especial' && move.effect.kind === 'proyectil') return;
    const miss = missOf(this.seen(striker), this.seen(victim), move?.hit ?? null);
    if (!miss) return;
    const give = scene ? GIVE.escena : GIVE.pelea;
    this.lunges[by].land(miss, give, scene ? 12 : 7);
    if (miss.ahead > give.ahead && striker.facing !== victim.facing) this.lunges[other].land({ ahead: miss.ahead - give.ahead, up: 0 }, GIVE.jalon, 3);
  }

  private updateFighter(state: MatchState, f: FighterState, index: 0 | 1, delta: number, realDelta: number): void {
    const sprite = this.fighters[index];
    const frozen = state.hitstop > 0;
    const { much, of } = this.tremble[index]!;
    const jitter = frozen && (f.action.kind === 'hitstun' || f.action.kind === 'launched') ? Math.sin(state.hitstop * 2.4) * much * Math.min(1, state.hitstop / of) : 0;
    sprite.root.visible = !f.hidden;
    sprite.root.position.set(f.x + jitter, f.y - 0.06, 0);
    const scale = this.looks[index].scale ?? 1;
    sprite.root.scale.set(f.facing * scale, scale, 1);
    this.leanInAir(state, f, index, sprite);
    sprite.setDamage(damageRatio(f.hp, f.maxHp));
    sprite.setZones((part) => ((f.zones[part as ZoneId] ?? 0) + (part === 'torso' ? f.zones.abdomen ?? 0 : 0)) / 0.2);
    // En práctica el cuerpo se recompone al rellenar la vida.
    if (sprite.missing && f.lost.length === 0 && state.mode === 'practica' && state.phase.kind === 'fight') sprite.restore();
    this.flashAmount[index] = Math.max(0, this.flashAmount[index]! - realDelta * 0.11);
    sprite.flash(this.flashAmount[index]! > 0.4 ? 0.85 : 0);
    const move = f.action.kind === 'attack' ? getMove(f.id, f.action.moveId) : null;
    const charged = (move && (move.kind === 'especial' || move.kind === 'super' || move.kind === 'definitivo' || move.kind === 'oculto')) || (state.phase.kind === 'cinematic' && state.phase.type !== 'fatality' && f.side === state.phase.attacker);
    this.kindle(state, f, index, charged);
    this.radiograph(state, f, sprite);
    // Mientras el agarre va en camino llegan los dibujos de quien lo va a sufrir.
    if (move && f.action.t < 3) this.brace(f.id, move.id, this.fighters[index === 0 ? 1 : 0]);
    sprite.mood = this.moodOf(state, f);
    const posing = frozen && this.screen.strength >= 1 && index === this.caster;
    const { clip, frame } = posing ? { clip: 'charge', frame: performance.now() / 16 } : this.halfRisen(f, index, realDelta) ?? animationOf(f);
    // En un agarre las manos ya van donde está el otro: ahí no se corrige nada.
    const gripped = f.action.kind === 'held' || (f.action.kind === 'attack' && f.action.grabbed) || f.hidden;
    const { ahead } = this.lunges[index].step(gripped ? 1 : realDelta);
    if (gripped) { this.glide[index] = 0; this.footings[index].reset(); this.lunges[index].reset(); }
    else {
      sprite.root.position.x += ahead * f.facing;
      // En el aire el rival sube o baja hasta donde llega el golpe; en el piso, no se despega.
      if (f.y > 0.05) sprite.root.position.y += this.lunges[index === 0 ? 1 : 0].lifted;
      const { shift, landings } = this.footings[index].step(poseAt(f.id, clip, frame), f.x, f.y, f.facing, frozen ? 0 : delta);
      this.glide[index] += (shift - this.glide[index]) * (1 - GLIDE ** (frozen ? 0 : delta));
      sprite.root.position.x += this.glide[index];
      if (delta > 0 && !frozen && (move || state.phase.kind === 'cinematic')) for (const { x, hand } of landings) this.effects.dust(x + ahead * f.facing, hand ? 2 : 3);
    }
    this.aprons[index]?.watch(f.id, clip, frame, sprite.root);
    sprite.trail = f.action.kind === 'dash' || (f.max > 0 && f.action.kind !== 'idle' && f.action.kind !== 'crouch') || (state.phase.kind === 'cinematic' && Math.abs(f.y) > 0.3) || Boolean(charged && move) || (f.action.kind === 'attack' && Math.abs(f.vx) > 0.06);
    sprite.update({ clip, frame, delta: frozen ? 0 : delta, held: 'view' in f.action ? f.action.view : undefined });
    if (delta > 0 && !frozen) {
      this.kickDust(f);
      this.dripFrom(f, index, delta);
    }
    this.slashFor(f, index);
    const shadow = this.shadows[index];
    if (!shadow) return;
    shadow.mesh.visible = !f.hidden && !sprite.isGone('torso');
    // La silueta tendida ya dice a dónde cae la sombra: aquí solo se marca dónde pisa.
    shadow.place(sprite.footing, -0.05, 1, 0.65);
  }

  /** Vencido pero hablando: se apoya en los brazos y ahí se queda, sin llegar a ponerse de pie. */
  private halfRisen(f: FighterState, index: 0 | 1, delta: number): { clip: string; frame: number } | null {
    const { speaker } = this;
    if (speaker?.side !== index || f.action.kind !== 'down' || f.lost.length > 0) return null;
    speaker.t += delta;
    const { up, pace, falls } = HALF_RISEN[f.id];
    const frame = speaker.t * pace;
    return falls !== undefined && frame > up ? { clip: 'derrota', frame: Math.min(falls, frame - up) } : { clip: 'getup', frame: Math.min(up, frame) };
  }

  /** Con qué fuerza arde cada quien: quien dicta sentencia, quien suelta algo especial o está en MAX, quien tiene la energía llena y las copias de tinta. */
  private kindle(state: MatchState, f: FighterState, index: 0 | 1, charged: boolean): void {
    const sprite = this.fighters[index];
    const { ink } = this.looks[index];
    if (this.film.rolling) { const { phase } = state; const judge = phase.kind === 'cinematic' ? phase.attacker : phase.kind === 'matchEnd' ? phase.winner : null; sprite.aura(judge === f.side ? 0.72 : ink ? 0.5 : 0, judge === f.side ? 'sentence' : 'idle'); return; }
    if (charged || f.max > 0) { sprite.aura(1, 'charged'); return; }
    sprite.aura(ink ? 0.75 : f.meter >= 300 ? 0.8 : 0, 'idle');
  }

  /** En las escenas nadie está «parado» en el cielo: quien recibe se va de espaldas y quien pega se vuelca sobre él. */
  private leanInAir(state: MatchState, f: FighterState, index: 0 | 1, sprite: SpriteFighter): void {
    const { phase } = state;
    const flying = phase.kind === 'cinematic' && phase.type !== 'fatality' && f.action.kind === 'cinematic' && f.y > 0.45;
    let goal = 0;
    if (flying && f.action.kind === 'cinematic') {
      const { clip } = f.action;
      const sway = Math.sin(this.clock * 0.11 + index * 2) * 0.1;
      if (f.side === phase.attacker) goal = f.facing * -0.16 + sway;
      else if (clip.startsWith('hit') || clip === 'held') goal = f.facing * 0.62 + sway;
    }
    this.lean[index] = lerp(this.lean[index]!, goal, 0.3);
    const angle = this.lean[index]!;
    sprite.root.rotation.z = angle;
    if (Math.abs(angle) < 0.004) return;
    // Gira sobre el centro del cuerpo, no sobre los pies.
    const { position } = sprite.root;
    position.set(position.x + Math.sin(angle) * 0.98, position.y + (1 - Math.cos(angle)) * 0.98, 0);
  }

  /** Qué cara pone mientras no golpea: gana, se burla, se enfurece en modo MAX, se cansa o se asusta. */
  private moodOf(state: MatchState, f: FighterState): Mood | null {
    const { phase } = state;
    if ((phase.kind === 'matchEnd' || phase.kind === 'roundEnd') && phase.winner === f.side) return 'alegria';
    if (f.action.kind === 'taunt') return 'burla';
    if (f.max > 0) return 'furia';
    const ratio = damageRatio(f.hp, f.maxHp);
    if (ratio > 0.86) return 'miedo';
    if (ratio > 0.62) return 'cansado';
    // Tras encajar un combo largo vuelve con ganas de cobrárselo.
    return f.sinceHurt < 90 && ratio > 0.25 ? 'furia' : null;
  }

  /** Barrido de pincel por golpe: recorre el camino que de verdad hizo el puño o el pie. */
  private slashFor(f: FighterState, index: 0 | 1): void {
    if (f.action.kind !== 'attack') {
      this.slashed[index] = null;
      return;
    }
    const { moveId, t } = f.action;
    const { clip } = animationOf(f);
    const move = getMove(f.id, moveId);
    const { startup, active } = move.frames;
    // En las ráfagas, un barrido por cada golpe.
    const beat = move.hits > 1 && t >= startup ? Math.floor(((t - startup) / active) * move.hits) : 0;
    const key = `${clip}/${beat}`;
    if (t < startup - 1 || t > startup + active || this.slashed[index] === key || move.kind === 'agarre') return;
    this.slashed[index] = key;
    const now = move.hits > 1 && t >= startup ? t : startup;
    const limb = strikingLimb(f.id, poseAt(f.id, clip, now).frame);
    if (!limb) return;
    const tip = limb.startsWith('brazo') ? (`mano-${limb.slice(-1)}` as PartId) : (`pie-${limb.slice(-1)}` as PartId);
    const path: [number, number][] = [];
    for (let k = now - 9; k <= now + 1.5; k += 0.5) {
      const pose = poseAt(f.id, clip, Math.max(0, k));
      const at = partCenter(f.id, pose.frame, tip);
      if (!at) continue;
      const point: [number, number] = [f.x + (at[0] + pose.x) * f.facing, f.y + at[1] + pose.y];
      const last = path[path.length - 1];
      const step = last ? Math.hypot(point[0] - last[0], point[1] - last[1]) : 1;
      // Un salto enorme es otro gesto: el trazo empieza de nuevo.
      if (last && step > 1.15) path.length = 0;
      if (step > 0.06) path.push(point);
    }
    this.sweeps.paint(path, this.auras[f.side], (move.damage >= 70 || move.hits > 1 ? 0.5 : 0.34) * (limb.startsWith('brazo') ? 0.85 : 1.1), index === this.front ? 13.9 : 10.9);
  }

  /** Decide si este luchador se ve por dentro y cuánto tiene roto cada pieza. */
  private radiograph(state: MatchState, f: FighterState, sprite: SpriteFighter): void {
    const { phase } = state;
    const real = (part: PartId): number => (part === 'cola' ? 0 : zoneState(f, part) === 'roto' || (part === 'torso' && zoneState(f, 'abdomen') === 'roto') ? 1 : wearOf(f, part) * 0.68);
    let view: Radiography | null = null;
    if (phase.kind === 'cinematic' && f.side !== phase.attacker) {
      const step = [...phase.steps].reverse().find((s) => s.at <= phase.t);
      const age = phase.t - (step?.at ?? 0);
      if (step?.xray && age < 30) {
        view = { reveal: Math.min(1, age / 2) * Math.min(1, (30 - age) / 4) };
        // En las escenas los huesos ceden uno tras otro.
        sprite.setBreaks((part) => Math.max(real(part), (age - 3 - ((PART_IDS.indexOf(part) * 5) % 9)) / 9));
      }
    } else if (this.radio?.side === f.side) {
      const { radio } = this;
      const reveal = Math.min(1, radio.age / 3) * Math.min(1, (radio.life - radio.age) / 6);
      view = radio.whole ? { reveal } : { reveal, lens: { part: radio.part, radius: 0.37 * Math.min(1, 0.4 + radio.age / 5) } };
      sprite.setBreaks((part) => (part === radio.part && radio.whole ? (radio.snapped ? 1 : 0.2 + (radio.age / SNAP_AT) * 0.35) : real(part)));
    }
    sprite.xray(view);
  }

  private updateProps(state: MatchState, delta: number, realDelta: number): void {
    if (this.props.length === 0) return;
    // En la cámara lenta del final lo que importa es la pose: lo que la tapa se va a su paso normal.
    const pace = (kind: FatalityProp): number => (this.film.phase === 'impact_slowmo' && COVERING.has(kind) ? Math.max(delta, realDelta * 0.6) : delta);
    const side = state.phase.kind === 'cinematic' ? state.phase.attacker : state.phase.kind === 'matchEnd' ? state.phase.winner : 0;
    const attacker = state.fighters[side];
    const victim = state.fighters[side === 0 ? 1 : 0];
    const context = { attacker: new THREE.Vector3(attacker.x, attacker.y, 0), victim: new THREE.Vector3(victim.x, victim.y, 0), dir: attacker.facing, eye: this.fighters[side].headPosition(new THREE.Vector3()) };
    for (const prop of this.props) {
      prop.t += pace(prop.kind);
      prop.view.update(prop.t, context);
    }
  }

  /** En qué parte va la sentencia: de eso depende cómo se filma. */
  /** Alguien habla al terminar la pelea: la cámara va con él, y si está en el piso se incorpora a medias. */
  listen(side: 0 | 1 | null): void { this.speaker = side === null ? null : { side, t: 0 }; }
  private speaker: { readonly side: 0 | 1; t: number } | null = null;

  judge(phase: SentencePhase): void { if (phase === 'idle') this.film.reset(); else this.film.phase = phase; }
  /** Con la cámara girando, cada quien toma su relieve y el lugar se despliega a su distancia. */
  private turnAround(state: MatchState, delta: number): void {
    const { orbit } = this.film;
    this.framing.orbit = orbit;
    this.effects.deep = orbit?.deep ?? 0;
    this.backdrop.unfold(orbit !== null);
    this.fighters.forEach((f) => f.carve(orbit));
    this.spotlight.follow((state.fighters[0].x + state.fighters[1].x) / 2, this.film.veil, delta);
  }

  private updateFraming(state: MatchState, realDelta: number): void {
    const [a, b] = state.fighters;
    const { phase } = state;
    if (this.film.phase !== 'idle' || (phase.kind === 'cinematic' && phase.type === 'fatality')) {
      const headOf = (side: 0 | 1): Head => (state.fighters[side].hidden || state.fighters[side].lost.includes('cabeza') ? null : this.fighters[side].partPosition('cabeza'));
      this.film.film(state, this.framing, [headOf(0), headOf(1)], this.view.aspect, realDelta);
      this.shake *= 0.88 ** realDelta;
      this.punch *= 0.84 ** realDelta;
      return;
    }
    const narrow = clamp((16 / 9) / this.view.aspect, 1, 1.8);
    const goal: Framing = { x: 0, y: 0, height: 0, roll: 0 };
    let speed = 0.13;
    let bounded = true;
    if (phase.kind === 'cinematic') {
      const step = [...phase.steps].reverse().find((s) => s.at <= Math.max(0, phase.t) && s.camera) ?? phase.steps[0]!;
      const shot = SHOTS[step.camera ?? 'normal'];
      const attacker = state.fighters[phase.attacker];
      const victim = state.fighters[phase.attacker === 0 ? 1 : 0];
      const focus = shot.target === 'atacante' ? attacker : shot.target === 'victima' ? victim : null;
      const age = phase.t - step.at;
      goal.x = (focus ? focus.x : (attacker.x + victim.x) / 2) + shot.dx * attacker.facing;
      goal.y = Math.max(0.4, (focus ? focus.y : (attacker.y + Math.max(0, victim.y)) / 2) + shot.y);
      // Si la víctima vuela alto, el plano se abre para que quepan los dos.
      const apart = Math.abs(victim.y - attacker.y);
      const room = focus === victim ? 0 : Math.max(0, apart + 2.6 - shot.height);
      goal.y += focus === attacker ? (victim.y - attacker.y) * 0.3 * Math.min(1, room) : 0;
      goal.height = (shot.height + room - age * 0.0035) * narrow;
      goal.roll = ((shot.roll * attacker.facing * Math.PI) / 180) * (1 + age * 0.004);
      const now = [...phase.steps].reverse().find((s) => s.at <= Math.max(0, phase.t));
      if (step.camera !== 'rostro' && !this.cinema.paneling) {
        // Nadie sale del cuadro por arriba: el salto va dibujado dentro de la animación, así que se mide la cabeza y no los pies.
        const heads = this.fighters.filter((_, side) => !state.fighters[side as 0 | 1].hidden && !state.fighters[side as 0 | 1].lost.includes('cabeza')).map((f) => f.partPosition('cabeza').y);
        const over = clamp(Math.max(0, ...heads) + 0.42 - (goal.y + goal.height * 0.41), 0, HEADROOM);
        goal.height += over;
        goal.y += over * 0.5;
      }
      speed = (age < 2 && shot.target !== 'medio') || (now?.cut && phase.t - now.at < 2) || this.cinema.paneling ? 1 : 0.2;
      // Sobre la ráfaga de energía no hay bordes que ocultar.
      bounded = phase.type !== 'fatality' && !this.cinema.covering;
    } else {
      const winner = phase.kind === 'matchEnd' ? state.fighters[this.speaker?.side ?? phase.winner] : phase.kind === 'roundEnd' && phase.winner !== null && phase.t > 70 ? state.fighters[phase.winner] : null;
      const gap = Math.abs(a.x - b.x);
      const air = Math.max(a.y, b.y);
      // Durante una llave la cámara se acerca: se tiene que ver de dónde lo sujetan.
      const near = a.action.kind === 'held' || b.action.kind === 'held' ? 0.88 : 1;
      goal.x = winner ? winner.x : (a.x + b.x) / 2;
      goal.height = winner ? 2.9 : clamp(MIN_HEIGHT + Math.max(0, gap - 3) * 0.45 + air * 0.3, MIN_HEIGHT, MAX_HEIGHT) * near * Math.min(narrow, 1.25);
      goal.y = winner ? (winner.action.kind === 'down' ? 0.62 : 1.2) : VIEW_LIMIT.bottom + 0.3 + goal.height * 0.5 + air * 0.12;
      if (winner) speed = 0.05;
      else if (air > 0.2) {
        // Quien salta alto no se mete detrás de las barras de vida: el cuadro sube y se abre lo que haga falta.
        const head = Math.max(...this.fighters.map((f, side) => (state.fighters[side as 0 | 1].hidden ? 0 : f.partPosition('cabeza').y)));
        const over = clamp(head + 0.34 - (goal.y + goal.height * UNDER_BARS), 0, HEADROOM);
        goal.height += over * 1.5;
        goal.y += over * 0.45;
        speed = 0.18;
      }
      if (this.radio?.whole) {
        // Acercamiento al hueso que se rompe.
        const at = this.fighters[this.radio.side].partPosition(this.radio.part);
        [goal.x, goal.y, goal.height] = [at.x, Math.max(0.9, at.y), 2.5 * Math.min(narrow, 1.25)];
        speed = 0.24;
        bounded = false;
      } else if (this.shows.playing) {
        goal.height *= 0.93;
        goal.roll = 0.022 * state.fighters[this.caster].facing;
      }
    }
    const k = 1 - (1 - speed) ** Math.max(0.2, realDelta);
    const { framing } = this;
    framing.x = lerp(framing.x, goal.x, k);
    framing.y = lerp(framing.y, goal.y, k);
    framing.height = lerp(framing.height, goal.height, k);
    framing.roll = lerp(framing.roll, goal.roll, k);
    if (bounded) this.keepInside(framing);
    this.shake *= 0.88 ** realDelta;
    this.punch *= 0.84 ** realDelta;
    this.kick.x *= 0.78 ** realDelta;
    this.kick.y *= 0.78 ** realDelta;
  }

  private keepInside(framing: Framing): void {
    const maxHeight = Math.min(VIEW_LIMIT.top - VIEW_LIMIT.bottom, (VIEW_LIMIT.halfWidth * 2) / this.view.aspect);
    framing.height = Math.min(framing.height, maxHeight);
    const halfW = (framing.height * this.view.aspect) / 2;
    framing.x = clamp(framing.x, -VIEW_LIMIT.halfWidth + halfW, VIEW_LIMIT.halfWidth - halfW);
    framing.y = clamp(framing.y, VIEW_LIMIT.bottom + framing.height / 2, VIEW_LIMIT.top - framing.height / 2);
  }

  private shaken(): Framing {
    const t = performance.now();
    const { framing } = this;
    const shake = this.shake * this.gore.intensity;
    const { intensity } = this.gore;
    return { orbit: framing.orbit ?? null, x: framing.x + this.kick.x * intensity + Math.sin(t * 0.09) * shake * 0.7, y: framing.y + this.kick.y * intensity + Math.cos(t * 0.11) * shake * 0.5, height: framing.height * (1 - this.punch), roll: framing.roll + Math.sin(t * 0.07) * shake * 0.06 };
  }

  /** Hitboxes en rojo y hurtboxes en azul. */
  private drawBoxes(state: MatchState): void {
    const vertices: number[] = [];
    const colors: number[] = [];
    const add = (box: { x: number; y: number; halfW: number; halfH: number; angle: number }, color: [number, number, number]): void => {
      const c = Math.cos(box.angle);
      const s = Math.sin(box.angle);
      const corner = (u: number, v: number): [number, number, number] => [box.x + u * box.halfW * c - v * box.halfH * s, box.y + u * box.halfW * s + v * box.halfH * c, 0];
      const corners = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)];
      corners.forEach((p, i) => {
        vertices.push(...p, ...corners[(i + 1) % 4]!);
        colors.push(...color, ...color);
      });
    };
    for (const f of state.fighters) {
      fighterHurtBoxes(f).forEach((box) => add(box, [0.2, 0.7, 1]));
      const hit = activeHitBox(f);
      if (hit) add(hit, [1, 0.1, 0.1]);
    }
    for (const p of state.projectiles) add({ x: p.x, y: p.y, halfW: 0.3, halfH: 0.35, angle: 0 }, [1, 0.1, 0.1]);
    this.boxes.geometry.dispose();
    this.boxes.geometry = new THREE.BufferGeometry();
    this.boxes.geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    this.boxes.geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  }

  dispose(): void {
    this.closed = true;
    this.letGo();
    this.reset();
    this.view.shelf.dock.frozen = false;
    this.fighters.forEach((f) => f.dispose());
    this.debris.forEach((d) => d.dispose());
    this.aprons.forEach((a) => a?.dispose());
    this.shadows.forEach((s) => s.dispose());
    this.screen.dispose();
    this.shows.dispose();
    this.cinema.dispose();
    this.impactPlate.dispose();
    this.spotlight.dispose();
    this.backdrop.dispose();
    this.view.dispose();
  }
}
