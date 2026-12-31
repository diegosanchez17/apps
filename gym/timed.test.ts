import { describe, expect, it, vi } from 'vitest';
import bankData from './bank-data.json';
import { lastSetsOf, linkSimilar, migrate, newExercise, replaceExercise, setTimed, type GymData, type SetLog } from './data';
import { findRecords, formatSet, progressMode, recordOf, sessionVolume } from './progress';
import { lastLine } from './session-form';
import { stepReps } from './set-steps';
import { formatSets, isUnilateral, previousSet, syncRows } from './sides';
import { stallOf } from './stall';
import { goalFor, isTimed, typedGoal } from './timed';
import { addToday, swapToday } from './today';
import { exerciseHtml, type ExerciseView } from './workout-view';
import { workoutsCsv } from './workouts-csv';

// The bottom sheet needs a browser as soon as it is imported; its markup does not.
vi.mock('./sheet', () => ({ openSheet: () => undefined, closeSheet: () => undefined }));
const { stallSheetHtml } = await import('./stall-sheet');

const set = (reps: string, weight = '', done = true): SetLog => ({ weight, reps, done });
const NOW = new Date(2026, 11, 31, 10);

function gym(goal = '30-45 s', times: string[][] = []): GymData {
  return migrate({
    version: 2, activeRoutineId: 'r', shop: { owned: [] }, drafts: {},
    exercises: { plank: { id: 'plank', name: 'Plancha', bankId: 'Plank' }, crunch: { id: 'crunch', name: 'Crunch', bankId: 'Crunches' } },
    routines: [{ id: 'r', name: 'R', createdAt: '', days: [{ id: 'd', name: 'Abdominales', focus: '', color: '#10b981', exercises: [{ exerciseId: 'plank', sets: 3, reps: goal, restSeconds: 60 }] }] }],
    sessions: times.map((reps, i) => ({ id: `s${i}`, date: new Date(2026, 10, i + 1).toISOString(), routineId: 'r', dayId: 'd', entries: { plank: reps.map((value) => set(value)) } })),
  });
}
const rowOf = (data: GymData) => data.routines[0].days[0].exercises[0];

