import { describe, expect, it } from 'vitest';
import { draftKey, migrate, type GymData, type Session, type SetLog } from './data';
import { mergeStore } from './store-merge';

const KEY = draftKey('r', 'd1');
const set = (weight: string, done = true): SetLog => ({ weight, reps: '8', done });
const EMPTY: SetLog = { weight: '', reps: '', done: false };
const workout = (id: string, date: string): Session => ({ id, date, routineId: 'r', dayId: 'd1', entries: { squat: [set('50')] } });
const draft = (id: string, sets: SetLog[], more: Partial<Session> = {}): Session =>
  ({ id, date: '2026-12-23T18:00:00Z', routineId: 'r', dayId: 'd1', entries: { squat: sets }, ...more });

function account(change: Partial<GymData> = {}): GymData {
  return migrate(structuredClone({
    version: 2, sessions: [], drafts: {}, activeRoutineId: 'r', shop: { owned: [] },
    exercises: { squat: { id: 'squat', name: 'Sentadilla' }, press: { id: 'press', name: 'Press' } },
    routines: [{ id: 'r', name: 'R', createdAt: '2026-12-01T00:00:00Z', days: [{ id: 'd1', name: 'Pierna', focus: '', color: '#10b981',
      exercises: [{ exerciseId: 'squat', sets: 2, reps: '8', restSeconds: 90 }] }] }],
    ...change,
  }));
}
// What the cloud gives back: the same data with its keys in another order.
const shuffled = (value: unknown): unknown => (Array.isArray(value) ? value.map(shuffled)
  : value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).reverse().map(([k, v]) => [k, shuffled(v)])) : value);
const merge = (base: GymData | undefined, mine: GymData, theirs: GymData): GymData =>
  mergeStore('gym', shuffled(base), mine, shuffled(theirs)) as GymData;
const ids = (data: GymData): string[] => data.sessions.map((session) => session.id);

describe('workouts', () => {
  const monday = workout('mon', '2026-12-21T18:00:00Z');
  const tuesday = workout('tue', '2026-12-22T18:00:00Z');
  const wednesday = workout('wed', '2026-12-23T18:00:00Z');

  it('an old copy that only drew new rest games does not take away the workout saved elsewhere', () => {
    const old = account({ blocks: [{ at: '2026-12-24T00:05:00Z', games: ['pairs'] }] });
    expect(ids(merge(account(), old, account({ sessions: [wednesday] })))).toEqual(['wed']);
  });
  it('keeps the ones saved on each phone, in date order', () => {
    const merged = merge(account({ sessions: [monday] }), account({ sessions: [monday, wednesday] }), account({ sessions: [monday, tuesday] }));
    expect(ids(merged)).toEqual(['mon', 'tue', 'wed']);
  });
  it('one deleted on a phone stays deleted', () => {
    const base = account({ sessions: [monday, tuesday] });
    expect(ids(merge(base, account({ sessions: [tuesday] }), account({ sessions: [monday, tuesday, wednesday] })))).toEqual(['tue', 'wed']);
    expect(ids(merge(base, account({ sessions: [monday, tuesday, wednesday] }), account({ sessions: [tuesday] })))).toEqual(['tue', 'wed']);
  });
  it('without a common copy to compare with, keeps them all', () => {
    expect(ids(merge(undefined, account({ sessions: [monday] }), account({ sessions: [tuesday] })))).toEqual(['mon', 'tue']);
  });
});

