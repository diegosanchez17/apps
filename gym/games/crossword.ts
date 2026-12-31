// Mini crucigrama: 6–8 words that cross, built on the fly from CROSS_ENTRIES inside a 10×10 box.

import { isIndex, isLetters, shuffle, type Rng } from './random';
import { CROSS_ENTRIES } from './words';

export type Direction = 'across' | 'down';

export interface CrossWord {
  word: string;
  clue: string;
  row: number;
  col: number;
  dir: Direction;
  number: number;
}

export interface CrosswordGame {
  rows: number;
  cols: number;
  words: CrossWord[];
  // What the user typed, by "row,col".
  entries: Record<string, string>;
  // Cells filled by «Pista».
  revealed: string[];
}

const MAX = 10;
// «Pista» fills at most this many letters per crossword.
export const CW_HINTS = 3;
const key = (r: number, c: number): string => `${r},${c}`;
const step = (dir: Direction): [number, number] => (dir === 'across' ? [0, 1] : [1, 0]);

interface Placed { word: string; clue: string; row: number; col: number; dir: Direction }

class Board {
  letters = new Map<string, string>();
  dirs = new Map<string, Direction[]>();
  placed: Placed[] = [];
  minR = 0; maxR = 0; minC = 0; maxC = 0;

  place(entry: Placed): void {
    const [dr, dc] = step(entry.dir);
    if (this.placed.length === 0) {
      this.minR = this.maxR = entry.row;
      this.minC = this.maxC = entry.col;
    }
    [...entry.word].forEach((letter, i) => {
      const r = entry.row + dr * i;
      const c = entry.col + dc * i;
      this.letters.set(key(r, c), letter);
      this.dirs.set(key(r, c), [...(this.dirs.get(key(r, c)) ?? []), entry.dir]);
      this.minR = Math.min(this.minR, r); this.maxR = Math.max(this.maxR, r);
      this.minC = Math.min(this.minC, c); this.maxC = Math.max(this.maxC, c);
    });
    this.placed.push(entry);
  }

  // Number of crossings if the word fits here, or -1 if it does not.
  crossings(word: string, row: number, col: number, dir: Direction): number {
    const [dr, dc] = step(dir);
    const at = (r: number, c: number) => this.letters.get(key(r, c));
    if (at(row - dr, col - dc) || at(row + dr * word.length, col + dc * word.length)) return -1;
    const endR = row + dr * (word.length - 1);
    const endC = col + dc * (word.length - 1);
    if (Math.max(this.maxR, endR) - Math.min(this.minR, row) >= MAX) return -1;
    if (Math.max(this.maxC, endC) - Math.min(this.minC, col) >= MAX) return -1;
    let crossings = 0;
    for (let i = 0; i < word.length; i++) {
      const r = row + dr * i;
      const c = col + dc * i;
      const existing = at(r, c);
      if (existing) {
        if (existing !== word[i] || this.dirs.get(key(r, c))!.includes(dir)) return -1;
        crossings++;
      } else if (at(r + dc, c + dr) || at(r - dc, c - dr)) {
        // An empty cell must not touch another word from the side, or it would spell a stray word.
        return -1;
      }
    }
    return crossings;
  }

  bestSpot(word: string): { row: number; col: number; dir: Direction; score: number } | null {
    let best: { row: number; col: number; dir: Direction; score: number } | null = null;
    for (const [cellKey, letter] of this.letters) {
      const [r, c] = cellKey.split(',').map(Number);
      const taken = this.dirs.get(cellKey)!;
      for (let i = 0; i < word.length; i++) {
        if (word[i] !== letter) continue;
        for (const dir of ['across', 'down'] as Direction[]) {
          if (taken.includes(dir)) continue;
          const [dr, dc] = step(dir);
          const row = r - dr * i;
          const col = c - dc * i;
          const score = this.crossings(word, row, col, dir);
          if (score > 0 && (!best || score > best.score)) best = { row, col, dir, score };
        }
      }
    }
    return best;
  }
}

type Entry = { word: string; clue: string };

function build(rng: Rng, target: number, entries: readonly Entry[]): Board {
  const board = new Board();
  const pool = shuffle(rng, entries);
  // Start with the longest of a few, across: it gives the others more letters to hang on.
  const first = pool.slice(0, 8).reduce((a, b) => (b.word.length > a.word.length ? b : a));
  board.place({ ...first, row: 0, col: 0, dir: 'across' });
  for (const entry of pool) {
    if (board.placed.length >= target) break;
    if (board.placed.some((p) => p.word === entry.word)) continue;
    const spot = board.bestSpot(entry.word);
    if (spot) board.place({ ...entry, row: spot.row, col: spot.col, dir: spot.dir });
  }
  return board;
}