describe('exercises by time', () => {
  it('knows the ones of the bank, which are in it', () => {
    const ids = new Set(bankData.map(({ id }) => id));
    for (const bankId of ['Plank', 'Side_Bridge', 'Battling_Ropes', 'Plate_Pinch', 'Balance_Board', 'Downward_Facing_Balance', 'Sled_Overhead_Backward_Walk']) {
      expect(ids.has(bankId), bankId).toBe(true);
      expect(isTimed({ id: 'x', name: 'x', bankId }), bankId).toBe(true);
    }
    // In plank position, but by reps.
    for (const bankId of ['Butt-Ups', 'Body-Up', 'Push_Up_to_Side_Plank', 'Isometric_Wipers']) expect(isTimed({ id: 'x', name: 'Plancha', bankId }), bankId).toBe(false);
  });

  it('tells those written by hand from their name, and the person has the last word', () => {
    for (const name of ['Plancha', 'plancha lateral', 'Planchas', 'Sentadilla isométrica', 'Sentadilla en la pared', 'Hollow hold']) expect(isTimed({ id: 'x', name }), name).toBe(true);
    for (const name of ['Plancha con toque de hombro', 'Extensión de tríceps en plancha', 'Crunch', 'Press banca']) expect(isTimed({ id: 'x', name }), name).toBe(false);
    expect(isTimed({ id: 'x', name: 'Plancha', timed: false })).toBe(false);
    expect(isTimed({ id: 'x', name: 'Vacío', timed: true })).toBe(true);
    expect(isTimed(undefined)).toBe(false);
  });

  it('gives a goal that fits', () => {
    expect(goalFor(true, '8-12')).toBe('30-45 s');
    expect(goalFor(true, '45')).toBe('45 s');
    expect(goalFor(true, '20-40')).toBe('20-40 s');
    for (const goal of ['30-45 s', '1 min', '60"', 'al fallo']) expect(goalFor(true, goal)).toBe(goal);
    expect(goalFor(false, '30-45 s')).toBe('8-12');
    expect(goalFor(false, '10-15')).toBe('10-15');
    expect(typedGoal(true, '15')).toBe('15 s');
    expect(typedGoal(true, '1 min')).toBe('1 min');
    expect(typedGoal(false, '15')).toBe('15');
  });

  it('puts right the ones already in a routine, and leaves the others alone', () => {
    expect(rowOf(gym('8-12')).reps).toBe('30-45 s');
    expect(rowOf(gym('60')).reps).toBe('60 s');
    expect(rowOf(gym('15 s')).reps).toBe('15 s');
  });

  it('changes the goal when one is swapped for the other, added or switched', () => {
    const data = gym();
    replaceExercise(data, 'r', 'd', 0, 'crunch');
    expect(rowOf(data).reps).toBe('8-12');
    replaceExercise(data, 'r', 'd', 0, 'plank');
    expect(rowOf(data).reps).toBe('30-45 s');
    expect(newExercise(data.exercises.plank).reps).toBe('30-45 s');
    expect(newExercise(data.exercises.crunch).reps).toBe('8-12');

    setTimed(data, rowOf(data), false);
    expect([data.exercises.plank.timed, rowOf(data).reps]).toEqual([false, '8-12']);
    setTimed(data, rowOf(data), true);
    expect('timed' in data.exercises.plank).toBe(false);
    expect(rowOf(data).reps).toBe('30-45 s');
  });

  it('does the same for today only', () => {
    const data = gym();
    const day = data.routines[0].days[0];
    const draft = () => ({ id: 'x', date: '', routineId: 'r', dayId: 'd', entries: { plank: [set('', '', false)] } });
    const swapped = draft() as Parameters<typeof swapToday>[0];
    swapToday(swapped, day, 'plank', 'crunch', NOW, data.exercises);
    expect(swapped.today?.extra?.[0].exercise).toMatchObject({ exerciseId: 'crunch', reps: '8-12' });
    const added = { ...draft(), entries: {} } as Parameters<typeof addToday>[0];
    addToday(added, { ...day, exercises: [] }, ['plank'], NOW, data.exercises);
    expect(added.today?.extra?.[0].exercise.reps).toBe('30-45 s');
  });

  it('never takes the reps of another exercise for seconds', () => {
    const data = gym('30-45 s', [['40']]);
    linkSimilar(data, 'plank', 'crunch');
    expect(data.exercises.crunch.similarTo).toBeUndefined();
    data.exercises.crunch.similarTo = 'plank';
    expect(lastSetsOf(data, 'crunch')).toBeUndefined();
    expect(lastSetsOf(data, 'plank')?.sets[0].reps).toBe('40');
  });

  it('asks only for seconds in the workout', () => {
    const view: ExerciseView = {
      row: { exercise: { exerciseId: 'plank', sets: 2, reps: '30-45 s', restSeconds: 60 } } as ExerciseView['row'], name: 'Plancha', timed: true,
      sets: [set('', '', false), set('', '', false)], previous: [set('40', '5'), set('35')], order: 'alternate', cleared: new Set(), tags: [], canSkip: true,
    };
    const html = exerciseHtml(view);
    expect(html).toContain('<small>segundos</small>');
    expect(html).toContain('35 s');
    expect(html).not.toMatch(/data-field="weight"|\bkg\b|>reps<|\d reps/);
    expect(exerciseHtml({ ...view, timed: false })).toContain('data-field="weight"');
  });

  it('does the side plank one side at a time, going by what was held before', () => {
    const side = { id: 'side', name: 'Plancha lateral', bankId: 'Side_Bridge' };
    expect(isUnilateral(side)).toBe(true);
    expect(isUnilateral({ ...side, unilateral: false })).toBe(false);
    for (const name of ['Plancha', 'Flexión con giro a plancha lateral']) expect(isUnilateral({ id: 'x', name }), name).toBe(false);
    const rows: SetLog[] = [];
    syncRows(rows, 2, true);
    expect(rows.map((row) => row.side)).toEqual(['L', 'R', 'L', 'R']);
    expect(rows.map((_, index) => previousSet([set('40'), set('30')], rows, index)?.reps)).toEqual(['40', '40', '30', '30']);
  });

  it('writes and steps in seconds', () => {
    expect(formatSets([set('45'), set('40')], true)).toBe('45/40 s');
    expect(formatSets([{ ...set('30'), side: 'L' }, { ...set('25'), side: 'R' }], true)).toBe('Izq 30 s · Der 25 s');
    expect(lastLine([set('45'), set('40')], true)).toBe('45, 40 s');
    expect(formatSet({ weight: 0, reps: 45 }, 'time')).toBe('45 s');
    expect([stepReps('', 1, true), stepReps('40', 1, true), stepReps('5', -1, true), stepReps('8', 1)]).toEqual(['5', '45', '', '9']);
  });

  it('counts longer as a record, and no kilos', () => {
    const data = gym('30-45 s', [['30'], ['45'], ['40']]);
    data.sessions[0].entries.plank[0].weight = '10';
    expect(progressMode(data, 'plank')).toBe('time');
    expect(recordOf(data, 'plank')?.point.reps).toBe(45);
    expect(findRecords(data).map(({ point, before }) => [point.reps, before.reps])).toEqual([[45, 30]]);
    expect(sessionVolume(data, data.sessions[0])).toBe(0);
  });

  it('says it is stuck in seconds, and saves them in their own column', () => {
    const data = gym('30-45 s', [['40'], ['40'], ['40'], ['40']]);
    expect(stallSheetHtml('Plancha', stallOf(data, 'plank')!)).toContain('con los mismos segundos. Le pasa');
    const [head, first] = workoutsCsv(data).slice(1).split('\r\n').map((line) => line.split(';'));
    expect(first[head.indexOf('Tiempo (s)')]).toBe('40');
    expect(first[head.indexOf('Repeticiones')]).toBe('');
  });
});
