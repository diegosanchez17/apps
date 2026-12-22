// The library in memory, saved in this browser at every change. Nothing leaves the device.

import { openDb, readCovers, readLibrary, writeCover, writeLibrary } from './db';
import { getItem, removeBook, stamp, touch } from './library';
import { applyChanges, cleanLibrary, mergeLibraries } from './merge';
import { emptyLibrary, type Changes, type CoverImage, type CustomCover, type Library } from './types';

let library: Library = emptyLibrary();
let covers = new Map<string, CoverImage>();
let db: IDBDatabase | null = null;
let saving: Promise<void> = Promise.resolve();
let channel: BroadcastChannel | null = null;

type Listener = (what: 'data' | 'save-failed') => void;
const listeners = new Set<Listener>();
const tell = (what: Parameters<Listener>[0]): void => { for (const listener of listeners) listener(what); };

export const onChange = (listener: Listener): void => { listeners.add(listener); };
export const getLibrary = (): Library => library;
export const getCover = (id: string): string | undefined => covers.get(id)?.dataUrl;
export const allCovers = (): Map<string, CoverImage> => covers;

// ---- Opening ----

export async function open(): Promise<void> {
  try {
    db = await openDb();
    library = await readLibrary(db);
    covers = new Map((await readCovers(db)).map(({ id, rev, dataUrl }) => [id, { rev, dataUrl }]));
  } catch {
    db = null;
    tell('save-failed');
  }
  unsaved = takeNoted();
  const { library: recovered, changed } = mergeLibraries(library, unsaved);
  library = recovered;
  if (changed) save();
  else if (db) forgetNoted();
  channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('biblioteca') : null;
  if (channel) channel.onmessage = () => void reload();
}

// Another tab saved something.
async function reload(): Promise<void> {
  if (!db) return;
  const [stored, rows] = await Promise.all([readLibrary(db), readCovers(db)]);
  covers = new Map(rows.map(({ id, rev, dataUrl }) => [id, { rev, dataUrl }]));
  library = mergeLibraries(library, stored).library;
  tell('data');
}

// ---- Changing ----

// `quiet` saves without redrawing: the review is written while its field has the focus.
export function commit(changes: Changes, options: { quiet?: boolean } = {}): void {
  if (!changes.books?.length && !changes.entries?.length && !changes.quotes?.length) return;
  library = applyChanges(library, changes);
  note(changes);
  save();
  if (!options.quiet) tell('data');
}

// Saving takes a few milliseconds that a closing page may not have. What is not on disk yet is also noted here, at
// once, and picked up the next time.
const NOTED = 'biblioteca:unsaved';
let unsaved: Library = emptyLibrary();
let noted = 0;

function note(changes: Changes): void {
  unsaved = applyChanges(unsaved, changes);
  noted += 1;
  try { localStorage.setItem(NOTED, JSON.stringify(unsaved)); } catch { /* Full or blocked: the normal save still goes. */ }
}

function takeNoted(): Library {
  try { return cleanLibrary(JSON.parse(localStorage.getItem(NOTED) ?? 'null')); } catch { return emptyLibrary(); }
}

function forgetNoted(): void {
  unsaved = emptyLibrary();
  try { localStorage.removeItem(NOTED); } catch { /* Nothing was written either. */ }
}

function save(): void {
  const target = db;
  if (!target) return;
  saving = saving.then(async () => {
    try {
      const upTo = noted;
      const merged = await writeLibrary(target, library);
      if (merged !== library) library = mergeLibraries(library, merged).library;
      if (noted === upTo) forgetNoted();
      channel?.postMessage('saved');
    } catch {
      tell('save-failed');
    }
  });
}

export const settled = (): Promise<void> => saving;

// ---- Covers ----

async function saveCover(id: string, image: CoverImage | null): Promise<void> {
  if (image) covers.set(id, image);
  else covers.delete(id);
  if (db) await writeCover(db, id, image);
}

// My own cover for a book: a picture (data URL), an address, or null to go back to the catalogue's.
export async function setCustomCover(id: string, next: { dataUrl: string } | { url: string } | null): Promise<void> {
  const item = getItem(library, id);
  if (!item) return;
  const rev = stamp(item.entry);
  let cover: CustomCover | null = null;
  if (next && 'dataUrl' in next) {
    await saveCover(id, { rev, dataUrl: next.dataUrl });
    cover = { kind: 'upload', rev };
  } else {
    if (covers.has(id)) await saveCover(id, null);
    if (next) cover = { kind: 'url', url: next.url };
  }
  const current = getItem(library, id);
  if (current) commit({ entries: [touch(current.entry, { cover })] });
}

export async function deleteBook(id: string): Promise<void> {
  commit(removeBook(library, id));
  if (covers.has(id)) await saveCover(id, null);
}

export async function importCovers(images: Map<string, CoverImage>): Promise<void> {
  for (const [id, image] of images) {
    const cover = getItem(library, id)?.entry.cover;
    if (cover?.kind === 'upload' && cover.rev === image.rev) await saveCover(id, image);
  }
  tell('data');
}
