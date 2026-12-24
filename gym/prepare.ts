// Leaves this phone's copy of a person's stores ready before the app loads: their keys, the data from before the
// login (once per phone), and what the cloud holds. DOM-free so it can be unit-tested.

import { adoptCloud, setMerger, setStoreUser, writeLocal, type CloudRow } from '../shared/storage';
import { legacyPlan, SYNCED, type SyncedNs } from '../shared/sync';

const MIGRATED_KEY = 'apps:migrated';
const legacyKey = (ns: SyncedNs): string => `apps:${ns}`;

// 'needs-cloud': this phone never got the account from the cloud and cannot now. Starting anyway would open the
// seed data, which the first save would upload over the whole account; the person has to retry with a connection.
export async function prepareUser(userId: string, pull: () => Promise<Map<SyncedNs, CloudRow> | 'timeout' | 'offline'>): Promise<'ready' | 'needs-cloud'> {
  setStoreUser(userId);
  const pulledKey = `apps:u:${userId}:pulled`;
  // A chunk it shares with main.ts, so the sign-in screen does not wait for the whole data model.
  const [remote, { mergeStore }] = await Promise.all([pull(), import('./store-merge')]);
  setMerger(mergeStore);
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

  // What is waiting here to go up is joined with it, and goes up with the next flush (startSync).
  for (const [ns, row] of remote) adoptCloud(ns, row);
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
