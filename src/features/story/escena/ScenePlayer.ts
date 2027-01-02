import { loadFaces } from '../../../shared/lib/caras';
import { audio } from '../../audio/audioEngine';
import type { CharacterId } from '../../characters/types';
import { showsOnStage, type Casting, type Gag, type Moment, type PropId, type Step, type VinetaPanel } from '../cronicas/tipos';
import { emotionOf, SIGN_OF, volumeOf, type Emotion, type SignId, type Volume } from '../emociones';
import { personOf } from '../gente';
import { voiceKey, whoSays } from '../voces';
import { fetchPanels, packOf, panelReady, panelUrl } from '../../../shared/lib/historietas';
import type { Director } from './Director';
import type { ComicPage } from './Pagina';

export interface Line {
  readonly id: number;
  /** null = narración. */
  readonly name: string | null;
  readonly text: string;
  /** Cómo se lee y qué cara lleva. */
  readonly tone: Volume;
  readonly emotion: Emotion;
  /** Signo de historieta junto a la cara; solo si el guion marcó la emoción. */
  readonly sign: SignId | null;
  readonly speaker: Casting | null;
  /** Personaje secundario con dibujo propio. */
  readonly person: string | null;
  /** El narrador y las voces que no se sabe de quién son van sin retrato. */
  readonly portrait: boolean;
  /** Lo que dura su grabación; 0 = sin voz. */
  readonly seconds: number;
  /** Cuándo empezó a sonar (reloj de `performance`): nadie le quita la palabra antes de que acabe. */
  readonly since: number;
}
export interface SceneView {
  readonly line: Line | null;
  readonly prop: { readonly id: PropId; readonly text: string } | null;
  readonly title: string | null;
  /** Página de manga a pantalla completa. */
  readonly page: { readonly panels: readonly VinetaPanel[]; readonly text: string } | null;
  /** La última hoja, mientras se escribe en ella. */
  readonly sheet: { readonly id: CharacterId | null; readonly text: string } | null;
  /** El mundo que acaba de amanecer. */
  readonly world: { readonly id: CharacterId; readonly title: string } | null;
  /** Lámina a pantalla completa: la conversación sigue encima. */
  readonly plate: { readonly id: CharacterId; readonly moment: Moment } | null;
  /** Página de historieta: sus viñetas se descubren con cada cosa que se dice. */
  readonly comic: ComicPage | null;
  /** Está esperando un clic sin que nadie hable. */
  readonly waiting: boolean;
  readonly covered: boolean;
  readonly flash: number;
  readonly log: readonly Line[];
  readonly done: boolean;
}

const COVER_MS = 420;
const TITLE_MS = 3200;
const PROP_MS = 5200;
const PAGE_MS = 5200;
const TRAVEL_MS = 3600;
/** Lo que tarda el pincel por letra, y lo que se deja leer después. */
const BRUSH_LETTER_MS = 46;
const SHEET_MS = 3400;
const WORLD_MS = 7000;
/** Lo que se deja ver una lámina antes de que alguien hable. */
const PLATE_MS = 2200;
/** Lo que se mira una página antes de que alguien hable, y cada viñeta nueva. */
const PAGE_LOOK_MS = 1250;
const PANEL_LOOK_MS = 620;
/** Lo que tarda en quitarse la página cuando algo pasa en el escenario. */
const PAGE_OFF_MS = 320;
/** Cuánto se espera a la grabación antes de mostrar el texto. Si llega después, la línea la adopta. */
const VOICE_WAIT_MS = 1600;
/** Pasos que se preparan con el telón cerrado. */
const SETUP: ReadonlySet<Step['do']> = new Set<Step['do']>(['musica', 'silencio', 'camara', 'aura']);
/** Pasos que tapan el escenario entero: antes de uno de ellos no tiene caso levantar el telón. */
const CURTAIN: ReadonlySet<Step['do']> = new Set<Step['do']>(['lugar', 'viaja', 'negro', 'pagina', 'lamina', 'mundo']);
/** Pasos que no necesitan que el escenario se vea. */
const unseen = (step: Step): boolean => SETUP.has(step.do) || step.do === 'quita' || step.do === 'sonido' || (step.do === 'actor' && !step.cast.walks);

