import { describe, expect, it } from 'vitest';
import { ARCADE_IDS, ARCADE_RULES } from './arcade';
import { createRng } from './random';
import { GAME_IDS, startGame, type GameId, type GamesState } from './state';
import { shareOf, starsOf, WORLDS } from './worlds';

const fresh = (id: GameId): GamesState => startGame({ version: 1 }, id, createRng(7));

// WCAG contrast of two #rrggbb colours.
const light = (hex: string): number => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string): number => {
  const [hi, lo] = [light(a), light(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

describe('worlds', () => {
  it('every game has one, and its texts can be read on it', () => {
    for (const id of GAME_IDS) {
      const world = WORLDS[id];
      expect(contrast('#ffffff', world.high), `${id}: white on the light`).toBeGreaterThan(4.5);
      expect(contrast(world.accent, world.mid), `${id}: accent on the stage`).toBeGreaterThan(4.5);
      expect(contrast(world.ink, world.accent), `${id}: ink on a button`).toBeGreaterThan(4.5);
    }
  });

  it('a game just started is not half done, and has no stars', () => {
    for (const id of GAME_IDS) {
      const state = fresh(id);
      const share = shareOf(state, id);
      if (share !== undefined) {
        expect(share, id).toBeGreaterThanOrEqual(0);
        expect(share, id).toBeLessThan(0.9);
      }
      expect(starsOf(state, id), id).toBeUndefined();
    }
  });

  it('the bar follows the game', () => {
    const state = fresh('pairs');
    expect(shareOf(state, 'pairs')).toBe(0);
    state.pairs = { ...state.pairs!, matched: state.pairs!.cards.map((_, i) => i).slice(0, state.pairs!.cards.length / 2) };
    expect(shareOf(state, 'pairs')).toBe(0.5);
  });

  it('stars: fewer goes, more of them', () => {
    const won = (moves: number): GamesState => {
      const state = fresh('pairs');
      state.pairs = { ...state.pairs!, matched: state.pairs!.cards.map((_, i) => i), moves };
      return state;
    };
    expect([14, 20, 40].map((moves) => starsOf(won(moves), 'pairs'))).toEqual([3, 2, 1]);
  });

  it('an arcade run: one star at the goal, two at half as much again, three at twice', () => {
    for (const id of ARCADE_IDS) {
      const { target } = ARCADE_RULES[id];
      const at = (score: number) => starsOf({ version: 1, [id]: { score, over: true } } as GamesState, id);
      expect([target - 1, target, Math.ceil(target * 1.5), target * 2].map(at), id).toEqual([undefined, 1, 2, 3]);
    }
  });
});
