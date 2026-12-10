import { describe, expect, it } from 'vitest';
import {
  dotColor, flowFilled, flowGrab, flowJoined, flowStep, FL_SIZE, isFlowDone, isFlowGame, isNeighbour, isPathJoined, newFlow, type FlowGame,
} from './flow';
import { createRng } from './random';

// Draws a colour's whole path the way a finger would: grab its first cell, then step along.
function draw(game: FlowGame, _color: number, cells: number[]): FlowGame {
  const grabbed = flowGrab(game, cells[0]);
  if (!grabbed) throw new Error('nothing to grab');
  let next = grabbed.game;
  for (const cell of cells.slice(1)) next = flowStep(next, grabbed.color, cell);
  return next;
}

describe('Conecta colores', () => {
  it('builds a board whose own layout fills every cell with paths between each pair', () => {
    for (const seed of [1, 2, 3, 9, 30]) {
      const game = newFlow(createRng(seed));
      expect(game.dots.length).toBeGreaterThanOrEqual(5);
      expect(game.dots.length).toBeLessThanOrEqual(6);
      const cells = game.solution.flat();
      expect(new Set(cells).size).toBe(FL_SIZE * FL_SIZE);
      game.solution.forEach((p, c) => {
        expect(p.length).toBeGreaterThanOrEqual(3);
        expect([p[0], p[p.length - 1]]).toEqual(game.dots[c]);
        p.forEach((cell, i) => { if (i) expect(isNeighbour(p[i - 1], cell, FL_SIZE)).toBe(true); });
      });
      expect(isFlowGame(game)).toBe(true);
      expect(isFlowDone(game)).toBe(false);
    }
  });

  it('is solved by drawing the layout it was cut from', () => {
    let game = newFlow(createRng(4));
    game.solution.forEach((p, c) => { game = draw(game, c, p); });
    expect(flowJoined(game)).toBe(game.dots.length);
    expect(flowFilled(game)).toBe(1);
    expect(isFlowDone(game)).toBe(true);
    expect(flowGrab(game, game.dots[0][0])).toBeUndefined();
  });

  it('backs up over its own path, stops at other dots and cuts other paths', () => {
    let game = newFlow(createRng(6));
    const [first, second] = game.solution;
    game = draw(game, 0, first.slice(0, 3));
    expect(game.paths[0]).toEqual(first.slice(0, 3));
    game = flowStep(game, 0, first[1]);
    expect(game.paths[0]).toEqual(first.slice(0, 2));
    // Not next to the end: nothing happens.
    const far = Array.from({ length: FL_SIZE * FL_SIZE }, (_, i) => i).find((cell) => !isNeighbour(first[1], cell, FL_SIZE) && cell !== first[1])!;
    expect(flowStep(game, 0, far)).toBe(game);
    // Another colour drawn over colour 0's path cuts it where it passes.
    game = draw(game, 0, first);
    expect(isPathJoined(game, 0)).toBe(true);
    const crossing = first[1];
    const start = flowGrab(game, second[0])!;
    let cut = start.game;
    const beside = Array.from({ length: FL_SIZE * FL_SIZE }, (_, i) => i)
      .find((cell) => isNeighbour(cell, crossing, FL_SIZE) && dotColor(cut, cell) < 0 && !first.includes(cell));
    if (beside !== undefined) {
      cut = { ...cut, paths: cut.paths.map((p, c) => (c === 1 ? [second[0], beside] : p)) };
      cut = flowStep(cut, 1, crossing);
      expect(cut.paths[1].at(-1)).toBe(crossing);
      expect(cut.paths[0]).toEqual(first.slice(0, 1));
    }
    // A dot of another colour blocks.
    const other = game.dots[1][0];
    const nextToOther = game.paths[0].find((cell) => isNeighbour(cell, other, FL_SIZE));
    if (nextToOther !== undefined) {
      const grabbed = flowGrab(game, nextToOther)!;
      expect(flowStep(grabbed.game, 0, other)).toBe(grabbed.game);
    }
  });

  it('starts a colour again from its dot, and rejects broken saves', () => {
    let game = newFlow(createRng(12));
    game = draw(game, 2, game.solution[2]);
    expect(isPathJoined(game, 2)).toBe(true);
    game = flowGrab(game, game.dots[2][1])!.game;
    expect(game.paths[2]).toEqual([game.dots[2][1]]);
    expect(isFlowGame({ ...game, paths: game.paths.map((p, c) => (c === 0 ? [game.dots[1][0]] : p)) })).toBe(false);
    expect(isFlowGame({ ...game, dots: [game.dots[0], game.dots[0], ...game.dots.slice(2)] })).toBe(false);
    expect(isFlowGame(undefined)).toBe(false);
  });
});
