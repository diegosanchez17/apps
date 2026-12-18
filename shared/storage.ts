// Per-device storage shared by every app. Each app uses its own namespace so data never collides.
// Data lives in the browser of each phone; exportJson/importJson are the backup path.
// createSyncedStore also uploads to the person's account (the gym); createStore stays on the phone only.

import { SYNCED, type SyncedNs } from './sync';

// Asks the browser to keep this site's data under storage pressure and, in Safari, past its 7-day limit for
// sites not opened lately. Most browsers decide on their own, without asking; a refusal changes nothing.
export async function keepStorage(): Promise<void> {
  try {
    if (!navigator.storage?.persist || await navigator.storage.persisted()) return;
    await navigator.storage.persist();
  } catch {
    // Not supported here: the backup is the safety net.
  }
}

export function createStore<T>(namespace: string, fallback: T) {
  return storeAt(() => `apps:${namespace}`, namespace, fallback);
}

// ---- Stores that travel with the account (the gym's, see shared/sync.ts) ----
// The local copy stays the immediate source (load/save are synchronous, so the app works offline); each user
// has their own keys, and what is saved is uploaded a little later. Uploads that fail stay pending until the
// next try, even across restarts.

const USER_KEY = 'apps:current-user';
const UPLOAD_DELAY_MS = 2000;

export type Uploader = (namespace: SyncedNs, data: unknown) => Promise<void>;

let user: string | null = readUser();
let uploader: Uploader | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
let flushing: Promise<void> | undefined;
let again = false;
const listeners = new Set<(pending: number) => void>();

function readUser(): string | null {
  try { return localStorage.getItem(USER_KEY); } catch { return null; }
}

export function setStoreUser(userId: string | null): void {
  user = userId;
  clearTimeout(timer);
  try {
    if (userId) localStorage.setItem(USER_KEY, userId);
    else localStorage.removeItem(USER_KEY);
  } catch {
    // Storage blocked: this session still knows the user.
  }
}

export const currentStoreUser = (): string | null => user;

const userKey = (name: string): string => `apps:u:${user}:${name}`;

export function pendingNamespaces(): SyncedNs[] {
  if (!user) return [];
  try {
    const list = JSON.parse(localStorage.getItem(userKey('dirty')) ?? '[]');
    return Array.isArray(list) ? list.filter((ns): ns is SyncedNs => (SYNCED as readonly string[]).includes(ns)) : [];
  } catch {
    return [];
  }
}

function setPending(list: SyncedNs[]): void {
  try {
    if (list.length) localStorage.setItem(userKey('dirty'), JSON.stringify(list));
    else localStorage.removeItem(userKey('dirty'));
  } catch {
    // Storage full or blocked: the upload below still goes, only the restart safety net is lost.
  }
  for (const listener of listeners) listener(list.length);
}

export function onSyncChange(listener: (pending: number) => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function readLocal(namespace: SyncedNs): unknown | undefined {
  if (!user) return undefined;
  try {
    const raw = localStorage.getItem(userKey(namespace));
    return raw ? JSON.parse(raw) : undefined;
  } catch {
    return undefined;
  }
}

export function writeLocal(namespace: SyncedNs, data: unknown, opts: { dirty: boolean }): void {
  if (!user) return;
  try {
    localStorage.setItem(userKey(namespace), JSON.stringify(data));
  } catch {
    // Private mode or storage full: kept for this session only.
  }
  if (opts.dirty) markPending(namespace);
}

function markPending(namespace: SyncedNs): void {
  const list = pendingNamespaces();
  if (!list.includes(namespace)) setPending([...list, namespace]);
  clearTimeout(timer);
  timer = setTimeout(() => void flushPending(), UPLOAD_DELAY_MS);
}

export function setUploader(upload: Uploader | null): void {
  uploader = upload;
}

// Uploads every pending store now. One that changed again while it was going up stays pending.
export function flushPending(): Promise<void> {
  if (flushing) { again = true; return flushing; }
  flushing = (async () => {
    do {
      again = false;
      const owner = user;
      for (const namespace of pendingNamespaces()) {
        if (!uploader || user !== owner) return;
        const raw = localStorage.getItem(userKey(namespace));
        if (raw === null) continue;
        try {
          await uploader(namespace, JSON.parse(raw));
        } catch {
          continue;  // Offline or a server error: it stays pending for the next try.
        }
        if (user === owner && localStorage.getItem(userKey(namespace)) === raw) {
          setPending(pendingNamespaces().filter((ns) => ns !== namespace));
        }
      }
    } while (again);
  })().finally(() => { flushing = undefined; });
  return flushing;
}

export function createSyncedStore<T>(namespace: SyncedNs, fallback: T) {
  const store = storeAt(() => userKey(namespace), namespace, fallback);
  return {
    ...store,
    load: (): T => (user ? store.load() : structuredClone(fallback)),
    save(value: T): void {
      if (!user) return;
      writeLocal(namespace, value, { dirty: true });
    },
  };
}

function storeAt<T>(keyOf: () => string, namespace: string, fallback: T) {
  function load(): T {
    const key = keyOf();
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : structuredClone(fallback);
    } catch {
      return structuredClone(fallback);
    }
  }

  function save(value: T): void {
    try {
      localStorage.setItem(keyOf(), JSON.stringify(value));
    } catch {
      // Private mode or storage blocked: the app keeps working for this session only.
    }
  }

  function exportJson(value: T): void {
    const blob = new Blob([JSON.stringify(value, null, 2)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${namespace}-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  // The phone's share sheet where it can take files (iPhone: «Guardar en Archivos», iCloud Drive, AirDrop,
  // mail), else a plain download. 'cancelled' when the sheet was closed without picking anything.
  async function shareJson(value: T, title: string): Promise<'shared' | 'downloaded' | 'cancelled'> {
    const name = `${namespace}-${new Date().toISOString().slice(0, 10)}.json`;
    const file = new File([JSON.stringify(value, null, 2)], name, { type: 'application/json' });
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title });
        return 'shared';
      } catch (error) {
        if ((error as DOMException)?.name === 'AbortError') return 'cancelled';
        // Not allowed here (no user gesture, a policy): fall back to the download.
      }
    }
    exportJson(value);
    return 'downloaded';
  }

  function importJson(): Promise<T> {
    return new Promise((resolve, reject) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'application/json';
      input.onchange = async () => {
        const file = input.files?.[0];
        if (!file) return reject(new Error('No file selected'));
        try {
          resolve(JSON.parse(await file.text()) as T);
        } catch (error) {
          reject(error);
        }
      };
      input.click();
    });
  }

  return { load, save, exportJson, shareJson, importJson };
}
