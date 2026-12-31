import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ROSTER } from '../../characters';
import { createMatch, stepMatch } from '../../combat/engine';
import { BIT, type InputMask } from '../../combat/input';
import { DEFAULT_RULES, type MatchState, type Side } from '../../combat/state';
import { cleanCode, CODE_LENGTH, isCode, newCode } from '../codigo';
import { Duelo } from '../duelo';
import type { Link } from '../enlace';
import type { Bout, Message } from '../mensajes';
import { pack, unpack } from '../paquete';
import type { Caller } from '../redes';
import { Sala } from '../sala';

/** Azar con semilla: si algo falla, falla siempre igual. */
const dice = (seed: number) => (): number => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };

beforeEach(() => { vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date', 'performance'] }); });
afterEach(() => { vi.useRealTimers(); });

describe('código de la sala', () => {
  it('tiene cinco letras que no se confunden', () => {
    for (let i = 0; i < 200; i++) { const code = newCode(); expect(code).toHaveLength(CODE_LENGTH); expect(isCode(code)).toBe(true); expect(code).not.toMatch(/[AEIOUY018]/); }
  });
  it('acepta lo que se pega con espacios, guiones o minúsculas', () => { expect(cleanCode(' krt-7x ')).toBe('KRT7X'); expect(isCode('KRT7')).toBe(false); });
});

describe('paquete', () => {
  it('va y vuelve igual', () => {
    const pulse = { bout: 3, from: 70_000, masks: [0, 4095, 17], got: 70_004, frame: 69_999, sent: 65_535, echo: 12, held: 9 };
    expect(unpack(pack(pulse).buffer)).toEqual(pulse);
  });
  it('tira lo que no es suyo', () => { expect(unpack(new ArrayBuffer(7))).toBeNull(); expect(unpack(new ArrayBuffer(21))).toBeNull(); });
});

/** Dos computadoras con una red en medio que tarda, varía y pierde paquetes. */
function network({ delay, jitter, loss, seed }: { delay: number; jitter: number; loss: number; seed: number }) {
  const random = dice(seed);
  const duels: Duelo[] = [];
  const wire = (from: Side) => ({
    pulse: (bytes: Uint8Array<ArrayBuffer>): void => { if (random() < loss) return; const copy = bytes.slice().buffer; setTimeout(() => duels[from === 0 ? 1 : 0]!.receive(copy), delay + random() * jitter); },
    say: (message: Message): void => { const copy = JSON.parse(JSON.stringify(message)) as Message; setTimeout(() => duels[from === 0 ? 1 : 0]!.hear(copy), delay + jitter); },
  });
  const now = (): number => Date.now();
  duels.push(new Duelo(0, 1, ['A', 'B'], wire(0), stepMatch, now), new Duelo(1, 1, ['A', 'B'], wire(1), stepMatch, now));
  return duels as [Duelo, Duelo];
}
const BUTTONS = [BIT.LEFT, BIT.RIGHT, BIT.DOWN, BIT.UP, BIT.LP, BIT.HP, BIT.LK, BIT.HK, BIT.TH, BIT.SP, BIT.BL];
/** Alguien que aprieta de todo, con ganas de acercarse. */
const masher = (seed: number, side: Side) => {
  const random = dice(seed);
  let mask = 0;
  let left = 0;
  return (): InputMask => { if (left-- <= 0) { left = 2 + Math.floor(random() * 14); mask = random() < 0.45 ? (side === 0 ? BIT.RIGHT : BIT.LEFT) : 0; if (random() < 0.7) mask |= BUTTONS[Math.floor(random() * BUTTONS.length)]!; } return mask; };
};
const RULES = { ...DEFAULT_RULES, dismember: true, meter: [300, 300] as const };

/** Corre la misma pelea en las dos computadoras y devuelve cómo quedó en cada una. */
function play(net: Parameters<typeof network>[0], frames: number, players: Bout['players'], spoil?: (state: MatchState, side: Side, frame: number) => void) {
  const duels = network(net);
  const states = duels.map(() => createMatch({ players, mode: 'versus', seed: 77, roundSeconds: 60, rules: RULES })) as [MatchState, MatchState];
  const hands = [masher(net.seed + 1, 0), masher(net.seed + 2, 1)] as const;
  const logs: [string[], string[]] = [[], []];
  let waits = 0;
  // Las pantallas no pintan al mismo tiempo ni arrancan a la vez.
  const next = [0, 6.5 + 180];
  for (let t = 0; t < frames * 40 && duels.some((d) => d.frame < frames); t++) {
    vi.advanceTimersByTime(1);
    for (const side of [0, 1] as const) {
      if (t < next[side]!) continue;
      const duel = duels[side];
      next[side]! += (1000 / 60) / duel.pace;
      if (duel.frame >= frames) continue;
      duel.feed(hands[side]());
      const inputs = duel.take();
      if (!inputs) { waits++; continue; }
      stepMatch(states[side], inputs);
      spoil?.(states[side], side, duel.frame);
      const fixed = duel.settle(states[side]);
      if (fixed) states[side] = fixed;
      if (duel.frame % 30 === 0) logs[side].push(JSON.stringify(states[side]));
    }
  }
  duels.forEach((d) => d.dispose());
  return { duels, states, logs, waits };
}

describe('la misma pelea en dos computadoras', () => {
  it.each([
    ['en la misma casa', { delay: 2, jitter: 2, loss: 0, seed: 5 }, ['gato', 'cuervo']],
    ['entre dos ciudades, perdiendo paquetes', { delay: 38, jitter: 14, loss: 0.08, seed: 9 }, ['mono', 'ajolote']],
    ['lejísimos y con mala señal', { delay: 95, jitter: 45, loss: 0.2, seed: 21 }, ['pulpo', 'oso']],
  ] as const)('sale idéntica %s', (_name, net, players) => {
    const { states, logs, duels } = play(net, 1500, players);
    expect(duels.map((d) => d.frame)).toEqual([1500, 1500]);
    expect(logs[0].length).toBe(50);
    expect(logs[0]).toEqual(logs[1]);
    expect(states[0]).toEqual(states[1]);
    expect(duels.map((d) => d.corrections)).toEqual([0, 0]);
    // Y sí se pelearon.
    expect(states[0].fighters.some((f) => f.hp < f.maxHp || f.wins > 0) || states[0].round > 1).toBe(true);
  });

  it('no se siente pesada entre dos ciudades: pocos cuadros de demora y casi sin esperas', () => {
    const { duels, waits } = play({ delay: 25, jitter: 6, loss: 0.02, seed: 3 }, 1500, ['tigre', 'rana']);
    expect(Math.max(...duels.map((d) => d.delay))).toBeLessThanOrEqual(5);
    // Lo que espera quien entró primero no cuenta.
    expect(waits).toBeLessThan(60);
    expect(duels[0].ping).toBeGreaterThan(45);
    expect(duels[0].ping).toBeLessThan(75);
  });

  it('si una se desvía, se corrige sola y vuelven a ser la misma', () => {
    const { states, logs, duels } = play({ delay: 30, jitter: 5, loss: 0.03, seed: 13 }, 1500, ['perro', 'panda'], (state, side, frame) => { if (side === 1 && frame === 401) { state.fighters[0].hp -= 40; state.fighters[1].x += 0.3; } });
    expect(duels[1].corrections).toBe(1);
    expect(logs[0].slice(-20)).toEqual(logs[1].slice(-20));
    expect(states[0]).toEqual(states[1]);
  });

  it('un toque corto nunca se pierde, aunque la demora cambie', () => {
    const [a, b] = network({ delay: 20, jitter: 30, loss: 0.1, seed: 31 });
    let taps = 0;
    let seen = 0;
    let last = 0;
    for (let f = 0; f < 1200; f++) {
      vi.advanceTimersByTime(17);
      const tap = f % 12 === 0;
      if (tap && f < 1100) taps++;
      a.feed(tap && f < 1100 ? BIT.HP : 0); b.feed(0);
      const inputs = a.take(); b.take();
      if (inputs) { if (inputs[0] & BIT.HP && !(last & BIT.HP)) seen++; last = inputs[0]; }
    }
    a.dispose(); b.dispose();
    expect(seen).toBe(taps);
  });

  it('el estado se puede mandar por escrito y seguir igual, sentencias incluidas', () => {
    for (const [i, { id }] of ROSTER.entries()) {
      const players = [id, ROSTER[(i + 4) % ROSTER.length]!.id] as const;
      const make = (): MatchState => createMatch({ players, mode: 'versus', seed: 5 + i, roundSeconds: 0, rules: { ...RULES, rounds: 1, start: [1, 0.12] } });
      const one = make();
      let two = make();
      const hands = [masher(i * 7 + 1, 0), masher(i * 7 + 2, 1)] as const;
      for (let f = 0; f < 1400; f++) {
        const inputs = [hands[0](), hands[1]()] as const;
        stepMatch(one, inputs); stepMatch(two, inputs);
        if (f % 45 === 0) two = JSON.parse(JSON.stringify(two)) as MatchState;
      }
      expect(JSON.stringify(two), id).toBe(JSON.stringify(one));
    }
  });
});

/** Dos salas unidas por un cable de mentiras. */
function pairOfRooms() {
  const knocks: { host: boolean; code: string; caller: Caller; closed: boolean }[] = [];
  const knock = (code: string, host: boolean, caller: Caller) => { const entry = { code, host, caller, closed: false }; knocks.push(entry); return { reachable: () => true, met: () => false, close: () => { entry.closed = true; } }; };
  const cable = (): [Link, Link] => {
    let cut = false;
    const make = (): Link => ({ via: 'prueba', get open() { return !cut; }, onMessage: null, onPulse: null, onClosed: null, say: () => undefined, pulse: () => undefined, close: () => undefined });
    const ends: [Link, Link] = [make(), make()];
    ends.forEach((end, i) => {
      const far = ends[1 - i]!;
      end.say = (message) => { const copy = JSON.parse(JSON.stringify(message)) as Message; setTimeout(() => { if (!cut) far.onMessage?.(copy); }, 5); };
      end.pulse = (bytes) => { const copy = bytes.slice().buffer; setTimeout(() => { if (!cut) far.onPulse?.(copy); }, 5); };
      end.close = () => { if (cut) return; cut = true; setTimeout(() => ends.forEach((e) => e.onClosed?.()), 5); };
    });
    return ends;
  };
  const host = new Sala(async () => knock as never);
  const guest = new Sala(async () => knock as never);
  const meet = async (): Promise<[Link, Link]> => {
    host.create('KRT7X'); guest.join('KRT7X');
    await vi.advanceTimersByTimeAsync(5);
    const ends = cable();
    knocks.find((k) => k.host)!.caller.onLink(ends[0]);
    knocks.find((k) => !k.host)!.caller.onLink(ends[1]);
    await vi.advanceTimersByTimeAsync(60);
    return ends;
  };
  return { host, guest, knocks, cable, meet };
}

describe('la sala', () => {
  it('se saludan, eligen y arrancan la misma pelea', async () => {
    const { host, guest, knocks, meet } = pairOfRooms();
    const bouts: Bout[] = [];
    host.onBout((bout) => bouts.push(bout)); guest.onBout((bout) => bouts.push(bout));
    await meet();
    expect(host.look().phase).toBe('eleccion'); expect(guest.look().phase).toBe('eleccion');
    // Ya encontrados, dejan de anunciarse.
    expect(knocks.every((k) => k.closed)).toBe(true);
    host.pick('mono', 1, true); guest.pick('mono', 1, true);
    await vi.advanceTimersByTimeAsync(20);
    expect(guest.look().picks[0]).toEqual({ id: 'mono', tone: 1, ready: true });
    host.start('roda');
    await vi.advanceTimersByTimeAsync(20);
    expect(bouts).toHaveLength(2);
    expect(bouts[0]).toEqual(bouts[1]);
    expect(bouts[0]!.players).toEqual(['mono', 'mono']);
    // Dos iguales nunca salen del mismo color.
    expect(bouts[0]!.tones[0]).not.toBe(bouts[0]!.tones[1]);
    // Revancha: hacen falta los dos.
    guest.vote('revancha');
    await vi.advanceTimersByTimeAsync(20);
    expect(bouts).toHaveLength(2);
    host.vote('revancha');
    await vi.advanceTimersByTimeAsync(20);
    expect(bouts).toHaveLength(4);
    expect(bouts[2]!.seed === bouts[0]!.seed && bouts[2]!.n === bouts[0]!.n).toBe(false);
    // Cambiar: basta con uno, y vuelven los dos a elegir.
    guest.vote('cambio');
    await vi.advanceTimersByTimeAsync(20);
    expect([host.look().phase, guest.look().phase]).toEqual(['eleccion', 'eleccion']);
    expect(host.look().picks.some((p) => p.ready)).toBe(false);
    host.leave(); guest.leave();
  });

  it('avisa cuando el otro se va o se cae la red', async () => {
    const one = pairOfRooms();
    await one.meet();
    one.guest.leave();
    await vi.advanceTimersByTimeAsync(400);
    expect(one.host.look()).toMatchObject({ phase: 'puerta', broken: true });
    expect(one.host.look().trouble).toContain('salió de la sala');
    const two = pairOfRooms();
    const ends = await two.meet();
    ends[0].close();
    await vi.advanceTimersByTimeAsync(400);
    expect(two.host.look().trouble).toContain('Se cortó la conexión');
    expect(two.guest.look().trouble).toContain('Se cortó la conexión');
  });

  it('no deja pasar a un tercero ni a otra versión, y dice cuándo no encuentra la sala', async () => {
    const { host, guest, knocks, cable, meet } = pairOfRooms();
    await meet();
    const third = new Sala(async () => ((code: string, isHost: boolean, caller: Caller) => { knocks.push({ code, host: isHost, caller, closed: false }); return { reachable: () => true, met: () => false, close: () => undefined }; }) as never);
    third.join('KRT7X');
    await vi.advanceTimersByTimeAsync(5);
    const ends = cable();
    // La puerta de la sala ya cerró, pero el aviso pudo venir en camino.
    (host as unknown as { greet(link: Link): void }).greet(ends[0]);
    knocks.at(-1)!.caller.onLink(ends[1]);
    await vi.advanceTimersByTimeAsync(1700);
    expect(third.look().trouble).toContain('llena');
    expect(host.look().phase).toBe('eleccion');
    host.leave(); guest.leave(); third.forget();
    third.join('ZZZZZ');
    await vi.advanceTimersByTimeAsync(46_000);
    expect(third.look()).toMatchObject({ phase: 'puerta', broken: false });
    expect(third.look().trouble).toContain('No encontré la sala ZZZZZ');
  });

  it('si el mismo rival aparece por dos caminos, un «llena» que se adelanta no echa a nadie', async () => {
    const { host, guest, knocks, cable } = pairOfRooms();
    host.create('KRT7X'); guest.join('KRT7X');
    await vi.advanceTimersByTimeAsync(5);
    const call = (isHost: boolean): Caller => knocks.find((k) => k.host === isHost)!.caller;
    const [first, second] = [cable(), cable()];
    // Por el segundo camino contestan «llena» antes de que llegue el «pasa» del primero.
    call(false).onLink(second[1]);
    second[0].say({ k: 'llena' });
    await vi.advanceTimersByTimeAsync(20);
    expect(guest.look().trouble).toBeNull();
    call(true).onLink(first[0]); call(false).onLink(first[1]);
    await vi.advanceTimersByTimeAsync(2500);
    expect([host.look().phase, guest.look().phase]).toEqual(['eleccion', 'eleccion']);
    host.leave(); guest.leave();
  });

  it('lo que llega roto no pasa', async () => {
    const { host, guest, meet } = pairOfRooms();
    const started = vi.fn();
    guest.onBout(started);
    const ends = await meet();
    const before = guest.look().picks;
    ends[0].say({ k: 'elige', pick: { id: 'dragon', tone: 9, ready: true } } as unknown as Message);
    ends[0].say({ k: 'arranca', bout: { n: 1, players: ['gato', 'nadie'], tones: [0, 0], stage: 'roda', seed: 3, roundSeconds: 99, rules: {} } } as unknown as Message);
    ends[1].say({ k: 'arranca', bout: {} } as unknown as Message);
    await vi.advanceTimersByTimeAsync(30);
    expect(guest.look().picks).toEqual(before);
    expect(started).not.toHaveBeenCalled();
    expect(host.look().phase).toBe('eleccion');
  });
});
