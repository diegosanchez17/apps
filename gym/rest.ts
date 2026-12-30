// The rest under way, kept on this phone: phones reload an app left in the background, and its countdown went with it.

import { createStore } from '../shared/storage';

export interface Rest {
  endsAt: number;
  // In seconds, with what was added to it.
  total: number;
  // The workout it belongs to.
  workout: string;
}

const store = createStore<Partial<Rest> | null>('gym-rest', {});

export const keepRest = (rest: Rest): void => store.save(rest);
export const dropRest = (): void => store.save({});

// The one to go on with, if it is still running and its workout is one of those under way.
export function keptRest(underWay: ReadonlySet<string>, now: number): Rest | undefined {
  const { endsAt, total, workout } = store.load() ?? {};
  if (typeof endsAt !== 'number' || typeof total !== 'number' || !workout || !underWay.has(workout)) return undefined;
  const left = endsAt - now;
  // More than the whole rest: the clock of the phone was moved.
  return left > 0 && left <= total * 1000 ? { endsAt, total, workout } : undefined;
}
