import { describe, expect, it } from 'vitest';
import { createRng } from './random';
import { BAR_KG, isPlatesDone, isPlatesGame, newPlates, pickTotal, PLATE_KG, platesFor, platesRight, PLATES_ROUNDS, totalOf } from './plates';

describe('cuenta los discos', () => {
  it('adds both sides and the bar', () => {
    expect(totalOf([25, 10])).toBe(BAR_KG + 70);
    expect(totalOf([2.5, 1.25])).toBe(27.5);
  });

  it('deals 8 bars with more plates as it goes, heaviest first', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const game = newPlates(createRng(seed));
      expect(game.rounds).toHaveLength(PLATES_ROUNDS);
      game.rounds.forEach((round, i) => {
        expect(round.side).toHaveLength(platesFor(i));
        round.side.forEach((kg) => expect(PLATE_KG).toContain(kg));
        expect([...round.side].sort((a, b) => b - a)).toEqual(round.side);
      });
      expect(isPlatesGame(game)).toBe(true);
    }
  });

  it('offers four different totals in order, the right one among them', () => {
    for (let seed = 1; seed <= 300; seed++) {
      for (const round of newPlates(createRng(seed)).rounds) {
        expect(new Set(round.options).size).toBe(4);
        expect([...round.options].sort((a, b) => a - b)).toEqual(round.options);
        expect(round.options).toContain(totalOf(round.side));
        round.options.forEach((kg) => {
          expect(kg).toBeGreaterThan(BAR_KG);
          expect(kg % 2.5).toBe(0);
        });
      }
    }
  });

  it('counts right answers and ends after the last bar', () => {
    let game = newPlates(createRng(4));
    game.rounds.forEach((round, i) => {
      const right = totalOf(round.side);
      game = pickTotal(game, i === 0 ? round.options.find((kg) => kg !== right)! : right);
    });
    expect(isPlatesDone(game)).toBe(true);
    expect(platesRight(game)).toBe(PLATES_ROUNDS - 1);
    expect(pickTotal(game, 100)).toBe(game);
  });

  it('ignores a total that is not an option', () => {
    const game = newPlates(createRng(2));
    expect(pickTotal(game, 9999)).toBe(game);
  });

  it('rejects broken saves', () => {
    expect(isPlatesGame({ rounds: [{ side: [7], options: [30, 40] }], picks: [] })).toBe(false);
    expect(isPlatesGame({ rounds: [], picks: [] })).toBe(false);
    expect(isPlatesGame({ rounds: [{ side: [5], options: [30, 40] }], picks: [30, 40] })).toBe(false);
  });
});
