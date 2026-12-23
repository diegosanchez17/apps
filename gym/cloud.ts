// The gym's account in Supabase: sign-in and the upload/download of its stores (one row per store).
// Only the public key lives in the app; Row Level Security (supabase/schema.sql) keeps each person to their rows.

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { flushPending, setUploader, type Uploader } from '../shared/storage';
import { SYNCED, type SyncedNs } from '../shared/sync';

const TABLE = 'user_stores';

let client: SupabaseClient | null = null;

export const isConfigured = (): boolean => !!(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY);

// Created on first use, so modules (and tests) can import this file without the project's settings.
export function supabase(): SupabaseClient {
  client ??= createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY);
  return client;
}

// Gives up on a request that never ends (bad wifi, a session Supabase keeps trying to renew): it rejects, as a failed
// one does, so nothing on screen waits for it for ever.
export function orTimeout<T>(work: PromiseLike<T>, timeoutMs = 10_000): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error('timeout')), timeoutMs); });
  return Promise.race([work, late]).finally(() => clearTimeout(timer));
}

export function setClientForTests(fake: SupabaseClient | null): void {
  client = fake;
}

// Every store of the account, or why not: Supabase took longer than `timeoutMs` or could not be reached.
export async function pullAll(timeoutMs: number): Promise<Map<SyncedNs, unknown> | 'timeout' | 'offline'> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return 'offline';
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<'timeout'>((resolve) => { timer = setTimeout(() => resolve('timeout'), timeoutMs); });
  const request = (async () => {
    try {
      // In this order on purpose: the offline worker of earlier versions may still be in charge the first time this one
      // opens, and it answers «namespace, data» with the copy it kept from the time before.
      const { data, error } = await supabase().from(TABLE).select('data, namespace');
      if (error || !data) return 'offline' as const;
      const rows = new Map<SyncedNs, unknown>();
      for (const row of data as { namespace: string; data: unknown }[]) {
        if ((SYNCED as readonly string[]).includes(row.namespace)) rows.set(row.namespace as SyncedNs, row.data);
      }
      return rows;
    } catch {
      return 'offline' as const;
    }
  })();
  try {
    return await Promise.race([request, late]);
  } finally {
    clearTimeout(timer);
  }
}

export const upload: Uploader = async (namespace, data) => {
  const { error } = await supabase().from(TABLE).upsert({ namespace, data }, { onConflict: 'user_id,namespace' });
  if (error) throw new Error(error.message);
};

// Uploads go to Supabase from now on; whatever waits is retried when the connection or the app comes back.
export function startSync(): void {
  setUploader(upload);
  window.addEventListener('online', () => void flushPending());
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void flushPending();
  });
  void flushPending();
}

export function authError(message: string): string {
  const text = message.toLowerCase();
  if (text.includes('invalid login credentials')) return 'Usuario o contraseña incorrectos';
  if (text.includes('already registered') || text.includes('already been registered')) return 'Ese usuario ya existe. Elige otro';
  if (text.includes('email') && (text.includes('invalid') || text.includes('validate'))) return 'Ese usuario no vale. Usa letras, números, - o _';
  if (text.includes('password') && (text.includes('at least') || text.includes('weak'))) return 'La contraseña necesita al menos 8 caracteres';
  if (text.includes('fetch') || text.includes('network')) return 'Sin conexión. Prueba otra vez';
  return 'No se pudo. Prueba otra vez';
}

// As in most apps, the current password first. Supabase does not ask for it, so it is checked by signing in
// again with it (same account, so the session just renews); only then the new one is saved.
// Gives the message to show, or null once it is changed.
export async function changePassword(current: string, next: string, minLength = 8): Promise<string | null> {
  if (!current) return 'Escribe tu contraseña actual';
  if (next.length < minLength) return `La contraseña nueva necesita al menos ${minLength} caracteres`;
  if (next === current) return 'La nueva tiene que ser distinta de la actual';
  try {
    const email = (await supabase().auth.getSession()).data.session?.user.email;
    if (!email) return 'Vuelve a entrar y prueba otra vez';
    const check = await supabase().auth.signInWithPassword({ email, password: current });
    if (check.error) return check.error.message.toLowerCase().includes('invalid login credentials') ? 'La contraseña actual no es correcta' : authError(check.error.message);
    const { error } = await supabase().auth.updateUser({ password: next });
    return error ? authError(error.message) : null;
  } catch (failure) {
    return authError(String((failure as Error)?.message ?? failure));
  }
}
