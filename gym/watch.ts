// The stopwatch of a set done by time (gym/timed.ts): a few seconds to get into place and then it counts up until it is
// stopped. Pure: it is told the time.

import { goalSeconds } from './timed';

export const READY_SECONDS = 5;
// What fits where the seconds are written (cleanNumber, session-form.ts).
const MOST_SECONDS = 999;

export interface Watch {
  workout: string;
  exerciseId: string;
  index: number;
  // When it starts counting; before that, there is time to get into place.
  from: number;
}

export const startWatch = (workout: string, exerciseId: string, index: number, now: number): Watch =>
  ({ workout, exerciseId, index, from: now + READY_SECONDS * 1000 });

// The seconds held; below 0, those left to start.
export const watchSeconds = (watch: Pick<Watch, 'from'>, now: number): number =>
  Math.min(MOST_SECONDS, Math.floor((now - watch.from) / 1000));

// Whether something is to be told between two readings: it starts to count, or gets to the goal (to each end of a range).
export const isMark = (goal: string, before: number, after: number): boolean =>
  [0, ...goalSeconds(goal)].some((mark) => before < mark && mark <= after);
