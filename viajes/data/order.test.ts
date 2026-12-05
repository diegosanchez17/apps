import { describe, expect, it } from 'vitest';
import { moveItem, nextPosition } from './order';

describe('order', () => {
  it('moves items', () => {
    expect(moveItem(['a', 'b', 'c'], 2, 0)).toEqual(['c', 'a', 'b']);
    expect(moveItem(['a', 'b', 'c'], 0, 2)).toEqual(['b', 'c', 'a']);
  });
  it('computes next position', () => {
    expect(nextPosition([])).toBe(0);
    expect(nextPosition([{ position: 3 }, { position: 1 }])).toBe(4);
  });
});
