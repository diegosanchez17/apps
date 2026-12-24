import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { currentStoreUser, readLocal, setMerger, setStoreUser, cloudVersion, writeLocal, pendingNamespaces } from '../shared/storage';
import { authError, changePassword, gymCloud, pullAll, pullChanges, setClientForTests } from './cloud';

afterEach(() => {
  setClientForTests(null);
  vi.useRealTimers();
});

describe('authError', () => {
  it('translates the messages of Supabase Auth', () => {
    expect(authError('Invalid login credentials')).toBe('Usuario o contraseña incorrectos');
    expect(authError('User already registered')).toBe('Ese usuario ya existe. Elige otro');
    expect(authError('Unable to validate email address: invalid format')).toBe('Ese usuario no vale. Usa letras, números, - o _');
    expect(authError('Email address "x@y.z" is invalid')).toBe('Ese usuario no vale. Usa letras, números, - o _');
    expect(authError('Password should be at least 8 characters.')).toBe('La contraseña necesita al menos 8 caracteres');
    expect(authError('Failed to fetch')).toBe('Sin conexión. Prueba otra vez');
    expect(authError('Something unexpected')).toBe('No se pudo. Prueba otra vez');
  });
});

describe('pullAll', () => {
  it('gives up after the time given when Supabase does not answer', async () => {
    vi.useFakeTimers();
    setClientForTests({ from: () => ({ select: () => new Promise(() => {}) }) } as never);
    const result = pullAll(2500);
    await vi.advanceTimersByTimeAsync(2500);
    await expect(result).resolves.toBe('timeout');
  });

  it('returns the rows of the account by store', async () => {
    const rows = [{ namespace: 'gym', data: { n: 1 }, updated_at: 't1' }, { namespace: 'gym-settings', data: { theme: 'dark' }, updated_at: 't2' }];
    setClientForTests({ from: () => ({ select: async () => ({ data: rows, error: null }) }) } as never);
    const result = await pullAll(2500);
    expect(result).toEqual(new Map([['gym', { data: { n: 1 }, rev: 't1' }], ['gym-settings', { data: { theme: 'dark' }, rev: 't2' }]]));
  });

  it('says offline when the request fails', async () => {
    setClientForTests({ from: () => ({ select: async () => ({ data: null, error: { message: 'Failed to fetch' } }) }) } as never);
    await expect(pullAll(2500)).resolves.toBe('offline');
  });
});

// The table as PostgREST serves it: filters, one row per store, and a new time on each write.
function fakeTable(rows: Record<string, { data: unknown; updated_at: string }> = {}) {
  let clock = 0;
  const log: string[] = [];
  const query = (kind: 'select' | 'insert' | 'update', body?: { namespace?: string; data?: unknown }) => {
    const filters: Record<string, string> = {};
    const run = () => {
      log.push(kind);
      if (kind === 'insert') {
        if (rows[body!.namespace!]) return { data: null, error: { code: '23505', message: 'duplicate key' } };
        rows[body!.namespace!] = { data: body!.data, updated_at: `new${++clock}` };
        return { data: [{ namespace: body!.namespace, ...rows[body!.namespace!] }], error: null };
      }
      const found = Object.entries(rows).map(([namespace, row]) => ({ namespace, ...row }))
        .filter((row) => Object.entries(filters).every(([key, value]) => (row as Record<string, unknown>)[key] === value));
      if (kind === 'update') for (const row of found) { row.updated_at = `new${++clock}`; rows[row.namespace] = { data: body!.data, updated_at: row.updated_at }; }
      return { data: found, error: null };
    };
    const chain = { select: () => chain, eq: (key: string, value: string) => { filters[key] = value; return chain; },
      then: (resolve: (value: unknown) => unknown) => Promise.resolve(run()).then(resolve) };
    return chain;
  };
  setClientForTests({ from: () => ({ select: () => query('select'), insert: (body: never) => query('insert', body), update: (body: never) => query('update', body) }) } as never);
  return { rows, log };
}

describe('gymCloud', () => {
  it('goes only over the version it knows', async () => {
    const { rows } = fakeTable({ gym: { data: { n: 1 }, updated_at: 't1' } });
    await expect(gymCloud.upload('gym', { n: 2 }, 'old')).resolves.toBeNull();
    expect(rows.gym.data).toEqual({ n: 1 });
    await expect(gymCloud.upload('gym', { n: 2 }, 't1')).resolves.toBe('new1');
    expect(rows.gym.data).toEqual({ n: 2 });
  });
  it('without a known version, only creates the row', async () => {
    const { rows } = fakeTable({ gym: { data: { n: 1 }, updated_at: 't1' } });
    await expect(gymCloud.upload('gym', { n: 2 }, undefined)).resolves.toBeNull();
    expect(rows.gym.data).toEqual({ n: 1 });
    await expect(gymCloud.upload('gym-settings', { theme: 'dark' }, undefined)).resolves.toBe('new1');
  });
  it('fails, to be tried again, when the server says no', async () => {
    const refuse = { eq: () => refuse, select: async () => ({ data: null, error: { code: '42501', message: 'permission denied' } }) };
    setClientForTests({ from: () => ({ update: () => refuse, insert: () => refuse }) } as never);
    await expect(gymCloud.upload('gym', {}, 't1')).rejects.toThrow('permission denied');
    await expect(gymCloud.upload('gym', {}, undefined)).rejects.toThrow('permission denied');
  });
  it('fetches one store with its version', async () => {
    fakeTable({ gym: { data: { n: 1 }, updated_at: 't1' }, 'gym-settings': { data: {}, updated_at: 't2' } });
    await expect(gymCloud.fetch('gym')).resolves.toEqual({ data: { n: 1 }, rev: 't1' });
    await expect(gymCloud.fetch('gym-games')).resolves.toBeUndefined();
  });
});