describe('the workout under way', () => {
  it('keeps the sets done on each phone', () => {
    const base = account({ drafts: { [KEY]: draft('x', [EMPTY, EMPTY]) } });
    const merged = merge(base, account({ drafts: { [KEY]: draft('x', [set('50'), EMPTY]) } }), account({ drafts: { [KEY]: draft('x', [EMPTY, set('60')]) } }));
    expect(merged.drafts[KEY].entries.squat).toEqual([set('50'), set('60')]);
  });
  it('a set done wins over the same one only typed in', () => {
    const base = account({ drafts: { [KEY]: draft('x', [EMPTY]) } });
    const typed = account({ drafts: { [KEY]: draft('x', [set('5', false)]) } });
    const done = account({ drafts: { [KEY]: draft('x', [set('50')]) } });
    expect(merge(base, typed, done).drafts[KEY].entries.squat).toEqual([set('50')]);
    expect(merge(base, done, typed).drafts[KEY].entries.squat).toEqual([set('50')]);
  });
  it('un-ticking a set is respected when nobody else touched it', () => {
    const base = account({ drafts: { [KEY]: draft('x', [set('50'), set('50')]) } });
    const mine = account({ drafts: { [KEY]: draft('x', [set('50'), EMPTY]) } });
    const theirs = account({ drafts: { [KEY]: draft('x', [set('50'), set('50')]) }, status: 'hola' });
    expect(merge(base, mine, theirs).drafts[KEY].entries.squat).toEqual([set('50'), EMPTY]);
  });
  it('one with sets done wins over a blank one opened meanwhile, whichever phone has it', () => {
    const started = account({ drafts: { [KEY]: draft('x', [set('50'), EMPTY]) } });
    const blank = account({ drafts: { [KEY]: draft('y', [EMPTY, EMPTY]) } });
    expect(merge(account(), blank, started).drafts[KEY]).toMatchObject({ id: 'x', entries: { squat: [set('50'), EMPTY] } });
    expect(merge(account(), started, blank).drafts[KEY]).toMatchObject({ id: 'x', entries: { squat: [set('50'), EMPTY] } });
  });
  it('finished on one phone, it does not come back as half done from the other', () => {
    const base = account({ drafts: { [KEY]: draft('x', [set('50'), EMPTY]) } });
    const finished = account({ sessions: [workout('x', '2026-12-23T19:00:00Z')], drafts: { [KEY]: draft('new', [EMPTY, EMPTY]) } });
    const stale = account({ drafts: { [KEY]: draft('x', [set('50'), set('9', false)]) } });
    for (const merged of [merge(base, finished, stale), merge(base, stale, finished)]) {
      expect(ids(merged)).toEqual(['x']);
      expect(merged.drafts[KEY]?.id).toBe('new');
    }
  });
  it('never mixes the rest games of two draws', () => {
    const one = { block: ['wordsearch', 'crossword'], blockAt: '2026-12-23T18:00:00Z', games: ['crossword'] } as Partial<Session>;
    const two = { block: ['pairs', 'slide'], blockAt: '2026-12-24T00:05:00Z' } as Partial<Session>;
    const merged = merge(account({ drafts: { [KEY]: draft('x', [EMPTY]) } }), account({ drafts: { [KEY]: draft('x', [EMPTY], two) } }), account({ drafts: { [KEY]: draft('x', [EMPTY], one) } }));
    expect(merged.drafts[KEY]).toMatchObject({ block: ['pairs', 'slide'], blockAt: two.blockAt });
    expect(merged.drafts[KEY].games).toBeUndefined();
  });
  it('runs from the first set done on any phone to the latest one', () => {
    const base = account({ drafts: { [KEY]: draft('x', [EMPTY, EMPTY]) } });
    const mine = account({ drafts: { [KEY]: draft('x', [set('1'), EMPTY], { startedAt: '2026-12-23T18:10:00Z', lastSetAt: '2026-12-23T18:10:00Z' }) } });
    const theirs = account({ drafts: { [KEY]: draft('x', [EMPTY, set('2')], { startedAt: '2026-12-23T18:00:00Z', lastSetAt: '2026-12-23T18:05:00Z' }) } });
    expect(merge(base, mine, theirs).drafts[KEY]).toMatchObject({ startedAt: '2026-12-23T18:00:00Z', lastSetAt: '2026-12-23T18:10:00Z' });
  });
});

describe('the rest of the account', () => {
  it('joins a routine edited on one phone with a new one made on another', () => {
    const base = account();
    const mine = structuredClone(base);
    mine.routines[0].days[0].exercises.push({ exerciseId: 'press', sets: 3, reps: '10', restSeconds: 60 });
    const theirs = structuredClone(base);
    theirs.routines[0].name = 'Fuerza';
    theirs.routines.push({ id: 'r2', name: 'Otra', createdAt: '2026-12-22T00:00:00Z', days: [] });
    const merged = merge(base, mine, theirs);
    expect(merged.routines.map((routine) => routine.name)).toEqual(['Fuerza', 'Otra']);
    expect(merged.routines[0].days[0].exercises.map((exercise) => exercise.exerciseId)).toEqual(['squat', 'press']);
  });
  it('keeps what was bought on each phone', () => {
    const owned = (...list: string[]): GymData => account({ shop: { owned: list } });
    expect(merge(owned('neon'), owned('neon', 'pastel'), owned('neon', 'tierra')).shop.owned).toEqual(['neon', 'pastel', 'tierra']);
  });
  it('leaves both copies untouched', () => {
    const base = account(), mine = account({ sessions: [workout('a', '2026-12-22T18:00:00Z')] }), theirs = account({ sessions: [workout('b', '2026-12-21T18:00:00Z')] });
    const before = JSON.stringify([base, mine, theirs]);
    mergeStore('gym', base, mine, theirs);
    expect(JSON.stringify([base, mine, theirs])).toBe(before);
  });
});

describe('the other stores', () => {
  it('keeps the best score of each game', () => {
    expect(mergeStore('gym-arcade-best', { stack: 5 }, { stack: 9, rope: 1 }, { stack: 7, rope: 4 })).toEqual({ stack: 9, rope: 4 });
  });
  it('a medal seen on any phone is seen', () => {
    expect(mergeStore('gym-medals-seen', ['a'], ['a', 'b'], ['a', 'c'])).toEqual(['a', 'b', 'c']);
  });
  it('joins the settings one by one', () => {
    expect(mergeStore('gym-settings', { theme: 'dark', markToday: false }, { theme: 'light', markToday: false }, { theme: 'dark', markToday: true })).toEqual({ theme: 'light', markToday: true });
  });
  it('keeps each game half played', () => {
    expect(mergeStore('gym-games', { version: 1 }, { version: 1, slide: { moves: 1 } }, { version: 1, pairs: { moves: 2 } })).toEqual({ version: 1, slide: { moves: 1 }, pairs: { moves: 2 } });
  });
});
