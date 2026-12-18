import { afterEach, describe, expect, it, vi } from 'vitest';
import { authError, changePassword, pullAll, setClientForTests } from './cloud';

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
    const rows = [{ namespace: 'gym', data: { n: 1 } }, { namespace: 'gym-settings', data: { theme: 'dark' } }];
    setClientForTests({ from: () => ({ select: async () => ({ data: rows, error: null }) }) } as never);
    const result = await pullAll(2500);
    expect(result).toEqual(new Map([['gym', { n: 1 }], ['gym-settings', { theme: 'dark' }]]));
  });

  it('says offline when the request fails', async () => {
    setClientForTests({ from: () => ({ select: async () => ({ data: null, error: { message: 'Failed to fetch' } }) }) } as never);
    await expect(pullAll(2500)).resolves.toBe('offline');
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
