import { describe, expect, it } from 'vitest';
import { createRng } from './random';
import { findWord, generateWordSearch, isWordSearchDone, isWordSearchGame, lineBetween, markFound } from './wordsearch';

describe('word search', () => {
  it('places every word in the grid along a straight line', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const game = generateWordSearch(createRng(seed));
      expect(game.words).toHaveLength(10);
      for (const { word, cells } of game.words) {
        expect(cells.map(([r, c]) => game.grid[r][c]).join('')).toBe(word);
        expect(lineBetween(cells[0], cells.at(-1)!)).toEqual(cells);
      }
    }
  });

  it('grid is full of letters', () => {
    const game = generateWordSearch(createRng(3));
    expect(game.size).toBe(12);
    expect(game.grid).toHaveLength(12);
    game.grid.forEach((row) => expect(row).toMatch(/^[A-ZÑ]{12}$/));
    expect(isWordSearchGame(game)).toBe(true);
  });

  it('different seeds give different puzzles', () => {
    expect(generateWordSearch(createRng(1)).grid).not.toEqual(generateWordSearch(createRng(2)).grid);
  });

  it('lineBetween', () => {
    expect(lineBetween([0, 0], [0, 3])).toEqual([[0, 0], [0, 1], [0, 2], [0, 3]]);
    expect(lineBetween([3, 3], [0, 0])).toEqual([[3, 3], [2, 2], [1, 1], [0, 0]]);
    expect(lineBetween([0, 0], [1, 2])).toBeNull();
  });

  it('findWord matches tapped backwards, once', () => {
    let game = generateWordSearch(createRng(5));
    const cells = [...game.words[0].cells].reverse();
    expect(findWord(game, cells)).toBe(0);
    expect(findWord(game, game.words[0].cells)).toBe(0);
    game = markFound(game, 0);
    expect(findWord(game, cells)).toBe(-1);
  });

  it('is done only with all words found', () => {
    let game = generateWordSearch(createRng(9));
    for (let i = 0; i < 9; i++) game = markFound(game, i);
    expect(isWordSearchDone(game)).toBe(false);
    game = markFound(game, 9);
    expect(isWordSearchDone(game)).toBe(true);
  });
});