/** Recorre los pasos de una escena: manda al director, espera a quien lee y publica qué texto toca. */
export class ScenePlayer {
  private view: SceneView = { line: null, prop: null, title: null, page: null, sheet: null, world: null, plate: null, comic: null, waiting: false, covered: true, flash: 0, log: [], done: false };
  private readonly listeners = new Set<() => void>();
  private resume: (() => void) | null = null;
  private stopped = false;
  private held = false;
  private wake: (() => void) | null = null;
  private lineId = 0;
  /** El lugar está montado detrás del telón: se puede levantar en cuanto haga falta verlo. */
  private mounted = false;
  private cast = new Map<string, Casting>();

  constructor(private readonly director: Director, private readonly steps: readonly Step[], private readonly onDone: () => void, private readonly chronicle: string | null = null, /** Las historias avanzan con clic: nada que se lea se va solo. */ private readonly byClick: () => boolean = () => false) {
    if (chronicle) audio.warmStory(chronicle);
    fetchPanels(['gente', ...new Set(steps.flatMap((s) => (s.do === 'pagina' ? s.panels.map(packOf) : [])))]);
  }

  readonly subscribe = (listener: () => void): (() => void) => { this.listeners.add(listener); return () => this.listeners.delete(listener); };
  readonly getView = (): SceneView => this.view;
  private patch(patch: Partial<SceneView>): void { this.view = { ...this.view, ...patch }; this.listeners.forEach((notify) => notify()); }

  /** Quien juega pide seguir. */
  advance(): void { this.resume?.(); }
  skip(): void { if (this.view.done) return; this.finish(); }
  dispose(): void { this.stopped = true; audio.hushLine(); this.resume?.(); this.hold(false); }
  /** Con la pausa o el historial puestos la escena no avanza ni se acaba por detrás. */
  hold(on: boolean): void { this.held = on; if (!on) { this.wake?.(); this.wake = null; } }
  private free(): Promise<void> { return this.held && !this.stopped ? new Promise((resolve) => { this.wake = resolve; }) : Promise.resolve(); }

  async play(): Promise<void> {
    for (let i = 0; i < this.steps.length && !this.stopped;) { await this.free(); if (!this.stopped) i = await this.perform(i); }
    await this.free();
    if (!this.stopped) { this.patch({ covered: true, line: null, prop: null, title: null, page: null, sheet: null, world: null, plate: null, comic: null }); await this.pause(COVER_MS, false); }
    await this.free();
    if (!this.stopped) this.finish();
  }

  private finish(): void {
    this.stopped = true;
    audio.hushLine();
    this.resume?.();
    this.hold(false);
    this.patch({ done: true, line: null, prop: null, title: null, page: null, sheet: null, world: null, plate: null, comic: null });
    this.onDone();
  }

  /** Espera un tiempo o a que alguien pida seguir. `ms` null = solo lo segundo. */
  private pause(ms: number | null, skippable = true): Promise<void> {
    if (this.stopped) return Promise.resolve();
    return new Promise((resolve) => {
      let timer = 0;
      const done = (): void => { window.clearTimeout(timer); this.resume = null; resolve(); };
      if (ms !== null) timer = window.setTimeout(done, ms);
      this.resume = skippable ? done : () => { if (this.stopped) done(); };
    });
  }

  /** Algo que se lee o se mira: corre su tiempo o, si las historias avanzan con clic, espera a quien lee. */
  private async look(ms: number): Promise<void> {
    if (!this.byClick()) { await this.pause(ms); return; }
    this.patch({ waiting: true });
    await this.pause(null);
    this.patch({ waiting: false });
  }

