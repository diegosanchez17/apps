import { describe, expect, it } from 'vitest';
import { shownSet, stepReps, stepWeight } from './set-steps';

describe('− and + on the weight', () => {
  it('moves by the step of the exercise from whatever is there', () => {
    expect(stepWeight('42', 1, 2, false)).toBe('44');
    expect(stepWeight('42,5', 1, 2.5, false)).toBe('45');
    expect(stepWeight('0.1', 1, 0.2, false)).toBe('0,3');
  });

  it('starts from nothing, and goes back to nothing (body weight), never under it', () => {
    expect(stepWeight('', 1, 2.5, false)).toBe('2,5');
    expect(stepWeight('2', -1, 2, false)).toBe('');
    expect(stepWeight('1', -1, 2, false)).toBe('');
    expect(stepWeight('', -1, 5, false)).toBe('');
  });

  it('with an assisted exercise 0 is a value of its own: no help at all', () => {
    expect(stepWeight('5', -1, 5, true)).toBe('0');
    expect(stepWeight('0', -1, 5, true)).toBe('0');
    expect(stepWeight('', 1, 5, true)).toBe('5');
  });
});

describe('− and + on the reps', () => {
  it('moves one by one and empties under 1', () => {
    expect(stepReps('8', 1)).toBe('9');
    expect(stepReps('', 1)).toBe('1');
    expect(stepReps('1', -1)).toBe('');
    expect(stepReps('', -1)).toBe('');
  });
});

describe('What a set shows', () => {
  const last = { weight: '40', reps: '8', done: true };
  it('fills only what is empty with last time', () => {
    expect(shownSet({ weight: '', reps: '', done: false }, last)).toEqual({ weight: '40', reps: '8' });
    expect(shownSet({ weight: '45', reps: '', done: false }, last)).toEqual({ weight: '45', reps: '8' });
    expect(shownSet({ weight: '', reps: '', done: false }, undefined)).toEqual({ weight: '', reps: '' });
  });

  it('once done, says what was done and nothing else', () => {
    expect(shownSet({ weight: '', reps: '12', done: true }, last)).toEqual({ weight: '', reps: '12' });
  });
});
