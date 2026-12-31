// The sums behind − and + of the set under way: what the figures show and where each touch takes them.

import type { SetLog } from './data';
import { parseNumber } from './progress';

// Kilos as the app writes them, without the dust of binary fractions (0.1 + 0.2).
const clean = (kilos: number): string => String(Number(kilos.toFixed(2))).replace('.', ',');

const numberIn = (text: string): number => (text.trim() ? parseNumber(text) || 0 : 0);

// Under the first step there is no weight (''), never «0»; an assisted exercise does have a 0, which is no help at all.
export function stepWeight(text: string, by: 1 | -1, step: number, assisted: boolean): string {
  if (by < 0 && !text.trim()) return '';
  const next = numberIn(text) + by * step;
  if (next > 0) return clean(next);
  return assisted ? '0' : '';
}

// Seconds go five at a time.
export function stepReps(text: string, by: 1 | -1, timed = false): string {
  const next = Math.round(numberIn(text)) + by * (timed ? 5 : 1);
  return next > 0 ? String(next) : '';
}

// The figures of a set: its own and, only where it has none yet, last time's. Once done, they are what was done.
export const shownSet = (set: SetLog, previous: SetLog | undefined): { weight: string; reps: string } =>
  (set.done ? { weight: set.weight, reps: set.reps } : { weight: set.weight || previous?.weight || '', reps: set.reps || previous?.reps || '' });
