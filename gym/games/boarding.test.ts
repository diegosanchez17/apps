import { describe, expect, it } from 'vitest';
import {
  BD_BAYS, BD_BENCH, BD_SEATS, boarded, boardingFront, boardingStatus, callVehicle, isBoardingGame, isBoardingSolvable,
  newBoarding, sendToBay, sendToBench, type BoardingGame,
} from './boarding';
import { createRng } from './random';

const base = (over: Partial<BoardingGame>): BoardingGame => ({ people: [], next: 0, bays: [null, null, null], garage: [], bench: [], ...over });

describe('Todos a bordo', () => {
  it('builds a winnable board: 6 vehicles of 4 seats, 24 people, 3 in the bays', () => {
    for (const seed of [1, 2, 5, 8]) {
      const game = newBoarding(createRng(seed));
      expect(game.people).toHaveLength(24);
      expect(game.bays.filter(Boolean)).toHaveLength(BD_BAYS);
      expect(game.garage).toHaveLength(3);
      const colours = [...game.bays.map((b) => b!.color), ...game.garage];
      for (const c of new Set(colours)) expect(game.people.filter((p) => p === c)).toHaveLength(colours.filter((x) => x === c).length * BD_SEATS);
      expect(isBoardingSolvable(game)).toBe(true);
      expect(boardingStatus(game)).toBe('playing');
      expect(isBoardingGame(game)).toBe(true);
    }
  });

  it('boards the right colour, refuses the wrong one and sends a full vehicle away', () => {
    let game = base({ people: [0, 1, 0, 0, 0], bays: [{ color: 0, seated: 0 }, { color: 1, seated: 3 }, null], garage: [2] });
    expect(sendToBay(game, 1).error).toBe('wrong');
    expect(sendToBay(game, 2).error).toBe('wrong');
    game = sendToBay(game, 0).game;
    expect(game.bays[0]).toEqual({ color: 0, seated: 1 });
    game = sendToBay(game, 1).game;
    expect(game.bays[1]).toBeNull();
    for (let i = 0; i < 3; i++) game = sendToBay(game, 0).game;
    expect(game.bays[0]).toBeNull();
    expect(boarded(game)).toBe(5);
  });

  it('keeps people on the bench until a vehicle of their colour is called in', () => {
    let game = base({ people: [2, 2, 2, 2], bays: [{ color: 0, seated: 0 }, null, { color: 1, seated: 0 }], garage: [3, 2] });
    game = sendToBench(game);
    game = sendToBench(game);
    expect(game.bench).toEqual([2, 2]);
    expect(boardingFront(game)).toBe(2);
    game = callVehicle(game, 1);
    expect(game.bench).toEqual([]);
    expect(game.bays[1]).toEqual({ color: 2, seated: 2 });
    expect(game.garage).toEqual([3]);
  });

  it('loses with a full bench and nowhere for the front person to go', () => {
    const game = base({ people: [3, 3, 3, 4], next: 3, bench: [3, 3, 3], bays: [{ color: 0, seated: 0 }, { color: 1, seated: 0 }, { color: 2, seated: 0 }], garage: [3] });
    expect(game.bench).toHaveLength(BD_BENCH);
    expect(boardingStatus(game)).toBe('lost');
    expect(sendToBench(game)).toBe(game);
  });

  it('rejects broken saves', () => {
    const game = newBoarding(createRng(3));
    expect(isBoardingGame({ ...game, bays: [null] })).toBe(false);
    expect(isBoardingGame({ ...game, bench: [1, 1, 1, 1] })).toBe(false);
    expect(isBoardingGame({ ...game, people: [9] })).toBe(false);
  });
});
