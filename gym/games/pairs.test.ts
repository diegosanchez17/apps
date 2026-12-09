import { describe, expect, it } from 'vitest';
import { createRng } from './random';
import { flip, isPairsDone, isPairsGame, newPairs, PAIR_ICONS, type PairsGame } from './pairs';
import { generateWordSearch } from './wordsearch';
import { generateCrossword } from './crossword';
import { newHidden } from './hidden';
import { loadGames, type GamesState } from './state';

describe('parejas', () => {
  it('deals 10 pairs', () => {
    const game = newPairs(createRng(1));
    expect(game.cards).toHaveLength(20);
    const faces = [...new Set(game.cards)];
    expect(faces).toHaveLength(10);
    for (const name of faces) {
      expect(PAIR_ICONS).toContain(name);
      expect(game.cards.filter((card) => card === name)).toHaveLength(2);
    }
    expect(newPairs(createRng(2)).cards).not.toEqual(game.cards);
    expect(isPairsGame(game)).toBe(true);
  });

  it('matches equal cards and closes different ones on the next flip', () => {
    const base: PairsGame = { cards: ['a', 'b', 'a', 'b'], matched: [], open: [], moves: 0 };
    const matched = flip(flip(base, 0), 2);
    expect(matched.matched.sort()).toEqual([0, 2]);
    expect(matched.open).toEqual([]);
    expect(matched.moves).toBe(1);
    expect(flip(matched, 0)).toEqual(matched);

    const missed = flip(flip(base, 0), 1);
    expect(missed.open).toEqual([0, 1]);
    expect(missed.moves).toBe(1);
    const next = flip(missed, 3);
    expect(next.open).toEqual([3]);
    expect(flip(next, 3)).toEqual(next);
  });

  it('is done with all pairs', () => {
    let game: PairsGame = { cards: ['a', 'b', 'a', 'b'], matched: [], open: [], moves: 0 };
    game = flip(flip(game, 0), 2);
    expect(isPairsDone(game)).toBe(false);
    game = flip(flip(game, 1), 3);
    expect(isPairsDone(game)).toBe(true);
  });
});

describe('saved games', () => {
  it('round-trips a saved game', () => {
    const rng = createRng(4);
    const state: GamesState = {
      version: 1,
      last: 'crossword',
      wordsearch: generateWordSearch(rng),
      crossword: generateCrossword(rng),
      hidden: newHidden(rng),
      pairs: newPairs(rng),
    };
    expect(loadGames(JSON.parse(JSON.stringify(state)))).toEqual(state);
  });
});

describe('progress and names', () => {
  it('names every pair icon in Spanish', async () => {
    const { PAIR_NAMES } = await import('./pairs');
    for (const name of PAIR_ICONS) expect(PAIR_NAMES[name]).toMatch(/^[a-záéíóúñ ]+$/);
  });

  it('only games with a move count as started', async () => {
    const { hasProgress } = await import('./state');
    const rng = createRng(6);
    const ws = generateWordSearch(rng);
    const cw = generateCrossword(rng);
    const hw = newHidden(rng);
    const pr = newPairs(rng);
    expect(hasProgress({ version: 1, wordsearch: ws, crossword: cw, hidden: hw, pairs: pr }, 'wordsearch')).toBe(false);
    expect(hasProgress({ version: 1 }, 'pairs')).toBe(false);
    expect(hasProgress({ version: 1, wordsearch: { ...ws, found: [0] } }, 'wordsearch')).toBe(true);
    expect(hasProgress({ version: 1, crossword: cw }, 'crossword')).toBe(false);
    expect(hasProgress({ version: 1, crossword: { ...cw, entries: { '0,0': 'A' } } }, 'crossword')).toBe(true);
    expect(hasProgress({ version: 1, hidden: hw }, 'hidden')).toBe(false);
    expect(hasProgress({ version: 1, hidden: { ...hw, draft: 'P' } }, 'hidden')).toBe(true);
    expect(hasProgress({ version: 1, pairs: pr }, 'pairs')).toBe(false);
    expect(hasProgress({ version: 1, pairs: { ...pr, open: [0] } }, 'pairs')).toBe(true);
    // A finished game is not «in progress».
    expect(hasProgress({ version: 1, pairs: { ...pr, matched: pr.cards.map((_, i) => i), moves: 8 } }, 'pairs')).toBe(false);
  });

  it('has 20 distinct icons, each with a name', async () => {
    const { PAIR_NAMES } = await import('./pairs');
    expect(new Set(PAIR_ICONS).size).toBe(20);
    expect(PAIR_ICONS).toHaveLength(20);
    for (const name of PAIR_ICONS) expect(PAIR_NAMES[name]).toBeTruthy();
  });
});
