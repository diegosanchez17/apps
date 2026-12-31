// Encaja bloques: an 8×8 board and three pieces at a time, which cannot be turned. Put them wherever they fit; a full
// row or column is cleared and scores, more if several go at once. FT_TARGET points win; with no room for any of the
// pieces left, it is over. Every three dealt can all be placed in some order, so a loss is never down to luck alone.

import { isIndex, randomInt, type Rng } from './random';

export const FT_SIZE = 8;
export const FT_TRAY = 3;
export const FT_TARGET = 150;
const LINE_POINTS = 10;

export interface FitPiece {
  rows: number;
  cols: number;
  // Its squares, as [row, column] from its top left corner.
  cells: readonly (readonly [number, number])[];
  // 1 to FT_COLORS, the same for every piece of a family.
  color: number;
}

// One line per family: how often it comes up (shared among its turns) and its turns, drawn with # and /.
const FAMILIES: readonly (readonly [number, ...string[]])[] = [
  [3, '#', '##', '#/#'],
  [5, '###', '#/#/#', '####', '#/#/#/#'],
  [2, '#####', '#/#/#/#/#'],
  [5, '##/##', '###/###', '##/##/##', '###/###/###'],
  [5, '#./##', '.#/##', '##/#.', '##/.#', '#../#../###', '..#/..#/###', '###/#../#..', '###/..#/..#'],
  [5, '#./#./##', '.#/.#/##', '##/#./#.', '##/.#/.#', '###/#..', '###/..#', '#../###', '..#/###'],
  [4, '###/.#.', '.#./###', '#./##/#.', '.#/##/.#', '.##/##.', '##./.##', '#./##/.#', '.#/##/#.'],
];
export const FT_COLORS = FAMILIES.length;

export const FT_PIECES: readonly FitPiece[] = FAMILIES.flatMap(([, ...drawings], family) => drawings.map((drawing) => {
  const rows = drawing.split('/');
  return {
    rows: rows.length, cols: rows[0].length, color: family + 1,
    cells: rows.flatMap((row, r) => [...row].flatMap((mark, c) => (mark === '#' ? [[r, c] as const] : []))),
  };
}));

export interface FitGame {
  // The colour in each square (row * 8 + column), 0 when empty.
  board: number[];
  // Positions in FT_PIECES; null once placed.
  tray: (number | null)[];
  score: number;
  lines: number;
}

// The squares piece `piece` would take with its corner at `row`, `col`; undefined if it does not fit there.
export function fitCells(board: readonly number[], piece: number, row: number, col: number): number[] | undefined {
  const { rows, cols, cells } = FT_PIECES[piece];
  if (row < 0 || col < 0 || row + rows > FT_SIZE || col + cols > FT_SIZE) return undefined;
  const taken = cells.map(([r, c]) => (row + r) * FT_SIZE + col + c);
  return taken.some((cell) => board[cell]) ? undefined : taken;
}

const LINES: readonly (readonly number[])[] = Array.from({ length: FT_SIZE }, (_, k) => k).flatMap((k) => [
  Array.from({ length: FT_SIZE }, (_, i) => k * FT_SIZE + i),
  Array.from({ length: FT_SIZE }, (_, i) => i * FT_SIZE + k),
]);

// The rows and columns that would be full with `cells` taken too.
export function fullLines(board: readonly number[], cells: readonly number[]): (readonly number[])[] {
  return LINES.filter((line) => line.every((cell) => board[cell] || cells.includes(cell)));
}

const linePoints = (count: number): number => (LINE_POINTS * count * (count + 1)) / 2;

function settle(board: readonly number[], cells: readonly number[], color: number): { board: number[]; lines: number; cleared: [number, number][] } {
  const next = [...board];
  const lines = fullLines(board, cells);
  for (const cell of cells) next[cell] = color;
  const cleared = [...new Set(lines.flat())].map((cell): [number, number] => [cell, next[cell]]);
  for (const [cell] of cleared) next[cell] = 0;
  return { board: next, lines: lines.length, cleared };
}

// Every corner where the piece fits, top to bottom.
export function spotsFor(board: readonly number[], piece: number): [number, number][] {
  const spots: [number, number][] = [];
  const { rows, cols } = FT_PIECES[piece];
  for (let r = 0; r + rows <= FT_SIZE; r++) for (let c = 0; c + cols <= FT_SIZE; c++) if (fitCells(board, piece, r, c)) spots.push([r, c]);
  return spots;
}

