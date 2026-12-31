import type { Message } from './mensajes';

/** Dos canales entre dos computadoras: uno rapidísimo que puede perder paquetes y otro que no pierde nada. */
export interface Link {
  /** Por qué camino se encontraron. */
  readonly via: string;
  readonly open: boolean;
  onMessage: ((message: Message) => void) | null;
  onPulse: ((data: ArrayBuffer) => void) | null;
  onClosed: (() => void) | null;
  say(message: Message): void;
  pulse(bytes: Uint8Array<ArrayBuffer>): void;
  close(): void;
}

/** Números fijos y altos: los dos lados abren el mismo canal sin tener que avisarse, y no chocan con los de la librería. */
const TALK = 101;
const PULSE = 102;
const OPEN_WITHIN = 9000;
/** Si la red se atora, más vale tirar este paquete: el siguiente lleva lo mismo. */
const CROWDED = 6000;

/** Abre los dos canales sobre una conexión que ya está lista. */
export function openLink(connection: RTCPeerConnection, via: string, hangUp: () => void): Promise<Link> {
  return new Promise((resolve, reject) => {
    const talk = connection.createDataChannel('charla', { negotiated: true, id: TALK });
    const pulse = connection.createDataChannel('pulso', { negotiated: true, id: PULSE, ordered: false, maxRetransmits: 0 });
    pulse.binaryType = 'arraybuffer';
    let settled = false;
    let closed = false;
    /** Lo que llegó antes de que alguien escuchara. */
    const waiting: Message[] = [];
    const end = (): void => {
      if (closed) return;
      closed = true;
      window.clearTimeout(timer);
      link.onClosed?.();
      talk.close();
      pulse.close();
      hangUp();
      if (!settled) { settled = true; reject(new Error('cerrada')); }
    };
    let hear: ((message: Message) => void) | null = null;
    const link: Link = {
      via,
      get open() { return !closed && talk.readyState === 'open'; },
      get onMessage() { return hear; },
      set onMessage(listener) { hear = listener; if (listener) for (const message of waiting.splice(0)) listener(message); },
      onPulse: null, onClosed: null,
      say: (message) => { if (talk.readyState === 'open') talk.send(JSON.stringify(message)); },
      pulse: (bytes) => { if (pulse.readyState === 'open' && pulse.bufferedAmount < CROWDED) pulse.send(bytes); },
      close: end,
    };
    const timer = window.setTimeout(end, OPEN_WITHIN);
    const ready = (): void => {
      if (settled || talk.readyState !== 'open' || pulse.readyState !== 'open') return;
      settled = true;
      window.clearTimeout(timer);
      resolve(link);
    };
    talk.onopen = pulse.onopen = ready;
    talk.onmessage = ({ data }: MessageEvent<string>) => {
      let message: Message;
      try { message = JSON.parse(data) as Message; } catch { return; }
      if (typeof message !== 'object' || message === null) return;
      if (hear) hear(message); else waiting.push(message);
    };
    pulse.onmessage = ({ data }: MessageEvent<ArrayBuffer>) => link.onPulse?.(data);
    talk.onclose = pulse.onclose = end;
    connection.addEventListener('connectionstatechange', () => { if (connection.connectionState === 'failed' || connection.connectionState === 'closed') end(); });
    ready();
  });
}
