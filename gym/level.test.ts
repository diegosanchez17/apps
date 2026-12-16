import { describe, expect, it } from 'vitest';
import { levelFor } from './level';

describe('Level', () => {
  it('starts at 1 and goes up with the very first workout', () => {
    expect(levelFor(0)).toEqual({ level: 1, rank: 'Empezando', done: 0, needed: 1 });
    expect(levelFor(1)).toEqual({ level: 2, rank: 'Calentando', done: 0, needed: 2 });
  });

  it('takes one more workout each time, up to eight', () => {
    expect([3, 6, 10, 15, 21, 28, 36, 44, 52].map((workouts) => levelFor(workouts).level)).toEqual([3, 4, 5, 6, 7, 8, 9, 10, 11]);
    expect(levelFor(8)).toEqual({ level: 4, rank: 'En marcha', done: 2, needed: 4 });
    expect(levelFor(51)).toMatchObject({ level: 10, done: 7, needed: 8 });
  });

  it('never goes down or skips a level', () => {
    for (let workouts = 1; workouts < 400; workouts++) {
      expect([0, 1]).toContain(levelFor(workouts).level - levelFor(workouts - 1).level);
    }
    expect(levelFor(400).rank).toBe('Leyenda');
  });
});
