// Keeps the card friends see (card.ts) up to date in Supabase. It goes up after the workouts, so it never tells
// something the account does not have yet, and a failure stays silent: the next chance tries again.

import { cardFrom } from './card';
import { orTimeout, supabase } from './cloud';
import type { GymData } from './data';
import { currentStoreUser, onSyncChange, pendingNamespaces } from '../shared/storage';

// The last card this phone sent. Under the account's prefix, so signing out clears it (account.ts).
const sentKey = (user: string): string => `apps:u:${user}:card`;
let queue: Promise<void> = Promise.resolve();

async function send(data: GymData): Promise<void> {
  const user = currentStoreUser();
  if (!user || pendingNamespaces().includes('gym')) return;
  try {
    const card = cardFrom(data);
    const json = JSON.stringify(card);
    if (localStorage.getItem(sentKey(user)) === json) return;
    const { error } = await orTimeout(supabase().from('cards').upsert(card, { onConflict: 'user_id' }));
    if (!error && currentStoreUser() === user) localStorage.setItem(sentKey(user), json);
  } catch {
    // Offline or storage blocked.
  }
}

// One at a time, so an older card never lands after a newer one.
export function publishCard(data: GymData): Promise<void> {
  queue = queue.then(() => send(data));
  return queue;
}

export function startCardSync(getData: () => GymData): void {
  const publish = (): void => void publishCard(getData());
  onSyncChange(publish);
  window.addEventListener('online', publish);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') publish(); });
  publish();
}
