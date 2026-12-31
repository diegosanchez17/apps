import { describe, expect, it } from 'vitest';
import { syncBlock } from '../blocks';
import { migrate, type Session } from '../data';
import {
  canPlace, fitCells, fitStatus, fullLines, FT_COLORS, FT_PIECES, FT_SIZE, FT_TARGET, FT_TRAY, isFitGame, newFit, placeFit, snapFit, spotsFor, type FitGame,
} from './fit';
import { renderFit } from './fit-view';
import { createRng } from './random';
import { BLOCK_SIZE, GAME_IDS, hasProgress, isWon, loadGames, startGame } from './state';

const N = FT_SIZE;
const piece = (drawing: string): number => {
  const rows = drawing.split('/');
  const index = FT_PIECES.findIndex((p) => p.rows === rows.length && p.cols === rows[0].length
    && p.cells.length === drawing.split('#').length - 1 && p.cells.every(([r, c]) => rows[r][c] === '#'));
  expect(index, drawing).toBeGreaterThanOrEqual(0);
  return index;
};
const [DOT, BAR3, BAR5, BIG] = [piece('#'), piece('###'), piece('#####'), piece('###/###/###')];
// A board from its rows, the missing ones empty.
const board = (...rows: string[]): number[] => Array.from({ length: N * N }, (_, i) => (rows[Math.floor(i / N)]?.[i % N] === '#' ? 1 : 0));
const game = (extra: Partial<FitGame>): FitGame => ({ board: board(), tray: [DOT, BAR3, BIG], score: 0, lines: 0, ...extra });