  /** Ejecuta el paso `i` y devuelve el índice del siguiente. */
  private async perform(i: number): Promise<number> {
    const step = this.steps[i]!;
    const { director } = this;
    // Lo que pasa en el escenario se tiene que ver: la página se quita sola.
    if (this.view.comic && showsOnStage(step)) { this.patch({ line: null, comic: null, covered: !this.mounted }); await this.pause(PAGE_OFF_MS, false); if (this.stopped) return i + 1; }
    // El telón se levanta hasta que hay algo que ver: entre una página y otra no se asoma el escenario.
    else if (this.view.covered && this.mounted && !this.view.comic && !this.view.plate && !unseen(step) && !CURTAIN.has(step.do)) { await this.raise(); if (this.stopped) return i + 1; }
    switch (step.do) {
      case 'lugar': return this.openScene(i);
      case 'viaja': await this.travel(step); break;
      case 'dice': case 'narra': await this.say(step); break;
      case 'objeto': audio.effect('mapa', { gain: 0.6 }); this.patch({ line: null, prop: { id: step.prop, text: step.text } }); if (step.text) await this.look(Math.max(PROP_MS, 2400 + step.text.length * 62)); else await this.pause(1500); break;
      case 'quita': this.patch({ prop: null, ...((this.view.plate || this.view.comic) && { plate: null, comic: null, covered: !this.mounted || !this.stageNext(i + 1) }) }); break;
      case 'pagina': await this.openPage(step); break;
      case 'lamina':
        // El telón queda bajado detrás: al quitarla no se asoma la escena de antes.
        this.patch({ line: null, prop: null, comic: null, plate: { id: step.id, moment: step.moment }, covered: true });
        audio.effect('mapa', { gain: 0.5 });
        await this.pause(PLATE_MS);
        break;
      case 'vineta':
        this.patch({ line: null, prop: null, page: { panels: step.panels, text: step.text } });
        // Un golpe por recuadro, como quien pasa la página de un tirón.
        [0, 0.24, 0.48].forEach((delay, k) => audio.blows.play('hit-heavy', { gain: 0.5 + k * 0.2, rate: 0.72 + k * 0.1, delay }));
        await this.look(PAGE_MS);
        this.patch({ page: null, flash: this.view.flash + 1 });
        break;
      case 'escribe':
        this.patch({ line: null, prop: null, sheet: { id: step.id, text: step.text } });
        audio.effect('mapa', { gain: 0.6 });
        // Un brochazo cada tres letras, mientras la frase aparece.
        for (let k = 0; k * 3 < step.text.length; k++) audio.effect('pincel', { gain: 0.3, rate: 0.9 + (k % 4) * 0.09, delay: 0.55 + (k * 3 * BRUSH_LETTER_MS) / 1000 });
        await this.pause(550 + step.text.length * BRUSH_LETTER_MS + (this.byClick() ? 400 : SHEET_MS));
        if (this.byClick()) await this.look(0);
        this.patch({ sheet: null });
        break;
      case 'mundo':
        this.mounted = false;
        // Detrás de la lámina se baja el telón: cuando se quite ya empezó otro lugar.
        this.patch({ covered: true, line: null, prop: null, title: null, sheet: null, comic: null, world: { id: step.id, title: step.text }, flash: this.view.flash + 1 });
        audio.effect('gong', { gain: 0.9 });
        await this.pause(WORLD_MS);
        this.patch({ world: null });
        break;
      case 'titulo': this.patch({ line: null, prop: null, title: step.text }); await this.pause(TITLE_MS); this.patch({ title: null }); break;
      case 'negro': this.mounted = false; this.patch({ covered: true, line: null, prop: null, plate: null, comic: null }); await this.pause(700); break;
      case 'espera': this.patch({ line: null }); await this.pause(step.seconds * 1000); break;
      case 'destello': this.patch({ flash: this.view.flash + 1 }); break;
      case 'tiembla': director.jolt(0.16); audio.blows.play('fall', { rate: 0.6 }); break;
      case 'sonido': audio.sound(step.name); break;
      case 'musica': audio.play(step.song); break;
      case 'silencio': audio.hush(); break;
      case 'actor':
        this.cast.set(step.cast.slot, step.cast);
        director.enter(step.cast);
        if (step.cast.walks) { this.patch({ line: null }); await this.pause(650); }
        break;
      case 'sale': director.leave(step.slot); await this.pause(500); break;
      case 'va': director.walk(step.slot, step.x); await this.pause(500); break;
      case 'corre': this.patch({ line: null }); director.run(step.slot, step.x); audio.blows.play('swing-heavy', { gain: 0.8 }); await this.pause(700); break;
      case 'salta': this.patch({ line: null }); director.jump(step.slot, step.x); audio.effect('salto'); this.exert(step.slot); await this.pause(900); audio.effect('aterriza'); break;
      case 'ataca': await this.strike(step); break;
      case 'hace': this.patch({ line: null }); director.perform(step.slot, step.clip); this.exert(step.slot); await this.pause(900); break;
      case 'cae': director.fall(step.slot); audio.blows.play('fall'); await this.pause(700); break;
      case 'levanta': director.rise(step.slot); await this.pause(500); break;
      case 'aura': director.light(step.slot); audio.effect('carga', { gain: 0.8 }); await this.pause(600); break;
      case 'camara': director.frame(step.shot, step.slot); break;
      case 'signo': director.sign(step.slot, step.sign); audio.effect('pop', { gain: 0.7 }); await this.pause(420); break;
      case 'fondo': director.feel(step.feeling, step.slot); if (step.feeling === 'tormenta') audio.blows.play('fall', { rate: 0.5, gain: 0.7 }); else if (step.feeling === 'flores' || step.feeling === 'brillos') audio.effect('ting', { gain: 0.6 }); break;
      case 'zukon': this.patch({ line: null }); director.tumble(step.slot); audio.effect('boing'); audio.blows.play('fall', { delay: 0.34 }); await this.pause(1700); break;
      case 'gag': await this.gag(step.gag); break;
    }
    return i + 1;
  }

