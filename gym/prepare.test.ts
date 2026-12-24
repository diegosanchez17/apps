import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SyncedNs } from '../shared/sync';

type Prepare = typeof import('./prepare');
type Storage_ = typeof import('../shared/storage');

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

let prepare: Prepare;
let storage: Storage_;
const cloud = (entries: [SyncedNs, unknown][] = []) => async () => new Map(entries.map(([ns, data]) => [ns, { data, rev: 'r1' }]));

beforeEach(async () => {
  vi.stubGlobal('localStorage', memoryStorage());
  vi.resetModules();
  prepare = await import('./prepare');
  storage = await import('../shared/storage');
});

afterEach(() => vi.unstubAllGlobals());

it('moves the data from before the login into an empty account, once per phone', async () => {
  localStorage.setItem('apps:gym', '{"sessions":[1]}');
  await prepare.prepareUser('a', cloud());
  expect(localStorage.getItem('apps:u:a:gym')).toBe('{"sessions":[1]}');
  expect(storage.pendingNamespaces()).toEqual(['gym']);
  expect(localStorage.getItem('apps:legacy:gym')).toBe('{"sessions":[1]}');
  expect(localStorage.getItem('apps:gym')).toBeNull();
  expect(localStorage.getItem('apps:migrated')).not.toBeNull();
});

it('never gives the old data to a second account on the same phone', async () => {
  localStorage.setItem('apps:gym', '{"sessions":[1]}');
  await prepare.prepareUser('a', cloud());
  await prepare.prepareUser('b', cloud());
  expect(localStorage.getItem('apps:u:b:gym')).toBeNull();
});

it('keeps the account data when it already has its own, archiving the old data', async () => {
  localStorage.setItem('apps:gym', '{"sessions":[1]}');
  await prepare.prepareUser('a', cloud([['gym', { sessions: [9] }]]));
  expect(JSON.parse(localStorage.getItem('apps:u:a:gym')!)).toEqual({ sessions: [9] });
  expect(localStorage.getItem('apps:legacy:gym')).toBe('{"sessions":[1]}');
  expect(storage.pendingNamespaces()).toEqual([]);
});

it('takes the cloud copy when nothing is pending here', async () => {
  localStorage.setItem('apps:migrated', '1');
  localStorage.setItem('apps:u:a:gym', '{"n":1}');
  await prepare.prepareUser('a', cloud([['gym', { n: 2 }]]));
  expect(JSON.parse(localStorage.getItem('apps:u:a:gym')!)).toEqual({ n: 2 });
});

it('joins changes not uploaded yet with what the cloud has, and leaves them pending', async () => {
  const saved = (id: string, date: string) => ({ version: 2, routines: [{ id: 'r', name: 'R', createdAt: date, days: [] }], sessions: [{ id, date, routineId: 'r', dayId: 'd', entries: {} }] });
  localStorage.setItem('apps:migrated', '1');
  localStorage.setItem('apps:u:a:gym', JSON.stringify(saved('here', '2026-12-23T18:00:00Z')));
  localStorage.setItem('apps:u:a:dirty', '["gym"]');
  await prepare.prepareUser('a', cloud([['gym', saved('there', '2026-12-22T18:00:00Z')]]));
  expect(JSON.parse(localStorage.getItem('apps:u:a:gym')!).sessions.map((session: { id: string }) => session.id)).toEqual(['there', 'here']);
  expect(storage.pendingNamespaces()).toEqual(['gym']);
});

it('starts with what is on the phone when Supabase does not answer in time', async () => {
  localStorage.setItem('apps:gym', '{"sessions":[1]}');
  localStorage.setItem('apps:u:a:gym', '{"n":1}');
  localStorage.setItem('apps:u:a:pulled', '1');
  await expect(prepare.prepareUser('a', async () => 'timeout')).resolves.toBe('ready');
  expect(JSON.parse(localStorage.getItem('apps:u:a:gym')!)).toEqual({ n: 1 });
  expect(localStorage.getItem('apps:gym')).toBe('{"sessions":[1]}');
  expect(storage.currentStoreUser()).toBe('a');
});

it('will not start on a phone that never got this account from the cloud (the seed would overwrite it)', async () => {
  await expect(prepare.prepareUser('a', async () => 'timeout')).resolves.toBe('needs-cloud');
  await expect(prepare.prepareUser('a', async () => 'offline')).resolves.toBe('needs-cloud');
});

it('remembers that this phone got the account once', async () => {
  await expect(prepare.prepareUser('a', cloud())).resolves.toBe('ready');
  await expect(prepare.prepareUser('a', async () => 'timeout')).resolves.toBe('ready');
});

describe('startDecision', () => {
  const base = { online: true, knownUser: 'a', session: null, retryable: false } as const;
  it('enters with the session when there is one', () => {
    expect(prepare.startDecision({ ...base, session: { userId: 'b' } })).toEqual({ enter: 'b' });
  });
  it('enters with the known user offline, without a session', () => {
    expect(prepare.startDecision({ ...base, online: false })).toEqual({ enter: 'a' });
  });
  it('enters with the known user when the session check is slow or the network fails', () => {
    expect(prepare.startDecision({ ...base, session: 'timeout' })).toEqual({ enter: 'a' });
    expect(prepare.startDecision({ ...base, retryable: true })).toEqual({ enter: 'a' });
  });
  it('asks to sign in again when the session was revoked online', () => {
    expect(prepare.startDecision(base)).toBe('login');
  });
  it('asks to sign in when nobody was signed in on this phone', () => {
    expect(prepare.startDecision({ ...base, knownUser: null, online: false })).toBe('login');
  });
});
