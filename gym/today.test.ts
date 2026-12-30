import { describe, expect, it } from 'vitest';
import type { ExerciseDef, RoutineDay, RoutineExercise, Session, SetLog } from './data';
import { addToday, canSkip, fixToday, restToday, resumeToday, skipToday, swapToday, syncToday, todayDay, todayRows, undoableToday } from './today';

const NOW = new Date(2026, 11, 22, 18);
const TOMORROW = new Date(2026, 11, 23, 9);

const row = (exerciseId: string, sets = 4, extra: Partial<RoutineExercise> = {}): RoutineExercise =>
  ({ exerciseId, sets, reps: '8-12', restSeconds: 120, ...extra });
const makeDay = (...exercises: RoutineExercise[]): RoutineDay => ({ id: 'push', name: 'Empuje', focus: '', color: '#000', exercises });
const CATALOG: Record<string, ExerciseDef> = { lunge: { id: 'lunge', name: 'Zancada', unilateral: true } };
const done = (weight = '80'): SetLog => ({ weight, reps: '8', done: true });

function setup(day = makeDay(row('bench'), row('fly', 3), row('dips', 3))) {
  const draft: Session = { id: 's', date: NOW.toISOString(), routineId: 'r', dayId: day.id, entries: {} };
  const sync = (now = NOW): void => syncToday(draft, day, CATALOG, now);
  sync();
  return { day, draft, sync };
}
const tick = (draft: Session, id: string, ...indexes: number[]): void => {
  for (const index of indexes) Object.assign(draft.entries[id][index], done());
};
const ids = (day: RoutineDay, draft: Session): string[] => todayDay(day, draft).exercises.map((e) => e.exerciseId);
const doneCount = (draft: Session, id: string): number => draft.entries[id].filter((set) => set.done).length;

describe('without changes', () => {
  it('is the day of the routine', () => {
    const { day, draft } = setup();
    expect(todayDay(day, draft).exercises).toEqual(day.exercises);
    expect(draft.entries.bench).toHaveLength(4);
  });
});

describe('swapToday', () => {
  it('takes the place, the reps and the rest of the other one, and leaves the routine alone', () => {
    const { day, draft, sync } = setup(makeDay(row('bench', 4, { reps: '6-8', restSeconds: 180, notes: 'Agarre ancho' }), row('fly')));
    const before = structuredClone(day);
    swapToday(draft, day, 'bench', 'press', NOW);
    sync();
    expect(todayDay(day, draft).exercises[0]).toEqual({ exerciseId: 'press', sets: 4, reps: '6-8', restSeconds: 180 });
    expect(ids(day, draft)).toEqual(['press', 'fly']);
    expect(todayRows(day, draft).map((r) => r.exercise.exerciseId)).toEqual(['press', 'fly']);
    expect(draft.entries.press).toHaveLength(4);
    expect(day).toEqual(before);
  });

  it('keeps the sets already done and hands over the ones left', () => {
    const { day, draft, sync } = setup();
    tick(draft, 'bench', 0, 1);
    swapToday(draft, day, 'bench', 'press', NOW);
    sync();
    expect(ids(day, draft)).toEqual(['bench', 'press', 'fly', 'dips']);
    expect(draft.entries.bench).toEqual([done(), done()]);
    expect(draft.entries.press).toHaveLength(2);
    expect(todayDay(day, draft).exercises[0].sets).toBe(2);
  });

  it('keeps done sets that are not the first ones', () => {
    const { day, draft, sync } = setup();
    tick(draft, 'bench', 0, 2);
    swapToday(draft, day, 'bench', 'press', NOW);
    sync();
    expect(draft.entries.bench).toEqual([done(), done()]);
  });

  it('counts the sets added for today', () => {
    const { day, draft, sync } = setup();
    draft.extraSets = { bench: 1 };
    sync();
    tick(draft, 'bench', 0);
    swapToday(draft, day, 'bench', 'press', NOW);
    sync();
    expect(draft.entries.press).toHaveLength(4);
  });

  it('can be swapped again: the one never done goes, in the same place', () => {
    const { day, draft, sync } = setup();
    swapToday(draft, day, 'fly', 'cable', NOW);
    swapToday(draft, day, 'cable', 'machine', NOW);
    sync();
    expect(ids(day, draft)).toEqual(['bench', 'machine', 'dips']);
  });

  it('goes back to the original as if nothing had happened', () => {
    const { day, draft, sync } = setup();
    swapToday(draft, day, 'fly', 'cable', NOW);
    swapToday(draft, day, 'cable', 'fly', NOW);
    sync();
    expect(todayDay(day, draft).exercises).toEqual(day.exercises);
    expect(draft.today).toBeUndefined();
    expect(draft.entries.fly).toHaveLength(3);
  });

  it('goes back with sets done in both: neither is lost nor repeated', () => {
    const { day, draft, sync } = setup();
    tick(draft, 'bench', 0);
    swapToday(draft, day, 'bench', 'press', NOW);
    sync();
    tick(draft, 'press', 0);
    swapToday(draft, day, 'press', 'bench', NOW);
    sync();
    expect(ids(day, draft)).toEqual(['bench', 'press', 'fly', 'dips']);
    expect([doneCount(draft, 'bench'), draft.entries.bench.length]).toEqual([1, 4]);
    expect(draft.entries.press).toEqual([done()]);
  });

  it('does nothing for an exercise already in the workout, or one that is not there', () => {
    const { day, draft } = setup();
    swapToday(draft, day, 'bench', 'fly', NOW);
    swapToday(draft, day, 'nope', 'press', NOW);
    expect(draft.today).toBeUndefined();
  });
});