describe('Encaja bloques', () => {
  it('has pieces drawn whole, none twice', () => {
    for (const { rows, cols, cells, color } of FT_PIECES) {
      expect(new Set(cells.map(([r]) => r)).size).toBe(rows);
      expect(new Set(cells.map(([, c]) => c)).size).toBe(cols);
      expect(color).toBeGreaterThanOrEqual(1);
      expect(color).toBeLessThanOrEqual(FT_COLORS);
      // In one piece: from any square to all the others by their sides.
      const seen = new Set([cells[0].join()]);
      for (const at of seen) {
        const [r, c] = at.split(',').map(Number);
        for (const [y, x] of [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]) if (cells.some(([a, b]) => a === y && b === x)) seen.add(`${y},${x}`);
      }
      expect(seen.size).toBe(cells.length);
    }
    expect(new Set(FT_PIECES.map((p) => p.cells.join('|'))).size).toBe(FT_PIECES.length);
  });

  it('places a piece only on empty squares inside the board', () => {
    const taken = board('..#');
    expect(fitCells(taken, BAR3, 0, 0)).toBeUndefined();
    expect(fitCells(taken, BAR3, 0, 3)).toEqual([3, 4, 5]);
    expect(fitCells(taken, BAR3, 0, 6)).toBeUndefined();
    expect(fitCells(taken, BAR3, -1, 0)).toBeUndefined();
    const start = game({ board: taken });
    expect(placeFit(start, 1, 0, 0, createRng(1))).toEqual({ game: start });
    const { game: next, move } = placeFit(start, 1, 1, 0, createRng(1));
    expect(next).toMatchObject({ tray: [DOT, null, BIG], score: 3, lines: 0 });
    expect(move).toEqual({ cells: [8, 9, 10], cleared: [], lines: 0, points: 3, dealt: false });
    // Its place in the tray is empty now.
    expect(placeFit(next, 1, 4, 0, createRng(1)).move).toBeUndefined();
  });

  it('clears full rows and columns at once, and pays more for several', () => {
    const row = placeFit(game({ board: board('#####...', '#') }), 1, 0, 5, createRng(1));
    expect(row.game).toMatchObject({ score: 3 + 10, lines: 1 });
    expect(row.game.board).toEqual(board('', '#'));
    expect(row.move!.cleared).toHaveLength(N);
    // Each square goes with the colour it had, the piece's included.
    expect(row.move!.cleared).toContainEqual([0, 1]);
    expect(row.move!.cleared).toContainEqual([7, FT_PIECES[BAR3].color]);
    const cross = board('.#######', ...Array<string>(N - 1).fill('#'));
    expect(fullLines(cross, [0])).toHaveLength(2);
    const both = placeFit(game({ board: cross }), 0, 0, 0, createRng(1));
    expect(both.game).toMatchObject({ board: board(), score: 1 + 30, lines: 2 });
    expect(both.move!.cleared).toHaveLength(2 * N - 1);
  });

  it('deals three more once the three are placed, which can all be placed', () => {
    const fits = (from: number[], pieces: number[]): boolean => !pieces.length || pieces.some((p, i) => spotsFor(from, p).some(([r, c]) =>
      fits(placeFit(game({ board: from, tray: [p, DOT, DOT] }), 0, r, c, () => 0).game.board, pieces.filter((_, k) => k !== i))));
    const crowded = board('.#.#.#.#', '#.#.#.#.', '.#.#.#.#', '#.#.#.#.', '.#.#.#.#', '#.#...#.', '.#....#', '#.#...#.');
    for (let seed = 1; seed <= 20; seed++) {
      const { game: next, move } = placeFit(game({ board: crowded, tray: [DOT, null, null] }), 0, 0, 0, createRng(seed));
      expect(move!.dealt).toBe(true);
      expect(next.tray).toHaveLength(FT_TRAY);
      expect(fits(next.board, next.tray as number[]), String(next.tray)).toBe(true);
    }
  });

  it('is won at the target and lost when no piece left has room', () => {
    expect(fitStatus(game({}))).toBe('playing');
    expect(fitStatus(game({ score: FT_TARGET }))).toBe('won');
    const checkers = board(...Array.from({ length: N }, (_, r) => (r % 2 ? '#.#.#.#.' : '.#.#.#.#')));
    const stuck = game({ board: checkers, tray: [null, BAR3, BAR5], score: 90 });
    expect(fitStatus(stuck)).toBe('lost');
    expect(fitStatus({ ...stuck, tray: [DOT, BAR3, BAR5] })).toBe('playing');
    expect([0, 1].map((slot) => canPlace({ ...stuck, tray: [DOT, BAR3, BAR5] }, slot))).toEqual([true, false]);
    // Over: nothing else can be placed.
    expect(placeFit(game({ score: FT_TARGET }), 0, 0, 0, createRng(1)).move).toBeUndefined();
  });

  it('falls on the nearest place it fits, without going far', () => {
    const at = board('#');
    expect(snapFit(at, DOT, 3.4, 2.6)).toEqual([3, 3]);
    // The nearest square is taken: the one beside it.
    expect(snapFit(at, DOT, 0.1, 0.4)).toEqual([0, 1]);
    expect(snapFit(at, DOT, 0.05, 0.05)).toBeUndefined();
    // Just out of the board still counts.
    expect(snapFit(at, BAR3, 7.4, 5.3)).toEqual([7, 5]);
    expect(snapFit(at, BAR3, 9, 5)).toBeUndefined();
  });

  it('always ends, won by whoever looks after the lines', () => {
    let won = 0;
    for (let seed = 1; seed <= 30; seed++) {
      const rng = createRng(seed);
      let now = newFit(rng);
      for (let turn = 0; fitStatus(now) === 'playing'; turn++) {
        expect(turn).toBeLessThan(FT_TARGET);
        const touching = (cells: number[]): number => cells.reduce((sum, i) => sum + [[-1, 0], [1, 0], [0, -1], [0, 1]].filter(([r, c]) => {
          const [y, x] = [Math.floor(i / N) + r, (i % N) + c];
          return y < 0 || x < 0 || y >= N || x >= N || now.board[y * N + x];
        }).length, 0) / cells.length;
        const best = now.tray.flatMap((p, slot) => (p === null ? [] : spotsFor(now.board, p).map(([r, c]) => {
          const cells = fitCells(now.board, p, r, c)!;
          return { slot, r, c, worth: fullLines(now.board, cells).length * 5 + touching(cells) + cells.length / 8 };
        }))).sort((a, b) => b.worth - a.worth)[0];
        now = placeFit(now, best.slot, best.r, best.c, rng).game;
        expect(isFitGame(now)).toBe(true);
      }
      if (fitStatus(now) === 'won') won++;
    }
    expect(won).toBeGreaterThan(24);
  });

  it('is saved half-played, and anything unreadable is dropped', () => {
    const state = startGame({ version: 1 }, 'fit', createRng(4));
    expect(loadGames(JSON.parse(JSON.stringify(state))).fit).toEqual(state.fit);
    expect(hasProgress(state, 'fit')).toBe(false);
    const fit = game({ score: 12 });
    expect(hasProgress({ version: 1, fit }, 'fit')).toBe(true);
    expect(isWon({ version: 1, fit }, 'fit')).toBe(false);
    expect(isWon({ version: 1, fit: { ...fit, score: FT_TARGET } }, 'fit')).toBe(true);
    for (const wrong of [null, {}, { ...fit, board: [] }, { ...fit, board: board().map(() => 99) }, { ...fit, tray: [null, null, null] }, { ...fit, tray: [0, 1, 999] }, { ...fit, score: 'x' }]) expect(isFitGame(wrong)).toBe(false);
  });

  it('shows the pieces left, the ones with no room and how it ended', () => {
    const html = renderFit(game({ tray: [null, BAR3, BAR5], board: board('###', '###') }), {});
    expect(html.match(/data-ft="/g)).toHaveLength(2);
    expect(html).toContain('6 casillas ocupadas');
    expect(html).not.toMatch(/is-stuck|undefined|NaN/);
    const checkers = board(...Array.from({ length: N }, (_, r) => (r % 2 ? '#.#.#.#.' : '.#.#.#.#')));
    expect(renderFit(game({ board: checkers }), {}).match(/is-stuck/g)).toHaveLength(2);
    // Lost, the pieces stay in sight; won, only the result.
    expect(renderFit(game({ board: checkers, tray: [null, BAR3, null] }), {})).toMatch(/data-ft="1".*Ya no cabe ninguna.*data-g="again">Otra</s);
    expect(renderFit(game({ score: 160 }), {})).toMatch(/^(?!.*data-ft=").*¡Encajado!/s);
    const { game: next, move } = placeFit(game({ board: board('#####...') }), 1, 0, 5, createRng(1));
    expect(renderFit(next, { move }).match(/is-gone/g)).toHaveLength(N);
    expect(renderFit(next, { move })).toContain('>+13<');
  });

  it('takes the place of El último disco where it was still saved', () => {
    const old = { ...startGame({ version: 1 }, 'pairs', createRng(1)), last: 'nim', nim: { bars: [3, 4, 5], turns: 1 } };
    expect(Object.keys(loadGames(old)).sort()).toEqual(['pairs', 'seen', 'version']);
    const now = new Date(2027, 0, 2, 18);
    const block = [...GAME_IDS.slice(0, BLOCK_SIZE - 1), 'nim'];
    const data = migrate({ drafts: { 'r:a': { id: 'x', date: now.toISOString(), dayId: 'a', routineId: 'r', entries: {}, block, blockAt: now.toISOString(), games: ['pairs'] } } } as never);
    const draft = Object.values(data.drafts)[0] as Session;
    expect(syncBlock(data, draft, createRng(3), now)).toBe(true);
    expect(draft.block).toHaveLength(BLOCK_SIZE);
    expect(draft.games).toEqual(['pairs']);
  });
});
