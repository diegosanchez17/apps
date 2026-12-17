// The level of the Minimi: it goes up with the workouts saved, so it needs nothing of its own in the data.

// Workouts from one level to the next: one, two, three… and from there on always the same, about two weeks' worth.
const MAX_STEP = 8;
const stepFrom = (level: number): number => Math.min(level, MAX_STEP);

const RANKS: readonly [from: number, name: string][] = [
  [30, 'Leyenda'], [20, 'De acero'], [15, 'De hierro'], [10, 'Imparable'], [7, 'Constante'], [4, 'En marcha'], [2, 'Calentando'], [1, 'Empezando'],
];

export interface Level {
  level: number;
  rank: string;
  // Workouts done within this level, and how many it takes.
  done: number;
  needed: number;
}

export function levelFor(workouts: number): Level {
  let level = 1;
  let done = workouts;
  while (done >= stepFrom(level)) done -= stepFrom(level++);
  return { level, rank: RANKS.find(([from]) => level >= from)![1], done, needed: stepFrom(level) };
}
