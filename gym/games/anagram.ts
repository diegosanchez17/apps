// Anagrama: five gym words with their letters shuffled; type each one. A wrong word can be tried again,
// «Saltar» gives it up. 4 of 5 to pass.

import { isLetters, pickN, shuffle, type Rng } from './random';

export const AN_WORDS = 5;
export const AN_PASS = 4;

export interface AnagramGame {
  words: { word: string; shuffled: string }[];
  // One per word answered: solved or skipped.
  results: boolean[];
  draft: string;
}

function scramble(rng: Rng, word: string): string {
  for (let attempt = 0; attempt < 20; attempt++) {
    const mixed = shuffle(rng, [...word]).join('');
    if (mixed !== word) return mixed;
  }
  return [...word].reverse().join('');
}

// Words of 5 to 8 letters with at least two different letters (else there is nothing to shuffle).
export const anagramPool = (pool: readonly string[]): string[] =>
  pool.filter((word) => word.length >= 5 && word.length <= 8 && new Set(word).size > 1);

export function newAnagram(rng: Rng, pool: readonly string[]): AnagramGame {
  const words = pickN(rng, anagramPool(pool), AN_WORDS).map((word) => ({ word, shuffled: scramble(rng, word) }));
  return { words, results: [], draft: '' };
}

export const anagramIndex = (game: AnagramGame): number => game.results.length;
export const isAnagramDone = (game: AnagramGame): boolean => game.results.length >= game.words.length;
export const anagramSolved = (game: AnagramGame): number => game.results.filter(Boolean).length;
export const isAnagramPassed = (game: AnagramGame): boolean =>
  isAnagramDone(game) && anagramSolved(game) >= Math.min(AN_PASS, game.words.length);

export function typeAnagram(game: AnagramGame, letter: string): AnagramGame {
  if (isAnagramDone(game) || !/^[A-ZÑ]$/.test(letter)) return game;
  if (game.draft.length >= game.words[anagramIndex(game)].word.length) return game;
  return { ...game, draft: game.draft + letter };
}

export const deleteAnagram = (game: AnagramGame): AnagramGame =>
  isAnagramDone(game) ? game : { ...game, draft: game.draft.slice(0, -1) };

// Checks the typed word: right moves on; wrong keeps it to fix ('wrong'), short says so ('short').
export function submitAnagram(game: AnagramGame): { game: AnagramGame; error?: 'short' | 'wrong' } {
  if (isAnagramDone(game)) return { game };
  const { word } = game.words[anagramIndex(game)];
  if (game.draft.length < word.length) return { game, error: 'short' };
  if (game.draft !== word) return { game, error: 'wrong' };
  return { game: { ...game, results: [...game.results, true], draft: '' } };
}

export const skipAnagram = (game: AnagramGame): AnagramGame =>
  isAnagramDone(game) ? game : { ...game, results: [...game.results, false], draft: '' };

export function isAnagramGame(value: unknown): value is AnagramGame {
  const game = value as AnagramGame;
  if (!game || !Array.isArray(game.words) || game.words.length === 0 || game.words.length > 10) return false;
  return game.words.every((w) => w && isLetters(w.word) && isLetters(w.shuffled) && w.word.length === w.shuffled.length && w.word.length <= 12)
    && Array.isArray(game.results) && game.results.length <= game.words.length && game.results.every((r) => typeof r === 'boolean')
    && typeof game.draft === 'string' && (game.draft === '' || isLetters(game.draft)) && game.draft.length <= 12;
}

// Which shuffled tiles the typed letters already took, left to right: a repeated letter takes its first free tile.
export function usedTiles(shuffled: string, draft: string): boolean[] {
  const used = [...shuffled].map(() => false);
  for (const letter of draft) {
    const index = [...shuffled].findIndex((tile, i) => tile === letter && !used[i]);
    if (index >= 0) used[index] = true;
  }
  return used;
}

export const hasFreeTile = (shuffled: string, draft: string, letter: string): boolean =>
  usedTiles(shuffled, draft).some((used, i) => !used && shuffled[i] === letter);
