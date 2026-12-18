// Rules for syncing the gym's stores with the account in Supabase. Pure, so they can be unit-tested.

// The stores that travel with the account. «gym-today» and the opening-screen drawing belong to each phone.
export const SYNCED = ['gym', 'gym-settings', 'gym-games', 'gym-arcade-best', 'gym-medals-seen'] as const;
export type SyncedNs = typeof SYNCED[number];

// On start, per store: changes made here and not uploaded yet win (they are newer than anything this phone
// downloaded); otherwise the cloud copy wins, since another phone may have changed it.
export function resolveOnStart(dirty: boolean, remote: { data: unknown } | undefined): 'push' | 'take-remote' | 'keep' {
  if (dirty) return 'push';
  return remote ? 'take-remote' : 'keep';
}

// Data from before the login goes up only once per phone, and only into an empty account: a friend who later
// signs in on this phone never gets someone else's workouts.
export function legacyPlan(opts: { migrated: boolean; hasLegacy: boolean; remoteEmpty: boolean }): 'copy-up' | 'archive-only' | 'nothing' {
  if (opts.migrated || !opts.hasLegacy) return 'nothing';
  return opts.remoteEmpty ? 'copy-up' : 'archive-only';
}
