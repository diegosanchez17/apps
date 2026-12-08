// Which exercise the workout screen keeps open, and which set comes next. Pure, so it is tested on its own.

type Logged = { done: boolean };

const complete = (sets: Logged[] | undefined): boolean => !!sets && sets.length > 0 && sets.every((set) => set.done);

// The one the user tapped, while it is still in this day; otherwise the first not yet complete.
export function openExercise(order: string[], entries: Record<string, Logged[] | undefined>, chosen?: string): string | undefined {
  if (chosen && order.includes(chosen)) return chosen;
  return order.find((id) => !complete(entries[id]));
}

// The first set still to do, or -1 when they are all done.
export function nextSet(sets: Logged[]): number {
  return sets.findIndex((set) => !set.done);
}

// After finishing `from`: the next incomplete exercise below it, wrapping round to the top; undefined when none is left.
export function nextPending(order: string[], entries: Record<string, Logged[] | undefined>, from: string): string | undefined {
  const start = order.indexOf(from);
  for (let step = 1; step < order.length; step++) {
    const id = order[(start + step) % order.length];
    if (!complete(entries[id])) return id;
  }
  return undefined;
}
