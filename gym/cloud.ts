// The gym's account in Supabase: sign-in and the upload/download of its stores (one row per store).
// Only the public key lives in the app; Row Level Security (supabase/schema.sql) keeps each person to their rows.

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { adoptCloud, cloudVersion, currentStoreUser, flushPending, setCloud, watchOtherTabs, type Cloud, type CloudRow } from '../shared/storage';
import { SYNCED, type SyncedNs } from '../shared/sync';

const TABLE = 'user_stores';
const UPLOAD_TIMEOUT_MS = 20_000;
// Postgres's code for a row that is already there.
const DUPLICATE = '23505';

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

let hasPulled = false;

// Every store of the account with its version (when it was saved), or why not: Supabase took longer than `timeoutMs` or could not be reached.
export async function pullAll(timeoutMs: number): Promise<Map<SyncedNs, CloudRow> | 'timeout' | 'offline'> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return 'offline';
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<'timeout'>((resolve) => { timer = setTimeout(() => resolve('timeout'), timeoutMs); });
  const request = (async () => {
    try {
      // In this order on purpose: the offline worker of earlier versions may still be in charge the first time this one
      // opens, and it answers «namespace, data» with the copy it kept from the time before.
      const { data, error } = await supabase().from(TABLE).select('data, namespace, updated_at');
      if (error || !data) return 'offline' as const;
      const rows = new Map<SyncedNs, CloudRow>();
      for (const row of data as { namespace: string; data: unknown; updated_at: string }[]) {
        if ((SYNCED as readonly string[]).includes(row.namespace)) rows.set(row.namespace as SyncedNs, { data: row.data, rev: row.updated_at });
      }
      return rows;
    } catch {
      return 'offline' as const;
    }
  })();
  try {
    const answer = await Promise.race([request, late]);
    if (answer instanceof Map) hasPulled = true;
    return answer;
  } finally {
    clearTimeout(timer);
  }
}

export const gymCloud: Cloud = {
  // The filter by version and the write are one single step in Postgres, so two phones cannot both go over the same one.
  async upload(namespace, data, rev) {
    const table = supabase().from(TABLE);
    const { data: rows, error } = await orTimeout<{ data: { updated_at: string }[] | null; error: { code?: string; message: string } | null }>(rev === undefined
      ? table.insert({ namespace, data }).select('updated_at')
      : table.update({ data }).eq('namespace', namespace).eq('updated_at', rev).select('updated_at'), UPLOAD_TIMEOUT_MS);
    if (error && !(rev === undefined && error.code === DUPLICATE)) throw new Error(error.message);
    return rows?.[0]?.updated_at ?? null;
  },
  async fetch(namespace) {
    const { data, error } = await orTimeout(supabase().from(TABLE).select('data, updated_at').eq('namespace', namespace), UPLOAD_TIMEOUT_MS);
    if (error) throw new Error(error.message);
    const row = data[0] as { data: unknown; updated_at: string } | undefined;
    return row && { data: row.data, rev: row.updated_at };
  },
};

// Brings what other phones have saved since; asking costs a few bytes when there is nothing new.
export async function pullChanges(): Promise<void> {
  const user = currentStoreUser();
  if (!user) return;
  try {
    const { data } = await orTimeout(supabase().from(TABLE).select('updated_at, namespace'));
    for (const row of (data ?? []) as { namespace: string; updated_at: string }[]) {
      const namespace = SYNCED.find((ns) => ns === row.namespace);
      if (currentStoreUser() !== user) return;
      if (!namespace || row.updated_at === cloudVersion(namespace)) continue;
      const known = cloudVersion(namespace);
      const fresh = await gymCloud.fetch(namespace);
      // An upload may have got ahead meanwhile: this answer would take the phone back to before it.
      if (fresh && currentStoreUser() === user && cloudVersion(namespace) === known) adoptCloud(namespace, fresh);
    }
  } catch {
    // Offline: on the next return to the app.
  }
}

async function catchUp(): Promise<void> {
  await flushPending();
  await pullChanges();
}

// Uploads go to Supabase from now on. When the connection or the app comes back, whatever waits goes up and what other
// phones saved comes down: an app left open for hours goes on from the latest.
export function startSync(): void {
  setCloud(gymCloud);
  watchOtherTabs();
  window.addEventListener('online', () => void catchUp());
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void catchUp();
  });
  // Opened with this phone's copy because the cloud was slow: what is new comes in as soon as it answers.
  void (hasPulled ? flushPending() : catchUp());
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