// Whether all of `pieces` can be placed one after another. Gives up (false) after a while, so dealing stays instant.
function canPlaceAll(start: readonly number[], start3: readonly number[]): boolean {
  let left = 1500;
  const from = (board: readonly number[], pieces: readonly number[]): boolean => {
    if (!pieces.length) return true;
    return pieces.some((piece, i) => {
      const others = pieces.filter((_, k) => k !== i);
      return spotsFor(board, piece).some(([r, c]) => left-- > 0
        && from(settle(board, fitCells(board, piece, r, c)!, 1).board, others));
    });
  };
  return from(start, start3);
}

function drawPiece(rng: Rng): number {
  let at = rng() * FAMILIES.reduce((sum, [weight]) => sum + weight, 0);
  const family = Math.max(0, FAMILIES.findIndex(([weight]) => (at -= weight) < 0));
  const turns = FT_PIECES.flatMap((piece, i) => (piece.color === family + 1 ? [i] : []));
  return turns[randomInt(rng, turns.length)];
}

function dealTray(board: readonly number[], rng: Rng): number[] {
  for (let attempt = 0; attempt < 40; attempt++) {
    const tray = Array.from({ length: FT_TRAY }, () => drawPiece(rng));
    if (new Set(tray).size === FT_TRAY && canPlaceAll(board, tray)) return tray;
  }
  // Single squares: every row has a gap, as the full ones are cleared, so there is always room for them.
  return Array.from({ length: FT_TRAY }, () => 0);
}

export function newFit(rng: Rng): FitGame {
  const board = Array<number>(FT_SIZE * FT_SIZE).fill(0);
  return { board, tray: dealTray(board, rng), score: 0, lines: 0 };
}

export const canPlace = (game: FitGame, slot: number): boolean => game.tray[slot] != null && spotsFor(game.board, game.tray[slot]!).length > 0;

export function fitStatus(game: FitGame): 'playing' | 'won' | 'lost' {
  if (game.score >= FT_TARGET) return 'won';
  return game.tray.some((_, slot) => canPlace(game, slot)) ? 'playing' : 'lost';
}

// What a move did, for the screen to show it; the squares cleared, each with the colour it had.
export interface FitMove { cells: number[]; cleared: [number, number][]; lines: number; points: number; dealt: boolean }

export function placeFit(game: FitGame, slot: number, row: number, col: number, rng: Rng): { game: FitGame; move?: FitMove } {
  const piece = game.tray[slot];
  const cells = piece == null || fitStatus(game) !== 'playing' ? undefined : fitCells(game.board, piece, row, col);
  if (!cells) return { game };
  const { board, lines, cleared } = settle(game.board, cells, FT_PIECES[piece!].color);
  const points = cells.length + linePoints(lines);
  const left = game.tray.map((other, i) => (i === slot ? null : other));
  const dealt = left.every((other) => other === null);
  return {
    game: { board, tray: dealt ? dealTray(board, rng) : left, score: game.score + points, lines: game.lines + lines },
    move: { cells, cleared, lines, points, dealt },
  };
}

// Where a piece held over the board falls: `row` and `col` are its corner, in squares and with decimals. The nearest
// place it fits, up to most of a square away, so the finger need not be exact.
export function snapFit(board: readonly number[], piece: number, row: number, col: number): [number, number] | undefined {
  const near = [Math.floor(row), Math.ceil(row)].flatMap((r) => [Math.floor(col), Math.ceil(col)].map((c): [number, number] => [r, c]));
  const away = ([r, c]: [number, number]): number => Math.hypot(r - row, c - col);
  return near.filter((spot) => away(spot) <= 0.85 && fitCells(board, piece, ...spot)).sort((a, b) => away(a) - away(b))[0];
}

export function isFitGame(value: unknown): value is FitGame {
  const g = value as FitGame;
  if (!g || typeof g !== 'object' || !Array.isArray(g.board) || !Array.isArray(g.tray)) return false;
  return g.board.length === FT_SIZE * FT_SIZE && g.board.every((color) => isIndex(color, 0, FT_COLORS + 1))
    && g.tray.length === FT_TRAY && g.tray.some((piece) => piece !== null)
    && g.tray.every((piece) => piece === null || isIndex(piece, 0, FT_PIECES.length))
    && isIndex(g.score, 0, 10_000) && isIndex(g.lines, 0, 1000);
}
