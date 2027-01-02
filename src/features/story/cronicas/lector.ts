import { SONGS, type SongId } from '../../audio/songs';
import { getCharacter, hasClip, ROSTER } from '../../characters';
import type { CharacterId } from '../../characters/types';
import { MOODS, type Mood } from '../../rendering/mood';
import { STAGES, type StageId, type Weather } from '../../rendering/stages';
import { SIGNS, TONES } from '../emociones';
import { FEELINGS } from '../escena/Fondo';
import { GAGS, LAYOUTS, PLANOS, MOMENTS, PROPS, RULES, TOWER_SIZES, type Casting, type Chapter, type Chronicle, type ChronicleId, type Film, type LayoutId, type Motive, type Moment, type PropId, type RuleId, type Shot, type Step, type StoryFight, type TowerSize, type TowerTale } from './tipos';

const WEATHERS: readonly Weather[] = ['lluvia', 'petalos', 'chispas', 'polvo', 'nieve', 'brasas', 'burbujas', 'ninguno'];
const SHOTS: readonly Shot[] = ['bajo', 'cerca', 'cara', 'dos', 'plano', 'lejos', 'suelo'];

/** Un error de guion siempre dice en qué archivo y en qué línea está. */
class ScriptError extends Error {
  constructor(file: string, line: number, message: string) { super(`Guion «${file}», línea ${line}: ${message}`); }
}

const isCharacter = (text: string): text is CharacterId => ROSTER.some((c) => c.id === text);

/** Traduce los guiones de texto (`guiones/*.txt`) a pasos que el escenario sabe representar. */
class Reader {
  private line = 0;
  /** Quién está en escena; se vacía con cada `[lugar …]`. */
  private cast = new Map<string, Casting>();
  /** En un viaje solo se ve a quien viaja: para que alguien entre o se mueva hay que situar otro lugar. */
  private onRoad = false;
  /** Hay una página de historieta abierta. */
  private paged = false;

  constructor(private readonly id: ChronicleId, private readonly text: string) {}

  private fail(message: string): never { throw new ScriptError(this.id, this.line, message); }
  private pick<T extends string>(value: string | undefined, options: readonly T[], what: string): T {
    return options.find((o) => o === value) ?? this.fail(`${what} desconocido: «${value ?? ''}»`);
  }
  private number(value: string | undefined): number {
    const n = Number(value);
    return value !== undefined && Number.isFinite(n) ? n : this.fail(`se esperaba un número y vino «${value ?? ''}»`);
  }
  private character(value: string | undefined): CharacterId { return value && isCharacter(value) ? value : this.fail(`luchador desconocido: «${value ?? ''}»`); }
  private present(slot: string | undefined): string { return slot && this.cast.has(slot) ? slot : this.fail(`«${slot ?? ''}» no está en escena`); }
  private stage(value: string | undefined): StageId { return this.pick(value, STAGES.map((s) => s.id), 'escenario'); }

  read(): Chronicle {
    const chapters: Chapter[] = [];
    const endings: Film[] = [];
    let origin: Film | null = null;
    let open: { title: string; subtitle: string; before: Step[]; fight: StoryFight | null; after: Step[]; motive: Motive | null } | null = null;
    const close = (): void => {
      if (!open) return;
      const { title, subtitle, before, after, fight, motive } = open;
      if (title === 'ORIGEN') { const [name = '', note = ''] = subtitle.split('·').map((part) => part.trim()); origin = { title: name, subtitle: note, steps: before }; }
      else if (/^FIN( I{1,3})?$/.test(title)) endings.push({ title: subtitle, subtitle: '', steps: before });
      else if (!fight) this.fail(`el capítulo «${title}» no tiene pelea`);
      else if (!motive) this.fail(`al capítulo «${title}» le falta el motivo`);
      else chapters.push({ title, subtitle, motive, before, fight, after });
    };
    for (const raw of this.text.split(/\r?\n/)) {
      this.line++;
      const line = raw.trim();
      if (line === '' || line.startsWith('#')) continue;
      if (line.startsWith('===')) {
        close();
        const [title = '', subtitle = ''] = line.slice(3).split('|').map((part) => part.trim());
        open = { title, subtitle, before: [], fight: null, after: [], motive: null };
        this.cast = new Map(); this.onRoad = false;
      } else if (!open) this.fail('falta la línea «=== Título»');
      else if (line.startsWith('---')) {
        if (open.fight) this.fail('solo cabe una pelea por capítulo');
        open.fight = this.fight(line.slice(3).trim());
        this.cast = new Map(); this.onRoad = false;
      } else if (line.startsWith('[motivo')) open.motive = this.motive(line);
      else (open.fight ? open.after : open.before).push(this.step(line));
    }
    close();
    if (endings.length === 0) this.fail('falta el final «=== FIN»');
    return { id: this.id, chapters, origin, endings };
  }

