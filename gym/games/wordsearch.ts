// Sopa de letras: a 12×12 grid with 10 hidden words, in all eight directions (backwards too).

import { isIndex, isLetters, pickN, randomInt, shuffle, type Rng } from './random';
import { SEARCH_WORDS } from './words';

export type Cell = [row: number, col: number];

export interface WordSearchGame {
  size: number;
  grid: string[];
  words: { word: string; cells: Cell[] }[];
  found: number[];
}

export const WS_SIZE = 12;
export const WS_WORDS = 10;
const DIRECTIONS: readonly Cell[] = [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1]];
// Filler letters weighted roughly like Spanish text, so the grid does not give words away.
const FILLER = 'AAAAAEEEEEOOOOIIIUURRRSSSNNNLLLDDTTCCMMPPBGVFHJQZÑ';

function tryPlace(rng: Rng, grid: string[][], word: string): Cell[] | null {
  const size = grid.length;
  for (let attempt = 0; attempt < 100; attempt++) {
    const [dr, dc] = DIRECTIONS[randomInt(rng, DIRECTIONS.length)];
    const row = randomInt(rng, size);
    const col = randomInt(rng, size);
    const cells: Cell[] = [...word].map((_, i) => [row + dr * i, col + dc * i]);
    const fits = cells.every(([r, c], i) => r >= 0 && r < size && c >= 0 && c < size && (grid[r][c] === '' || grid[r][c] === word[i]));
    if (fits) {
      cells.forEach(([r, c], i) => { grid[r][c] = word[i]; });
      return cells;
    }
  }
  return null;
}

export function generateWordSearch(rng: Rng, size = WS_SIZE, count = WS_WORDS, pool: readonly string[] = SEARCH_WORDS): WordSearchGame {
  const grid: string[][] = Array.from({ length: size }, () => Array<string>(size).fill(''));
  const words: WordSearchGame['words'] = [];
  // Longer words first: they are the hardest to fit.
  const candidates = pickN(rng, pool.filter((word) => word.length <= size), count * 3)
    .sort((a, b) => b.length - a.length);
  for (const word of candidates) {
    if (words.length === count) break;
    if (words.some((placed) => placed.word === word)) continue;
    const cells = tryPlace(rng, grid, word);
    if (cells) words.push({ word, cells });
  }
  const rows = grid.map((row) => row.map((letter) => letter || FILLER[randomInt(rng, FILLER.length)]).join(''));
  // The list under the grid is shown in a random order, not longest first.
  return { size, grid: rows, words: shuffle(rng, words), found: [] };
}

// Cells on the straight line from a to b (row, column or 45° diagonal), or null if they are not aligned.
// The line a finger draws from `start`, `dr` rows and `dc` columns away (fractions too): along the nearest of the
// eight directions, as long as the finger went and never out of the grid.
export function snapLine(start: Cell, dr: number, dc: number, size: number): Cell[] {
  const angle = (Math.round(Math.atan2(dr, dc) / (Math.PI / 4)) * Math.PI) / 4;
  const [sr, sc] = [Math.round(Math.sin(angle)), Math.round(Math.cos(angle))];
  const reach = Math.round(sr && sc ? (Math.abs(dr) + Math.abs(dc)) / 2 : Math.max(Math.abs(dr), Math.abs(dc)));
  const line: Cell[] = [start];
  for (let i = 1; i <= reach; i++) {
    const [r, c] = [start[0] + sr * i, start[1] + sc * i];
    if (r < 0 || c < 0 || r >= size || c >= size) break;
    line.push([r, c]);
  }
  return line;
}

export function lineBetween(a: Cell, b: Cell): Cell[] | null {
  const dr = b[0] - a[0];
  const dc = b[1] - a[1];
  if (dr !== 0 && dc !== 0 && Math.abs(dr) !== Math.abs(dc)) return null;
  const steps = Math.max(Math.abs(dr), Math.abs(dc));
  const sr = Math.sign(dr);
  const sc = Math.sign(dc);
  return Array.from({ length: steps + 1 }, (_, i) => [a[0] + sr * i, a[1] + sc * i] as Cell);
}

const sameCells = (a: Cell[], b: Cell[]): boolean => a.length === b.length && a.every(([r, c], i) => r === b[i][0] && c === b[i][1]);

// Index of a not-yet-found word lying exactly on these cells, in either direction; -1 if none.
export function findWord(game: WordSearchGame, cells: Cell[]): number {
  const reversed = [...cells].reverse();
  return game.words.findIndex((word, index) => !game.found.includes(index) && (sameCells(word.cells, cells) || sameCells(word.cells, reversed)));
}

export function markFound(game: WordSearchGame, index: number): WordSearchGame {
  return game.found.includes(index) ? game : { ...game, found: [...game.found, index] };
}

export function isWordSearchDone(game: WordSearchGame): boolean {
  return game.found.length === game.words.length;
}

// Deep check: a saved game that passes renders without throwing (indices in range, letters only).
export function isWordSearchGame(value: unknown): value is WordSearchGame {
  const game = value as WordSearchGame;
  if (!game || !isIndex(game.size, 5, 13) || !Array.isArray(game.grid) || game.grid.length !== game.size) return false;
  if (!game.grid.every((row) => isLetters(row) && row.length === game.size)) return false;
  if (!Array.isArray(game.words) || !game.words.every((w) => isLetters(w?.word) && Array.isArray(w.cells)
    && w.cells.length === w.word.length
    && w.cells.every((cell) => Array.isArray(cell) && isIndex(cell[0], 0, game.size) && isIndex(cell[1], 0, game.size)))) return false;
  return Array.isArray(game.found) && game.found.every((index) => isIndex(index, 0, game.words.length));
}
