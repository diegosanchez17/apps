import { describe, expect, it } from 'vitest';
import { normalize, ANSWERS_5, CROSS_ENTRIES, SEARCH_WORDS, VALID_5 } from './words';
import { createRng } from './random';
import { loadGames } from './state';

describe('normalize', () => {
  it('drops accents and keeps Ñ', () => {
    expect(normalize('músculo')).toBe('MUSCULO');
    expect(normalize('Pingüino')).toBe('PINGUINO');
    expect(normalize('niños')).toBe('NIÑOS');
    expect(normalize('niños')).not.toBe(normalize('ninos'));
    expect(normalize('press banca')).toBe('PRESSBANCA');
  });
});

describe('createRng', () => {
  it('is reproducible per seed', () => {
    const a = createRng(7);
    const b = createRng(7);
    const c = createRng(8);
    const seqA = Array.from({ length: 5 }, a);
    expect(Array.from({ length: 5 }, b)).toEqual(seqA);
    expect(Array.from({ length: 5 }, c)).not.toEqual(seqA);
    seqA.forEach((n) => { expect(n).toBeGreaterThanOrEqual(0); expect(n).toBeLessThan(1); });
  });
});

describe('word lists', () => {
  const noDupes = (list: readonly string[]) => expect(new Set(list).size).toBe(list.length);

  it('search words are 3–10 normalized letters', () => {
    expect(SEARCH_WORDS.length).toBeGreaterThanOrEqual(480);
    SEARCH_WORDS.forEach((word) => expect(word).toMatch(/^[A-ZÑ]{3,10}$/));
    noDupes(SEARCH_WORDS);
  });

  it('crossword entries have 3–8 letters and a clue', () => {
    expect(CROSS_ENTRIES.length).toBeGreaterThanOrEqual(430);
    CROSS_ENTRIES.forEach((entry) => {
      expect(entry.word).toMatch(/^[A-ZÑ]{3,8}$/);
      expect(entry.clue.trim().length).toBeGreaterThan(3);
    });
    noDupes(CROSS_ENTRIES.map((entry) => entry.word));
  });

  it('answers are valid 5-letter words', () => {
    expect(ANSWERS_5.length).toBeGreaterThanOrEqual(740);
    expect(VALID_5.size).toBeGreaterThanOrEqual(2000);
    ANSWERS_5.forEach((word) => {
      expect(word).toMatch(/^[A-ZÑ]{5}$/);
      expect(VALID_5.has(word)).toBe(true);
    });
    noDupes(ANSWERS_5);
    [...VALID_5].forEach((word) => expect(word).toMatch(/^[A-ZÑ]{5}$/));
  });
});

describe('loadGames', () => {
  it('ignores corrupt saved state', () => {
    for (const raw of [null, 'x', 42, { version: 99 }, { version: 1, hidden: { nope: true } }, { version: 1, last: 'chess' }]) {
      expect(loadGames(raw)).toEqual({ version: 1 });
    }
  });
});

describe('loadGames deep checks', () => {
  it('drops saved games that would break rendering', async () => {
    const { generateWordSearch } = await import('./wordsearch');
    const { generateCrossword } = await import('./crossword');
    const { createRng: rng } = await import('./random');
    const ws = generateWordSearch(rng(1));
    const cw = generateCrossword(rng(1));
    expect(loadGames({ version: 1, wordsearch: ws })).toEqual({ version: 1, wordsearch: ws });
    expect(loadGames({ version: 1, wordsearch: { ...ws, found: [99] } })).toEqual({ version: 1 });
    expect(loadGames({ version: 1, wordsearch: { ...ws, words: [{ word: 'X', cells: [] }] } })).toEqual({ version: 1 });
    expect(loadGames({ version: 1, wordsearch: { ...ws, grid: ws.grid.map((row, i) => (i ? row : '<img src=x>'.padEnd(10, 'A').slice(0, 10))) } })).toEqual({ version: 1 });
    expect(loadGames({ version: 1, crossword: cw })).toEqual({ version: 1, crossword: cw });
    expect(loadGames({ version: 1, crossword: { ...cw, rows: 1e9 } })).toEqual({ version: 1 });
    expect(loadGames({ version: 1, crossword: { ...cw, words: [{ ...cw.words[0], row: 'a' }] } })).toEqual({ version: 1 });
    expect(loadGames({ version: 1, crossword: { ...cw, entries: { '0,0': '<b>' } } })).toEqual({ version: 1 });
    expect(loadGames({ version: 1, hidden: { answer: '<b>x', guesses: [], draft: '' } })).toEqual({ version: 1 });
    expect(loadGames({ version: 1, pairs: { cards: ['nope'], matched: [], open: [], moves: 0 } })).toEqual({ version: 1 });
  });
});

describe('valid guesses', () => {
  it('accepts common pronoun and feminine forms', () => {
    for (const w of ['ELLOS', 'ELLAS', 'OTRAS', 'TODAS', 'ESTAS', 'QUEDA', 'TUYOS', 'SUYOS']) expect(VALID_5.has(w), w).toBe(true);
  });
  it('rejects badly built verb forms', () => {
    for (const w of ['PAGES', 'SACES', 'TOCES', 'CAZES', 'REZES', 'LIGES', 'LAMAR', 'MONAR', 'COGAS', 'MECAS', 'RUGAS', 'PIBES']) expect(VALID_5.has(w), w).toBe(false);
  });
});
