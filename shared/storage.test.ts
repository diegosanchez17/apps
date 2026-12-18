import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

type StorageModule = typeof import('./storage');

function memoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() { return map.size; },
    key: (i: number) => [...map.keys()][i] ?? null,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => { map.set(k, String(v)); },
    removeItem: (k: string) => { map.delete(k); },
    clear: () => map.clear(),
  };
}

async function fresh(): Promise<StorageModule> {
  vi.resetModules();
  return import('./storage');
}

let storage: StorageModule;

beforeEach(async () => {
  vi.stubGlobal('localStorage', memoryStorage());
  vi.useFakeTimers();
  storage = await fresh();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('createSyncedStore', () => {
  it('keeps each user apart from the pre-login key', () => {
    storage.setStoreUser('a');
    storage.createSyncedStore('gym', { n: 0 }).save({ n: 1 });
    expect(localStorage.getItem('apps:u:a:gym')).toBe('{"n":1}');
    expect(localStorage.getItem('apps:gym')).toBeNull();
  });

  it('never shows one user the data of another on the same phone', () => {
    const store = storage.createSyncedStore('gym', { n: 0 });
    storage.setStoreUser('a');
    store.save({ n: 1 });
    storage.setStoreUser('b');
    expect(store.load()).toEqual({ n: 0 });
  });

  it('uploads once, with the latest value, for saves within 2 seconds', async () => {
    const upload = vi.fn(async () => {});
    storage.setStoreUser('a');
    storage.setUploader(upload);
    const store = storage.createSyncedStore('gym', { n: 0 });
    store.save({ n: 1 });
    await vi.advanceTimersByTimeAsync(1000);
    store.save({ n: 2 });
    await vi.advanceTimersByTimeAsync(1999);
    expect(upload).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(upload).toHaveBeenCalledTimes(1);
    expect(upload).toHaveBeenCalledWith('gym', { n: 2 });
  });

  it('stays pending when the upload fails', async () => {
    storage.setStoreUser('a');
    storage.setUploader(async () => { throw new Error('500'); });
    storage.createSyncedStore('gym', { n: 0 }).save({ n: 1 });
    await vi.advanceTimersByTimeAsync(2000);
    expect(storage.pendingNamespaces()).toEqual(['gym']);
  });

  it('keeps changes pending across a restart when they could not be uploaded', async () => {
    storage.setStoreUser('a');
    storage.createSyncedStore('gym', { n: 0 }).save({ n: 1 });
    const restarted = await fresh();
    expect(restarted.currentStoreUser()).toBe('a');
    expect(restarted.pendingNamespaces()).toEqual(['gym']);
  });

  it('keeps a store pending when it changed again while uploading', async () => {
    storage.setStoreUser('a');
    const store = storage.createSyncedStore('gym', { n: 0 });
    let finish!: () => void;
    storage.setUploader(() => new Promise<void>((resolve) => { finish = resolve; }));
    store.save({ n: 1 });
    await vi.advanceTimersByTimeAsync(2000);
    store.save({ n: 2 });
    finish();
    await vi.advanceTimersByTimeAsync(0);
    expect(storage.pendingNamespaces()).toEqual(['gym']);
  });
});

describe('flushPending', () => {
  it('clears what uploaded and tells the listeners', async () => {
    const counts: number[] = [];
    storage.setStoreUser('a');
    storage.onSyncChange((pending) => counts.push(pending));
    storage.createSyncedStore('gym', { n: 0 }).save({ n: 1 });
    storage.createSyncedStore('gym-settings', {}).save({ theme: 'dark' });
    storage.setUploader(async () => {});
    await storage.flushPending();
    expect(storage.pendingNamespaces()).toEqual([]);
    expect(counts.at(-1)).toBe(0);
  });
});

describe('readLocal / writeLocal', () => {
  it('writes without marking pending when the data came from the cloud', () => {
    storage.setStoreUser('a');
    storage.writeLocal('gym', { n: 3 }, { dirty: false });
    expect(storage.readLocal('gym')).toEqual({ n: 3 });
    expect(storage.pendingNamespaces()).toEqual([]);
  });
});
