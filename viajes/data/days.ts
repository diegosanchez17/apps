import { dateRange } from './dates';

export interface DaySyncPlan {
  create: string[];      // Dates in the range with no day yet.
  removeEmpty: string[]; // Ids of dated days outside the range with no content: safe to delete.
  conflicts: string[];   // Ids of dated days outside the range with content: ask before deleting.
}

// Undated days (added by hand) are never touched by a date change.
export function planDaySync(days: { id: string; date?: string }[], filled: Set<string>, start: string, end: string): DaySyncPlan {
  const range = dateRange(start, end);
  const inRange = new Set(range);
  const existing = new Set(days.map((day) => day.date).filter(Boolean));
  const outside = days.filter((day) => day.date && !inRange.has(day.date));
  return {
    create: range.filter((date) => !existing.has(date)),
    removeEmpty: outside.filter((day) => !filled.has(day.id)).map((day) => day.id),
    conflicts: outside.filter((day) => filled.has(day.id)).map((day) => day.id),
  };
}
