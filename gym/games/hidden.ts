// Palabra oculta: guess a 5-letter word in 6 tries; each letter says whether it is in place, elsewhere or absent.

import { isLetters, randomInt, type Rng } from './random';
import { ANSWERS_5, VALID_5 } from './words';

export type Mark = 'hit' | 'present' | 'miss';

export interface HiddenGame {
  answer: string;
  guesses: string[];
  draft: string;
}

export const WORD_LENGTH = 5;
export const MAX_GUESSES = 5;

export function newHidden(rng: Rng, pool: readonly string[] = ANSWERS_5): HiddenGame {
  return { answer: pool[randomInt(rng, pool.length)], guesses: [], draft: '' };
}

// Hits first, then "present" only while the answer still has that letter left over: PESAS vs SSSSS marks two S.
export function scoreGuess(answer: string, guess: string): Mark[] {
  const marks: Mark[] = Array(guess.length).fill('miss');
  const left = new Map<string, number>();
  for (let i = 0; i < answer.length; i++) {
    if (guess[i] === answer[i]) marks[i] = 'hit';
    else left.set(answer[i], (left.get(answer[i]) ?? 0) + 1);
  }
  for (let i = 0; i < guess.length; i++) {
    if (marks[i] === 'hit') continue;
    const count = left.get(guess[i]) ?? 0;
    if (count > 0) {
      marks[i] = 'present';
      left.set(guess[i], count - 1);
    }
  }
  return marks;
}

export function hiddenStatus(game: HiddenGame): 'playing' | 'won' | 'lost' {
  if (game.guesses.includes(game.answer)) return 'won';
  return game.guesses.length >= MAX_GUESSES ? 'lost' : 'playing';
}

export function typeLetter(game: HiddenGame, letter: string): HiddenGame {
  if (hiddenStatus(game) !== 'playing' || game.draft.length >= WORD_LENGTH) return game;
  return { ...game, draft: game.draft + letter };
}

export function deleteLetter(game: HiddenGame): HiddenGame {
  return { ...game, draft: game.draft.slice(0, -1) };
}

export function submitGuess(game: HiddenGame): { game: HiddenGame; error?: 'short' | 'unknown' } {
  if (hiddenStatus(game) !== 'playing') return { game };
  if (game.draft.length < WORD_LENGTH) return { game, error: 'short' };
  if (!VALID_5.has(game.draft)) return { game, error: 'unknown' };
  return { game: { ...game, guesses: [...game.guesses, game.draft], draft: '' } };
}

const RANK: Record<Mark, number> = { miss: 0, present: 1, hit: 2 };

// The best mark each letter has earned so far, to colour the on-screen keyboard.
export function keyMarks(game: HiddenGame): Record<string, Mark> {
  const marks: Record<string, Mark> = {};
  for (const guess of game.guesses) {
    scoreGuess(game.answer, guess).forEach((mark, i) => {
      const letter = guess[i];
      if (!marks[letter] || RANK[mark] > RANK[marks[letter]]) marks[letter] = mark;
    });
  }
  return marks;
}

export function isHiddenGame(value: unknown): value is HiddenGame {
  const game = value as HiddenGame;
  const word = /^[A-ZÑ]{5}$/;
  return !!game && isLetters(game.answer, word)
    && Array.isArray(game.guesses) && game.guesses.length <= MAX_GUESSES && game.guesses.every((g) => isLetters(g, word))
    && isLetters(game.draft, /^[A-ZÑ]{0,5}$/);
}
