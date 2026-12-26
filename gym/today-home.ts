// What «Entreno» opens with: the workout that comes next, the one under way or the one done today, and the other days
// under it. Pure; today-home-view.ts draws it.

import { activeRoutine, isBlankStart, nextDayId, type GymData, type RoutineDay, type Session } from './data';

export type HomeState =
  | { kind: 'blank' }
  | { kind: 'empty' }
  | { kind: 'going' | 'next'; day: RoutineDay }
  | { kind: 'done'; session: Session };

// A workout left open stops being under way this long after its last set, and waits among the other days.
const GOING_MS = 12 * 3_600_000;

const latest = <T>(items: T[], at: (item: T) => string): T | undefined =>
  items.reduce<T | undefined>((best, item) => (!best || at(item) > at(best) ? item : best), undefined);

export function goingDay(data: GymData, now: Date): RoutineDay | undefined {
  const routine = activeRoutine(data);
  const open = Object.values(data.drafts).filter((draft) => draft.routineId === routine.id && draft.lastSetAt !== undefined
    && now.getTime() - Date.parse(draft.lastSetAt) < GOING_MS
    && routine.days.some((day) => day.id === draft.dayId)
    && Object.values(draft.entries).flat().some((set) => set.done));
  const draft = latest(open, (item) => item.lastSetAt!);
  return draft && routine.days.find((day) => day.id === draft.dayId);
}

// The days from `index` on, going round.
const from = (days: RoutineDay[], index: number): RoutineDay[] => [...days.slice(index), ...days.slice(0, index)];

// The first day with exercises from the one whose turn it is.
function turnOf(data: GymData, now: Date): RoutineDay | undefined {
  const { days } = activeRoutine(data);
  return from(days, Math.max(0, days.findIndex((day) => day.id === nextDayId(data, now)))).find((day) => day.exercises.length > 0);
}

// With today's done, the one «Entreno» will open with tomorrow.
export const tomorrowDay = (data: GymData, now: Date): RoutineDay | undefined =>
  turnOf(data, new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1));

export function homeState(data: GymData, now: Date): HomeState {
  if (isBlankStart(data)) return { kind: 'blank' };
  const going = goingDay(data, now);
  if (going) return { kind: 'going', day: going };
  const today = latest(data.sessions.filter(({ date }) => new Date(date).toDateString() === now.toDateString()), ({ date }) => date);
  if (today) return { kind: 'done', session: today };
  const next = turnOf(data, now);
  return next ? { kind: 'next', day: next } : { kind: 'empty' };
}

export function otherDays(data: GymData, state: HomeState): RoutineDay[] {
  const routine = activeRoutine(data);
  if (state.kind === 'going' || state.kind === 'next') return routine.days.filter((day) => day.id !== state.day.id);
  if (state.kind !== 'done') return [];
  const done = state.session.routineId === routine.id ? routine.days.findIndex((day) => day.id === state.session.dayId) : -1;
  return from(routine.days, done + 1);
}
