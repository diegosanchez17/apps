import { describe, expect, it } from 'vitest';
import { createRng } from './random';
import { loadGames, startGame, type GameId, type GamesState } from './state';
import { ANSWERS_5, CROSS_ENTRIES, SEARCH_WORDS } from './words';
import { newPairs, PAIR_ICONS } from './pairs';

// What each game used, in the terms `seen` keeps.
const used = (state: GamesState, id: GameId): string[] => {
  switch (id) {
    case 'wordsearch': return state.wordsearch!.words.map((w) => w.word);
    case 'crossword': return state.crossword!.words.map((w) => w.word);
    case 'hidden': return [state.hidden!.answer];
    case 'pairs': return [...new Set(state.pairs!.cards)];
  }
};

describe('variety: nothing repeats until the list is used up', () => {
  const cases: [GameId, readonly string[]][] = [
    ['wordsearch', SEARCH_WORDS],
    ['crossword', CROSS_ENTRIES.map((e) => e.word)],
    ['hidden', ANSWERS_5],
    ['pairs', PAIR_ICONS],
  ];

  for (const [id, all] of cases) {
    it(`never repeats in ${id} within a round`, () => {
      const rng = createRng(11);
      let state: GamesState = { version: 1 };
      const shown = new Set<string>();
      for (let game = 0; game < 40; game++) {
        const before = state.seen?.[id]?.length ?? 0;
        state = startGame(state, id, rng);
        const items = used(state, id);
        const seen = state.seen![id]!;
        // A new round restarts `seen` from the previous game's items plus this one's.
        if (seen.length !== before + items.length) {
          shown.clear();
          for (const item of seen.slice(0, seen.length - items.length)) shown.add(item);
        }
        for (const item of items) {
          expect(shown.has(item), `${id} repeated ${item} in game ${game}`).toBe(false);
          shown.add(item);
        }
        expect(items.every((item) => all.includes(item))).toBe(true);
      }
    });
  }

  it('starts a new round when the pool runs low', () => {
    const rng = createRng(3);
    const seen = SEARCH_WORDS.slice(10);
    const state = startGame({ version: 1, seen: { wordsearch: seen } }, 'wordsearch', rng);
    expect(state.wordsearch!.words).toHaveLength(8);
    expect(state.seen!.wordsearch).toEqual(used(state, 'wordsearch'));

    const pairs = startGame({ version: 1, seen: { pairs: PAIR_ICONS.slice(15) } }, 'pairs', rng);
    expect(new Set(pairs.pairs!.cards).size).toBe(8);
    expect(pairs.pairs!.cards.filter((c) => PAIR_ICONS.slice(15).includes(c as never)).length).toBe(0);
  });

  it('a new round never repeats the game just played', () => {
    for (const id of ['pairs', 'crossword', 'wordsearch'] as GameId[]) {
      const rng = createRng(7);
      let state: GamesState = { version: 1 };
      for (let game = 0; game < 60; game++) {
        const before = state[id] ? used(state, id) : [];
        state = startGame(state, id, rng);
        const now = used(state, id);
        expect(now.filter((item) => before.includes(item)), `${id} game ${game}`).toEqual([]);
      }
    }
  });

  it('keeps the other games and their memory', () => {
    const rng = createRng(5);
    const state = startGame({ version: 1, last: 'hidden', seen: { hidden: ['PESAS'] } }, 'pairs', rng);
    expect(state.last).toBe('hidden');
    expect(state.seen!.hidden).toEqual(['PESAS']);
  });
});

describe('variety: saved state', () => {
  it('drops a corrupt seen and keeps the rest', () => {
    const pairs = newPairs(createRng(1));
    expect(loadGames({ version: 1, pairs, seen: 'x' })).toEqual({ version: 1, pairs });
    expect(loadGames({ version: 1, seen: { wordsearch: [1, 2], hidden: ['PESAS'], chess: ['A'] } }))
      .toEqual({ version: 1, seen: { hidden: ['PESAS'] } });
  });

  it('old pairs still load', () => {
    const old = { cards: ['dumbbell', 'kettlebell', 'timer', 'trophy', 'shoe', 'bottle', 'plate', 'heart'].flatMap((c) => [c, c]), matched: [], open: [], moves: 0 };
    expect(loadGames({ version: 1, pairs: old }).pairs).toEqual(old);
  });
});

describe('block of 4 per workout', () => {
  it('locks only the games completed in this workout', async () => {
    const { isLocked, blockDone } = await import('./state');
    expect(isLocked('pairs', ['pairs'])).toBe(true);
    expect(isLocked('hidden', ['pairs'])).toBe(false);
    expect(isLocked('pairs', undefined)).toBe(false);
    expect(blockDone(['pairs', 'hidden', 'crossword'])).toBe(false);
    expect(blockDone(['pairs', 'hidden', 'crossword', 'wordsearch'])).toBe(true);
    expect(blockDone(undefined)).toBe(false);
  });
});
