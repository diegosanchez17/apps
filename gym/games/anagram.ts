// Anagrama: five gym words with their letters shuffled; type each one. The words can be visited in any order
// and a wrong one tried again; «Terminar» ends the game with the ones solved. 4 of 5 to pass.

import { isLetters, pickN, shuffle, type Rng } from './random';

export const AN_WORDS = 5;
export const AN_PASS = 4;

export interface AnagramGame {
  words: { word: string; shuffled: string }[];
  // One per word.
  solved: boolean[];
  // The word on screen.
  at: number;
  draft: string;
  // Given up with «Terminar» before solving them all.
  finished?: boolean;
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
  return { words, solved: words.map(() => false), at: 0, draft: '' };
}

export const anagramIndex = (game: AnagramGame): number => game.at;
export const isAnagramDone = (game: AnagramGame): boolean => !!game.finished || game.solved.every(Boolean);
export const anagramSolved = (game: AnagramGame): number => game.solved.filter(Boolean).length;
export const isAnagramPassed = (game: AnagramGame): boolean =>
  isAnagramDone(game) && anagramSolved(game) >= Math.min(AN_PASS, game.words.length);
const playable = (game: AnagramGame): boolean => !isAnagramDone(game) && !game.solved[game.at];

export function typeAnagram(game: AnagramGame, letter: string): AnagramGame {
  if (!playable(game) || !/^[A-ZÑ]$/.test(letter)) return game;
  if (game.draft.length >= game.words[game.at].word.length) return game;
  return { ...game, draft: game.draft + letter };
}

export const deleteAnagram = (game: AnagramGame): AnagramGame =>
  playable(game) && game.draft ? { ...game, draft: game.draft.slice(0, -1) } : game;

export const clearAnagram = (game: AnagramGame): AnagramGame =>
  playable(game) && game.draft ? { ...game, draft: '' } : game;

// Takes one placed letter back.
export const takeAnagram = (game: AnagramGame, index: number): AnagramGame =>
  playable(game) && index >= 0 && index < game.draft.length ? { ...game, draft: game.draft.slice(0, index) + game.draft.slice(index + 1) } : game;

// The same letters in another order, for a fresh look at them.
export function mixAnagram(rng: Rng, game: AnagramGame): AnagramGame {
  if (!playable(game)) return game;
  const { word, shuffled } = game.words[game.at];
  let mixed = shuffled;
  for (let attempt = 0; attempt < 8 && mixed === shuffled; attempt++) mixed = scramble(rng, word);
  return { ...game, words: game.words.map((w, i) => (i === game.at ? { word, shuffled: mixed } : w)) };
}

// Checks the typed word: right moves on to the next unsolved word; wrong keeps it to fix ('wrong'), short says so.
export function submitAnagram(game: AnagramGame): { game: AnagramGame; error?: 'short' | 'wrong' } {
  if (!playable(game)) return { game };
  const { word } = game.words[game.at];
  if (game.draft.length < word.length) return { game, error: 'short' };
  if (game.draft !== word) return { game, error: 'wrong' };
  const solved = game.solved.map((done, i) => done || i === game.at);
  const n = game.words.length;
  const next = Array.from({ length: n }, (_, step) => (game.at + 1 + step) % n).find((i) => !solved[i]);
  return { game: { ...game, solved, at: next ?? game.at, draft: '' } };
}

// Visits another word (what was typed is dropped): `delta` steps round the five, or straight to `index`.
export const goToAnagram = (game: AnagramGame, index: number): AnagramGame =>
  isAnagramDone(game) || index === game.at || index < 0 || index >= game.words.length ? game : { ...game, at: index, draft: '' };
export const moveAnagram = (game: AnagramGame, delta: number): AnagramGame =>
  goToAnagram(game, (game.at + delta + game.words.length) % game.words.length);

export const finishAnagram = (game: AnagramGame): AnagramGame =>
  isAnagramDone(game) ? game : { ...game, finished: true, draft: '' };

export function isAnagramGame(value: unknown): value is AnagramGame {
  const game = value as AnagramGame;
  if (!game || !Array.isArray(game.words) || game.words.length === 0 || game.words.length > 10) return false;
  return game.words.every((w) => w && isLetters(w.word) && isLetters(w.shuffled) && w.word.length === w.shuffled.length && w.word.length <= 12)
    && Array.isArray(game.solved) && game.solved.length === game.words.length && game.solved.every((r) => typeof r === 'boolean')
    && Number.isInteger(game.at) && game.at >= 0 && game.at < game.words.length
    && (game.finished === undefined || typeof game.finished === 'boolean')
    && typeof game.draft === 'string' && (game.draft === '' || isLetters(game.draft)) && game.draft.length <= 12;
}

// Which tile each typed letter took: the one that was tapped (`picks`) while it is still that letter, else the first
// free one.
export function tilesOf(shuffled: string, draft: string, picks: readonly number[] = []): number[] {
  const taken: number[] = [];
  [...draft].forEach((letter, i) => {
    const pick = picks[i];
    const tapped = pick !== undefined && shuffled[pick] === letter && !taken.includes(pick);
    taken.push(tapped ? pick : [...shuffled].findIndex((tile, j) => tile === letter && !taken.includes(j)));
  });
  return taken;
}

export function usedTiles(shuffled: string, draft: string, picks: readonly number[] = []): boolean[] {
  const taken = tilesOf(shuffled, draft, picks);
  return [...shuffled].map((_, i) => taken.includes(i));
}

export const hasFreeTile = (shuffled: string, draft: string, letter: string): boolean =>
  usedTiles(shuffled, draft).some((used, i) => !used && shuffled[i] === letter);
