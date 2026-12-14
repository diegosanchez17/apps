// Desliza y ordena: eight numbered plates in a 3×3 rack with one gap. Tap a plate in the gap's row or column and
// it slides in, pushing the ones between. Done when they read 1 to 8 with the gap last. Boards come from random
// slides off the solved rack (so always solvable) and are kept only when the shortest way is 12 to 20 moves.

import { isIndex, randomInt, type Rng } from './random';

export const SL_SIZE = 3;
export const SL_MIN = 12;
export const SL_MAX = 20;
const SOLVED = [1, 2, 3, 4, 5, 6, 7, 8, 0];

export interface SlideGame {
  // 0 is the gap; one value per cell, row by row.
  start: number[];
  tiles: number[];
  // Plates moved so far (a slide of two plates counts two).
  moves: number;
  // The shortest way from the start.
  min: number;
}

const near = (cell: number): number[] => {
  const r = Math.floor(cell / SL_SIZE);
  const c = cell % SL_SIZE;
  return [r > 0 ? cell - SL_SIZE : -1, r < SL_SIZE - 1 ? cell + SL_SIZE : -1, c > 0 ? cell - 1 : -1, c < SL_SIZE - 1 ? cell + 1 : -1].filter((n) => n >= 0);
};

// Breadth-first from the board to the solved rack (the whole space is 181 440 boards; this stops much sooner).
export function slideDistance(tiles: readonly number[]): number {
  const goal = SOLVED.join('');
  let frontier = [tiles.join('')];
  const seen = new Set(frontier);
  for (let depth = 0; frontier.length; depth++) {
    const next: string[] = [];
    for (const key of frontier) {
      if (key === goal) return depth;
      const gap = key.indexOf('0');
      for (const n of near(gap)) {
        const a = key.split('');
        [a[gap], a[n]] = [a[n], a[gap]];
        const k = a.join('');
        if (!seen.has(k)) { seen.add(k); next.push(k); }
      }
    }
    frontier = next;
  }
  return Infinity;
}

export function newSlide(rng: Rng): SlideGame {
  for (;;) {
    const tiles = [...SOLVED];
    let gap = 8;
    let prev = -1;
    for (let step = 0; step < 60; step++) {
      const options = near(gap).filter((n) => n !== prev);
      const n = options[randomInt(rng, options.length)];
      [tiles[gap], tiles[n]] = [tiles[n], tiles[gap]];
      prev = gap;
      gap = n;
    }
    const min = slideDistance(tiles);
    if (min >= SL_MIN && min <= SL_MAX) return { start: tiles, tiles, moves: 0, min };
  }
}

export const isSlideDone = (game: SlideGame): boolean => game.tiles.every((t, i) => t === SOLVED[i]);

// Which plates a tap on `cell` would move: those between it and the gap, when they share a row or column.
export function slideLine(game: SlideGame, cell: number): number[] {
  const gap = game.tiles.indexOf(0);
  if (cell === gap || !isIndex(cell, 0, 9)) return [];
  const [gr, gc] = [Math.floor(gap / SL_SIZE), gap % SL_SIZE];
  const [r, c] = [Math.floor(cell / SL_SIZE), cell % SL_SIZE];
  if (r !== gr && c !== gc) return [];
  const step = r === gr ? Math.sign(c - gc) : Math.sign(r - gr) * SL_SIZE;
  const line: number[] = [];
  for (let at = gap + step; ; at += step) { line.push(at); if (at === cell) break; }
  return line;
}

export function slideTap(game: SlideGame, cell: number): SlideGame {
  if (isSlideDone(game)) return game;
  const line = slideLine(game, cell);
  if (!line.length) return game;
  const tiles = [...game.tiles];
  let gap = tiles.indexOf(0);
  for (const at of line) { tiles[gap] = tiles[at]; tiles[at] = 0; gap = at; }
  return { ...game, tiles, moves: game.moves + line.length };
}

export const resetSlide = (game: SlideGame): SlideGame => (isSlideDone(game) ? game : { ...game, tiles: game.start, moves: 0 });

const isRack = (list: unknown): boolean =>
  Array.isArray(list) && list.length === 9 && [...list].sort((a, b) => a - b).every((v, i) => v === i);

export function isSlideGame(value: unknown): value is SlideGame {
  const g = value as SlideGame;
  return !!g && typeof g === 'object' && isRack(g.start) && isRack(g.tiles) && isIndex(g.moves, 0, 10000) && isIndex(g.min, 1, 32);
}