export function generateCrossword(rng: Rng, target = 9, pool: readonly Entry[] = CROSS_ENTRIES): CrosswordGame {
  let board = build(rng, target, pool);
  for (let attempt = 0; attempt < 40 && board.placed.length < 8; attempt++) {
    const next = build(rng, target, pool);
    if (next.placed.length > board.placed.length) board = next;
  }
  // Move to a 0-based box and number the starting cells in reading order.
  const placed = board.placed.map((p) => ({ ...p, row: p.row - board.minR, col: p.col - board.minC }));
  const starts = [...new Set(placed.map((p) => key(p.row, p.col)))]
    .map((k) => k.split(',').map(Number))
    .sort((a, b) => a[0] - b[0] || a[1] - b[1])
    .map(([r, c]) => key(r, c));
  const words = placed
    .map((p) => ({ ...p, number: starts.indexOf(key(p.row, p.col)) + 1 }))
    .sort((a, b) => a.number - b.number || (a.dir === 'across' ? -1 : 1));
  return { rows: board.maxR - board.minR + 1, cols: board.maxC - board.minC + 1, words, entries: {}, revealed: [] };
}

function cells(word: CrossWord): [number, number][] {
  const [dr, dc] = step(word.dir);
  return [...word.word].map((_, i) => [word.row + dr * i, word.col + dc * i]);
}

export function solutionAt(game: CrosswordGame, row: number, col: number): string | undefined {
  for (const word of game.words) {
    const index = cells(word).findIndex(([r, c]) => r === row && c === col);
    if (index >= 0) return word.word[index];
  }
  return undefined;
}

export function wordsAt(game: CrosswordGame, row: number, col: number): CrossWord[] {
  return game.words.filter((word) => cells(word).some(([r, c]) => r === row && c === col));
}

export function wordCells(word: CrossWord): [number, number][] {
  return cells(word);
}

// Filled cells whose letter is not the solution (empty ones are not wrong, just unfinished).
// Positions in `words` of the ones already filled in right.
export const solvedWords = (game: CrosswordGame): Set<number> =>
  new Set(game.words.flatMap((word, index) => (wordCells(word).every(([r, c], i) => game.entries[key(r, c)] === word.word[i]) ? [index] : [])));

export function wrongCells(game: CrosswordGame): string[] {
  return Object.entries(game.entries)
    .filter(([cellKey, letter]) => {
      const [r, c] = cellKey.split(',').map(Number);
      return letter && letter !== solutionAt(game, r, c);
    })
    .map(([cellKey]) => cellKey);
}

export function revealLetter(game: CrosswordGame, row: number, col: number): CrosswordGame {
  const letter = solutionAt(game, row, col);
  if (!letter) return game;
  const cellKey = key(row, col);
  return {
    ...game,
    entries: { ...game.entries, [cellKey]: letter },
    revealed: game.revealed.includes(cellKey) ? game.revealed : [...game.revealed, cellKey],
  };
}

export function isCrosswordDone(game: CrosswordGame): boolean {
  return game.words.every((word) => cells(word).every(([r, c], i) => game.entries[key(r, c)] === word.word[i]));
}

// Deep check: sizes within the 10×10 box, every word inside it, typed entries single letters.
export function isCrosswordGame(value: unknown): value is CrosswordGame {
  const game = value as CrosswordGame;
  if (!game || !isIndex(game.rows, 1, MAX + 1) || !isIndex(game.cols, 1, MAX + 1)) return false;
  if (!Array.isArray(game.words) || game.words.length === 0) return false;
  const wordsOk = game.words.every((w) => {
    if (!isLetters(w?.word) || typeof w.clue !== 'string' || (w.dir !== 'across' && w.dir !== 'down') || !isIndex(w.number, 1, 100)) return false;
    const [dr, dc] = step(w.dir);
    return isIndex(w.row, 0, game.rows) && isIndex(w.col, 0, game.cols)
      && isIndex(w.row + dr * (w.word.length - 1), 0, game.rows) && isIndex(w.col + dc * (w.word.length - 1), 0, game.cols);
  });
  if (!wordsOk || !game.entries || typeof game.entries !== 'object' || Array.isArray(game.entries)) return false;
  const cellKey = /^\d+,\d+$/;
  return Object.entries(game.entries).every(([k, letter]) => cellKey.test(k) && isLetters(letter, /^[A-ZÑ]$/))
    && Array.isArray(game.revealed) && game.revealed.every((k) => typeof k === 'string' && cellKey.test(k));
}
