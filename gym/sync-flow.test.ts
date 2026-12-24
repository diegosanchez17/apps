// Whole stories of an account on several phones, with the real storage, sync and data modules and a pretend cloud:
// whatever happens in between, a workout saved on any of them is still there at the end.

import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { GymData } from './data';

const EVENING = '2026-12-23T18:00:00+01:00';
const PAST_MIDNIGHT = '2026-12-24T00:05:00+01:00';
const day = { id: 'd1', name: 'Pierna', focus: '', color: '#10b981', exercises: [{ exerciseId: 'squat', sets: 3, reps: '8', restSeconds: 90 }] };
const account = { version: 2, sessions: [], drafts: {}, exercises: { squat: { id: 'squat', name: 'Sentadilla' } }, activeRoutineId: 'r', shop: { owned: [] },
  routines: [{ id: 'r', name: 'R', createdAt: '2026-12-01T00:00:00Z', days: [day] }] };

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

let row: { data: unknown; rev: string };
let online: boolean;
const saved = (): string[] => (row.data as GymData).sessions.map((session) => session.id);
const cloud = {
  upload: async (_ns: string, data: unknown, rev?: string) => {
    if (!online) throw new Error('offline');
    if (rev !== row.rev) return null;
    row = { data: structuredClone(data), rev: `r${Number(row.rev.slice(1)) + 1}` };
    return row.rev;
  },
  fetch: async () => { if (!online) throw new Error('offline'); return structuredClone(row); },
};

// The app as a phone opens it: its own memory over the storage it shares with its other tabs.
async function open(store: Storage) {
  const use = (): void => { vi.stubGlobal('localStorage', store); };
  use();
  vi.resetModules();
  const storage = await import('../shared/storage');
  const { prepareUser } = await import('./prepare');
  const { migrate } = await import('./data');
  const { syncBlock } = await import('./blocks');
  await prepareUser('u', async () => (online ? new Map([['gym', structuredClone(row)]]) : 'timeout'));
  storage.setCloud(cloud);
  const gym = storage.createSyncedStore<GymData>('gym', migrate({}));
  const data = migrate(gym.load());
  storage.onStoreChange(() => { gym.refresh(data); });  // As main.ts does.
  const save = async (): Promise<void> => { use(); gym.save(data); await storage.flushPending(); };
  await storage.flushPending();
  return {
    data,
    sessions: (): string[] => data.sessions.map((session) => session.id),
    train: (id: string) => { data.sessions = [...data.sessions, { id, date: new Date().toISOString(), routineId: 'r', dayId: 'd1', entries: {} }]; return save(); },
    // Drawing a workout on a new day picks its rest games and saves them at once, without the person touching anything.
    look: () => {
      const draft = data.drafts['r:d1'] ??= { id: crypto.randomUUID(), date: '', routineId: 'r', dayId: 'd1', entries: {} };
      expect(syncBlock(data, draft, Math.random, new Date())).toBe(true);
      return save();
    },
    // Back in the app: what startSync does.
    comeBack: async () => { use(); await storage.flushPending(); storage.adoptCloud('gym', structuredClone(row)); },
  };
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'], now: new Date(EVENING) });
  row = { data: structuredClone(account), rev: 'r1' };
  online = true;
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
const later = (): void => { vi.setSystemTime(new Date(PAST_MIDNIGHT)); };

it('an app left open since before the workout does not undo it', async () => {
  const forgotten = await open(memoryStorage());
  const phone = memoryStorage();
  await (await open(phone)).train('today');
  later();
  await forgotten.look();
  expect(saved()).toEqual(['today']);
  expect(forgotten.sessions()).toEqual(['today']);
  expect((await open(phone)).sessions()).toEqual(['today']);
});

it('a phone that opened with its old copy, for lack of signal, does not undo it', async () => {
  const second = memoryStorage();
  await open(second);
  await (await open(memoryStorage())).train('today');
  later();
  online = false;
  const late = await open(second);
  expect(late.sessions()).toEqual([]);
  await late.look();
  online = true;
  await late.comeBack();
  expect(saved()).toEqual(['today']);
  expect(late.sessions()).toEqual(['today']);
});

it('two tabs of the same phone do not undo each other', async () => {
  const phone = memoryStorage();
  const old = await open(phone);
  await (await open(phone)).train('today');
  later();
  await old.look();
  expect(saved()).toEqual(['today']);
  expect(old.sessions()).toEqual(['today']);
});

it('two phones that trained without a connection keep both workouts', async () => {
  const [one, two] = [await open(memoryStorage()), await open(memoryStorage())];
  online = false;
  await one.train('one');
  vi.setSystemTime(new Date('2026-12-23T19:00:00+01:00'));
  await two.train('two');
  online = true;
  await one.comeBack();
  await two.comeBack();
  await one.comeBack();
  expect(saved()).toEqual(['one', 'two']);
  expect(one.sessions()).toEqual(['one', 'two']);
  expect(two.sessions()).toEqual(['one', 'two']);
});

it('coming back to an app left open shows what another phone saved', async () => {
  const left = await open(memoryStorage());
  await (await open(memoryStorage())).train('today');
  await left.comeBack();
  expect(left.sessions()).toEqual(['today']);
});

it('a workout deleted on purpose does not come back from another phone', async () => {
  const [one, two] = [await open(memoryStorage()), await open(memoryStorage())];
  await one.train('mistake');
  await two.comeBack();
  one.data.sessions.splice(0, 1);
  await one.look();
  await two.train('today');
  expect(saved()).toEqual(['today']);
  await one.comeBack();
  expect(one.sessions()).toEqual(['today']);
});
