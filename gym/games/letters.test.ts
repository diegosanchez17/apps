import { describe, expect, it } from 'vitest';
import { clearAnagram, mixAnagram, newAnagram, submitAnagram, takeAnagram, tilesOf, typeAnagram, usedTiles, type AnagramGame } from './anagram';
import { createRng } from './random';
import { snapLine } from './wordsearch';

describe('snapLine: the word follows the finger', () => {
  it('a finger that wavers still draws a straight line', () => {
    expect(snapLine([2, 2], 0.4, 3.1, 12)).toEqual([[2, 2], [2, 3], [2, 4], [2, 5]]);
    expect(snapLine([2, 2], 2.7, 3.4, 12)).toEqual([[2, 2], [3, 3], [4, 4], [5, 5]]);
    expect(snapLine([5, 5], -3.2, 2.6, 12)).toEqual([[5, 5], [4, 6], [3, 7], [2, 8]]);
    expect(snapLine([5, 5], -0.3, -2.1, 12)).toEqual([[5, 5], [5, 4], [5, 3]]);
  });

  it('stays in the grid and starts with one letter', () => {
    expect(snapLine([0, 10], 0, 9, 12)).toEqual([[0, 10], [0, 11]]);
    expect(snapLine([3, 3], 0.2, -0.3, 12)).toEqual([[3, 3]]);
  });
});

describe('anagram tiles', () => {
  const game: AnagramGame = { words: [{ word: 'BARRA', shuffled: 'RABAR' }, { word: 'PESAS', shuffled: 'SAPES' }], solved: [false, false], at: 0, draft: '' };

  it('the tapped tile is the one that goes, even with a twin', () => {
    expect(tilesOf('RABAR', 'RA', [4, 3])).toEqual([4, 3]);
    expect(usedTiles('RABAR', 'RA', [4, 3])).toEqual([false, false, false, true, true]);
    // Typed, or with taps that no longer fit: the first free ones.
    expect(tilesOf('RABAR', 'RA')).toEqual([0, 1]);
    expect(tilesOf('RABAR', 'BR', [0, 0])).toEqual([2, 0]);
    expect(tilesOf('RABAR', 'RR', [4, 4])).toEqual([4, 0]);
  });

  it('takes back one letter from the middle', () => {
    const typed = ['B', 'A', 'R'].reduce(typeAnagram, game);
    expect(takeAnagram(typed, 1).draft).toBe('BR');
    expect(takeAnagram(typed, 3)).toBe(typed);
    expect(clearAnagram(typed).draft).toBe('');
  });

  it('mixing keeps the letters, the other words and what is typed', () => {
    const start = newAnagram(createRng(3), ['BARRA', 'PESAS', 'DISCO', 'BANCO', 'COMBA', 'FONDO']);
    const typed = typeAnagram(start, start.words[0].word[0]);
    const mixed = mixAnagram(createRng(4), typed);
    expect([...mixed.words[0].shuffled].sort()).toEqual([...start.words[0].word].sort());
    expect(mixed.words[0].shuffled).not.toBe(start.words[0].shuffled);
    expect(mixed.words[0].shuffled).not.toBe(start.words[0].word);
    expect(mixed.words.slice(1)).toEqual(start.words.slice(1));
    expect(mixed.draft).toBe(typed.draft);
  });

  it('a solved word is left alone', () => {
    const solved = submitAnagram({ ...game, draft: 'BARRA' }).game;
    const back = { ...solved, at: 0 };
    expect(mixAnagram(createRng(1), back)).toBe(back);
    expect(takeAnagram(back, 0)).toBe(back);
  });
});
