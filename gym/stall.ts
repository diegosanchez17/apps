// An exercise that has stopped going up: the last workouts of it with the same weight and no more reps. It is worth
// saying, with what usually gets it moving again: a lighter day, or another exercise.

import type { GymData, SetLog } from './data';
import { parseNumber, progressMode, type ProgressMode } from './progress';

// Workouts of the exercise in a row without going up before the app says so: about a month, once a week.
export const STALLED_AFTER = 4;

export interface Stall {
  // Workouts since the best with this weight, that one included.
  count: number;
  mode: ProgressMode;
  // The kilos it is stuck on (the help, in assisted ones); 0 with the body's own weight.
  weight: number;
}

// What a workout left of the exercise: its working weight and every rep done.
function effortOf(sets: readonly SetLog[] | undefined, mode: ProgressMode): { weight: number; reps: number } | undefined {
  const done = (sets ?? []).map((set) => ({ weight: parseNumber(set.weight) || 0, reps: parseNumber(set.reps) || 0 })).filter(({ reps }) => reps > 0);
  if (!done.length) return undefined;
  const weights = done.map(({ weight }) => weight);
  return { weight: mode === 'time' ? 0 : mode === 'assisted' ? Math.min(...weights) : Math.max(...weights), reps: done.reduce((sum, { reps }) => sum + reps, 0) };
}

// Changing the weight, up or down, starts the count again: something is being tried already.
export function stallOf(data: GymData, exerciseId: string): Stall | undefined {
  const mode = progressMode(data, exerciseId);
  const efforts = data.sessions.flatMap((session) => effortOf(session.entries[exerciseId], mode) ?? []);
  const weight = efforts.at(-1)?.weight;
  if (weight === undefined) return undefined;
  let from = efforts.length - 1;
  while (from > 0 && efforts[from - 1].weight === weight) from--;
  const same = efforts.slice(from);
  const best = Math.max(...same.map(({ reps }) => reps));
  const count = same.length - same.findIndex(({ reps }) => reps === best);
  return count >= STALLED_AFTER ? { count, mode, weight } : undefined;
}

// Today some set has another weight: there is nothing left to say.
export const isTryingOther = (sets: readonly SetLog[], stall: Stall): boolean =>
  sets.some((set) => set.weight.trim() !== '' && parseNumber(set.weight) !== stall.weight);

const KG_TEXT = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2, useGrouping: false });

// About a tenth less, in steps the gym has and one of them at least; more help, in assisted ones. Undefined when there
// is nothing lighter.
export function lighterWeight(weight: number, step: number, assisted = false): string | undefined {
  if (!(weight > 0)) return undefined;
  const steps = (kilos: number): number => Number((kilos / step).toFixed(6));
  const next = assisted ? Math.max(weight + step, Math.ceil(steps(weight * 1.1)) * step) : Math.min(weight - step, Math.floor(steps(weight * 0.9)) * step);
  return next > 0 ? KG_TEXT.format(next) : undefined;
}

// The sets still to do today, each a little lighter than the one of last time in its place. Gives how they were, to undo it.
export function lightenSets(sets: SetLog[], previousAt: (index: number) => SetLog | undefined, step: number, assisted = false): string[] {
  const before = sets.map((set) => set.weight);
  sets.forEach((set, index) => {
    const lighter = lighterWeight(parseNumber(previousAt(index)?.weight ?? ''), step, assisted);
    if (!set.done && lighter) set.weight = lighter;
  });
  return before;
}
