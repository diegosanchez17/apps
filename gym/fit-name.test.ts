import { describe, expect, it } from 'vitest';
import { MIN_SIZE, nameSize, WRAPPED_SIZE } from './fit-name';

describe('The size of the exercise’s name', () => {
  it('stays as it is when the name and what goes beside it fit', () => {
    expect(nameSize(200, 20, 34, 343)).toBe(20);
    expect(nameSize(309, 20, 34, 343)).toBe(20);
  });

  it('goes down just enough for one line', () => {
    const size = nameSize(361, 20, 34, 343);
    expect(size).toBe(17);
    expect((361 * size) / 20 + 34).toBeLessThanOrEqual(343);
  });

  it('never goes under the smallest one: a longer name takes two lines', () => {
    expect(nameSize(386, 20, 34, 343)).toBe(MIN_SIZE);
    expect(nameSize(388, 20, 34, 343)).toBe(WRAPPED_SIZE);
  });
});
