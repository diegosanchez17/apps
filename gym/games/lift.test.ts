import { describe, expect, it } from 'vitest';
import { createRng } from './random';
import { inZone, isLiftGame, LIFT_LIVES, LIFT_REPS, liftStatus, liftZone, markerAt, newLift, tapLift } from './lift';

describe('levanta la barra', () => {
  it('sweeps from the left edge to the right and back', () => {
    expect(markerAt(0, 1)).toBe(0);
    expect(markerAt(0.25, 1)).toBeCloseTo(0.5);
    expect(markerAt(0.5, 1)).toBeCloseTo(1);
    expect(markerAt(0.75, 1)).toBeCloseTo(0.5);
    expect(markerAt(1, 2)).toBeCloseTo(0);
  });

  it('narrows the zone and speeds up each rep, always inside the meter', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const game = newLift(createRng(seed));
      expect(game.zones).toHaveLength(LIFT_REPS);
      game.zones.forEach((zone, i) => {
        expect(zone.center - zone.width / 2).toBeGreaterThan(0);
        expect(zone.center + zone.width / 2).toBeLessThan(1);
        if (i > 0) {
          expect(zone.width).toBeLessThan(game.zones[i - 1].width);
          expect(zone.speed).toBeGreaterThan(game.zones[i - 1].speed);
        }
      });
      expect(isLiftGame(game)).toBe(true);
    }
  });

  it('wins after 10 reps in the zone', () => {
    let game = newLift(createRng(3));
    for (let i = 0; i < LIFT_REPS; i++) game = tapLift(game, liftZone(game).center);
    expect(game.reps).toBe(LIFT_REPS);
    expect(liftStatus(game)).toBe('won');
    expect(tapLift(game, 0.5)).toBe(game);
  });

  it('loses after 3 misses, keeping the reps made', () => {
    let game = newLift(createRng(5));
    game = tapLift(game, liftZone(game).center);
    for (let i = 0; i < LIFT_LIVES; i++) {
      const zone = liftZone(game);
      const outside = zone.center > 0.5 ? 0.01 : 0.99;
      expect(inZone(zone, outside)).toBe(false);
      game = tapLift(game, outside);
    }
    expect(game.reps).toBe(1);
    expect(liftStatus(game)).toBe('lost');
  });

  it('counts the zone edges as in', () => {
    const zone = { center: 0.5, width: 0.2, speed: 1 };
    expect(inZone(zone, 0.4)).toBe(true);
    expect(inZone(zone, 0.6)).toBe(true);
    expect(inZone(zone, 0.61)).toBe(false);
  });

  it('rejects broken saves', () => {
    expect(isLiftGame({ zones: [], reps: 0, misses: 0 })).toBe(false);
    expect(isLiftGame({ zones: [{ center: 0.5, width: 0.2, speed: 1 }], reps: 0, misses: 4 })).toBe(false);
    expect(isLiftGame({ zones: [{ center: 1.5, width: 0.2, speed: 1 }], reps: 0, misses: 0 })).toBe(false);
  });
});