  /** ¿Se llega a ver el escenario antes de que algo lo tape otra vez? */
  private stageNext(from: number): boolean {
    const next = this.steps.slice(from).find((step) => !unseen(step));
    return next !== undefined && !CURTAIN.has(next.do);
  }
  private async raise(): Promise<void> {
    this.patch({ covered: false });
    await this.pause(COVER_MS + 150, false);
  }

  /** El silencio también es un chiste: cada gag trae su pausa. */
  private async gag(gag: Gag): Promise<void> {
    this.patch({ line: null });
    const { director } = this;
    switch (gag) {
      case 'disco': audio.hush(); audio.effect('disco'); director.stare(); await this.pause(1150); break;
      case 'grillos': audio.effect('grillo'); director.sign(null, 'puntos'); await this.pause(2300); break;
      case 'redoble': audio.effect('redoble'); await this.pause(1000); break;
      case 'trombon': audio.effect('trombon'); director.sign(null, 'gota'); await this.pause(1700); break;
      case 'fanfarria': audio.effect('tada'); await this.pause(1100); break;
    }
  }

  private async strike({ slot, target, clip, answer }: Extract<Step, { do: 'ataca' }>): Promise<void> {
    this.patch({ line: null });
    this.director.attack(slot, target, clip, answer);
    this.exert(slot);
    // El sonido entra con el impacto, no con la carrera.
    await this.pause(slot === target ? 330 : 620, false);
    if (this.stopped) return;
    if (slot !== target) audio.blows.play(answer === 'bloquea' ? 'block-heavy' : clip.includes('k') ? 'kick-heavy' : 'hit-heavy');
    const victim = this.cast.get(target);
    if (victim && slot !== target && answer !== 'bloquea') audio.cry(victim.id, 'dolor', { gain: 0.8, rate: voiceRate(victim), delay: 0.06 });
    if (answer === 'cae') audio.blows.play('fall', { delay: 0.5 });
    await this.pause(answer === 'cae' ? 1200 : 750);
  }

