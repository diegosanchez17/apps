import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeBankIndex, type BankExercise } from './bank';
import { migrate, type GymData } from './data';

type Module = typeof import('./bank-recent');
type Storage_ = typeof import('../shared/storage');

function memoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() { return map.size; },
    key: (i: number) => [...map.keys()][i] ?? null,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => { map.set(k, String(v)); },
    removeItem: (k: string) => { map.delete(k); },
    clear: () => map.clear(),
  };
}

const ex = (id: string, name: string): BankExercise =>
  ({ id, name, group: 'Hombro', primary: [], secondary: [], focus: ['x'], equipment: 'Polea', steps: [] });
const index = makeBankIndex([
  ex('Face_Pull', 'Face pull'),
  ex('Romanian_Deadlift', 'Peso muerto rumano'),
  ex('Dumbbell_Shoulder_Press', 'Press de hombro con mancuernas'),
]);

// Data whose active routine has these exercise ids in one day, in order.
function dataWith(exercises: GymData['exercises'], ids: string[]): GymData {
  const data = migrate({ sessions: [] });
  data.exercises = exercises;
  const routine = data.routines.find((r) => r.id === data.activeRoutineId)!;
  routine.days = [{ ...routine.days[0], exercises: ids.map((exerciseId) => ({ exerciseId, sets: 3, reps: '10', restSeconds: 90 })) }];
  return data;
}

let recent: Module;
let storage: Storage_;

beforeEach(async () => {
  vi.stubGlobal('localStorage', memoryStorage());
  vi.resetModules();
  recent = await import('./bank-recent');
  storage = await import('../shared/storage');
});

afterEach(() => vi.unstubAllGlobals());

describe('pushRecent', () => {
  it('puts the id first without repeating it', () => {
    expect(recent.pushRecent(['a', 'b', 'c'], 'b')).toEqual(['b', 'a', 'c']);
  });
  it('keeps at most max ids', () => {
    expect(recent.pushRecent(['a', 'b'], 'c', 2)).toEqual(['c', 'a']);
  });
});

describe('recently viewed in storage', () => {
  it('reads and writes nothing without an account', () => {
    recent.rememberViewed('x');
    expect(localStorage.length).toBe(0);
    expect(recent.readRecent()).toEqual([]);
  });

  it('keeps each account its own list, newest first', () => {
    storage.setStoreUser('u1');
    recent.rememberViewed('a');
    recent.rememberViewed('b');
    expect(recent.readRecent()).toEqual(['b', 'a']);
    expect(localStorage.getItem('apps:u:u1:bank-recent')).toBe('["b","a"]');
    storage.setStoreUser('u2');
    expect(recent.readRecent()).toEqual([]);
  });

  it('ignores a stored value that is not a list of ids', () => {
    storage.setStoreUser('u1');
    localStorage.setItem('apps:u:u1:bank-recent', 'nope');
    expect(recent.readRecent()).toEqual([]);
    localStorage.setItem('apps:u:u1:bank-recent', '[1,"a"]');
    expect(recent.readRecent()).toEqual(['a']);
  });
});

describe('yourExercises', () => {
  const data = dataWith({
    a: { id: 'a', name: 'Face pull', bankId: 'Face_Pull' },
    b: { id: 'b', name: 'Mi ejercicio inventado' },
    c: { id: 'c', name: 'Peso muerto rumano', bankId: 'Romanian_Deadlift' },
  }, ['a', 'b', 'c']);

  const ids = (rows: { routine: BankExercise[]; recent: BankExercise[] }) =>
    ({ routine: rows.routine.map((e) => e.id), recent: rows.recent.map((e) => e.id) });

  it('keeps the active routine apart from the recently viewed, each in its order', () => {
    expect(ids(recent.yourExercises(data, index, ['Dumbbell_Shoulder_Press'])))
      .toEqual({ routine: ['Face_Pull', 'Romanian_Deadlift'], recent: ['Dumbbell_Shoulder_Press'] });
  });

  it('shows a viewed exercise of the routine only in the routine, and skips unknown ones', () => {
    expect(ids(recent.yourExercises(data, index, ['Romanian_Deadlift', 'Gone_Id'])))
      .toEqual({ routine: ['Face_Pull', 'Romanian_Deadlift'], recent: [] });
  });

  it('lists once an exercise the routine has on several days', () => {
    const twice = dataWith(data.exercises, ['a', 'c', 'a']);
    expect(ids(recent.yourExercises(twice, index, [])).routine).toEqual(['Face_Pull', 'Romanian_Deadlift']);
  });

  it('shows a routine exercise linked to a removed duplicate as the exercise it became', () => {
    const aliased = dataWith({ s: { id: 's', name: 'Press viejo', bankId: 'Seated_Dumbbell_Press' } }, ['s']);
    expect(ids(recent.yourExercises(aliased, index, [])).routine).toEqual(['Dumbbell_Shoulder_Press']);
  });

  it('is empty with nothing viewed and an empty routine', () => {
    expect(ids(recent.yourExercises(dataWith({}, []), index, []))).toEqual({ routine: [], recent: [] });
  });
});