describe('pullChanges', () => {
  const map = new Map<string, string>();
  beforeEach(() => {
    map.clear();
    vi.stubGlobal('localStorage', { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => { map.set(k, v); }, removeItem: (k: string) => { map.delete(k); } });
    setMerger((_ns, _base, mine, theirs) => ({ ...(theirs as object), ...(mine as object) }));
    setStoreUser('a');
  });
  afterEach(() => { setStoreUser(null); vi.unstubAllGlobals(); });

  it('downloads only what changed since', async () => {
    const { rows, log } = fakeTable({ gym: { data: { n: 1 }, updated_at: 't1' }, 'gym-settings': { data: { theme: 'dark' }, updated_at: 't1' } });
    await pullChanges();
    expect(readLocal('gym')).toEqual({ n: 1 });
    log.length = 0;
    await pullChanges();
    expect(log).toEqual(['select']);
    rows.gym = { data: { n: 2 }, updated_at: 't2' };
    log.length = 0;
    await pullChanges();
    expect(log).toEqual(['select', 'select']);
    expect(readLocal('gym')).toEqual({ n: 2 });
    expect(cloudVersion('gym')).toBe('t2');
  });
  it('joins it with what is waiting to go up', async () => {
    fakeTable({ gym: { data: { a: 1 }, updated_at: 't1' } });
    writeLocal('gym', { b: 1 }, { dirty: true });
    await pullChanges();
    expect(readLocal('gym')).toEqual({ a: 1, b: 1 });
    expect(pendingNamespaces()).toEqual(['gym']);
  });
  it('drops an answer that arrives once another account is in', async () => {
    fakeTable({ gym: { data: { n: 1 }, updated_at: 't1' } });
    const pulling = pullChanges();
    setStoreUser('b');
    await pulling;
    expect(currentStoreUser()).toBe('b');
    expect(readLocal('gym')).toBeUndefined();
  });
  it('without a connection, everything stays as it was', async () => {
    writeLocal('gym', { n: 1 }, { dirty: false });
    setClientForTests({ from: () => ({ select: async () => ({ data: null, error: { message: 'Failed to fetch' } }) }) } as never);
    await expect(pullChanges()).resolves.toBeUndefined();
    expect(readLocal('gym')).toEqual({ n: 1 });
  });
});

describe('changePassword', () => {
  const fakeAuth = (rightPassword: string) => {
    const calls = { signIn: [] as unknown[], update: [] as unknown[] };
    const auth = {
      getSession: async () => ({ data: { session: { user: { email: 'ana@diegosanchez17.github.io' } } }, error: null }),
      signInWithPassword: async (credentials: { email: string; password: string }) => {
        calls.signIn.push(credentials);
        return credentials.password === rightPassword ? { data: {}, error: null } : { data: {}, error: { message: 'Invalid login credentials' } };
      },
      updateUser: async (attributes: unknown) => { calls.update.push(attributes); return { data: {}, error: null }; },
    };
    setClientForTests({ auth } as never);
    return calls;
  };

  it('asks for the current password first', async () => {
    const calls = fakeAuth('vieja-123');
    await expect(changePassword('', 'nueva-456')).resolves.toBe('Escribe tu contraseña actual');
    expect(calls.signIn).toEqual([]);
  });

  it('checks the new one before asking Supabase', async () => {
    const calls = fakeAuth('vieja-123');
    await expect(changePassword('vieja-123', 'corta')).resolves.toBe('La contraseña nueva necesita al menos 8 caracteres');
    await expect(changePassword('vieja-123', 'vieja-123')).resolves.toBe('La nueva tiene que ser distinta de la actual');
    expect(calls.signIn).toEqual([]);
  });

  it('does not change it when the current one is wrong', async () => {
    const calls = fakeAuth('vieja-123');
    await expect(changePassword('otra-cosa', 'nueva-456')).resolves.toBe('La contraseña actual no es correcta');
    expect(calls.update).toEqual([]);
  });

  it('changes it once the current one is right', async () => {
    const calls = fakeAuth('vieja-123');
    await expect(changePassword('vieja-123', 'nueva-456')).resolves.toBeNull();
    expect(calls.signIn).toEqual([{ email: 'ana@diegosanchez17.github.io', password: 'vieja-123' }]);
    expect(calls.update).toEqual([{ password: 'nueva-456' }]);
  });
});