  /** Plano de viaje con telón: el viajero viene desde el fondo del lugar. */
  private async travel({ cast, stage, mood, weather }: Extract<Step, { do: 'viaja' }>): Promise<void> {
    const { director } = this;
    if (!this.view.covered || this.view.plate || this.view.comic) { this.patch({ covered: true, line: null, prop: null, plate: null, comic: null }); await this.pause(COVER_MS, false); }
    if (this.stopped) return;
    this.mounted = false;
    const ready = director.place(stage, mood, weather, [cast]);
    void audio.ambience(stage);
    this.cast = new Map([[cast.slot, cast]]);
    director.enter(cast);
    director.travel(cast.slot);
    await ready.catch(() => undefined);
    if (this.stopped) return;
    director.settle();
    this.mounted = true;
    this.patch({ covered: false, line: null, prop: null });
    await this.pause(TRAVEL_MS);
  }

  private exert(slot: string): void {
    const actor = this.cast.get(slot);
    audio.blows.play('swing-light');
    if (actor) audio.cry(actor.id, 'ataque', { gain: 0.6, rate: voiceRate(actor), delay: 0.08 });
  }

  private readonly drawn = (id: CharacterId, name: string): Casting => ({ slot: id, id, x: this.chronicle?.endsWith(id) ? -1 : 1, walks: false, runs: false, size: 'normal', ink: false, hurt: false, back: false, hue: 0, gray: false, name });
  private pages = 0;
  /** Cuántas cosas se han dicho con esta página abierta: la primera viñeta ya está a la vista cuando alguien habla. */
  private told = 0;
  /** Abre una página. Si a esta copia le faltan las viñetas, la escena sigue en su lugar de siempre. */
  private async openPage({ layout, panels }: Extract<Step, { do: 'pagina' }>): Promise<void> {
    const urls = await Promise.all(panels.map(panelUrl));
    if (this.stopped || urls.some((url) => url === null)) return;
    await Promise.all(urls.map((url) => panelReady(url!)));
    if (this.stopped) return;
    this.told = 0;
    this.patch({ line: null, prop: null, title: null, plate: null, comic: { id: ++this.pages, layout, urls: urls as string[], shown: 1 }, covered: true });
    audio.effect('mapa', { gain: 0.5 });
    await this.pause(PAGE_LOOK_MS);
  }
  /** Con cada cosa que se dice se descubre la viñeta que sigue. */
  private async turnPanel(): Promise<void> {
    const { comic } = this.view;
    if (!comic || this.told++ === 0 || comic.shown >= comic.urls.length) return;
    this.patch({ line: null, comic: { ...comic, shown: comic.shown + 1 } });
    audio.effect('mapa', { gain: 0.34, rate: 1.16 });
    await this.pause(PANEL_LOOK_MS);
  }

  /** Baja el telón, monta el lugar con su reparto y lo levanta cuando los dibujos están listos. */
  private async openScene(i: number): Promise<number> {
    const place = this.steps[i]!;
    if (place.do !== 'lugar') return i + 1;
    if (!this.view.covered || this.view.plate || this.view.comic) { this.patch({ covered: true, line: null, prop: null, plate: null, comic: null }); await this.pause(COVER_MS, false); }
    if (this.stopped) return i + 1;
    this.mounted = false;
    const company: Casting[] = [];
    for (let j = i + 1; j < this.steps.length && this.steps[j]!.do !== 'lugar' && this.steps[j]!.do !== 'viaja'; j++) { const step = this.steps[j]!; if (step.do === 'actor') company.push(step.cast); }
    this.cast = new Map();
    // El telón se levanta con dibujos y caras listos: nadie habla con el retrato en blanco.
    const ready = Promise.all([this.director.place(place.stage, place.mood, place.weather, company), ...new Set(company.filter((c) => !c.back).map((c) => c.id))].map((task) => (typeof task === 'string' ? loadFaces(task) : task)));
    void audio.ambience(place.stage);
    let next = i + 1;
    for (; next < this.steps.length; next++) {
      const step = this.steps[next]!;
      const still = step.do === 'actor' && !step.cast.walks;
      if (!still && !SETUP.has(step.do)) break;
      if (step.do === 'actor') { this.cast.set(step.cast.slot, step.cast); this.director.enter(step.cast); }
      else if (step.do === 'aura') this.director.light(step.slot);
      else if (step.do === 'musica') audio.play(step.song);
      else if (step.do === 'silencio') audio.hush();
      else if (step.do === 'camara') this.director.frame(step.shot, step.slot);
    }
    // Si lo primero es un viaje, el telón sigue abajo: no se asoma el lugar vacío.
    if (this.steps[next]?.do === 'viaja') { void ready.catch(() => undefined); return next; }
    // Los golpes de la escena se cargan antes de levantar el telón.
    for (let j = next; j < this.steps.length; j++) {
      const step = this.steps[j]!;
      if (step.do === 'lugar' || step.do === 'viaja') break;
      if (step.do === 'ataca') { this.director.rehearse(step.slot, [step.clip, 'run']); this.director.rehearse(step.target, ['hit-high', 'launched', 'block', 'down']); }
      if (step.do === 'hace') this.director.rehearse(step.slot, [step.clip]);
    }
    // Si un dibujo no llega, la historia sigue: nadie se queda con el telón abajo.
    await ready.catch(() => undefined);
    if (this.stopped) return next;
    this.director.settle();
    this.mounted = true;
    // Si la escena empieza con una página, se pasa del negro a la viñeta sin enseñar antes a los personajes.
    if (this.stageNext(next)) await this.raise();
    return next;
  }