  /** `[motivo "Zac quiere que le abran." "Adán no suelta a nadie."]` */
  private motive(line: string): Motive {
    const [hero, rival] = [...line.matchAll(/"([^"]+)"/g)].map((m) => m[1]!);
    return hero && rival ? { hero, rival } : this.fail('el motivo lleva dos frases entre comillas');
  }

  /**
   * Las crónicas de la torre: `=== 5 | Título | tope:panda | ¿Pregunta?`, y dentro `--- cima` y `--- final` separan la llegada,
   * lo que se dice antes del último piso y con qué se despierta.
   */
  readTowers(): readonly TowerTale[] {
    const tales: TowerTale[] = [];
    let open: { size: TowerSize; title: string; question: string; top: CharacterId; parts: [Step[], Step[], Step[]]; at: 0 | 1 | 2 } | null = null;
    const close = (): void => { if (open) tales.push({ size: open.size, title: open.title, question: open.question, top: open.top, intro: open.parts[0], summit: open.parts[1], end: open.parts[2] }); };
    for (const raw of this.text.split(/\r?\n/)) {
      this.line++;
      const line = raw.trim();
      if (line === '' || line.startsWith('#')) continue;
      if (line.startsWith('===')) {
        close();
        const [size, title = '', top = '', question = ''] = line.slice(3).split('|').map((part) => part.trim());
        open = { size: TOWER_SIZES.find((n) => String(n) === size) ?? this.fail(`no hay torre de «${size ?? ''}»`), title, question, top: this.character(top.replace('tope:', '')), parts: [[], [], []], at: 0 };
        this.cast = new Map(); this.onRoad = false;
      } else if (!open) this.fail('falta la línea «=== 5 | Título | tope:quién | ¿Pregunta?»');
      else if (line.startsWith('---')) { open.at = this.pick(line.slice(3).trim(), ['cima', 'final'] as const, 'parte de la torre') === 'cima' ? 1 : 2; this.cast = new Map(); this.onRoad = false; }
      else open.parts[open.at].push(this.step(line));
    }
    close();
    return tales;
  }

  /** `[héroe:] rival[~][+rival] escenario [reglas] [luz:x] [clima:x] [+1]` */
  private fight(line: string): StoryFight {
    const lead = /^(\w+):\s+/.exec(line);
    const hero = lead ? this.character(lead[1]) : this.id === 'marea' || this.id === 'alianza' ? this.fail('aquí hay que decir quién pelea') : this.id;
    const [rivals = '', stage, ...options] = line.slice(lead?.[0].length ?? 0).split(/\s+/);
    const rules: RuleId[] = [];
    let mood: Mood = 'dia';
    let weather: Weather | null = null;
    let harder = 0;
    for (const option of options) {
      if (option.startsWith('luz:')) mood = this.pick(option.slice(4), MOODS, 'luz');
      else if (option.startsWith('clima:')) weather = this.pick(option.slice(6), WEATHERS, 'clima');
      else if (option.startsWith('+')) harder = this.number(option.slice(1));
      else rules.push(this.pick(option, RULES, 'regla'));
    }
    return { hero, rivals: rivals.split('+').map((r) => ({ id: this.character(r.replace('~', '')), ink: r.endsWith('~') })), stage: this.stage(stage), mood, weather, rules, harder };
  }

