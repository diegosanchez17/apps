import { describe, expect, it } from 'vitest';
import { art, ART, ART_CLOTH, goldDumbbell } from './art';
import { PAIR_ICONS } from './pairs';
import { SQ_ICONS } from './sequence';

describe('the painted pictures', () => {
  it('has one, with its cloth, for every piece of Parejas and Secuencia', () => {
    for (const name of [...PAIR_ICONS, ...SQ_ICONS]) {
      expect(ART[name].length).toBeGreaterThan(200);
      expect(ART_CLOTH[name]).toMatch(/^#[0-9a-f]{6}$/);
    }
    expect(new Set(Object.values(ART_CLOTH)).size).toBe(PAIR_ICONS.length);
  });

  it('draws them without a broken number', () => {
    for (const picture of [...PAIR_ICONS.map(art), goldDumbbell()]) expect(picture).not.toMatch(/NaN|undefined|Infinity/);
  });
});
