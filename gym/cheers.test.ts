import { describe, expect, it } from 'vitest';
import { CHEERS, pickCheer } from './cheers';

describe('cheers', () => {
  it('picks every message, and stays in range at the edges', () => {
    expect(pickCheer(() => 0)).toBe(CHEERS[0]);
    expect(pickCheer(() => 0.999999)).toBe(CHEERS[CHEERS.length - 1]);
    expect(pickCheer(() => 1)).toBe(CHEERS[CHEERS.length - 1]);
  });

  it('always brings a beer up', () => {
    for (const cheer of CHEERS) expect(`${cheer.title} ${cheer.detail}`).toMatch(/cerve|caña|lúpulo/i);
  });
});