  private step(line: string): Step {
    if (line.startsWith('>')) return { do: 'narra', text: line.slice(1).trim() };
    if (line.startsWith('[')) {
      if (!line.endsWith(']')) this.fail('falta cerrar el corchete');
      return this.command(line.slice(1, -1));
    }
    const speech = /^(@)?([^:(]+?)(?:\((\w+)\))?:\s*(.+)$/.exec(line);
    if (!speech) this.fail(`no entiendo la línea «${line}»`);
    const [, off, who = '', tone = 'normal', text = ''] = speech;
    // Con la página abierta puede hablar cualquiera de los once, aunque no esté parado en el escenario.
    const drawn = !off && this.paged && !this.cast.has(who) ? ROSTER.find((c) => c.id === who) : undefined;
    if (drawn) return { do: 'dice', slot: drawn.id, name: drawn.name, tone: this.pick(tone, TONES, 'tono'), text };
    const slot = off ? null : this.present(who);
    return { do: 'dice', slot, name: slot === null ? who : this.cast.get(slot)!.name, tone: this.pick(tone, TONES, 'tono'), text };
  }

  private command(body: string): Step {
    const quote = /"([^"]*)"/.exec(body)?.[1] ?? null;
    const [name = '', ...args] = body.replace(/"[^"]*"/, '').trim().split(/\s+/);
    const [a, b] = args;
    if (this.onRoad && ['pon', 'entra', 'corre', 'sale', 'va', 'salta', 'cae', 'levanta', 'ataca', 'hace'].includes(name)) this.fail(`después de un viaje falta «[lugar …]» antes de «${name}»`);
    if (['lugar', 'quita', 'negro', 'viaja', 'lamina', 'mundo'].includes(name)) this.paged = false;
    switch (name) {
      case 'lugar': return this.place(args);
      case 'musica': return { do: 'musica', song: this.pick(a, Object.keys(SONGS) as SongId[], 'canción') };
      case 'silencio': case 'negro': case 'tiembla': case 'destello': case 'quita': return { do: name };
      case 'titulo': return { do: 'titulo', text: quote ?? this.fail('el título va entre comillas') };
      case 'espera': return { do: 'espera', seconds: this.number(a) };
      case 'sonido': return { do: 'sonido', name: a ?? this.fail('falta el sonido') };
      case 'pon': case 'entra': return { do: 'actor', cast: this.casting(args, name === 'entra', quote) };
      case 'sale': { const slot = this.present(a); this.cast.delete(slot); return { do: 'sale', slot }; }
      case 'cae': case 'levanta': case 'aura': return { do: name, slot: this.present(a) };
      case 'va': case 'salta': return { do: name, slot: this.present(a), x: this.number(b) };
      // Quien no estaba en escena entra corriendo desde la orilla.
      case 'corre': return a && this.cast.has(a) ? { do: 'corre', slot: a, x: this.number(b) } : { do: 'actor', cast: { ...this.casting(args, true, quote), runs: true } };
      case 'viaja': return this.travel(args, quote);
      case 'ataca': {
        const [slot, target] = [this.present(a), this.present(b)];
        const [, , clip = '', answer = 'encaja'] = args;
        if (!hasClip(this.cast.get(slot)!.id, clip)) this.fail(`animación desconocida: «${clip}»`);
        return { do: 'ataca', slot, target, clip, answer: this.pick(answer, ['encaja', 'cae', 'bloquea'] as const, 'respuesta') };
      }
      case 'hace': {
        const slot = this.present(a);
        if (!b || !hasClip(this.cast.get(slot)!.id, b)) this.fail(`animación desconocida: «${b ?? ''}»`);
        return { do: 'hace', slot, clip: b };
      }
      case 'camara': {
        const shot = this.pick(a, SHOTS, 'encuadre');
        return { do: 'camara', shot, slot: shot === 'cara' || shot === 'cerca' || shot === 'bajo' ? this.present(b) : null };
      }
      case 'signo': return { do: 'signo', slot: a === 'todos' ? null : this.present(a), sign: this.pick(b, SIGNS, 'signo') };
      case 'fondo': return { do: 'fondo', feeling: this.pick(a, FEELINGS, 'fondo'), slot: b ? this.present(b) : null };
      case 'zukon': return { do: 'zukon', slot: a === 'todos' ? null : this.present(a) };
      case 'gag': return { do: 'gag', gag: this.pick(a, GAGS, 'gag') };
      // [vineta cuervo:mirada perro:grito cuervo:grito "¡Texto!"]
      case 'vineta': {
        if (args.length !== 3) this.fail('una viñeta lleva tres recuadros');
        return { do: 'vineta', text: quote ?? '', panels: args.map((arg) => { const [who, shot] = arg.split(':'); return { id: this.character(who), shot: this.pick(shot, PLANOS, 'plano') }; }) };
      }
      case 'objeto': return { do: 'objeto', prop: this.pick<PropId>(a, PROPS, 'objeto'), text: quote ?? '' };
      // [escribe gato "Que nadie se haya caído nunca"] · [mundo gato "Donde nadie se cae"]
      case 'escribe': return { do: 'escribe', id: a === 'todos' ? null : this.character(a), text: quote ?? this.fail('falta qué escribe') };
      case 'mundo': return { do: 'mundo', id: this.character(a), text: quote ?? this.fail('al mundo le falta nombre') };
      // [lamina gato origen]
      case 'lamina': return { do: 'lamina', id: this.character(a), moment: this.pick<Moment>(b, MOMENTS, 'momento') };
      // [pagina d gato/rincon gato/leyendo]
      case 'pagina': {
        const layout = this.pick(a, Object.keys(LAYOUTS) as LayoutId[], 'acomodo de página');
        const panels = args.slice(1);
        if (panels.length !== LAYOUTS[layout].length) this.fail(`la página «${layout}» lleva ${LAYOUTS[layout].length} viñetas`);
        for (const panel of panels) if (!/^[a-z]+\/[a-z0-9-]+$/.test(panel)) this.fail(`viñeta mal escrita: «${panel}»`);
        this.paged = true;
        return { do: 'pagina', layout, panels };
      }
      default: return this.fail(`orden desconocida: «${name}»`);
    }
  }

  private place([stage, ...options]: readonly string[]): Step {
    this.cast = new Map();
    this.onRoad = false;
    let mood: Mood = 'dia';
    let weather: Weather | null = null;
    for (const option of options) {
      if ((MOODS as readonly string[]).includes(option)) mood = option as Mood;
      else weather = this.pick(option, WEATHERS, 'luz o clima');
    }
    return { do: 'lugar', stage: this.stage(stage), mood, weather };
  }

  /** El viaje es su propia escena: al terminar hay que volver a situar el lugar. */
  private travel([who = '', stage, ...options]: readonly string[], name: string | null): Step {
    const place = this.place([stage ?? '', ...options]);
    const cast = this.casting([who, '0'], false, name);
    this.onRoad = true;
    return place.do === 'lugar' ? { do: 'viaja', cast, stage: place.stage, mood: options.length > 0 ? place.mood : 'noche', weather: place.weather } : this.fail('viaje sin lugar');
  }

  private casting([who = '', x, ...flags]: readonly string[], walks: boolean, name: string | null): Casting {
    const [slot = '', alias] = who.split('=');
    const id = this.character(alias ?? slot);
    const known = ['chico', 'grande', 'sombra', 'herido', 'atras', 'canas'];
    for (const flag of flags) if (!known.includes(flag) && !flag.startsWith('tono:')) this.fail(`marca desconocida: «${flag}»`);
    const cast: Casting = {
      slot, id, x: this.number(x), walks, runs: false, size: flags.includes('chico') ? 'chico' : flags.includes('grande') ? 'grande' : 'normal', ink: flags.includes('sombra'), hurt: flags.includes('herido'),
      back: flags.includes('atras'), hue: this.number(flags.find((f) => f.startsWith('tono:'))?.slice(5) ?? '0'), gray: flags.includes('canas'), name: name ?? getCharacter(id).name,
    };
    this.cast.set(slot, cast);
    return cast;
  }
}

export const readScript = (id: ChronicleId, text: string): Chronicle => new Reader(id, text).read();
export const readTowers = (id: CharacterId, text: string): readonly TowerTale[] => new Reader(id, text).readTowers();
