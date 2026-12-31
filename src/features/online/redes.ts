import { Peer, type DataConnection } from 'peerjs';
import { getRelaySockets, joinRoom } from 'trystero';
import { openLink, type Link } from './enlace';

/**
 * Para que dos computadoras se encuentren hace falta un lugar en común donde dejarse recado: de ahí en adelante hablan
 * directo entre ellas. Se usan dos lugares gratuitos a la vez, y sirve el primero que conteste; si uno está caído, queda el otro.
 */
export interface Door {
  /** Falso si todavía no hay ningún lugar donde dejar el recado. */
  readonly reachable: () => boolean;
  /** El otro apareció, aunque la conexión todavía no abra. */
  readonly met: () => boolean;
  close(): void;
}
export interface Caller { readonly onLink: (link: Link) => void; /** Ese código ya lo está usando otra sala. */ readonly onTaken?: () => void }

const APP = 'equilibriofight';
/**
 * Ayudan a cada computadora a saber por dónde se le llega. No reenvían nada: si las dos redes son muy cerradas, no hay conexión.
 * Los reenvíos gratuitos de PeerJS (eu-0 y us-0.turn.peerjs.com) ya no existen; para tener uno hace falta una cuenta propia, y va aquí.
 */
const HELPERS: RTCIceServer[] = [
  { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] },
];

/** Solo para las pruebas: lugares en esta misma computadora en vez de los públicos. */
interface TestNets { readonly peer?: { readonly host: string; readonly port: number; readonly path: string; readonly secure: boolean } | null; readonly relays?: readonly string[] | null }
declare global { interface Window { __redes?: TestNets } }

const AGAIN_MS = 2500;
const addressOf = (code: string): string => `${APP}-${code}`;

/** Lugar 1: el directorio de PeerJS. Quien abre la sala se apunta con el código; el otro lo busca. */
function viaPeer(code: string, host: boolean, { onLink, onTaken }: Caller): Door {
  const test = window.__redes?.peer;
  if (test === null) return { reachable: () => false, met: () => false, close: () => undefined };
  const options = { debug: 0, config: { iceServers: test ? [] : HELPERS }, ...test };
  // El nombre propio se inventa aquí: pedírselo al directorio es otra vuelta que puede fallar.
  const peer = new Peer(host ? addressOf(code) : `${APP}-${crypto.randomUUID()}`, options);
  let open = false;
  let met = false;
  let closed = false;
  let linked = false;
  let timer = 0;
  const attach = (call: DataConnection): void => {
    met = true;
    call.on('open', () => {
      if (closed) { call.close(); return; }
      openLink(call.peerConnection, 'peerjs', () => { call.close(); if (closed) peer.destroy(); }).then((link) => { if (closed) link.close(); else { linked = true; onLink(link); } }, () => undefined);
    });
  };
  const seek = (): void => {
    if (closed || linked || peer.destroyed || peer.disconnected) return;
    attach(peer.connect(addressOf(code), { reliable: true, serialization: 'json' }));
  };
  const later = (task: () => void): void => { window.clearTimeout(timer); timer = window.setTimeout(task, AGAIN_MS); };
  peer.on('open', () => { open = true; if (!host) seek(); });
  peer.on('connection', attach);
  peer.on('disconnected', () => { open = false; if (!closed && !linked && !peer.destroyed) later(() => { if (!closed && !peer.destroyed) peer.reconnect(); }); });
  peer.on('error', (error: Error & { type?: string }) => {
    if (closed) return;
    if (error.type === 'unavailable-id') onTaken?.();
    // Aún no hay nadie con ese código: puede que apenas la estén abriendo.
    else if (error.type === 'peer-unavailable') { met = false; later(seek); }
    else if (!peer.destroyed && !linked && open && !host) later(seek);
  });
  return {
    reachable: () => open, met: () => met,
    // La conexión ya hecha no depende del directorio: se puede borrar de ahí sin colgar.
    close: () => { if (closed) return; closed = true; window.clearTimeout(timer); if (linked) peer.disconnect(); else peer.destroy(); },
  };
}

/** Lugar 2: los tableros públicos de Nostr. Los dos se anuncian con el código, cifrado, y se encuentran ahí. */
function viaBoards(code: string, { onLink }: Caller): Door {
  const test = window.__redes?.relays;
  if (test === null) return { reachable: () => false, met: () => false, close: () => undefined };
  let met = false;
  let closed = false;
  let linked = false;
  const room = joinRoom({ appId: APP, password: code, rtcConfig: { iceServers: test ? [] : HELPERS }, relayConfig: test ? { urls: [...test] } : { redundancy: 6 } }, `sala-${code}`);
  room.onPeerJoin(({ peerId }) => {
    met = true;
    const connection = room.getPeers()[peerId]?.connection;
    if (closed || !connection) return;
    openLink(connection, 'nostr', () => void room.leave()).then((link) => { if (closed) link.close(); else { linked = true; onLink(link); } }, () => undefined);
  });
  return {
    reachable: () => Object.values(getRelaySockets()).some((socket) => socket.readyState === WebSocket.OPEN), met: () => met,
    close: () => { if (closed) return; closed = true; if (!linked) void room.leave(); },
  };
}

/** Abre la sala (o la busca) en los dos lugares a la vez. */
export function knock(code: string, host: boolean, caller: Caller): Door {
  const doors: Door[] = [];
  for (const open of [() => viaPeer(code, host, caller), () => viaBoards(code, caller)]) {
    // Un navegador viejo puede no tener con qué abrir uno; el otro sigue sirviendo.
    try { doors.push(open()); } catch { /* se intenta con el que quede */ }
  }
  return { reachable: () => doors.some((door) => door.reachable()), met: () => doors.some((door) => door.met()), close: () => doors.forEach((door) => door.close()) };
}
