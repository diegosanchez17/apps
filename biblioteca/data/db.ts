// Where the library lives: this browser's own storage (IndexedDB), with the uploaded covers apart.

import { cleanLibrary, mergeLibraries } from './merge';
import type { CoverImage, Library } from './types';

const NAME = 'biblioteca';
const LIBRARY = 'library';

export interface CoverRow extends CoverImage { id: string }

const ask = <T>(request: IDBRequest<T>): Promise<T> => new Promise((resolve, reject) => {
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});

const done = (tx: IDBTransaction): Promise<void> => new Promise((resolve, reject) => {
  tx.oncomplete = () => resolve();
  tx.onerror = () => reject(tx.error);
  tx.onabort = () => reject(tx.error ?? new DOMException('Transaction aborted', 'AbortError'));
});

export function openDb(): Promise<IDBDatabase> {
  const request = indexedDB.open(NAME, 1);
  request.onupgradeneeded = () => {
    request.result.createObjectStore('kv');
    request.result.createObjectStore('covers', { keyPath: 'id' });
  };
  return ask(request);
}

export const readLibrary = async (db: IDBDatabase): Promise<Library> =>
  cleanLibrary(await ask(db.transaction('kv').objectStore('kv').get(LIBRARY)));

// Merges with what is stored in the same transaction, so two tabs never overwrite each other.
export async function writeLibrary(db: IDBDatabase, library: Library): Promise<Library> {
  const tx = db.transaction('kv', 'readwrite');
  const store = tx.objectStore('kv');
  const stored = await ask(store.get(LIBRARY)) as Library | undefined;
  const merged = stored ? mergeLibraries(library, stored).library : library;
  store.put(merged, LIBRARY);
  await done(tx);
  return merged;
}

export const readCovers = (db: IDBDatabase): Promise<CoverRow[]> => ask(db.transaction('covers').objectStore('covers').getAll());

// Saves an uploaded cover, or removes it (null).
export async function writeCover(db: IDBDatabase, id: string, image: CoverImage | null): Promise<void> {
  const tx = db.transaction('covers', 'readwrite');
  if (image) tx.objectStore('covers').put({ id, ...image });
  else tx.objectStore('covers').delete(id);
  await done(tx);
}
