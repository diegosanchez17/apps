import { describe, expect, it } from 'vitest';
import { followOn, petSpot } from './plaza-pets';

describe('the pets of the plaza', () => {
  it('stand beside their owner, on the other side when there is no room', () => {
    expect(petSpot({ x: 195, y: 560 }, 1).x).toBeGreaterThan(195);
    expect(petSpot({ x: 195, y: 560 }, -1).x).toBeLessThan(195);
    expect(petSpot({ x: 352, y: 560 }, 1).x).toBeLessThan(352);
    expect(petSpot({ x: 38, y: 560 }, -1).x).toBeGreaterThan(38);
  });

  it('are on the ground under whoever sits or hangs', () => {
    expect(petSpot({ x: 270, y: 310 }, 1, 25).y).toBeGreaterThan(330);
  });

  it('catch up little by little, without going past, and then stay still', () => {
    let at = { x: 0, y: 0 };
    const to = { x: 100, y: 40 };
    let last = 0;
    let frames = 0;
    while ((at.x !== to.x || at.y !== to.y) && frames++ < 2000) {
      at = followOn(at, to, 16.7);
      expect(at.x).toBeGreaterThanOrEqual(last);
      expect(at.x).toBeLessThanOrEqual(100);
      last = at.x;
    }
    expect(at).toEqual(to);
    expect(frames).toBeLessThan(400);
    expect(followOn(at, to, 16.7)).toBe(at);
  });

  it('do not appear further on after a hitch', () => {
    expect(followOn({ x: 0, y: 0 }, { x: 300, y: 0 }, 5000).x).toBeLessThan(10);
  });
});
