import { describe, expect, it } from 'vitest';
import { makeBankIndex, type BankExercise } from './bank';
import { migrate, type GymData, type Session } from './data';
import { lastMonth, monthNews, monthSummary, workoutSummary } from './summary';

const bank = makeBankIndex([
  { id: 'B1', name: 'Press banca', group: 'Pecho', primary: ['Pecho'], secondary: ['Tríceps', 'Hombros'], focus: [], equipment: 'Barra', steps: [] },
  { id: 'B2', name: 'Fondos en banco', group: 'Tríceps', primary: ['Tríceps'], secondary: ['Pecho'], focus: [], equipment: 'Banco', steps: [] },
] as BankExercise[]);
const at = (m: number, d: number, h = 18, year = 2026): string => new Date(year, m - 1, d, h).toISOString();
const sets = (weight: string, ...reps: number[]) => reps.map((n) => ({ weight, reps: String(n), done: true }));
function gym(...sessions: [date: string, entries: Session['entries'], seconds?: number][]): GymData {
  const data = migrate({ sessions: [] });
  data.exercises.bench.bankId = 'B1';
  data.exercises.dips = { id: 'dips', name: 'Fondos en banco', bankId: 'B2' };
  data.sessions = sessions.map(([date, entries, durationSeconds], i) =>
    ({ id: `s${i}`, date, routineId: 'rutina-03', dayId: 'push', entries, ...(durationSeconds !== undefined && { durationSeconds }) }));
  return data;
}

describe('a workout', () => {
  it('adds up its sets, kilos, time, records and muscles', () => {
    const data = gym([at(12, 1), { bench: sets('60', 8, 8) }], [at(12, 8), { bench: [...sets('62,5', 8, 8), { weight: '', reps: '', done: false }], dips: sets('', 10) }, 3000]);
    const summary = workoutSummary(data, data.sessions[1], bank);
    expect(summary).toMatchObject({ name: 'Empuje', sets: 3, seconds: 3000, kilos: 1000 });
    expect(summary.records.map((record) => record.exercise.id)).toEqual(['bench']);
    expect([...summary.muscles]).toEqual([['Pecho', 'main'], ['Tríceps', 'main'], ['Hombros', 'secondary']]);
  });
  it('goes without the time and the muscles it does not know', () => {
    const data = gym([at(12, 1), { bench: sets('60', 8) }]);
    const summary = workoutSummary(data, data.sessions[0]);
    expect(summary.seconds).toBeUndefined();
    expect(summary.muscles.size).toBe(0);
    expect(summary.records).toEqual([]);
  });
});

describe('a month', () => {
  const data = gym(
    [at(11, 3), { bench: sets('60', 8) }, 3600], [at(11, 28), { bench: sets('62,5', 8) }, 3600],
    [at(12, 2), { bench: sets('65', 8) }, 1800], [at(12, 9), { bench: sets('67,5', 8) }, 1800],
  );

  it('measures one under way against the same days of the one before', () => {
    const month = monthSummary(data, 0, Date.parse(at(12, 10)), bank);
    expect(month).toMatchObject({ name: 'diciembre', label: 'diciembre', isNow: true, workouts: 2, seconds: 3600, kilos: 65 * 8 + 67.5 * 8, records: 2 });
    expect(month.before).toEqual({ name: 'noviembre', workouts: 1, seconds: 3600, kilos: 480, records: 0 });
  });
  it('measures one that is over against the whole one before', () => {
    const month = monthSummary(data, -1, Date.parse(at(1, 5, 18, 2027)), bank);
    expect(month).toMatchObject({ name: 'diciembre', label: 'diciembre de 2026', isNow: false, workouts: 2 });
    expect(month.before).toMatchObject({ name: 'noviembre', workouts: 2, records: 1 });
  });
  it('says when it is only against the first days of the one before', () => {
    expect(monthSummary(data, 0, Date.parse(at(12, 29))).isPartial).toBe(true);
    expect(monthSummary(data, 0, Date.parse(at(12, 30))).isPartial).toBeUndefined();
    expect(monthSummary(data, -1, Date.parse(at(1, 5, 18, 2027))).isPartial).toBeUndefined();
  });
  it('takes a shorter month before whole, and says nothing of an empty one', () => {
    const march = gym([at(2, 28), { bench: sets('60', 8) }], [at(3, 1), { bench: sets('60', 8) }]);
    expect(monthSummary(march, 0, Date.parse(at(3, 31)), bank).before).toMatchObject({ workouts: 1 });
    expect(monthSummary(data, -1, Date.parse(at(12, 10)), bank).before).toBeUndefined();
  });
  it('gives the sets of an average week, and the best record of each exercise', () => {
    const month = monthSummary(data, 0, Date.parse(at(12, 14)), bank);
    expect(month.muscles).toEqual([{ name: 'Pecho', sets: 1 }, { name: 'Hombros', sets: 0.5 }, { name: 'Tríceps', sets: 0.5 }]);
    expect(month.best.map((record) => record.point.weight)).toEqual([67.5]);
    // In the first days there is not a week to average yet.
    expect(monthSummary(gym([at(12, 2), { bench: sets('60', 8) }]), 0, Date.parse(at(12, 2, 20)), bank).muscles[0]).toEqual({ name: 'Pecho', sets: 1 });
  });
});

describe('the month just over', () => {
  const data = gym([at(12, 2), { bench: sets('65', 8) }], [at(1, 2, 18, 2027), { bench: sets('70', 8) }]);
  const on = (d: number, h = 9): number => Date.parse(at(1, d, h, 2027));

  it('is news the first seven days of the next one', () => {
    expect(monthNews(data, on(1, 0))).toMatchObject({ name: 'diciembre', workouts: 1, isNow: false });
    expect(monthNews(data, on(7, 23))).toBeDefined();
    expect(monthNews(data, on(8, 0))).toBeUndefined();
  });
  it('until it is looked at, and again the month after', () => {
    expect(lastMonth(on(3))).toBe('2026-12');
    expect(monthNews(data, on(3), '2026-12')).toBeUndefined();
    expect(monthNews(data, Date.parse(at(2, 3, 9, 2027)), '2026-12')).toMatchObject({ name: 'enero' });
  });
  it('is not without a workout in it', () => {
    expect(monthNews(gym([at(11, 2), { bench: sets('65', 8) }]), on(1))).toBeUndefined();
  });
});