  private async say(step: Extract<Step, { do: 'dice' | 'narra' }>): Promise<void> {
    await this.turnPanel();
    if (this.stopped) return;
    const actor = step.do === 'dice' && step.slot !== null ? this.cast.get(step.slot) ?? null : null;
    // En una página habla también quien no está en el escenario: solo hace falta su retrato.
    const speaker = actor ?? (step.do === 'dice' && step.slot !== null ? this.drawn(step.slot as CharacterId, step.name) : null);
    const marked = step.do === 'dice' && step.tone !== 'normal';
    const emotion = step.do === 'dice' ? emotionOf(step.tone, step.text, speaker?.id ?? 'panda', speaker?.hurt) : 'calma';
    const tone = volumeOf(emotion);
    const person = step.do === 'dice' ? personOf(step.name) : null;
    const sign = marked && (speaker || person) ? SIGN_OF[emotion] ?? null : null;
    const voice = this.chronicle ? audio.line(this.chronicle, voiceKey(whoSays(step), step.text)) : Promise.resolve(0);
    const seconds = await Promise.race([voice, new Promise<number>((resolve) => { window.setTimeout(() => resolve(0), VOICE_WAIT_MS); })]);
    if (this.stopped) return;
    const line: Line = { seconds, since: performance.now(), id: ++this.lineId, name: step.do === 'dice' ? step.name : null, text: step.text, tone, emotion, sign, speaker, person, portrait: speaker !== null || person !== null };
    this.director.speak(actor?.slot ?? null, emotion, step.text.length);
    if (sign) audio.effect('pop', { gain: 0.45 });
    if (seconds > 0) this.director.talkFor(seconds);
    else if (speaker && tone !== 'normal') audio.cry(speaker.id, tone === 'triste' ? 'dolor' : 'ataque', { gain: tone === 'triste' ? 0.35 : 0.6, rate: voiceRate(speaker) });
    this.patch({ line, log: [...this.view.log, line] });
    // Una voz que tardó en cargar también se escucha completa.
    if (seconds === 0) void voice.then((late) => {
      if (late <= 0 || this.stopped || this.view.line?.id !== line.id) return;
      this.director.talkFor(late);
      this.patch({ line: { ...line, seconds: late, since: performance.now() } });
    });
    await this.pause(null);
    audio.hushLine();
    this.director.hush();
  }
}

/** Timbre de cada animal: el Oso retumba, la Ajolota chilla. */
const PITCH: Readonly<Record<CharacterId, number>> = { gato: 1.1, cuervo: 0.95, panda: 0.72, caballo: 0.85, perro: 1, oso: 0.55, mono: 1.3, tigre: 0.7, ajolote: 1.5, pulpo: 0.6, rana: 0.62 };
export const voiceRate = (cast: Casting): number => PITCH[cast.id] * (cast.size === 'chico' ? 1.35 : 1) * (cast.ink ? 0.7 : 1) * (cast.hue || cast.gray ? 0.92 : 1);
