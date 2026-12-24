// Per-device storage shared by every app. Each app uses its own namespace so data never collides.
// Data lives in the browser of each phone; exportJson/importJson are the backup path.
// createSyncedStore also uploads to the person's account (the gym); createStore stays on the phone only.

import { graft, pick, same } from './merge';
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
// Nothing is ever replaced blindly: an upload only goes over the version of the cloud this phone knows, and a save only
// over what this tab last read. When there is something newer, both are joined from the last copy they had in common.
// Next to each store, under the same prefix: `rev:` the version of the cloud it comes from; while it is pending,
// `base:` that version's data; and `sent:` an upload with no answer yet, which may have arrived or not.

const USER_KEY = 'apps:current-user';
const UPLOAD_DELAY_MS = 2000;
// Times an upload is tried again, joined with what the cloud has, before leaving it for later.
const MAX_TRIES = 4;

export interface CloudRow { data: unknown; rev: string }
export interface Cloud {
  // Over the version `rev` only (none: as a new row). Gives the version it leaves, or null if the cloud has another one.
  upload(namespace: SyncedNs, data: unknown, rev: string | undefined): Promise<string | null>;
  fetch(namespace: SyncedNs): Promise<CloudRow | undefined>;
}
export type Merger = (namespace: SyncedNs, base: unknown, mine: unknown, theirs: unknown) => unknown;

const plainMerger: Merger = (_namespace, base, mine, theirs) => pick(base, mine, theirs);
let cloud: Cloud | null = null;
let merger: Merger = plainMerger;
let user: string | null = readUser();
let timer: ReturnType<typeof setTimeout> | undefined;
let flushing: Promise<void> | undefined;
let again = false;
const listeners = new Set<(pending: number) => void>();
const storeListeners = new Set<(namespace: SyncedNs) => void>();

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

function read(name: string): string | null {
  try { return localStorage.getItem(userKey(name)); } catch { return null; }
}

// Says whether it could be kept: storage may be full or blocked.
function write(name: string, value: string | null): boolean {
  try {
    if (value === null) localStorage.removeItem(userKey(name));
    else localStorage.setItem(userKey(name), value);
    return true;
  } catch {
    return false;
  }
}

function parse(raw: string | null): unknown {
  try { return raw === null ? undefined : JSON.parse(raw); } catch { return undefined; }
}

// An old copy left in its place would pass for the last one in common, so without room there is none.
function writeBase(namespace: SyncedNs, raw: string | null): void {
  if (!write(`base:${namespace}`, raw)) write(`base:${namespace}`, null);
}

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

// Hears of a store that changed from outside: the cloud, another tab, or a save joined with either.
export function onStoreChange(listener: (namespace: SyncedNs) => void): () => void {
  storeListeners.add(listener);
  return () => storeListeners.delete(listener);
}

const tellStore = (namespace: SyncedNs): void => { for (const listener of storeListeners) listener(namespace); };

export function watchOtherTabs(): void {
  window.addEventListener('storage', (event) => {
    const namespace = SYNCED.find((ns) => event.key === userKey(ns));
    if (namespace && event.newValue !== null) tellStore(namespace);
  });
}

export function readLocal(namespace: SyncedNs): unknown | undefined {
  return user ? parse(read(namespace)) : undefined;
}

export function writeLocal(namespace: SyncedNs, data: unknown, opts: { dirty: boolean }): void {
  if (!user) return;
  // With nothing pending, what is here is what the cloud has: the copy to compare with later.
  if (opts.dirty && !pendingNamespaces().includes(namespace)) writeBase(namespace, read(namespace));
  // Private mode or storage full: kept for this session only.
  write(namespace, JSON.stringify(data));
  if (opts.dirty) markPending(namespace);
}

function markPending(namespace: SyncedNs): void {
  const list = pendingNamespaces();
  if (!list.includes(namespace)) setPending([...list, namespace]);
  clearTimeout(timer);
  timer = setTimeout(() => void flushPending(), UPLOAD_DELAY_MS);
}

const isPending = (namespace: SyncedNs): boolean => pendingNamespaces().includes(namespace);
const settle = (namespace: SyncedNs): void => { if (isPending(namespace)) setPending(pendingNamespaces().filter((ns) => ns !== namespace)); };

export function setCloud(next: Cloud | null): void {
  cloud = next;
}

export function setMerger(next: Merger): void {
  merger = next;
}

export const cloudVersion = (namespace: SyncedNs): string | undefined => (user ? read(`rev:${namespace}`) ?? undefined : undefined);

