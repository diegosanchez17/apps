import { afterEach, describe, expect, it, vi } from 'vitest';
import { authError, pullAll, setClientForTests } from './cloud';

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
