// Apaga los focos: a 5×5 grid of gym spotlights, some on. Tapping one flips it and the four beside it; the goal is
// every light off. Boards are made by tapping a solved (dark) board at random, so there is always a way back:
// tapping those same cells again. Always ends solved; undo and «empezar de nuevo» help.

import { isIndex, randomInt, type Rng } from './random';

export const LT_SIZE = 5;

export interface LightsGame {
  size: number;
  // 1 = on, one per cell (row * size + col).
  start: number[];
  on: number[];
  // Cells tapped, in order (for undo and the move count).
  taps: number[];
  // How many taps built the board: it can be solved in this many or fewer.
  par: number;
}

const flipAt = (on: number[], cell: number, size: number): number[] => {
  const next = [...on];
  const r = Math.floor(cell / size);
  const c = cell % size;
  for (const [dr, dc] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const rr = r + dr;
    const cc = c + dc;
    if (rr >= 0 && rr < size && cc >= 0 && cc < size) next[rr * size + cc] ^= 1;
  }
  return next;
};

export function newLights(rng: Rng, size = LT_SIZE): LightsGame {
  for (;;) {
    const count = 5 + randomInt(rng, 3);
    const cells = new Set<number>();
    while (cells.size < count) cells.add(randomInt(rng, size * size));
    let on = Array<number>(size * size).fill(0);
    for (const cell of cells) on = flipAt(on, cell, size);
    const lit = on.filter(Boolean).length;
    // Enough to think about, but no wall of light.
    if (lit >= 7 && lit <= 16) return { size, start: on, on, taps: [], par: count };
  }
}

export const litCount = (game: LightsGame): number => game.on.filter(Boolean).length;
export const isLightsDone = (game: LightsGame): boolean => litCount(game) === 0;

export function tapLight(game: LightsGame, cell: number): LightsGame {
  if (isLightsDone(game) || !isIndex(cell, 0, game.size * game.size)) return game;
  return { ...game, on: flipAt(game.on, cell, game.size), taps: [...game.taps, cell] };
}

export function undoLights(game: LightsGame): LightsGame {
  if (!game.taps.length || isLightsDone(game)) return game;
  const last = game.taps[game.taps.length - 1];
  return { ...game, on: flipAt(game.on, last, game.size), taps: game.taps.slice(0, -1) };
}

export const resetLights = (game: LightsGame): LightsGame => (isLightsDone(game) ? game : { ...game, on: game.start, taps: [] });

export function isLightsGame(value: unknown): value is LightsGame {
  const g = value as LightsGame;
  if (!g || typeof g !== 'object' || g.size !== LT_SIZE || !isIndex(g.par, 1, 26)) return false;
  const bits = (list: unknown) => Array.isArray(list) && list.length === LT_SIZE * LT_SIZE && list.every((b) => b === 0 || b === 1);
  return bits(g.start) && bits(g.on) && Array.isArray(g.taps) && g.taps.every((t) => isIndex(t, 0, LT_SIZE * LT_SIZE));
}
