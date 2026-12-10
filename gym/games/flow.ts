// Conecta colores: a 6×6 board with pairs of coloured dots. Draw a path from each dot to its twin; paths never
// cross, and the board is done when every pair is joined and no cell is left empty. Boards are built here: one
// random path through every cell, cut into pieces whose ends become the dots, so there is always a way. Any
// layout that follows the rules counts, not only that one. Always ends solved.

import { isIndex, randomInt, shuffle, type Rng } from './random';

export const FL_SIZE = 6;
export const FL_COLORS = ['#e5484d', '#3b82f6', '#22c55e', '#eab308', '#a855f7', '#f97316', '#06b6d4'] as const;
export const FL_NAMES = ['rojo', 'azul', 'verde', 'amarillo', 'morado', 'naranja', 'cian'] as const;

export interface FlowGame {
  size: number;
  // One pair of cells (row * size + col) per colour.
  dots: [number, number][];
  // The path drawn for each colour, always starting at one of its dots (empty when not started).
  paths: number[][];
  // The layout the board was cut from.
  solution: number[][];
}

const neighbours = (cell: number, size: number): number[] => {
  const r = Math.floor(cell / size);
  const c = cell % size;
  return [r > 0 ? cell - size : -1, r < size - 1 ? cell + size : -1, c > 0 ? cell - 1 : -1, c < size - 1 ? cell + 1 : -1].filter((n) => n >= 0);
};
export const isNeighbour = (a: number, b: number, size: number): boolean => neighbours(a, size).includes(b);

// A random path through every cell: a zigzag shuffled by «backbite» moves (join an end to a cell beside it and
// turn the loop that makes round), which keeps it one path through all cells at every step.
function randomTour(rng: Rng, size: number): number[] {
  let path: number[] = [];
  for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) path.push(r * size + (r % 2 ? size - 1 - c : c));
  for (let step = 0; step < size * size * 40; step++) {
    if (rng() < 0.5) path.reverse();
    const end = path[path.length - 1];
    const options = neighbours(end, size).filter((n) => n !== path[path.length - 2]);
    const pick = options[randomInt(rng, options.length)];
    const at = path.indexOf(pick);
    path = [...path.slice(0, at + 1), ...path.slice(at + 1).reverse()];
  }
  return path;
}

// Cuts the tour into `count` pieces of 3+ cells whose two ends are not side by side (that pair would be trivial).
function cutTour(rng: Rng, tour: number[], count: number, size: number): number[][] | undefined {
  for (let tries = 0; tries < 200; tries++) {
    const cuts = new Set<number>();
    while (cuts.size < count - 1) cuts.add(3 + randomInt(rng, tour.length - 5));
    const points = [0, ...[...cuts].sort((a, b) => a - b), tour.length];
    const pieces = points.slice(1).map((end, i) => tour.slice(points[i], end));
    if (pieces.every((p) => p.length >= 3 && !isNeighbour(p[0], p[p.length - 1], size))) return pieces;
  }
  return undefined;
}

export function newFlow(rng: Rng, size = FL_SIZE): FlowGame {
  for (;;) {
    const pieces = cutTour(rng, randomTour(rng, size), 5 + randomInt(rng, 2), size);
    if (!pieces) continue;
    const solution = shuffle(rng, pieces);
    return { size, dots: solution.map((p) => [p[0], p[p.length - 1]]), paths: solution.map(() => []), solution };
  }
}

export const dotColor = (game: FlowGame, cell: number): number => game.dots.findIndex(([a, b]) => a === cell || b === cell);

export function isPathJoined(game: FlowGame, color: number): boolean {
  const path = game.paths[color];
  const [a, b] = game.dots[color];
  return path.length >= 2 && ((path[0] === a && path[path.length - 1] === b) || (path[0] === b && path[path.length - 1] === a));
}

export const flowJoined = (game: FlowGame): number => game.dots.filter((_, c) => isPathJoined(game, c)).length;
export const flowFilled = (game: FlowGame): number => new Set(game.paths.flat()).size / (game.size * game.size);
export const isFlowDone = (game: FlowGame): boolean => flowJoined(game) === game.dots.length && flowFilled(game) === 1;

const withPath = (game: FlowGame, color: number, path: number[]): FlowGame =>
  ({ ...game, paths: game.paths.map((p, c) => (c === color ? path : p)) });

// Finger down: on a dot, its colour starts again from there; on a path, it carries on from that cell.
export function flowGrab(game: FlowGame, cell: number): { game: FlowGame; color: number } | undefined {
  if (isFlowDone(game)) return undefined;
  const dot = dotColor(game, cell);
  if (dot >= 0) return { game: withPath(game, dot, [cell]), color: dot };
  const color = game.paths.findIndex((p) => p.includes(cell));
  if (color < 0) return undefined;
  const path = game.paths[color];
  return { game: withPath(game, color, path.slice(0, path.indexOf(cell) + 1)), color };
}

// Finger onto the next cell: back over its own path shortens it; another colour's path is cut there; a dot of
// another colour stops it; its twin dot joins the pair (and nothing goes on from there).
export function flowStep(game: FlowGame, color: number, cell: number): FlowGame {
  const path = game.paths[color];
  const last = path[path.length - 1];
  if (last === undefined || !isNeighbour(last, cell, game.size)) return game;
  const back = path.indexOf(cell);
  if (back >= 0) return withPath(game, color, path.slice(0, back + 1));
  if (isPathJoined(game, color)) return game;
  const dot = dotColor(game, cell);
  if (dot >= 0 && dot !== color) return game;
  const paths = game.paths.map((p, c) => (c === color ? [...path, cell] : p.includes(cell) ? p.slice(0, p.indexOf(cell)) : p));
  return { ...game, paths };
}

// ---------- Saved games ----------

export function isFlowGame(value: unknown): value is FlowGame {
  const game = value as FlowGame;
  if (!game || !Number.isInteger(game.size) || game.size < 4 || game.size > 9) return false;
  const cells = game.size * game.size;
  const isCell = (cell: unknown) => isIndex(cell, 0, cells);
  if (!Array.isArray(game.dots) || game.dots.length < 2 || game.dots.length > FL_COLORS.length) return false;
  if (!game.dots.every((d) => Array.isArray(d) && d.length === 2 && d.every(isCell) && d[0] !== d[1])) return false;
  if (new Set(game.dots.flat()).size !== game.dots.length * 2) return false;
  const pathsOk = (list: unknown) => Array.isArray(list) && list.length === game.dots.length
    && list.every((p) => Array.isArray(p) && p.length <= cells && p.every(isCell));
  if (!pathsOk(game.paths) || !pathsOk(game.solution)) return false;
  // Each drawn path starts at one of its own dots and steps cell to cell.
  return game.paths.every((p, c) => !p.length || (game.dots[c].includes(p[0])
    && p.every((cell, i) => i === 0 || isNeighbour(p[i - 1], cell, game.size))));
}
