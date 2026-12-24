import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { publishCard, startCardSync } from './card-sync';
import { setClientForTests } from './cloud';
import { migrate } from './data';
import { flushPending, setStoreUser, setCloud, writeLocal } from '../shared/storage';

const named = (characterName: string) => ({ ...migrate({}), characterName });
let answer: () => Promise<{ error: { message: string } | null }>;
let upsert: ReturnType<typeof vi.fn>;

beforeEach(() => {
  const map = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => map.get(key) ?? null, setItem: (key: string, value: string) => { map.set(key, value); }, removeItem: (key: string) => { map.delete(key); },
  });
  answer = async () => ({ error: null });
  upsert = vi.fn(() => answer());
  setClientForTests({ from: (table: string) => { expect(table).toBe('cards'); return { upsert }; } } as never);
  setStoreUser('ana');
});
afterEach(() => { setStoreUser(null); setCloud(null); setClientForTests(null); vi.unstubAllGlobals(); vi.useRealTimers(); });

describe('publishCard', () => {
  it('uploads the card, and only again once it changes', async () => {
    await publishCard(named('Kiko'));
    await publishCard(named('Kiko'));
    expect(upsert).toHaveBeenCalledTimes(1);
    expect(upsert).toHaveBeenCalledWith(expect.objectContaining({ name: 'Kiko', level: 1 }), { onConflict: 'user_id' });
    await publishCard(named('Lola'));
    expect(upsert).toHaveBeenCalledTimes(2);
  });

  it('sends one request for two calls at once', async () => {
    await Promise.all([publishCard(named('Kiko')), publishCard(named('Kiko'))]);
    expect(upsert).toHaveBeenCalledTimes(1);
  });

  it('tries again after a failure, without throwing', async () => {
    answer = async () => ({ error: { message: 'relation "cards" does not exist' } });
    await publishCard(named('Kiko'));
    answer = async () => { throw new Error('Failed to fetch'); };
    await publishCard(named('Kiko'));
    answer = async () => ({ error: null });
    await publishCard(named('Kiko'));
    await publishCard(named('Kiko'));
    expect(upsert).toHaveBeenCalledTimes(3);
  });

  it('does not let a request that never ends hold back the next one', async () => {
    vi.useFakeTimers();
    answer = () => new Promise(() => {});
    void publishCard(named('Kiko'));
    const next = publishCard(named('Lola'));
    await vi.advanceTimersByTimeAsync(0);
    answer = async () => ({ error: null });
    await vi.advanceTimersByTimeAsync(10_000);
    await next;
    expect(upsert).toHaveBeenLastCalledWith(expect.objectContaining({ name: 'Lola' }), { onConflict: 'user_id' });
  });

  it('does nothing without an account', async () => {
    setStoreUser(null);
    await publishCard(named('Kiko'));
    expect(upsert).not.toHaveBeenCalled();
  });
});

describe('startCardSync', () => {
  it('waits for the workouts to be up, then sends the card', async () => {
    vi.stubGlobal('window', { addEventListener: vi.fn() });
    vi.stubGlobal('document', { addEventListener: vi.fn(), visibilityState: 'visible' });
    let up = false;
    setCloud({ upload: async () => { if (!up) throw new Error('offline'); return 'r1'; }, fetch: async () => undefined });
    writeLocal('gym', {}, { dirty: true });
    startCardSync(() => named('Kiko'));
    await flushPending();
    await new Promise((resolve) => setTimeout(resolve));
    expect(upsert).not.toHaveBeenCalled();
    up = true;
    await flushPending();
    await vi.waitFor(() => expect(upsert).toHaveBeenCalledTimes(1));
  });
});
