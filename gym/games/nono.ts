// Dibujo oculto: a 5×5 picture hidden behind number clues. Each row and column says the runs of filled squares
// in order («2 1»: two together, a gap, then one). Fill squares (or mark the sure-empty ones with a cross) until
// the picture shows. Only pictures the clues pin down by plain logic are dealt, so guessing is never needed.
// Always ends solved.

import { isIndex, randomInt, type Rng } from './random';

export const NN_SIZE = 5;

export const NN_PICTURES: readonly { name: string; rows: readonly string[] }[] = [
  { name: 'una pesa', rows: ['.....', '#...#', '#####', '#...#', '.....'] },
  { name: 'un corazón', rows: ['.#.#.', '#####', '#####', '.###.', '..#..'] },
  { name: 'una estrella', rows: ['..#..', '#####', '.###.', '.#.#.', '#...#'] },
  { name: 'un rayo', rows: ['..##.', '.##..', '#####', '..##.', '.##..'] },
  { name: 'una casa', rows: ['..#..', '.###.', '#####', '.#.#.', '.###.'] },
  { name: 'una copa', rows: ['#####', '#####', '.###.', '..#..', '.###.'] },
  { name: 'una flecha', rows: ['..#..', '.###.', '#.#.#', '..#..', '..#..'] },
  { name: 'una pesa rusa', rows: ['.###.', '.#.#.', '#####', '#####', '.###.'] },
  { name: 'una cara sonriente', rows: ['.###.', '#.#.#', '#####', '#...#', '.###.'] },
  { name: 'un árbol', rows: ['..#..', '.###.', '#####', '..#..', '..#..'] },
  { name: 'una botella', rows: ['..#..', '.###.', '.###.', '.###.', '.###.'] },
  { name: 'una zapatilla', rows: ['.....', '#....', '##...', '#####', '#####'] },
  { name: 'una cruz', rows: ['..#..', '..#..', '#####', '..#..', '..#..'] },
  { name: 'un reloj', rows: ['.###.', '#.#.#', '#.###', '#...#', '.###.'] },
  { name: 'una medalla', rows: ['#...#', '##.##', '.###.', '.###.', '.###.'] },
  { name: 'un barco', rows: ['..#..', '..##.', '..#..', '#####', '.###.'] },
  { name: 'una montaña', rows: ['.....', '..#..', '.###.', '#####', '#####'] },
  { name: 'una gota', rows: ['..#..', '.###.', '#####', '#####', '.###.'] },
];

export interface NonoGame {
  size: number;
  name: string;
  // 1 = filled in the picture.
  solution: number[];
  // 0 empty, 1 filled, 2 crossed out.
  marks: number[];
}

const runs = (line: readonly number[]): number[] => {
  const out: number[] = [];
  let run = 0;
  for (const v of line) {
    if (v === 1) run++;
    else if (run) { out.push(run); run = 0; }
  }
  if (run) out.push(run);
  return out;
};

const rowOf = (cells: readonly number[], size: number, r: number): number[] => cells.slice(r * size, r * size + size);
const colOf = (cells: readonly number[], size: number, c: number): number[] => Array.from({ length: size }, (_, r) => cells[r * size + c]);

export const rowClues = (game: NonoGame): number[][] => Array.from({ length: game.size }, (_, r) => runs(rowOf(game.solution, game.size, r)));
export const colClues = (game: NonoGame): number[][] => Array.from({ length: game.size }, (_, c) => runs(colOf(game.solution, game.size, c)));

// Every way to lay a clue's runs in an empty line.
const layouts = (clue: readonly number[], size: number): number[][] =>
  Array.from({ length: 1 << size }, (_, mask) => Array.from({ length: size }, (_, k) => (mask >> k) & 1)).filter((line) => runs(line).join() === clue.join());

// What a clue settles by itself: 1 for the squares filled in all its layouts, 0 for the empty ones, undefined for the rest.
export function clueSure(clue: readonly number[], size: number): (number | undefined)[] {
  const all = layouts(clue, size);
  return all[0].map((v, k) => (all.every((line) => line[k] === v) ? v : undefined));
}

