import { describe, expect, it } from 'vitest';
import { createRng } from './random';
import { renderCrowns } from './crowns-view';
import { clearCrowns, crownClash, CR_SIZE, isCrownsDone, isCrownsGame, newCrowns, paintCrowns, solveCrowns, strokeCrowns, tapCrowns, undoCrowns } from './crowns';
import { isLightsDone, isLightsGame, litCount, newLights, resetLights, tapLight, undoLights } from './lights';
import { isSlideDone, isSlideGame, newSlide, resetSlide, slideDistance, slideLine, slideTap, SL_MAX, SL_MIN } from './slide';
import { clearNono, clueSure, colClues, isLineSolvable, isNonoDone, isNonoGame, markNono, newNono, NN_PICTURES, NN_SIZE, paintNono, rowClues, rowOver, strokeNono } from './nono';
import { nonoArt } from './nono-art';
import { clueSays, renderNono } from './nono-view';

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

describe('Dibujo oculto', () => {
  it('only has pictures the clues settle by logic', () => {
    const usable = NN_PICTURES.filter((p) => isLineSolvable(p.rows.join('').split('').map((ch) => (ch === '#' ? 1 : 0)), NN_SIZE));
    expect(usable.map((p) => p.name)).toEqual(NN_PICTURES.map((p) => p.name));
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

  const cross = () => newNono(createRng(1), [{ name: 'una cruz', rows: ['..#..', '..#..', '#####', '..#..', '..#..'] }]);

  it('draws with one pass of the finger without spoiling what it goes over', () => {
    let game = markNono(cross(), 1, 'cross');
    const stroke = strokeNono(game, 0, 'fill');
    for (const cell of [0, 1, 2, 2]) game = paintNono(game, cell, stroke);
    expect(game.marks.slice(0, 5)).toEqual([1, 2, 1, 0, 0]);
    // Started on a filled square, the same tool empties.
    const wipe = strokeNono(game, 0, 'fill');
    for (const cell of [0, 1, 2]) game = paintNono(game, cell, wipe);
    expect(game.marks.slice(0, 5)).toEqual([0, 2, 0, 0, 0]);
  });

  it('warns of a line with more squares filled than its clue', () => {
    const game = markNono(cross(), 0, 'fill');
    expect(rowOver(game, 0)).toBe(false);
    expect(rowOver(markNono(game, 1, 'fill'), 0)).toBe(true);
  });

  it('says what each number means, and what it settles by itself', () => {
    expect(clueSure([3, 1], 5)).toEqual([1, 1, 1, 0, 1]);
    expect(clueSure([3], 5)).toEqual([undefined, undefined, 1, undefined, undefined]);
    expect(clueSure([2, 1], 5)).toEqual([undefined, 1, undefined, undefined, undefined]);
    expect(clueSure([1, 1], 5)).toEqual(Array(5).fill(undefined));
    expect(clueSure([], 5)).toEqual([0, 0, 0, 0, 0]);
    expect(clueSays([3], 5)).toBe('3 casillas rellenas seguidas.');
    expect(clueSays([1], 5)).toBe('Una sola casilla rellena.');
    expect(clueSays([3, 1], 5)).toBe('3 seguidas y luego 1 suelta, con un hueco o más en medio.');
    expect(clueSays([1, 1, 1], 5)).toBe('3 casillas rellenas, con un hueco o más entre una y otra.');
    expect(clueSays([5], 5)).toBe('Las 5: va toda rellena.');
    expect(clueSays([], 5)).toBe('Ninguna: va toda vacía.');
    // It is never wrong about the picture.
    for (const picture of NN_PICTURES) {
      const game = newNono(createRng(1), [picture]);
      rowClues(game).forEach((clue, r) => clueSure(clue, NN_SIZE).forEach((v, c) => { if (v !== undefined) expect(game.solution[r * NN_SIZE + c]).toBe(v); }));
      colClues(game).forEach((clue, c) => clueSure(clue, NN_SIZE).forEach((v, r) => { if (v !== undefined) expect(game.solution[r * NN_SIZE + c]).toBe(v); }));
    }
  });

  it('explains the numbers with an example, and each one can be asked about', () => {
    const html = renderNono(cross(), 'fill');
    expect(html.match(/class="nn-eg"/g)).toHaveLength(2);
    expect(html.match(/<button[^>]*data-clue=/g)).toHaveLength(2 * NN_SIZE);
    expect(html).toContain('aria-label="Fila 3: 5. Explicar"');
  });

  it('has a drawing for every picture, mirrored with it, and shows it once solved', () => {
    for (const picture of NN_PICTURES) {
      const deals = [1, 2, 3, 4, 5, 6, 7, 8].map((seed) => newNono(createRng(seed), [picture]));
      const arts = new Set(deals.map((game) => nonoArt(game)));
      expect(arts.has(undefined)).toBe(false);
      expect(arts.size).toBe(new Set(deals.map((game) => game.solution.join(''))).size);
    }
    const game = newNono(createRng(1), [NN_PICTURES[0]]);
    expect(renderNono(game, 'fill')).not.toContain('una pesa');
    expect(renderNono({ ...game, marks: [...game.solution] }, 'fill')).toContain('¡Es una pesa!');
  });
});

describe('Coronas', () => {
  const deals = Array.from({ length: 25 }, (_, seed) => newCrowns(createRng(seed + 1)));
  const at = (game: (typeof deals)[number], row: number): number => row * CR_SIZE + game.solution[row];
  const crown = (game: (typeof deals)[number], cell: number) => tapCrowns(tapCrowns(game, cell), cell);

  it('deals boards with a single answer, reached by logic', () => {
    // Every way of placing the crowns, by brute force.
    const answers = (regions: number[], cols: number[] = []): number => {
      if (cols.length === CR_SIZE) return 1;
      let total = 0;
      for (let c = 0; c < CR_SIZE; c++) {
        const area = regions[cols.length * CR_SIZE + c];
        if (cols.includes(c) || (cols.length && Math.abs(cols[cols.length - 1] - c) < 2)) continue;
        if (cols.some((col, r) => regions[r * CR_SIZE + col] === area)) continue;
        total += answers(regions, [...cols, c]);
      }
      return total;
    };
    for (const game of deals) {
      expect(answers(game.regions)).toBe(1);
      expect(solveCrowns(game.regions, CR_SIZE)).toEqual(game.solution);
      expect(isCrownsGame(game)).toBe(true);
      expect(new Set(game.regions).size).toBe(CR_SIZE);
      const cells = game.solution.map((_, k) => game.regions.filter((area) => area === k).length);
      expect(Math.max(...cells)).toBeLessThanOrEqual(16);
      expect(cells.filter((count) => count === 1).length).toBeLessThan(2);
    }
  });

  it('keeps each area in one piece', () => {
    for (const { regions } of deals) {
      for (let k = 0; k < CR_SIZE; k++) {
        const cells = regions.flatMap((area, i) => (area === k ? [i] : []));
        const seen = new Set([cells[0]]);
        for (const i of seen) for (const next of [i - CR_SIZE, i + CR_SIZE, i % CR_SIZE ? i - 1 : -1, (i + 1) % CR_SIZE ? i + 1 : -1]) if (regions[next] === k) seen.add(next);
        expect(seen.size).toBe(cells.length);
      }
    }
  });

  it('goes round cross, crown and empty, and ends with the crowns in place', () => {
    let game = deals[0];
    expect(tapCrowns(game, 3).marks[3]).toBe(1);
    expect(crown(game, 3).marks[3]).toBe(2);
    expect(tapCrowns(crown(game, 3), 3).marks[3]).toBe(0);
    for (let r = 0; r < CR_SIZE; r++) { expect(isCrownsDone(game)).toBe(false); game = crown(game, at(game, r)); }
    expect(isCrownsDone(game)).toBe(true);
    expect(tapCrowns(game, 0)).toBe(game);
    expect(clearCrowns(game)).toBe(game);
  });

  it('fills the stone of each colour whose crown breaks no rule', () => {
    const game = newCrowns(createRng(5));
    const n = game.size;
    const at = (rows: number[], extra: number[] = []): string => {
      const marks = game.marks.map(() => 0);
      for (const r of rows) marks[r * n + game.solution[r]] = 2;
      for (const i of extra) marks[i] = 2;
      return renderCrowns({ ...game, marks });
    };
    const taken = (html: string): number => html.match(/cr-seat is-taken/g)?.length ?? 0;
    expect([taken(at([])), taken(at([0, 2])), taken(at([0, 1, 2, 3, 4, 5, 6]))]).toEqual([0, 2, n]);
    const next = game.solution[0] + (game.solution[0] < n - 1 ? 1 : -1);
    expect(taken(at([0], [next]))).toBe(0);
    expect(at([0, 1, 2, 3, 4, 5, 6])).toMatch(/is-solved/);
    expect(at([0])).not.toMatch(/NaN|undefined/);
  });

  it('points out the crowns that break a rule', () => {
    const game = crown(deals[0], 0);
    expect(crownClash(game).rule).toBeUndefined();
    expect(crownClash(crown(game, 6))).toEqual({ cells: new Set([0, 6]), rule: 'row' });
    expect(crownClash(crown(game, 42)).rule).toBe('col');
    expect(crownClash(crown(game, 8)).cells).toEqual(new Set([0, 8]));
  });

  it('crosses out with one pass of the finger, crowns aside, and takes it back in one step', () => {
    const start = crown(deals[0], 1);
    const stroke = strokeCrowns(start, 0);
    let game = start;
    [0, 1, 2, 3].forEach((cell, k) => { game = paintCrowns(game, cell, stroke, k === 0); });
    expect(game.marks.slice(0, 5)).toEqual([1, 2, 1, 1, 0]);
    expect(undoCrowns(game).marks).toEqual(start.marks);
    expect(strokeCrowns(game, 0)).toBe('clear');
    expect(undoCrowns(clearCrowns(game)).marks).toEqual(game.marks);
    expect(isCrownsGame(game)).toBe(true);
  });
});
