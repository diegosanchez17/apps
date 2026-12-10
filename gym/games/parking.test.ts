import { describe, expect, it } from 'vitest';
import {
  carRange, isParkingDone, isParkingGame, moveCar, newParking, parkingSolution, PK_EXIT_ROW, PK_MAX, PK_MIN, PK_SIZE,
  resetParking, undoParking, type ParkingGame,
} from './parking';
import { createRng } from './random';

const occupied = (game: ParkingGame): number => {
  const cells = new Set<number>();
  for (const car of game.cars) {
    for (let k = 0; k < car.len; k++) {
      const r = car.row + (car.horizontal ? 0 : k);
      const c = car.col + (car.horizontal ? k : 0);
      expect(r).toBeLessThan(PK_SIZE);
      expect(c).toBeLessThan(PK_SIZE);
      expect(cells.has(r * PK_SIZE + c)).toBe(false);
      cells.add(r * PK_SIZE + c);
    }
  }
  return cells.size;
};

describe('Sal del parking', () => {
  it('builds a fair board: red car on the exit row, no overlaps, a shortest solution in range', () => {
    for (const seed of [1, 2, 3, 7, 42]) {
      const game = newParking(createRng(seed));
      expect(game.cars[0]).toMatchObject({ row: PK_EXIT_ROW, horizontal: true, len: 2 });
      expect(game.cars.length).toBeGreaterThanOrEqual(8);
      occupied(game);
      expect(game.min).toBeGreaterThanOrEqual(PK_MIN);
      expect(game.min).toBeLessThanOrEqual(PK_MAX);
      expect(parkingSolution(game)).toHaveLength(game.min);
      expect(isParkingDone(game)).toBe(false);
      expect(isParkingGame(game)).toBe(true);
    }
  });

  it('is the same board for the same seed', () => {
    expect(newParking(createRng(5))).toEqual(newParking(createRng(5)));
  });

  it('slides a car only along its axis and never through another', () => {
    const game = newParking(createRng(3));
    game.cars.forEach((car, i) => {
      const [lo, hi] = carRange(game, i);
      const at = car.horizontal ? car.col : car.row;
      expect(lo).toBeLessThanOrEqual(at);
      expect(hi).toBeGreaterThanOrEqual(at);
      expect(moveCar(game, i, lo - 1)).toBe(game);
      expect(moveCar(game, i, hi + 1)).toBe(game);
      expect(moveCar(game, i, at)).toBe(game);
      if (hi > at) {
        const moved = moveCar(game, i, hi);
        expect(moved.history).toHaveLength(1);
        occupied(moved);
      }
    });
  });

  it('follows the shortest solution to the exit, then undoes and resets', () => {
    let game = newParking(createRng(11));
    const start = game.cars;
    for (const step of parkingSolution(game)) game = moveCar(game, step.car, step.to);
    expect(isParkingDone(game)).toBe(true);
    expect(game.history).toHaveLength(game.min);
    expect(moveCar(game, 1, carRange(game, 1)[0])).toBe(game);
    const back = undoParking(game);
    expect(isParkingDone(back)).toBe(false);
    expect(back.history).toHaveLength(game.min - 1);
    const fresh = resetParking(back);
    expect(fresh.cars).toEqual(start);
    expect(fresh.history).toEqual([]);
    expect(undoParking(fresh)).toBe(fresh);
  });

  it('rejects saved boards that do not fit the grid', () => {
    const game = newParking(createRng(8));
    expect(isParkingGame({ ...game, cars: [{ ...game.cars[0], col: 5 }, ...game.cars.slice(1)] })).toBe(false);
    expect(isParkingGame({ ...game, cars: [game.cars[0], game.cars[0], ...game.cars.slice(1)] })).toBe(false);
    expect(isParkingGame({ ...game, history: [{ car: 99, from: 0 }] })).toBe(false);
    expect(isParkingGame(null)).toBe(false);
  });
});
