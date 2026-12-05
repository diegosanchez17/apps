// Thin IndexedDB wrapper: one object store per table, rows keyed by id.
import { emptyTables, TABLE_NAMES, type TableName, type Tables } from './types';

const VERSION = 2;

function promisify<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function done(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error ?? new DOMException('Transaction aborted', 'AbortError'));
  });
}

export function openDb(name = 'viajes'): Promise<IDBDatabase> {
  const request = indexedDB.open(name, VERSION);
  request.onupgradeneeded = () => {
    const db = request.result;
    for (const table of TABLE_NAMES) {
      if (!db.objectStoreNames.contains(table)) db.createObjectStore(table, { keyPath: 'id' });
    }
  };
  return promisify(request);
}

export async function loadAll(db: IDBDatabase): Promise<Tables> {
  const tables = emptyTables();
  const tx = db.transaction(TABLE_NAMES, 'readonly');
  await Promise.all(TABLE_NAMES.map(async (table) => {
    (tables as unknown as Record<string, unknown[]>)[table] = await promisify(tx.objectStore(table).getAll());
  }));
  return tables;
}

export interface Change {
  table: TableName;
  put?: { id: string }[];
  remove?: string[];
}

/** Writes every change in one transaction: either all of it is saved or none. */
export async function commit(db: IDBDatabase, changes: Change[]): Promise<void> {
  const names = [...new Set(changes.map((change) => change.table))];
  if (!names.length) return;
  const tx = db.transaction(names, 'readwrite');
  for (const change of changes) {
    const store = tx.objectStore(change.table);
    change.put?.forEach((row) => store.put(row));
    change.remove?.forEach((id) => store.delete(id));
  }
  await done(tx);
}

/** Replaces every table in one transaction: if anything fails, the previous data stays untouched. */
export async function replaceRows(db: IDBDatabase, tables: Tables): Promise<void> {
  const tx = db.transaction(TABLE_NAMES, 'readwrite');
  for (const table of TABLE_NAMES) {
    const store = tx.objectStore(table);
    store.clear();
    (tables[table] as { id: string }[]).forEach((row) => store.put(row));
  }
  await done(tx);
}

export async function clearAll(db: IDBDatabase): Promise<void> {
  const tx = db.transaction(TABLE_NAMES, 'readwrite');
  TABLE_NAMES.forEach((table) => tx.objectStore(table).clear());
  await done(tx);
}
