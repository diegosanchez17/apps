// «Tus ejercicios» of the exercise bank: the ones last opened there, then the ones of the active routine.
// The recently viewed live on this device only, under the account's prefix, so signing out clears them.

import { currentStoreUser } from '../shared/storage';
import { bankForDef, type BankExercise, type BankIndex } from './bank';
import { activeRoutine, type GymData } from './data';

export const RECENT_MAX = 12;

const recentKey = (user: string): string => `apps:u:${user}:bank-recent`;

export const pushRecent = (list: string[], id: string, max = RECENT_MAX): string[] =>
  [id, ...list.filter((other) => other !== id)].slice(0, max);

export function readRecent(): string[] {
  const user = currentStoreUser();
  if (!user) return [];
  try {
    const value: unknown = JSON.parse(localStorage.getItem(recentKey(user)) ?? '[]');
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export function rememberViewed(id: string): void {
  const user = currentStoreUser();
  if (!user) return;
  try {
    localStorage.setItem(recentKey(user), JSON.stringify(pushRecent(readRecent(), id)));
  } catch {
    // Storage full or blocked: the carousel just won't remember this one.
  }
}

export function yourExercises(data: GymData, index: BankIndex, recent: string[], max = RECENT_MAX): BankExercise[] {
  const routine = activeRoutine(data).days.flatMap((day) => day.exercises)
    .map((item) => data.exercises[item.exerciseId])
    .map((def) => (def ? bankForDef(def, index) : undefined));
  const seen = new Set<string>();
  const out: BankExercise[] = [];
  for (const exercise of [...recent.map((id) => index.byId.get(id)), ...routine]) {
    if (!exercise || seen.has(exercise.id)) continue;
    seen.add(exercise.id);
    out.push(exercise);
    if (out.length === max) break;
  }
  return out;
}
