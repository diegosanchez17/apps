import { describe, expect, it } from 'vitest';
import { createRng } from './random';
import { formatOff, isStopwatchGame, newStopwatch, stopAt, stopwatchStatus, SW_TOLERANCE_MS, SW_TRIES } from './stopwatch';
import { isSequenceGame, newSequence, roundOrder, SQ_GOAL, SQ_START, sequenceStatus, tapSequence } from './sequence';
import {
  anagramIndex, anagramPool, anagramSolved, AN_PASS, AN_WORDS, clearAnagram, finishAnagram, goToAnagram, isAnagramDone, isAnagramGame, isAnagramPassed,
  moveAnagram, newAnagram, submitAnagram, typeAnagram,
} from './anagram';
import { SEARCH_WORDS } from './words';

describe('cronómetro ciego', () => {
  it('wins within 0,30 s of the target, loses after 3 tries', () => {
    const game = newStopwatch(createRng(1));
    const target = game.target * 1000;
    expect(stopwatchStatus(stopAt(game, target + SW_TOLERANCE_MS))).toBe('won');
    expect(stopwatchStatus(stopAt(game, target - SW_TOLERANCE_MS - 1))).toBe('playing');
    let lost = game;
    for (let i = 0; i < SW_TRIES; i++) lost = stopAt(lost, target + 1000);
    expect(stopwatchStatus(lost)).toBe('lost');
    expect(stopAt(lost, target)).toBe(lost);
    expect(isStopwatchGame(lost)).toBe(true);
  });

  it('formats the gap', () => {
    expect(formatOff(420)).toBe('+0,42 s');
    expect(formatOff(-80)).toBe('−0,08 s');
  });
});

describe('secuencia', () => {
  it('grows from 3 to 8 and wins after the last round', () => {
    let game = newSequence(createRng(3));
    expect(game.order).toHaveLength(SQ_GOAL);
    game.order.forEach((cell, i) => { if (i) expect(cell).not.toBe(game.order[i - 1]); });
    for (let level = SQ_START; level <= SQ_GOAL; level++) {
      expect(roundOrder(game)).toHaveLength(level);
      for (const cell of roundOrder(game)) game = tapSequence(game, cell);
    }
    expect(sequenceStatus(game)).toBe('won');
    expect(isSequenceGame(game)).toBe(true);
  });

  it('one wrong tap ends it', () => {
    const game = newSequence(createRng(4));
    const wrong = (game.order[0] + 1) % 9;
    expect(sequenceStatus(tapSequence(game, wrong))).toBe('lost');
  });
});

describe('anagrama', () => {
  it('deals 5 shuffled words of 5–8 letters', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const game = newAnagram(createRng(seed), SEARCH_WORDS);
      expect(game.words).toHaveLength(AN_WORDS);
      for (const { word, shuffled } of game.words) {
        expect(shuffled).not.toBe(word);
        expect([...shuffled].sort().join('')).toBe([...word].sort().join(''));
        expect(word.length).toBeGreaterThanOrEqual(5);
        expect(word.length).toBeLessThanOrEqual(8);
      }
      expect(isAnagramGame(game)).toBe(true);
    }
    expect(anagramPool(SEARCH_WORDS).length).toBeGreaterThan(40);
  });

  it('checks the typed word and passes with 4 of 5', () => {
    let game = newAnagram(createRng(9), SEARCH_WORDS);
    const type = (word: string) => { for (const letter of word) game = typeAnagram(game, letter); };
    type(game.words[0].word.slice(0, -1));
    expect(submitAnagram(game).error).toBe('short');
    type('Z');
    if (game.draft !== game.words[0].word) expect(submitAnagram(game).error).toBe('wrong');
    game = clearAnagram(game);
    expect(game.draft).toBe('');
    // The first word is left for later: solving the others jumps over it.
    game = moveAnagram(game, 1);
    for (let i = 1; i < AN_WORDS; i++) {
      expect(anagramIndex(game)).toBe(i);
      type(game.words[i].word);
      game = submitAnagram(game).game;
    }
    expect(anagramIndex(game)).toBe(0);
    expect(isAnagramDone(game)).toBe(false);
    game = finishAnagram(game);
    expect(anagramSolved(game)).toBe(AN_PASS);
    expect(isAnagramPassed(game)).toBe(true);
  });

  it('moves freely between the words, wrapping round, and keeps solved ones solved', () => {
    let game = newAnagram(createRng(4), SEARCH_WORDS);
    game = typeAnagram(game, game.words[0].word[0]);
    game = moveAnagram(game, -1);
    expect(anagramIndex(game)).toBe(AN_WORDS - 1);
    expect(game.draft).toBe('');
    game = goToAnagram(game, 2);
    for (const letter of game.words[2].word) game = typeAnagram(game, letter);
    game = submitAnagram(game).game;
    expect(game.solved[2]).toBe(true);
    game = goToAnagram(game, 2);
    expect(typeAnagram(game, game.words[2].word[0])).toBe(game);
    for (let i = 0; i < AN_WORDS; i++) {
      if (game.solved[i]) continue;
      game = goToAnagram(game, i);
      for (const letter of game.words[i].word) game = typeAnagram(game, letter);
      game = submitAnagram(game).game;
    }
    expect(isAnagramDone(game)).toBe(true);
    expect(isAnagramGame(game)).toBe(true);
  });
});
