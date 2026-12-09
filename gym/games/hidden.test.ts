import { describe, expect, it } from 'vitest';
import { createRng } from './random';
import { ANSWERS_5 } from './words';
import { deleteLetter, hiddenStatus, isHiddenGame, keyMarks, newHidden, scoreGuess, submitGuess, typeLetter, type HiddenGame } from './hidden';

const typed = (game: HiddenGame, word: string) => [...word].reduce(typeLetter, game);

describe('palabra oculta', () => {
  it('scores repeated letters like the answer has them', () => {
    expect(scoreGuess('PESAS', 'SSSSS')).toEqual(['miss', 'miss', 'hit', 'miss', 'hit']);
    expect(scoreGuess('PESAS', 'SAPOS')).toEqual(['present', 'present', 'present', 'miss', 'hit']);
    expect(scoreGuess('BARRA', 'RAROS')).toEqual(['present', 'hit', 'hit', 'miss', 'miss']);
  });

  it('starts with an answer from the list', () => {
    const game = newHidden(createRng(1));
    expect(ANSWERS_5).toContain(game.answer);
    expect(game.guesses).toEqual([]);
    expect(isHiddenGame(game)).toBe(true);
  });

  it('submitGuess rejects short and unknown words', () => {
    const game: HiddenGame = { answer: 'PESAS', guesses: [], draft: '' };
    const short = submitGuess(typed(game, 'PES'));
    expect(short.error).toBe('short');
    expect(short.game.guesses).toEqual([]);
    const unknown = submitGuess(typed(game, 'QXZWK'));
    expect(unknown.error).toBe('unknown');
    expect(unknown.game.guesses).toEqual([]);
    const ok = submitGuess(typed(game, 'BARRA'));
    expect(ok.error).toBeUndefined();
    expect(ok.game.guesses).toEqual(['BARRA']);
    expect(ok.game.draft).toBe('');
  });

  it('typing stops at five letters and after the game ends', () => {
    let game: HiddenGame = { answer: 'PESAS', guesses: [], draft: '' };
    game = typed(game, 'BARRAS');
    expect(game.draft).toBe('BARRA');
    expect(deleteLetter(game).draft).toBe('BARR');
    game = submitGuess(typed({ ...game, draft: '' }, 'PESAS')).game;
    expect(hiddenStatus(game)).toBe('won');
    expect(typeLetter(game, 'A').draft).toBe('');
  });

  it('is lost after five misses', () => {
    let game: HiddenGame = { answer: 'PESAS', guesses: [], draft: '' };
    for (let i = 0; i < 5; i++) game = submitGuess(typed(game, 'BARRA')).game;
    expect(game.guesses).toHaveLength(5);
    expect(hiddenStatus(game)).toBe('lost');
  });

  it('keyMarks keeps the best mark per letter', () => {
    const game: HiddenGame = { answer: 'PESAS', guesses: ['SAPOS', 'BARRA'], draft: '' };
    const marks = keyMarks(game);
    expect(marks.S).toBe('hit');
    expect(marks.A).toBe('present');
    expect(marks.B).toBe('miss');
  });
});

describe('palabra oculta progress', () => {
  it('shows the guesses used once the game is over', async () => {
    const { hiddenProgress } = await import('./views');
    expect(hiddenProgress({ answer: 'PESAS', guesses: ['BARRA'], draft: '' })).toBe('2/5');
    expect(hiddenProgress({ answer: 'PESAS', guesses: ['BARRA', 'PESAS'], draft: '' })).toBe('2/5');
  });
});
