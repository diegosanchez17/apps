// The rest under way, kept on this phone so that a reload in the middle of it does not lose it.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { dropRest, keepRest, keptRest } from './rest';

const NOW = new Date(2026, 11, 30, 18).getTime();
const under = new Set(['w1']);

beforeEach(() => {
  const kept = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => { kept.set(key, value); },
    removeItem: (key: string) => { kept.delete(key); },
  });
});

describe('a rest after a reload', () => {
  it('goes on where it was', () => {
    keepRest({ endsAt: NOW + 60_000, total: 90, workout: 'w1' });
    expect(keptRest(under, NOW)).toEqual({ endsAt: NOW + 60_000, total: 90, workout: 'w1' });
  });
  it('is gone once its time is over', () => {
    keepRest({ endsAt: NOW + 60_000, total: 90, workout: 'w1' });
    expect(keptRest(under, NOW + 60_000)).toBeUndefined();
  });
  it('is gone once skipped', () => {
    keepRest({ endsAt: NOW + 60_000, total: 90, workout: 'w1' });
    dropRest();
    expect(keptRest(under, NOW)).toBeUndefined();
  });
  it('belongs to its workout: with another one, or another account, it does not show', () => {
    keepRest({ endsAt: NOW + 60_000, total: 90, workout: 'w1' });
    expect(keptRest(new Set(['w2']), NOW)).toBeUndefined();
    expect(keptRest(new Set(), NOW)).toBeUndefined();
  });
  it('is not believed when the clock of the phone was moved: never longer than the rest itself', () => {
    keepRest({ endsAt: NOW + 60_000, total: 90, workout: 'w1' });
    expect(keptRest(under, NOW - 3_600_000)).toBeUndefined();
  });
  it('is not believed when what is kept makes no sense', () => {
    for (const odd of ['null', '3', '{"endsAt":"x","total":90,"workout":"w1"}', `{"endsAt":${NOW + 1000},"workout":"w1"}`]) {
      localStorage.setItem('apps:gym-rest', odd);
      expect(keptRest(under, NOW), odd).toBeUndefined();
    }
  });
});
