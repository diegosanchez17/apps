import { describe, expect, it } from 'vitest';
import { migrate, type GymData, type SetLog } from './data';
import { isTryingOther, lightenSets, lighterWeight, STALLED_AFTER, stallOf } from './stall';

const sets = (weight: string, ...reps: number[]): SetLog[] => reps.map((n) => ({ weight, reps: String(n), done: true }));
function gym(id: string, ...workouts: SetLog[][]): GymData {
  const data = migrate({ sessions: [] });
  data.sessions = workouts.map((entry, i) => ({ id: `s${i}`, date: new Date(2026, 9, 1 + i * 7).toISOString(), routineId: 'rutina-03', dayId: 'push', entries: { [id]: entry } }));
  return data;
}

describe('an exercise that no longer goes up', () => {
  it('says so after several workouts with the same weight and no more reps', () => {
    const same = sets('60', 8, 8, 7);
    expect(stallOf(gym('bench', same, same, same), 'bench')).toBeUndefined();
    expect(stallOf(gym('bench', same, same, same, same), 'bench')).toEqual({ count: STALLED_AFTER, mode: 'weight', weight: 60 });
    // Worse days do not count as a change.
    expect(stallOf(gym('bench', same, sets('60', 8, 7, 7), same, sets('60', 7, 7, 7), same), 'bench')?.count).toBe(5);
  });

  it('counts one more rep, at the same weight, as going up', () => {
    expect(stallOf(gym('bench', sets('60', 8, 8, 6), sets('60', 8, 8, 7), sets('60', 8, 8, 8), sets('60', 9, 8, 8), sets('60', 9, 9, 8)), 'bench')).toBeUndefined();
    // Four since the last time it did.
    expect(stallOf(gym('bench', sets('60', 7, 7, 7), ...Array.from({ length: 4 }, () => sets('60', 8, 8, 8))), 'bench')?.count).toBe(4);
  });

  it('starts again when the weight changes, up or down', () => {
    const same = sets('60', 8, 8, 8);
    expect(stallOf(gym('bench', same, same, same, same, sets('62,5', 6, 6, 6)), 'bench')).toBeUndefined();
    expect(stallOf(gym('bench', same, same, same, same, sets('52,5', 8, 8, 8)), 'bench')).toBeUndefined();
  });

  it('knows the body’s own weight and the help of assisted ones', () => {
    const free = sets('', 10, 9, 8);
    expect(stallOf(gym('bench', free, free, free, free), 'bench')).toEqual({ count: 4, mode: 'reps', weight: 0 });
    const data = gym('asis', ...Array.from({ length: 4 }, () => sets('20', 8, 8)));
    data.exercises.asis = { id: 'asis', name: 'Dominadas asistidas' };
    expect(stallOf(data, 'asis')).toEqual({ count: 4, mode: 'assisted', weight: 20 });
  });

  it('says nothing of one never done, and skips the workouts without it', () => {
    expect(stallOf(migrate({ sessions: [] }), 'bench')).toBeUndefined();
    const same = sets('60', 8);
    const data = gym('bench', same, same, [], same, same);
    expect(stallOf(data, 'bench')?.count).toBe(4);
  });
});

describe('today', () => {
  it('has nothing left to say once some set has another weight', () => {
    const stall = { count: 4, mode: 'weight' as const, weight: 60 };
    expect(isTryingOther([...sets('60', 8), { weight: '', reps: '', done: false }], stall)).toBe(false);
    expect(isTryingOther([...sets('60', 8), { weight: '52,5', reps: '', done: false }], stall)).toBe(true);
  });
});

describe('a lighter day', () => {
  it('takes about a tenth off, in steps of the gym, and one step at least', () => {
    expect(lighterWeight(60, 2.5)).toBe('52,5');
    expect(lighterWeight(100, 2.5)).toBe('90');
    expect(lighterWeight(20, 2)).toBe('18');
    expect(lighterWeight(10, 5)).toBe('5');
    expect(lighterWeight(4, 2)).toBe('2');
  });
  it('gives more help in assisted ones', () => {
    expect(lighterWeight(20, 5, true)).toBe('25');
    expect(lighterWeight(50, 5, true)).toBe('55');
  });
  it('has nothing to offer without a weight, or under the first step', () => {
    expect(lighterWeight(0, 2.5)).toBeUndefined();
    expect(lighterWeight(2, 2)).toBeUndefined();
  });
  it('changes only the sets still to do, each from its own of last time', () => {
    const last = [...sets('60', 8), ...sets('50', 8), ...sets('50', 8)];
    const today: SetLog[] = [{ weight: '60', reps: '8', done: true }, { weight: '', reps: '', done: false }, { weight: '50', reps: '', done: false }];
    expect(lightenSets(today, (i) => last[i], 2.5)).toEqual(['60', '', '50']);
    expect(today.map((set) => set.weight)).toEqual(['60', '45', '45']);
  });
});
