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

// The account in the cloud: one version per upload, and an upload over an old version is refused.
function fakeCloud(rows: Record<string, unknown> = {}) {
  let version = 0;
  const stored = new Map(Object.entries(rows).map(([ns, data]) => [ns, { data, rev: `r${++version}` }]));
  const cloud = {
    uploads: [] as unknown[],
    get: (ns = 'gym') => stored.get(ns),
    put: (ns: string, data: unknown) => { stored.set(ns, { data, rev: `r${++version}` }); },
    upload: async (ns: string, data: unknown, rev: string | undefined): Promise<string | null> => {
      if (stored.get(ns)?.rev !== rev) return null;
      cloud.uploads.push(data);
      cloud.put(ns, data);
      return stored.get(ns)!.rev;
    },
    fetch: async (ns: string) => structuredClone(stored.get(ns)),
  };
  return cloud;
}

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
    const cloud = fakeCloud();
    storage.setStoreUser('a');
    storage.setCloud(cloud);
    const store = storage.createSyncedStore('gym', { n: 0 });
    store.save({ n: 1 });
    await vi.advanceTimersByTimeAsync(1000);
    store.save({ n: 2 });
    await vi.advanceTimersByTimeAsync(1999);
    expect(cloud.uploads).toEqual([]);
    await vi.advanceTimersByTimeAsync(1);
    expect(cloud.uploads).toEqual([{ n: 2 }]);
  });

  it('stays pending when the upload fails', async () => {
    storage.setStoreUser('a');
    storage.setCloud({ ...fakeCloud(), upload: async () => { throw new Error('500'); } });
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
    storage.setCloud({ ...fakeCloud(), upload: () => new Promise((resolve) => { finish = () => resolve('r1'); }) });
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
    storage.setCloud(fakeCloud());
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

// Numbers added on each side add up, so a test sees at once whether something was lost. `base` is what both had.
type Count = { n?: number };
const addUp = (_ns: string, base: unknown, mine: unknown, theirs: unknown): unknown => {
  const n = (value: unknown): number => (value as Count | undefined)?.n ?? 0;
  return { n: n(mine) + n(theirs) - n(base) };
};

describe('when the cloud has something newer', () => {
  beforeEach(() => { storage.setStoreUser('a'); storage.setMerger(addUp); });

  it('joins both instead of replacing it', async () => {
    const cloud = fakeCloud({ gym: { n: 10 } });
    storage.setCloud(cloud);
    storage.adoptCloud('gym', cloud.get()!);
    const store = storage.createSyncedStore<Count>('gym', {});
    store.save({ n: store.load().n! + 1 });
    cloud.put('gym', { n: 15 });  // Another phone, meanwhile.
    await storage.flushPending();
    expect(cloud.get()!.data).toEqual({ n: 16 });
    expect(storage.readLocal('gym')).toEqual({ n: 16 });
    expect(storage.pendingNamespaces()).toEqual([]);
  });

  it('counts each change once, however many times both change', async () => {
    const cloud = fakeCloud({ gym: { n: 0 } });
    storage.setCloud(cloud);
    storage.adoptCloud('gym', cloud.get()!);
    const store = storage.createSyncedStore<Count>('gym', {});
    for (let round = 0; round < 3; round++) {
      store.save({ n: store.load().n! + 1 });
      store.save({ n: store.load().n! + 1 });
      cloud.put('gym', { n: (cloud.get()!.data as Count).n! + 10 });
      await storage.flushPending();
    }
    expect(cloud.get()!.data).toEqual({ n: 36 });
  });

  it('knows its own upload again when the answer never arrived', async () => {
    const cloud = fakeCloud({ gym: { n: 0 } });
    storage.adoptCloud('gym', cloud.get()!);
    const store = storage.createSyncedStore<Count>('gym', {});
    storage.setCloud({ ...cloud, upload: async (...args) => { await cloud.upload(...args); throw new Error('timeout'); } });
    store.save({ n: 1 });
    await storage.flushPending();
    expect(storage.pendingNamespaces()).toEqual(['gym']);
    storage.setCloud(cloud);
    store.save({ n: 2 });
    await storage.flushPending();
    expect(cloud.get()!.data).toEqual({ n: 2 });
  });

  it('stays pending, without going round for ever, if the cloud never stops changing', async () => {
    const cloud = fakeCloud({ gym: { n: 0 } });
    const upload = vi.fn(async () => { cloud.put('gym', { n: 1 }); return null; });
    storage.setCloud({ ...cloud, upload });
    storage.createSyncedStore<Count>('gym', {}).save({ n: 5 });
    await storage.flushPending();
    expect(storage.pendingNamespaces()).toEqual(['gym']);
    expect(upload.mock.calls.length).toBeLessThan(10);
  });

  it('uploads as new when its row was deleted', async () => {
    const cloud = fakeCloud();
    storage.setCloud(cloud);
    storage.adoptCloud('gym', { data: { n: 1 }, rev: 'gone' });
    const store = storage.createSyncedStore<Count>('gym', {});
    store.save({ n: store.load().n! + 1 });
    await storage.flushPending();
    expect(cloud.get()!.data).toEqual({ n: 2 });
  });
});

describe('adoptCloud', () => {
  beforeEach(() => { storage.setStoreUser('a'); storage.setMerger(addUp); });

  it('takes the cloud copy when nothing is waiting here, and says it changed', () => {
    const changed: string[] = [];
    storage.onStoreChange((ns) => changed.push(ns));
    storage.adoptCloud('gym', { data: { n: 4 }, rev: 'r1' });
    expect(storage.readLocal('gym')).toEqual({ n: 4 });
    expect(storage.cloudVersion('gym')).toBe('r1');
    expect(storage.pendingNamespaces()).toEqual([]);
    expect(changed).toEqual(['gym']);
    storage.adoptCloud('gym', { data: { n: 4 }, rev: 'r2' });
    expect(changed).toEqual(['gym']);
  });

  it('keeps what is waiting here and has it uploaded', () => {
    storage.createSyncedStore<Count>('gym', {}).save({ n: 1 });
    storage.adoptCloud('gym', { data: { n: 4 }, rev: 'r1' });
    expect(storage.readLocal('gym')).toEqual({ n: 5 });
    expect(storage.pendingNamespaces()).toEqual(['gym']);
  });
});

describe('a store open in two tabs', () => {
  beforeEach(() => { storage.setStoreUser('a'); storage.setMerger(addUp); });

  it('saving from the one left behind keeps what the other saved', () => {
    storage.writeLocal('gym', { n: 10 }, { dirty: false });
    const [old, other] = [storage.createSyncedStore<Count>('gym', {}), storage.createSyncedStore<Count>('gym', {})];
    const live = old.load();
    other.save({ n: other.load().n! + 5 });
    live.n! += 1;
    old.save(live);
    expect(storage.readLocal('gym')).toEqual({ n: 16 });
    expect(live).toEqual({ n: 16 });
    // And from there on both go on from the same.
    live.n! += 1;
    old.save(live);
    expect(storage.readLocal('gym')).toEqual({ n: 17 });
  });

  it('refresh brings the live data up to date, with what it had not saved yet', () => {
    storage.writeLocal('gym', { n: 10 }, { dirty: false });
    const store = storage.createSyncedStore<Count>('gym', {});
    const live = store.load();
    expect(store.refresh(live)).toBe(false);
    live.n = 11;
    storage.adoptCloud('gym', { data: { n: 20 }, rev: 'r1' });
    expect(store.refresh(live)).toBe(true);
    expect(live).toEqual({ n: 21 });
    store.save(live);
    expect(storage.readLocal('gym')).toEqual({ n: 21 });
  });
});
