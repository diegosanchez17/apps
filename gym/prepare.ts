// Leaves this phone's copy of a person's stores ready before the app loads: their keys, the data from before the
// login (once per phone), and what the cloud holds. DOM-free so it can be unit-tested.

import { pendingNamespaces, setStoreUser, writeLocal } from '../shared/storage';
import { legacyPlan, resolveOnStart, SYNCED, type SyncedNs } from '../shared/sync';

const MIGRATED_KEY = 'apps:migrated';
const legacyKey = (ns: SyncedNs): string => `apps:${ns}`;

export async function prepareUser(userId: string, pull: () => Promise<Map<SyncedNs, unknown> | 'timeout' | 'offline'>): Promise<void> {
  setStoreUser(userId);
  const remote = await pull();
  // Without the cloud's answer it is unknown whether the account is empty: the old data waits for the next start.
  if (!(remote instanceof Map)) return;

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
}