// Line logic: every way to lay a line's runs that agrees with what is known; a square the same in all of them is
// settled. Repeated over rows and columns until nothing changes. True when that settles the whole picture.
export function isLineSolvable(solution: readonly number[], size: number): boolean {
  const known: (number | undefined)[] = Array(size * size).fill(undefined);
  const lines: number[][] = [];
  for (let r = 0; r < size; r++) lines.push(Array.from({ length: size }, (_, c) => r * size + c));
  for (let c = 0; c < size; c++) lines.push(Array.from({ length: size }, (_, r) => r * size + c));
  const ways = lines.map((cells) => layouts(runs(cells.map((i) => solution[i])), size));
  for (let changed = true; changed;) {
    changed = false;
    lines.forEach((cells, li) => {
      const fits = ways[li].filter((p) => cells.every((cell, k) => known[cell] === undefined || known[cell] === p[k]));
      cells.forEach((cell, k) => {
        if (known[cell] !== undefined || !fits.length) return;
        if (fits.every((p) => p[k] === fits[0][k])) { known[cell] = fits[0][k]; changed = true; }
      });
    });
  }
  return known.every((v, i) => v === solution[i]);
}

const bitsOf = (rows: readonly string[]): number[] => rows.join('').split('').map((ch) => (ch === '#' ? 1 : 0));

// A picture from `pool` (sometimes mirrored), only ones the clues settle by logic.
export function newNono(rng: Rng, pool: readonly { name: string; rows: readonly string[] }[] = NN_PICTURES): NonoGame {
  const usable = pool.filter((p) => isLineSolvable(bitsOf(p.rows), NN_SIZE));
  const list = usable.length ? usable : NN_PICTURES.filter((p) => isLineSolvable(bitsOf(p.rows), NN_SIZE));
  const picture = list[randomInt(rng, list.length)];
  const rows = rng() < 0.5 ? picture.rows : picture.rows.map((row) => row.split('').reverse().join(''));
  const solution = bitsOf(rows);
  return { size: NN_SIZE, name: picture.name, solution, marks: solution.map(() => 0) };
}

export const isNonoDone = (game: NonoGame): boolean => game.solution.every((v, i) => (game.marks[i] === 1) === (v === 1));
export const nonoFilled = (game: NonoGame): number => game.marks.filter((m) => m === 1).length;
export const nonoTarget = (game: NonoGame): number => game.solution.filter(Boolean).length;

export type NonoTool = 'fill' | 'cross';

// One pass of the finger: the square it starts on says what it does (fill, cross out or empty again), and the rest
// of the pass only changes squares that were like that one, so it never spoils what is already marked.
export interface NonoStroke { from: number; to: number }

export function strokeNono(game: NonoGame, cell: number, tool: NonoTool): NonoStroke {
  const want = tool === 'fill' ? 1 : 2;
  return { from: game.marks[cell], to: game.marks[cell] === want ? 0 : want };
}

export function paintNono(game: NonoGame, cell: number, stroke: NonoStroke): NonoGame {
  if (isNonoDone(game) || !isIndex(cell, 0, game.size * game.size) || game.marks[cell] !== stroke.from) return game;
  return { ...game, marks: game.marks.map((m, i) => (i === cell ? stroke.to : m)) };
}

// A single tap: fill ↔ empty, or cross ↔ empty.
export const markNono = (game: NonoGame, cell: number, tool: NonoTool): NonoGame => paintNono(game, cell, strokeNono(game, cell, tool));

export const clearNono = (game: NonoGame): NonoGame => (isNonoDone(game) ? game : { ...game, marks: game.marks.map(() => 0) });

// Whether a row or column already matches its clue (to tick the clue).
export const rowDone = (game: NonoGame, r: number): boolean =>
  runs(rowOf(game.marks, game.size, r).map((m) => (m === 1 ? 1 : 0))).join() === runs(rowOf(game.solution, game.size, r)).join();
export const colDone = (game: NonoGame, c: number): boolean =>
  runs(colOf(game.marks, game.size, c).map((m) => (m === 1 ? 1 : 0))).join() === runs(colOf(game.solution, game.size, c)).join();

// Whether it has more squares filled than its clue adds up to: something in it is wrong for sure.
const count = (cells: readonly number[]): number => cells.filter((v) => v === 1).length;
export const rowOver = (game: NonoGame, r: number): boolean => count(rowOf(game.marks, game.size, r)) > count(rowOf(game.solution, game.size, r));
export const colOver = (game: NonoGame, c: number): boolean => count(colOf(game.marks, game.size, c)) > count(colOf(game.solution, game.size, c));

export function isNonoGame(value: unknown): value is NonoGame {
  const g = value as NonoGame;
  const n = NN_SIZE * NN_SIZE;
  return !!g && typeof g === 'object' && g.size === NN_SIZE && NN_PICTURES.some((p) => p.name === g.name)
    && Array.isArray(g.solution) && g.solution.length === n && g.solution.every((v) => v === 0 || v === 1)
    && Array.isArray(g.marks) && g.marks.length === n && g.marks.every((v) => isIndex(v, 0, 3));
}
