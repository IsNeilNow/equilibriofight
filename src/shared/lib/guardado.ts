/**
 * Guardado a prueba de olvidos. Cada dato se escribe en tres sitios del navegador: la memoria local,
 * una base IndexedDB y una cookie comprimida. Al abrir el juego gana la copia más reciente y se
 * reparan las que falten, así que borrar una sola no borra la partida.
 */
interface Entry { readonly at: number; readonly value: unknown }
type Reader = (value: unknown) => void;

const DB = 'equilibriofight';
const TABLE = 'copias';
/** Los navegadores no guardan una cookie más de 400 días; se renueva cada vez que se juega. */
const COOKIE_SECONDS = 400 * 24 * 3600;
const COOKIE_LIMIT = 3600;

const vaults = new Map<string, Reader>();
let writable = true;

const isEntry = (value: unknown): value is Entry => typeof value === 'object' && value !== null && 'at' in value && 'value' in value && typeof value.at === 'number';

function readLocal(key: string): Entry | null {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(key) ?? 'null');
    if (raw === null) return null;
    // Las versiones viejas guardaban el dato suelto, sin fecha.
    return isEntry(raw) ? raw : { at: 1, value: raw };
  } catch {
    return null;
  }
}

/* ───────────── Base interna ───────────── */

function openDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') { resolve(null); return; }
    try {
      const request = indexedDB.open(DB, 1);
      request.onupgradeneeded = () => { request.result.createObjectStore(TABLE); };
      request.onsuccess = () => resolve(request.result);
      request.onerror = request.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}
let database: Promise<IDBDatabase | null> | null = null;
const db = (): Promise<IDBDatabase | null> => (database ??= openDb());

async function readDb(key: string): Promise<Entry | null> {
  const base = await db();
  if (!base) return null;
  return new Promise((resolve) => {
    const request = base.transaction(TABLE).objectStore(TABLE).get(key) as IDBRequest<unknown>;
    request.onsuccess = () => resolve(isEntry(request.result) ? request.result : null);
    request.onerror = () => resolve(null);
  });
}
async function writeDb(key: string, entry: Entry): Promise<void> {
  const base = await db();
  base?.transaction(TABLE, 'readwrite').objectStore(TABLE).put(entry, key);
}

/* ───────────── Cookie ───────────── */

const squeeze = async (data: Uint8Array<ArrayBuffer>, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> => new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(stream)).arrayBuffer());

async function writeCookie(key: string, entry: Entry): Promise<void> {
  if (typeof CompressionStream === 'undefined') return;
  const packed = await squeeze(new TextEncoder().encode(JSON.stringify(entry)), new CompressionStream('deflate-raw'));
  const text = btoa(String.fromCharCode(...packed)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
  // Si no cabe, se queda la cookie anterior: las otras dos copias llevan el dato completo.
  if (text.length <= COOKIE_LIMIT) document.cookie = `${key}=${text}; max-age=${COOKIE_SECONDS}; path=/; samesite=lax`;
}
async function readCookie(key: string): Promise<Entry | null> {
  try {
    const text = document.cookie.split('; ').find((c) => c.startsWith(`${key}=`))?.slice(key.length + 1);
    if (!text || typeof DecompressionStream === 'undefined') return null;
    const bytes = Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
    const raw: unknown = JSON.parse(new TextDecoder().decode(await squeeze(bytes, new DecompressionStream('deflate-raw'))));
    return isEntry(raw) ? raw : null;
  } catch {
    return null;
  }
}

/* ───────────── API ───────────── */

/** Lee al momento lo que haya en la memoria local y avisa si después aparece una copia más nueva en otro sitio. */
export function openVault(key: string, onRestore: Reader): unknown {
  vaults.set(key, onRestore);
  return readLocal(key)?.value ?? null;
}

/** Devuelve false si el navegador no dejó guardar en la memoria local (las otras copias se intentan igual). */
export function save(key: string, value: unknown): boolean {
  const entry: Entry = { at: Date.now(), value };
  try {
    localStorage.setItem(key, JSON.stringify(entry));
    writable = true;
  } catch {
    writable = false;
  }
  if (typeof document === 'undefined') return writable;
  void writeDb(key, entry).catch(() => undefined);
  void writeCookie(key, entry).catch(() => undefined);
  return writable;
}
export const canSave = (): boolean => writable;

/** Al arrancar: busca la copia más reciente de cada dato y pide al navegador que no la borre para hacer espacio. */
export async function restoreVaults(): Promise<void> {
  await Promise.all([...vaults].map(async ([key, onRestore]) => {
    const local = readLocal(key);
    const others = await Promise.all([readDb(key).catch(() => null), readCookie(key)]);
    const newest = [local, ...others].reduce<Entry | null>((best, entry) => (entry && (!best || entry.at > best.at) ? entry : best), null);
    if (!newest) return;
    if (newest !== local) onRestore(newest.value);
    if (newest !== local || others.some((copy) => copy?.at !== newest.at)) save(key, newest.value);
  }));
  try { await navigator.storage?.persist?.(); } catch { /* El navegador decide; no pasa nada si dice que no. */ }
}
/** Copia completa para llevársela en un archivo. */
export const exportAll = (): string => JSON.stringify({ game: 'EquilibrioFight', kind: 'todo', vaults: Object.fromEntries([...vaults.keys()].map((key) => [key, readLocal(key)?.value ?? null])) }, null, 1);
/** Recupera un archivo de `exportAll`. false = no es una copia de este juego. */
export function importAll(text: string): boolean {
  try {
    const raw: unknown = JSON.parse(text);
    if (typeof raw !== 'object' || raw === null || !('kind' in raw) || raw.kind !== 'todo' || !('vaults' in raw) || typeof raw.vaults !== 'object' || raw.vaults === null) return false;
    for (const [key, value] of Object.entries(raw.vaults)) {
      const onRestore = vaults.get(key);
      if (!onRestore || value === null) continue;
      onRestore(value);
      save(key, value);
    }
    return true;
  } catch {
    return false;
  }
}