describe('skipToday and resumeToday', () => {
  it('leaves the exercise out of the count, still listed as skipped', () => {
    const { day, draft, sync } = setup();
    skipToday(draft, day, 'fly', NOW);
    sync();
    expect(ids(day, draft)).toEqual(['bench', 'dips']);
    expect(todayRows(day, draft).map((r) => [r.exercise.exerciseId, r.skipped])).toEqual([['bench', false], ['fly', true], ['dips', false]]);
  });

  it('with sets done, keeps them and drops the rest', () => {
    const { day, draft, sync } = setup();
    tick(draft, 'bench', 0, 1);
    skipToday(draft, day, 'bench', NOW);
    sync();
    expect(ids(day, draft)).toEqual(['bench', 'fly', 'dips']);
    expect(draft.entries.bench).toEqual([done(), done()]);
    expect(todayRows(day, draft)[0]).toMatchObject({ stopped: true, skipped: false });
  });

  it('can be taken back, with its sets', () => {
    const { day, draft, sync } = setup();
    tick(draft, 'bench', 0);
    skipToday(draft, day, 'bench', NOW);
    sync();
    resumeToday(draft, 'bench');
    sync();
    expect([doneCount(draft, 'bench'), draft.entries.bench.length]).toEqual([1, 4]);
    expect(draft.today).toBeUndefined();
  });

  it('takes one of today out altogether when nothing was done, and the one it replaced can come back', () => {
    const { day, draft, sync } = setup();
    addToday(draft, day, ['curl'], NOW);
    skipToday(draft, day, 'curl', NOW);
    expect(draft.today).toBeUndefined();
    swapToday(draft, day, 'fly', 'cable', NOW);
    skipToday(draft, day, 'cable', NOW);
    sync();
    expect(todayRows(day, draft).map((r) => [r.exercise.exerciseId, r.skipped])).toEqual([['bench', false], ['fly', true], ['dips', false]]);
  });

  it('keeps a one-sided pair with only one side done', () => {
    const { day, draft, sync } = setup(makeDay(row('lunge', 3), row('fly')));
    Object.assign(draft.entries.lunge[2], done());
    skipToday(draft, day, 'lunge', NOW);
    sync();
    expect(draft.entries.lunge.map((set) => [set.side, set.done])).toEqual([['L', true], ['R', false]]);
    expect(todayDay(day, draft).exercises[0].sets).toBe(1);
  });

  it('always leaves one exercise', () => {
    const { day, draft, sync } = setup(makeDay(row('bench'), row('fly')));
    expect(canSkip(draft, day, 'bench')).toBe(true);
    skipToday(draft, day, 'bench', NOW);
    sync();
    expect(canSkip(draft, day, 'fly')).toBe(false);
    skipToday(draft, day, 'fly', NOW);
    expect(ids(day, draft)).toEqual(['fly']);
    tick(draft, 'fly', 0);
    expect(canSkip(draft, day, 'fly')).toBe(true);
  });
});

describe('addToday', () => {
  it('goes at the end with 3 × 8-12 and 90 s, once each', () => {
    const { day, draft, sync } = setup();
    addToday(draft, day, ['curl', 'bench', 'curl', 'raise'], NOW);
    sync();
    expect(ids(day, draft)).toEqual(['bench', 'fly', 'dips', 'curl', 'raise']);
    expect(todayDay(day, draft).exercises[3]).toEqual({ exerciseId: 'curl', sets: 3, reps: '8-12', restSeconds: 90 });
    expect(todayRows(day, draft).map((r) => r.extra)).toEqual([false, false, false, true, true]);
  });

  it('brings a skipped one back to its place', () => {
    const { day, draft, sync } = setup();
    skipToday(draft, day, 'fly', NOW);
    addToday(draft, day, ['fly'], NOW);
    sync();
    expect(ids(day, draft)).toEqual(['bench', 'fly', 'dips']);
    expect(draft.today).toBeUndefined();
  });
});

