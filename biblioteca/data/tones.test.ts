import { describe, expect, it } from 'vitest';
import { cleanLibrary } from './merge';
import { isTone, TONES } from './tones';

const channels = (hex: string): number[] => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));

describe('background tones', () => {
  it('are all pastel: light and soft', () => {
    for (const { color } of TONES) {
      const rgb = channels(color);
      expect(Math.min(...rgb)).toBeGreaterThanOrEqual(0xa8);
      expect(Math.max(...rgb)).toBeGreaterThanOrEqual(0xdc);
    }
  });
  it('survive a backup, and anything else is dropped', () => {
    const lib = cleanLibrary({ entries: { a: { id: 'a', tone: 'menta' }, b: { id: 'b', tone: 'red;}' }, c: { id: 'c' } } });
    expect([lib.entries.a.tone, lib.entries.b.tone, lib.entries.c.tone]).toEqual(['menta', null, null]);
    expect(isTone('toString')).toBe(false);
  });
});
