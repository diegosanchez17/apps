import 'fake-indexeddb/auto';
import { describe, expect, it, vi } from 'vitest';
import { addBook, getItem, withRating, type NewBook } from './library';

const NOTED = 'biblioteca:unsaved';
const book = (title: string): NewBook => ({ id: title, title, author: 'Ana', genre: '', year: null, synopsis: '', coverUrl: '', source: 'manual' });

function emptyBrowser(): void {
  const saved = new Map<string, string>();
  vi.stubGlobal('localStorage', { getItem: (k: string) => saved.get(k) ?? null, setItem: (k: string, v: string) => saved.set(k, v), removeItem: (k: string) => saved.delete(k) });
  vi.stubGlobal('BroadcastChannel', undefined);
}

// Each visit is its own copy of the module over the same storage.
async function visit() {
  vi.resetModules();
  const store = await import('./store');
  await store.open();
  return store;
}

async function newBrowser() {
  emptyBrowser();
  const { IDBFactory } = await import('fake-indexeddb');
  globalThis.indexedDB = new IDBFactory();
  return visit();
}

describe('the library in this browser', () => {
  it('is still there after closing and opening again, with my own cover', async () => {
    const store = await newBrowser();
    store.commit(addBook(store.getLibrary(), book('a'), 'read').changes);
    store.commit({ entries: [withRating(getItem(store.getLibrary(), 'a')!.entry, 4.5)] });
    await store.setCustomCover('a', { dataUrl: 'data:image/webp;base64,AAAA' });
    await store.settled();
    const next = await visit();
    expect(getItem(next.getLibrary(), 'a')!.entry).toMatchObject({ status: 'read', rating: 4.5 });
    expect(next.getCover('a')).toBe('data:image/webp;base64,AAAA');
    await next.setCustomCover('a', null);
    await next.settled();
    expect((await visit()).getCover('a')).toBeUndefined();
  });

  it('keeps a change made while the page was closing', async () => {
    const store = await newBrowser();
    store.commit(addBook(store.getLibrary(), book('a'), 'read').changes);
    const note = localStorage.getItem(NOTED)!;
    await store.settled();
    // The next visit: the database never got the change, only the note is left.
    globalThis.indexedDB = new (await import('fake-indexeddb')).IDBFactory();
    localStorage.setItem(NOTED, note);
    const next = await visit();
    expect(getItem(next.getLibrary(), 'a')!.entry.status).toBe('read');
    await next.settled();
    expect(localStorage.getItem(NOTED)).toBeNull();
    expect(getItem((await visit()).getLibrary(), 'a')!.entry.status).toBe('read');
  });

  it('two tabs writing at once lose nothing', async () => {
    const one = await newBrowser();
    const two = await visit();
    one.commit(addBook(one.getLibrary(), book('a'), 'read').changes);
    two.commit(addBook(two.getLibrary(), book('b'), 'want').changes);
    await Promise.all([one.settled(), two.settled()]);
    expect(Object.keys((await visit()).getLibrary().books).sort()).toEqual(['a', 'b']);
  });

  it('a deleted book does not come back, nor its cover', async () => {
    const store = await newBrowser();
    store.commit(addBook(store.getLibrary(), book('a'), 'read').changes);
    await store.setCustomCover('a', { dataUrl: 'data:image/webp;base64,AAAA' });
    await store.deleteBook('a');
    await store.settled();
    const next = await visit();
    expect(getItem(next.getLibrary(), 'a')).toBeFalsy();
    expect(next.getCover('a')).toBeUndefined();
  });
});
