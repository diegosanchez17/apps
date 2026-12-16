import { describe, expect, it } from 'vitest';
import { nextPending, openExercise } from './focus';

const sets = (...done: boolean[]) => done.map((value) => ({ done: value }));

describe('openExercise', () => {
  const order = ['a', 'b', 'c'];

  it('opens the first exercise that is not complete', () => {
    expect(openExercise(order, { a: sets(true, true), b: sets(true, false), c: sets(false) })).toBe('b');
  });

  it('keeps the one the user chose, even if it is complete', () => {
    expect(openExercise(order, { a: sets(true), b: sets(false), c: sets(false) }, 'a')).toBe('a');
    expect(openExercise(order, { a: sets(false), b: sets(false), c: sets(false) }, 'c')).toBe('c');
  });

  it('ignores a choice that is not in this day', () => {
    expect(openExercise(order, { a: sets(true), b: sets(false), c: sets(false) }, 'zzz')).toBe('b');
  });

  it('opens nothing once everything is done', () => {
    expect(openExercise(order, { a: sets(true), b: sets(true), c: sets(true) })).toBeUndefined();
  });

  it('treats an exercise with no logged sets yet as not complete', () => {
    expect(openExercise(order, { a: sets(true) })).toBe('b');
  });
});

describe('nextPending', () => {
  const order = ['a', 'b', 'c', 'd'];
  it('is the next incomplete exercise after the one just finished, wrapping round', () => {
    const entries = { a: sets(false), b: sets(true), c: sets(true), d: sets(false) };
    expect(nextPending(order, entries, 'b')).toBe('d');
    expect(nextPending(order, entries, 'd')).toBe('a');
  });
  it('is undefined when nothing else is left', () => {
    expect(nextPending(order, { a: sets(true), b: sets(true), c: sets(true), d: sets(true) }, 'b')).toBeUndefined();
  });
});
