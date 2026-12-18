// Leaves this phone's copy of a person's stores ready before the app loads: their keys, the data from before the
// login (once per phone), and what the cloud holds. DOM-free so it can be unit-tested.

import { pendingNamespaces, setStoreUser, writeLocal } from '../shared/storage';
import { legacyPlan, resolveOnStart, SYNCED, type SyncedNs } from '../shared/sync';

const MIGRATED_KEY = 'apps:migrated';
const legacyKey = (ns: SyncedNs): string => `apps:${ns}`;

// 'needs-cloud': this phone never got the account from the cloud and cannot now. Starting anyway would open the
// seed data, which the first save would upload over the whole account; the person has to retry with a connection.
export async function prepareUser(userId: string, pull: () => Promise<Map<SyncedNs, unknown> | 'timeout' | 'offline'>): Promise<'ready' | 'needs-cloud'> {
  setStoreUser(userId);
  const pulledKey = `apps:u:${userId}:pulled`;
  const remote = await pull();
  // Without the cloud's answer it is unknown whether the account is empty: the old data waits for the next start.
  if (!(remote instanceof Map)) return localStorage.getItem(pulledKey) !== null ? 'ready' : 'needs-cloud';

  const legacy = SYNCED.filter((ns) => localStorage.getItem(legacyKey(ns)) !== null);
  const plan = legacyPlan({ migrated: localStorage.getItem(MIGRATED_KEY) !== null, hasLegacy: legacy.length > 0, remoteEmpty: remote.size === 0 });
  if (plan !== 'nothing') {
    for (const ns of legacy) {
      const raw = localStorage.getItem(legacyKey(ns))!;
      if (plan === 'copy-up') {
        try { writeLocal(ns, JSON.parse(raw), { dirty: true }); } catch { /* Unreadable: left archived. */ }
      }
      localStorage.setItem(`apps:legacy:${ns}`, raw);
      localStorage.removeItem(legacyKey(ns));
    }
  }
  localStorage.setItem(MIGRATED_KEY, new Date().toISOString());

  const pending = pendingNamespaces();
  for (const ns of SYNCED) {
    const action = resolveOnStart(pending.includes(ns), remote.has(ns) ? { data: remote.get(ns) } : undefined);
    if (action === 'take-remote') writeLocal(ns, remote.get(ns), { dirty: false });
    // Pending changes stay as they are and go up with the next flush (startSync).
  }
  localStorage.setItem(pulledKey, new Date().toISOString());
  return 'ready';
}

// Who the app opens for. Offline, or when the session check is slow or cannot reach Supabase, the person who was
// signed in on this phone goes in with its copy (Supabase refreshes the session once back online). A session
// refused online (revoked, signed out elsewhere) asks to sign in again.
export function startDecision(state: {
  online: boolean;
  knownUser: string | null;
  session: { userId: string } | null | 'timeout';
  retryable: boolean;
}): { enter: string } | 'login' {
  if (state.session && state.session !== 'timeout') return { enter: state.session.userId };
  if (state.knownUser && (!state.online || state.session === 'timeout' || state.retryable)) return { enter: state.knownUser };
  return 'login';
}
