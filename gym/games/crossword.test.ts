import { describe, expect, it } from 'vitest';
import { createRng } from './random';
import {
  generateCrossword, isCrosswordDone, isCrosswordGame, revealLetter, solutionAt, wordsAt, wrongCells, type CrosswordGame,
} from './crossword';

const cellsOf = (word: CrosswordGame['words'][number]) =>
  [...word.word].map((_, i) => (word.dir === 'across' ? [word.row, word.col + i] : [word.row + i, word.col]));

const solved = (game: CrosswordGame): CrosswordGame => {
  const entries: Record<string, string> = {};
  for (const word of game.words) cellsOf(word).forEach(([r, c], i) => { entries[`${r},${c}`] = word.word[i]; });
  return { ...game, entries };
};

describe('crossword', () => {
  const games = Array.from({ length: 20 }, (_, i) => generateCrossword(createRng(i + 1)));

  it('generates a connected crossword without clashes', () => {
    for (const game of games) {
      expect(game.words.length).toBeGreaterThanOrEqual(6);
      expect(game.rows).toBeLessThanOrEqual(10);
      expect(game.cols).toBeLessThanOrEqual(10);
      const letters = new Map<string, string>();
      const owners = new Map<string, number>();
      for (const word of game.words) {
        cellsOf(word).forEach(([r, c], i) => {
          const key = `${r},${c}`;
          expect(r).toBeGreaterThanOrEqual(0);
          expect(c).toBeGreaterThanOrEqual(0);
          expect(r).toBeLessThan(game.rows);
          expect(c).toBeLessThan(game.cols);
          if (letters.has(key)) expect(letters.get(key)).toBe(word.word[i]);
          letters.set(key, word.word[i]);
          owners.set(key, (owners.get(key) ?? 0) + 1);
        });
      }
      for (const word of game.words) {
        expect(cellsOf(word).some(([r, c]) => owners.get(`${r},${c}`) === 2)).toBe(true);
      }
      expect(isCrosswordGame(game)).toBe(true);
    }
  });

  it('has no stray words', () => {
    for (const game of games) {
      const listed = new Set(game.words.map((w) => `${w.dir}:${w.row},${w.col}:${w.word}`));
      const at = (r: number, c: number) => solutionAt(game, r, c);
      for (let r = 0; r < game.rows; r++) {
        for (let c = 0; c < game.cols; c++) {
          if (at(r, c) && !at(r, c - 1) && at(r, c + 1)) {
            let word = ''; let k = c;
            while (at(r, k)) word += at(r, k++);
            expect(listed.has(`across:${r},${c}:${word}`)).toBe(true);
          }
          if (at(r, c) && !at(r - 1, c) && at(r + 1, c)) {
            let word = ''; let k = r;
            while (at(k, c)) word += at(k++, c);
            expect(listed.has(`down:${r},${c}:${word}`)).toBe(true);
          }
        }
      }
    }
  });

  it('numbers follow reading order', () => {
    for (const game of games) {
      const starts = [...new Map(game.words.map((w) => [`${w.row},${w.col}`, w])).values()]
        .sort((a, b) => a.row - b.row || a.col - b.col);
      starts.forEach((word, i) => expect(word.number).toBe(i + 1));
      const sameStart = game.words.filter((w) => w.row === starts[0].row && w.col === starts[0].col);
      sameStart.forEach((w) => expect(w.number).toBe(1));
    }
  });

  it('wordsAt finds the words through a cell', () => {
    const game = games[0];
    const word = game.words[0];
    expect(wordsAt(game, word.row, word.col)).toContainEqual(word);
  });

  it('wrongCells, revealLetter and done', () => {
    const game = games[0];
    const full = solved(game);
    expect(isCrosswordDone(full)).toBe(true);
    const [key] = Object.keys(full.entries);
    const wrongLetter = full.entries[key] === 'Z' ? 'X' : 'Z';
    const broken = { ...full, entries: { ...full.entries, [key]: wrongLetter } };
    expect(wrongCells(broken)).toEqual([key]);
    expect(isCrosswordDone(broken)).toBe(false);
    expect(wrongCells(game)).toEqual([]);
    const [r, c] = key.split(',').map(Number);
    const fixed = revealLetter(broken, r, c);
    expect(fixed.entries[key]).toBe(solutionAt(game, r, c));
    expect(fixed.revealed).toContain(key);
    expect(isCrosswordDone(fixed)).toBe(true);
  });
});
