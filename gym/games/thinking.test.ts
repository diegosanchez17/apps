import { describe, expect, it } from 'vitest';
import { createRng } from './random';
import { isLightsDone, isLightsGame, litCount, newLights, resetLights, tapLight, undoLights } from './lights';
import { isSlideDone, isSlideGame, newSlide, resetSlide, slideDistance, slideLine, slideTap, SL_MAX, SL_MIN } from './slide';
import { bestMove, isNimDone, isNimGame, newNim, nimLeft, playNim } from './nim';
import { clearNono, isLineSolvable, isNonoDone, isNonoGame, markNono, newNono, NN_PICTURES, NN_SIZE, rowClues } from './nono';

describe('Apaga los focos', () => {
  it('deals a lit board that its own taps switch off', () => {
    for (const seed of [1, 2, 3, 9, 42]) {
      const game = newLights(createRng(seed));
      expect(litCount(game)).toBeGreaterThanOrEqual(7);
      expect(isLightsGame(game)).toBe(true);
      expect(isLightsDone(game)).toBe(false);
    }
  });

  it('is solvable: tapping the same cell twice undoes it, and every board comes from taps', () => {
    const game = newLights(createRng(5));
    expect(tapLight(tapLight(game, 12), 12).on).toEqual(game.on);
    // Brute force for 5×5 is too big; chase the lights down row by row and finish with the known bottom patterns.
    const solve = (start: typeof game) => {
      for (let first = 0; first < 32; first++) {
        let g = start;
        for (let c = 0; c < 5; c++) if ((first >> c) & 1) g = tapLight(g, c);
        for (let r = 1; r < 5; r++) for (let c = 0; c < 5; c++) if (g.on[(r - 1) * 5 + c]) g = tapLight(g, r * 5 + c);
        if (isLightsDone(g)) return true;
      }
      return false;
    };
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) expect(solve(newLights(createRng(seed)))).toBe(true);
  });

  it('undoes and resets', () => {
    const game = newLights(createRng(3));
    const moved = tapLight(tapLight(game, 0), 7);
    expect(undoLights(moved).taps).toEqual([0]);
    expect(resetLights(moved)).toMatchObject({ on: game.start, taps: [] });
  });
});

describe('Desliza y ordena', () => {
  it('deals a rack with a shortest way of 12 to 20 moves', () => {
    for (const seed of [1, 2, 3]) {
      const game = newSlide(createRng(seed));
      expect(game.min).toBeGreaterThanOrEqual(SL_MIN);
      expect(game.min).toBeLessThanOrEqual(SL_MAX);
      expect(slideDistance(game.tiles)).toBe(game.min);
      expect(isSlideGame(game)).toBe(true);
    }
  });

  it('slides a whole line towards the gap', () => {
    const game = { start: [1, 2, 3, 4, 5, 6, 0, 7, 8], tiles: [1, 2, 3, 4, 5, 6, 0, 7, 8], moves: 0, min: 2 };
    expect(slideLine(game, 8)).toEqual([7, 8]);
    expect(slideLine(game, 4)).toEqual([]);
    const done = slideTap(game, 8);
    expect(done.tiles).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 0]);
    expect(done.moves).toBe(2);
    expect(isSlideDone(done)).toBe(true);
    expect(resetSlide(slideTap(game, 7)).tiles).toEqual(game.tiles);
  });
});

describe('El último disco', () => {
  it('starts from a position you can win', () => {
    for (const seed of [1, 2, 3, 4]) {
      const game = newNim(createRng(seed));
      expect(bestMove(game.bars)).toBeDefined();
      expect(isNimGame(game)).toBe(true);
    }
  });

  it('is always won by playing the best move, and the machine answers each turn', () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const rng = createRng(seed);
      let game = newNim(rng);
      while (!isNimDone(game)) {
        const move = bestMove(game.bars)!;
        const before = nimLeft(game);
        game = playNim(game, move.bar, move.take, rng);
        if (!isNimDone(game)) expect(nimLeft(game)).toBeLessThan(before - move.take);
      }
      expect(game.result).toBe('won');
    }
  });

  it('can be lost', () => {
    const rng = createRng(2);
    let game = newNim(rng);
    // Always one plate off the first loaded bar: the machine, sharp at the end, takes the last.
    for (let i = 0; i < 40 && !isNimDone(game); i++) game = playNim(game, game.bars.findIndex(Boolean), 1, rng);
    expect(game.result).toBe('lost');
  });
});

describe('Dibujo oculto', () => {
  it('only deals pictures the clues settle by logic, and most of the list is usable', () => {
    const usable = NN_PICTURES.filter((p) => isLineSolvable(p.rows.join('').split('').map((ch) => (ch === '#' ? 1 : 0)), NN_SIZE));
    expect(usable.length).toBeGreaterThanOrEqual(10);
    for (const seed of [1, 2, 3, 4, 5]) {
      const game = newNono(createRng(seed));
      expect(isLineSolvable(game.solution, NN_SIZE)).toBe(true);
      expect(isNonoGame(game)).toBe(true);
    }
  });

  it('reads clues and ends when the filled squares match, crosses aside', () => {
    let game = newNono(createRng(1), [{ name: 'una cruz', rows: ['..#..', '..#..', '#####', '..#..', '..#..'] }]);
    expect(rowClues(game)[2]).toEqual([5]);
    game.solution.forEach((v, i) => { if (v) game = markNono(game, i, 'fill'); else if (i % 3 === 0) game = markNono(game, i, 'cross'); });
    expect(isNonoDone(game)).toBe(true);
    expect(clearNono(game)).toBe(game);
  });
});