// The cloud has this version: it comes in as it is, or joined with what is waiting here to go up.
export function adoptCloud(namespace: SyncedNs, row: CloudRow): void {
  if (!user) return;
  const mine = parse(read(namespace));
  const waiting = isPending(namespace) && mine !== undefined;
  const sent = parse(read(`sent:${namespace}`));
  const base = sent !== undefined && same(sent, row.data) ? sent : parse(read(`base:${namespace}`));
  const next = waiting ? merger(namespace, base, mine, row.data) : row.data;
  const changed = !same(next, mine);
  // Without room for it, the phone stays on the version it had, and its next upload is refused and joined.
  if (changed && !write(namespace, JSON.stringify(next))) return;
  const isLeft = waiting && !same(next, row.data);
  writeBase(namespace, isLeft ? JSON.stringify(row.data) : null);
  write(`rev:${namespace}`, row.rev);
  write(`sent:${namespace}`, null);
  if (isLeft) markPending(namespace); else settle(namespace);
  if (changed) tellStore(namespace);
}

async function uploadStore(to: Cloud, namespace: SyncedNs): Promise<void> {
  const owner = user;
  for (let tries = 0; tries < MAX_TRIES && isPending(namespace); tries++) {
    const known = cloudVersion(namespace);
    // Another tab or a download may get ahead while this waits: then the answer is no longer worth it.
    const isLate = (): boolean => cloudVersion(namespace) !== known;
    if (read(`sent:${namespace}`) !== null) {
      const row = await to.fetch(namespace);
      if (user !== owner) return;
      if (isLate()) continue;
      if (row && row.rev !== known) { adoptCloud(namespace, row); continue; }
    }
    const raw = read(namespace);
    if (raw === null) return;
    write(`sent:${namespace}`, raw);
    const rev = await to.upload(namespace, JSON.parse(raw), known);
    if (user !== owner) return;
    if (isLate()) continue;
    write(`sent:${namespace}`, null);
    if (rev !== null) {
      write(`rev:${namespace}`, rev);
      // Changed again while it was going up: that part is still pending.
      if (read(namespace) !== raw) { writeBase(namespace, raw); return; }
      writeBase(namespace, null);
      settle(namespace);
      return;
    }
    const row = await to.fetch(namespace);
    if (user !== owner) return;
    if (isLate()) continue;
    if (row) adoptCloud(namespace, row); else write(`rev:${namespace}`, null);
  }
}

// Uploads every pending store now. One that changed again while it was going up stays pending.
export function flushPending(): Promise<void> {
  if (flushing) { again = true; return flushing; }
  flushing = (async () => {
    do {
      again = false;
      const owner = user;
      for (const namespace of pendingNamespaces()) {
        if (!cloud || user !== owner) return;
        try {
          await uploadStore(cloud, namespace);
        } catch {
          // Offline or a server error: it stays pending for the next try.
        }
      }
    } while (again);
  })().finally(() => { flushing = undefined; });
  return flushing;
}

export function createSyncedStore<T>(namespace: SyncedNs, fallback: T) {
  // What this tab last read or wrote. If the phone's copy is another one, someone else changed it since.
  let last: { user: string | null; raw: string | null } | undefined;
  const lastRaw = (): string | null => (last?.user === user ? last!.raw : null);

  // Joins `value`, in place, with a newer copy.
  function join(value: T, raw: string): void {
    graft(value, merger(namespace, parse(lastRaw()), JSON.parse(JSON.stringify(value)), JSON.parse(raw)) as T);
  }

  return {
    ...storeAt(() => userKey(namespace), namespace, fallback),
    load(): T {
      if (!user) return structuredClone(fallback);
      const raw = read(namespace);
      last = { user, raw };
      return (parse(raw) as T | undefined) ?? structuredClone(fallback);
    },
    save(value: T): void {
      if (!user) return;
      const raw = read(namespace);
      const isBehind = raw !== null && raw !== lastRaw();
      if (isBehind) join(value, raw);
      writeLocal(namespace, value, { dirty: true });
      last = { user, raw: read(namespace) };
      if (isBehind) tellStore(namespace);
    },
    // Brings `value`, the data this tab works with, up to date with the phone's copy. Says whether it was behind.
    refresh(value: T): boolean {
      const raw = user ? read(namespace) : null;
      if (raw === null || raw === lastRaw()) return false;
      join(value, raw);
      last = { user, raw };
      return true;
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
