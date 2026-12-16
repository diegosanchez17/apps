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
    case 'anagram': return state.anagram!.words.map((w) => w.word);
    default: return [];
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
    expect(state.wordsearch!.words).toHaveLength(10);
    expect(state.seen!.wordsearch).toEqual(used(state, 'wordsearch'));

    const pairs = startGame({ version: 1, seen: { pairs: PAIR_ICONS.slice(15) } }, 'pairs', rng);
    expect(new Set(pairs.pairs!.cards).size).toBe(10);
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

describe('block of 6 per workout', () => {
  it('locks only the games completed in this workout', async () => {
    const { isLocked, blockDone } = await import('./state');
    expect(isLocked('pairs', ['pairs'])).toBe(true);
    expect(isLocked('hidden', ['pairs'])).toBe(false);
    expect(isLocked('pairs', undefined)).toBe(false);
    const block = ['wordsearch', 'crossword', 'hidden', 'pairs', 'lift', 'plates'] as const;
    expect(blockDone(block, ['pairs', 'hidden', 'crossword', 'wordsearch'])).toBe(false);
    expect(blockDone(block, ['pairs', 'hidden', 'crossword', 'wordsearch', 'lift', 'plates', 'flow'])).toBe(true);
    expect(blockDone(block, undefined)).toBe(false);
  });

  it('picks 6 different games, the ones left out last time first', async () => {
    const { pickBlock, BLOCK_SIZE, GAME_IDS } = await import('./state');
    for (let seed = 1; seed <= 30; seed++) {
      const rng = createRng(seed);
      const first = pickBlock(rng);
      expect(first).toHaveLength(BLOCK_SIZE);
      expect(new Set(first).size).toBe(BLOCK_SIZE);
      expect(first).toEqual(GAME_IDS.filter((id) => first.includes(id)));
      const second = pickBlock(rng, [first]);
      // The ones left out the first time come first in the second: all of them, or only them when they are more.
      const left = GAME_IDS.filter((g) => !first.includes(g));
      if (left.length >= BLOCK_SIZE) for (const id of second) expect(left).toContain(id);
      else for (const id of left) expect(second).toContain(id);
    }
  });
});

describe('only a passed game counts', () => {
  it('needs the word guessed, the 10 reps and 6 of 8 bars', async () => {
    const { isWon, startGame } = await import('./state');
    const { tapLift, liftZone, LIFT_LIVES, LIFT_REPS } = await import('./lift');
    const { pickTotal, totalOf, PLATES_PASS } = await import('./plates');
    const rng = createRng(11);

    let state = startGame({ version: 1 }, 'lift', rng);
    let lift = state.lift!;
    for (let i = 0; i < LIFT_LIVES; i++) lift = tapLift(lift, liftZone(lift).center > 0.5 ? 0.01 : 0.99);
    expect(isWon({ ...state, lift }, 'lift')).toBe(false);
    lift = state.lift!;
    for (let i = 0; i < LIFT_REPS; i++) lift = tapLift(lift, liftZone(lift).center);
    expect(isWon({ ...state, lift }, 'lift')).toBe(true);

    state = startGame({ version: 1 }, 'plates', rng);
    const answer = (wrong: number) => {
      let plates = state.plates!;
      plates.rounds.forEach((round, i) => {
        const right = totalOf(round.side);
        plates = pickTotal(plates, i < wrong ? round.options.find((kg) => kg !== right)! : right);
      });
      return plates;
    };
    expect(isWon({ ...state, plates: answer(8 - PLATES_PASS) }, 'plates')).toBe(true);
    expect(isWon({ ...state, plates: answer(8 - PLATES_PASS + 1) }, 'plates')).toBe(false);

    expect(isWon({ version: 1, hidden: { answer: 'PESAS', guesses: ['BARRA', 'BARRA', 'BARRA', 'BARRA', 'BARRA'], draft: '' } }, 'hidden')).toBe(false);
    expect(isWon({ version: 1, hidden: { answer: 'PESAS', guesses: ['BARRA', 'PESAS'], draft: '' } }, 'hidden')).toBe(true);
  });
});
