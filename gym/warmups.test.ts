import { describe, expect, it } from 'vitest';
import bankData from './bank-data.json';
import { makeBankIndex, type BankExercise } from './bank';
import { figureMuscles } from './figure-muscles';
import { SEED_EXERCISES, SEED_ROUTINE } from './routine';
import { lengthOf } from './stretch-run';
import { musclesOf, STRETCHES } from './stretches';
import { WARM_BY_MUSCLE, WARMUPS, warmupFor, warmupNow } from './warmups';
import { draftKey, migrate } from './data';

const bank = makeBankIndex(bankData as BankExercise[]);
const seed = { exercises: Object.fromEntries(SEED_EXERCISES.map((def) => [def.id, def])) };

describe('The list of movements to warm up', () => {
  it('has one for every muscle of the bank, and uses them all', () => {
    const muscles = new Set((bankData as BankExercise[]).flatMap((exercise) => exercise.primary));
    for (const muscle of muscles) expect(WARM_BY_MUSCLE[muscle]?.length, muscle).toBeGreaterThan(0);
    expect(new Set(['marcha', ...Object.values(WARM_BY_MUSCLE).flat()])).toEqual(new Set(WARMUPS.map(({ id }) => id)));
  });

  it.each(WARMUPS.map((move) => [move.id, move] as const))('%s says how it is done and paints a muscle', (_, move) => {
    expect([...figureMuscles(move.focus).values()]).toContain('main');
    expect(move.steps.length).toBeGreaterThan(1);
    expect(move.mistake).toMatch(/\.$/);
    expect(move.moving).toBe(true);
  });

  it('goes from standing to the floor, with no name of a stretch', () => {
    const floor = WARMUPS.map((move) => move.floor);
    expect(floor).toEqual([...floor].sort((a, b) => Number(a) - Number(b)));
    expect(WARMUPS.filter(({ id }) => STRETCHES.some((stretch) => stretch.id === id))).toEqual([]);
  });
});

describe('The warm-up of a day', () => {
  it.each([
    [0, ['marcha', 'tobillo-pared', 'balanceo-frontal', 'bisagra', 'sentadilla'], 205],
    [1, ['marcha', 'circulos-brazos', 'angeles-pared', 'rotacion-hombro', 'flexiones-pared'], 175],
    [2, ['marcha', 'balanceo-lateral', 'bisagra', 'sentadilla', 'puente'], 190],
    [3, ['marcha', 'circulos-brazos', 'juntar-omoplatos', 'gato-camello', 'giro-cuatro-patas'], 190],
  ])('day %i gets the ones of what it works', (day, ids, seconds) => {
    const list = warmupFor(SEED_ROUTINE.days[day], seed, bank);
    expect(list.map(({ id }) => id), musclesOf(SEED_ROUTINE.days[day], seed, bank).join()).toEqual(ids);
    expect(lengthOf(list)).toBe(seconds);
  });

  it('is five at most, whatever the day has', () => {
    const all = { exercises: SEED_ROUTINE.days.flatMap((day) => day.exercises) };
    expect(warmupFor(all, seed, bank)).toHaveLength(5);
  });

  it('is none when the bank knows none of its exercises', () => {
    const data = { exercises: { a: { id: 'a', name: 'Zzyzx' } } };
    expect(warmupFor({ exercises: [{ exerciseId: 'a', sets: 3, reps: '8', restSeconds: 60 }] }, data, bank)).toEqual([]);
    expect(warmupFor({ exercises: [] }, data, bank)).toEqual([]);
  });
});

describe('The warm-up to offer now', () => {
  const NOW = new Date(2026, 11, 28, 19, 0);
  const at = (hours: number): string => new Date(NOW.getTime() - hours * 3_600_000).toISOString();
  const make = () => migrate({ version: 2, routines: [{ ...SEED_ROUTINE, createdAt: at(999) }], activeRoutineId: SEED_ROUTINE.id, exercises: seed.exercises, sessions: [] });
  const [first] = SEED_ROUTINE.days;
  const draft = (dayId: string, extra: object) => ({ id: dayId, date: at(1), routineId: SEED_ROUTINE.id, dayId, entries: {}, ...extra });

  it('is there for any day, whichever comes next', () => {
    for (const day of SEED_ROUTINE.days) expect(warmupNow(make(), day, bank).length, day.name).toBeGreaterThan(0);
  });

  it('goes with the first set, not with a weight only typed in', () => {
    const data = make();
    const set = { weight: '40', reps: '', done: false };
    data.drafts[draftKey(SEED_ROUTINE.id, first.id)] = draft(first.id, { entries: { a: [set] } });
    expect(warmupNow(data, first, bank).length).toBeGreaterThan(0);
    set.done = true;
    expect(warmupNow(data, first, bank)).toEqual([]);
  });
});
