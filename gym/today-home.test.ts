import { describe, expect, it } from 'vitest';
import { draftKey, migrate, type GymData, type RoutineDay, type Session } from './data';
import { goingDay, homeState, otherDays, tomorrowDay } from './today-home';

const NOW = new Date(2026, 11, 24, 19, 0);
const HOUR = 3_600_000;
const ago = (ms: number): string => new Date(NOW.getTime() - ms).toISOString();

const day = (id: string, exercises = 1): RoutineDay => ({
  id, name: id, focus: '', color: '#eab308',
  exercises: Array.from({ length: exercises }, (_, i) => ({ exerciseId: `${id}-${i}`, sets: 2, reps: '8', restSeconds: 90 })),
});
const session = (dayId: string, date: string): Session => ({ id: `${dayId}-${date}`, date, routineId: 'r', dayId, entries: {} });

function gym(days = [day('uno'), day('dos'), day('tres'), day('cuatro')], sessions: Session[] = []): GymData {
  return migrate({ version: 2, routines: [{ id: 'r', name: 'R', createdAt: ago(1e10), days }], activeRoutineId: 'r', exercises: {}, sessions });
}
// A workout left open: its sets ticked, and how long ago the last one was.
function open(data: GymData, dayId: string, done: number, lastMs?: number): void {
  data.drafts[draftKey('r', dayId)] = {
    ...session(dayId, ago(lastMs ?? 0)), ...(lastMs !== undefined && { startedAt: ago(lastMs), lastSetAt: ago(lastMs) }),
    entries: { [`${dayId}-0`]: [{ weight: '40', reps: '8', done: done > 0 }, { weight: '', reps: '', done: done > 1 }] },
  };
}
const ids = (days: RoutineDay[]): string[] => days.map(({ id }) => id);

describe('What «Entreno» opens with', () => {
  it('asks for a routine when there is none, and for exercises when it has none', () => {
    expect(homeState(migrate({}), NOW)).toEqual({ kind: 'blank' });
    expect(homeState(gym([day('uno', 0), day('dos', 0)], [session('uno', ago(1e9))]), NOW)).toEqual({ kind: 'empty' });
  });

  it('offers the day after the last one trained, the first one before any', () => {
    expect(homeState(gym(), NOW)).toMatchObject({ kind: 'next', day: { id: 'uno' } });
    expect(homeState(gym(undefined, [session('dos', ago(30 * HOUR))]), NOW)).toMatchObject({ kind: 'next', day: { id: 'tres' } });
  });

  it('goes past a day that has no exercises yet', () => {
    const data = gym([day('uno'), day('dos', 0), day('tres')], [session('uno', ago(30 * HOUR))]);
    expect(homeState(data, NOW)).toMatchObject({ kind: 'next', day: { id: 'tres' } });
  });

  it('goes on with a workout under way until twelve hours after its last set', () => {
    const data = gym();
    open(data, 'tres', 1, 12 * HOUR - 60_000);
    expect(homeState(data, NOW)).toMatchObject({ kind: 'going', day: { id: 'tres' } });
    open(data, 'tres', 1, 12 * HOUR);
    expect(homeState(data, NOW)).toMatchObject({ kind: 'next', day: { id: 'uno' } });
    expect(goingDay(data, NOW)).toBeUndefined();
  });

  it('takes the latest of several, and none with only typed values', () => {
    const data = gym();
    open(data, 'dos', 1, 3 * HOUR);
    open(data, 'cuatro', 2, HOUR);
    expect(goingDay(data, NOW)?.id).toBe('cuatro');
    const typed = gym();
    open(typed, 'dos', 0);
    expect(homeState(typed, NOW).kind).toBe('next');
  });

  it('sums up the latest workout of today, unless another one is under way', () => {
    const data = gym(undefined, [session('uno', ago(6 * HOUR)), session('dos', ago(2 * HOUR)), session('tres', ago(26 * HOUR))]);
    expect(homeState(data, NOW)).toMatchObject({ kind: 'done', session: { dayId: 'dos' } });
    open(data, 'cuatro', 1, 60_000);
    expect(homeState(data, NOW)).toMatchObject({ kind: 'going', day: { id: 'cuatro' } });
  });
});

describe('The other days', () => {
  const others = (data: GymData): string[] => ids(otherDays(data, homeState(data, NOW)));

  it('come in the order of the routine, without the one of the block', () => {
    expect(others(gym(undefined, [session('uno', ago(30 * HOUR))]))).toEqual(['uno', 'tres', 'cuatro']);
    expect(others(gym([day('uno')]))).toEqual([]);
  });

  it('start after the one just done, which closes the list and can be done again', () => {
    expect(others(gym(undefined, [session('dos', ago(HOUR))]))).toEqual(['tres', 'cuatro', 'uno', 'dos']);
    expect(others(gym([day('uno')], [session('uno', ago(HOUR))]))).toEqual(['uno']);
  });

  it('keep the order of the routine when what was done today is not in it', () => {
    expect(others(gym(undefined, [{ ...session('x', ago(HOUR)), routineId: 'otra' }]))).toEqual(['uno', 'dos', 'tres', 'cuatro']);
  });
});

describe('What comes after the one done today', () => {
  const after = (data: GymData): string | undefined => tomorrowDay(data, NOW)?.id;

  it('is the one that will open «Entreno» tomorrow', () => {
    const tomorrow = new Date(2026, 11, 25, 9, 0);
    for (const sessions of [[session('dos', ago(HOUR))], [session('cuatro', ago(HOUR))], [session('uno', ago(30 * HOUR)), { ...session('x', ago(HOUR)), routineId: 'otra' }]]) {
      const data = gym(undefined, sessions);
      expect(homeState(data, tomorrow)).toEqual({ kind: 'next', day: tomorrowDay(data, NOW) });
    }
    expect(after(gym(undefined, [session('dos', ago(HOUR))]))).toBe('tres');
    expect(after(gym(undefined, [session('uno', ago(30 * HOUR)), { ...session('x', ago(HOUR)), routineId: 'otra' }]))).toBe('dos');
  });

  it('skips the days without exercises', () => {
    expect(after(gym([day('uno'), day('dos', 0), day('tres')], [session('uno', ago(HOUR))]))).toBe('tres');
    expect(after(gym([day('uno', 0)], [session('uno', ago(HOUR))]))).toBeUndefined();
  });
});