describe('undoableToday', () => {
  const swap = (day: RoutineDay, draft: Session, from: string, to: string) =>
    undoableToday(draft, [from, to], () => swapToday(draft, day, from, to, NOW), (now) => swapToday(now, day, to, from, NOW));

  it('brings back what was done and what was only typed', () => {
    const { day, draft, sync } = setup();
    tick(draft, 'bench', 0);
    draft.entries.bench[1].weight = '85';
    const before = structuredClone(draft);
    const undo = swap(day, draft, 'bench', 'press');
    sync();
    undo(draft);
    sync();
    expect(draft).toEqual(before);
  });

  it('brings back one added today, with its sets', () => {
    const { day, draft, sync } = setup();
    addToday(draft, day, ['curl'], NOW);
    draft.extraSets = { curl: 2 };
    sync();
    const before = structuredClone(draft);
    const undo = undoableToday(draft, ['curl'], () => skipToday(draft, day, 'curl', NOW), (now) => addToday(now, day, ['curl'], NOW));
    expect(ids(day, draft)).not.toContain('curl');
    undo(draft);
    sync();
    expect(draft).toEqual(before);
  });

  it('never loses a set done meanwhile in the one that came in', () => {
    const { day, draft, sync } = setup();
    const undo = swap(day, draft, 'bench', 'press');
    sync();
    tick(draft, 'press', 0);
    undo(draft);
    sync();
    expect(ids(day, draft)).toEqual(['bench', 'press', 'fly', 'dips']);
    expect([doneCount(draft, 'press'), draft.entries.bench.length]).toEqual([1, 4]);
  });

  it('leaves later changes as they are', () => {
    const { day, draft, sync } = setup();
    const undo = swap(day, draft, 'bench', 'press');
    skipToday(draft, day, 'dips', NOW);
    undo(draft);
    sync();
    expect(ids(day, draft)).toEqual(['bench', 'fly']);
  });
});

describe('syncToday', () => {
  it('forgets the changes of another day when no set was done', () => {
    const { day, draft, sync } = setup();
    swapToday(draft, day, 'fly', 'cable', NOW);
    sync(TOMORROW);
    expect(todayDay(day, draft).exercises).toEqual(day.exercises);
    expect(draft.entries.fly).toHaveLength(3);
  });

  it('keeps them past midnight in a workout under way', () => {
    const { day, draft, sync } = setup();
    swapToday(draft, day, 'fly', 'cable', NOW);
    tick(draft, 'bench', 0);
    sync(TOMORROW);
    expect(ids(day, draft)).toEqual(['bench', 'cable', 'dips']);
  });

  it('follows a routine edited halfway through', () => {
    const { day, draft, sync } = setup();
    swapToday(draft, day, 'fly', 'cable', NOW);
    addToday(draft, day, ['curl'], NOW);
    // «fly» leaves the routine and «curl» joins it.
    day.exercises = [row('bench'), row('dips', 3), row('curl', 5)];
    sync();
    expect(ids(day, draft)).toEqual(['bench', 'dips', 'curl', 'cable']);
    expect(draft.entries.curl).toHaveLength(5);
  });

  it('is the same when run again', () => {
    const { day, draft, sync } = setup();
    tick(draft, 'bench', 0);
    swapToday(draft, day, 'bench', 'press', NOW);
    skipToday(draft, day, 'fly', NOW);
    sync();
    const once = structuredClone(draft);
    sync();
    expect(draft).toEqual(once);
  });
});

describe('restToday', () => {
  it('changes the rest of one that is only there today and leaves those of the routine to it', () => {
    const { day, draft, sync } = setup();
    swapToday(draft, day, 'bench', 'press', NOW);
    sync();
    expect(restToday(draft, 'press', 180)).toBe(true);
    expect(todayDay(day, draft).exercises.find((e) => e.exerciseId === 'press')!.restSeconds).toBe(180);
    expect(restToday(draft, 'fly', 180)).toBe(false);
    expect(day.exercises.map((e) => e.restSeconds)).toEqual([120, 120, 120]);
  });
});

describe('fixToday', () => {
  it('keeps valid changes', () => {
    const today = { at: NOW.toISOString(), stopped: ['fly'], extra: [{ exercise: row('cable'), after: 'fly' }, { exercise: row('curl') }] };
    expect(fixToday(today)).toEqual(today);
  });

  it('drops anything broken', () => {
    expect(fixToday(undefined)).toBeUndefined();
    expect(fixToday({ stopped: ['fly'] })).toBeUndefined();
    expect(fixToday({ at: 'x', stopped: ['fly'] })).toBeUndefined();
    expect(fixToday({ at: NOW.toISOString(), stopped: 'fly', extra: [null, { exercise: { exerciseId: 'a', sets: 99 } }] })).toBeUndefined();
    expect(fixToday({ at: NOW.toISOString(), stopped: ['fly', 3], extra: [{ exercise: row('a'), after: 4 }] }))
      .toEqual({ at: NOW.toISOString(), stopped: ['fly'], extra: [{ exercise: row('a') }] });
  });
});
