// Coronas: a 7×7 board split into 7 coloured areas. One crown in every row, every column and every area, and no two
// touching, not even corner to corner. Only boards that give way to plain logic are dealt (solveCrowns), so there is
// one answer and guessing is never needed. Always ends solved.

import { isIndex, randomInt, shuffle, type Rng } from './random';

export const CR_SIZE = 7;
// Strokes that can be taken back.
const CR_HISTORY = 60;

export interface CrownsGame {
  size: number;
  // The area of each cell, and the column of the crown of each row.
  regions: number[];
  solution: number[];
  // 0 empty, 1 cross, 2 crown.
  marks: number[];
  // What each stroke changed: [cell, mark it had].
  history: [number, number][][];
}

// ---------- Dealing ----------

// A crown per row, each in a column of its own and never next to the one above.
function placeCrowns(rng: Rng, n: number): number[] {
  const cols: number[] = [];
  const next = (): boolean => {
    if (cols.length === n) return true;
    for (const c of shuffle(rng, Array.from({ length: n }, (_, i) => i))) {
      if (cols.includes(c) || (cols.length && Math.abs(cols[cols.length - 1] - c) < 2)) continue;
      cols.push(c);
      if (next()) return true;
      cols.pop();
    }
    return false;
  };
  next();
  return cols;
}

const sides = (cell: number, n: number): number[] => {
  const c = cell % n;
  return [cell - n, cell + n, c ? cell - 1 : -1, c < n - 1 ? cell + 1 : -1].filter((at) => at >= 0 && at < n * n);
};

// Each area grows from its crown; some are greedy and some stay small, which is what gives the first clues.
function growRegions(rng: Rng, solution: readonly number[]): number[] {
  const n = solution.length;
  const regions = new Array<number>(n * n).fill(-1);
  solution.forEach((c, r) => { regions[r * n + c] = r; });
  const greed = solution.map(() => 0.08 + rng() ** 2);
  // The empty cells beside each area (one can be there twice: it was reached from two sides).
  const edge = solution.map((c, r) => sides(r * n + c, n));
  for (let left = n * n - n; left > 0;) {
    let pick = rng() * greed.reduce((sum, weight, k) => sum + (edge[k].length ? weight : 0), 0);
    let area = -1;
    for (let k = 0; k < n && pick >= 0; k++) if (edge[k].length) { area = k; pick -= greed[k]; }
    const [cell] = edge[area].splice(randomInt(rng, edge[area].length), 1);
    if (regions[cell] >= 0) continue;
    regions[cell] = area;
    edge[area].push(...sides(cell, n).filter((at) => regions[at] < 0));
    left--;
  }
  return regions;
}

// Solves a board as a person would, with no guessing: the only place left in a line or an area, cells that would leave
// another line or area with nowhere to go, and one or two areas shut into as many lines (or lines into areas). Gives the
// column of each row's crown, or nothing when those steps are not enough.
export function solveCrowns(regions: readonly number[], n: number): number[] | undefined {
  const total = n * n;
  // The rows, then the columns, then the areas: `unit[kind][cell]` is the one a cell is in, `cells[u]` those of each.
  const unit = [0, 1, 2].map((kind) => Array.from({ length: total }, (_, i) => (kind === 0 ? Math.floor(i / n) : kind === 1 ? i % n : regions[i])));
  const cells = Array.from({ length: 3 * n }, (_, u) => unit[Math.floor(u / n)].flatMap((at, i) => (at === u % n ? [i] : [])));
  const [row, col] = unit;
  const clash = (a: number, b: number): boolean => row[a] === row[b] || col[a] === col[b] || regions[a] === regions[b]
    || (Math.abs(row[a] - row[b]) < 2 && Math.abs(col[a] - col[b]) < 2);
  const free = new Uint8Array(total).fill(1);
  const solved = new Uint8Array(3 * n);
  const crowns: number[] = [];
  const left = (u: number): number[] => cells[u].filter((i) => free[i]);
  const dropWhere = (test: (i: number) => boolean): boolean => {
    let any = false;
    for (let i = 0; i < total; i++) if (free[i] && test(i)) { free[i] = 0; any = true; }
    return any;
  };
  const step = (): boolean => {
    const open: { u: number; at: number[] }[] = [];
    for (let u = 0; u < 3 * n; u++) {
      if (solved[u]) continue;
      const at = left(u);
      if (!at.length) return false;
      if (at.length === 1) {
        crowns.push(at[0]);
        unit.forEach((of, kind) => { solved[kind * n + of[at[0]]] = 1; });
        dropWhere((i) => clash(i, at[0]));
        return true;
      }
      open.push({ u, at });
    }
    for (const { at } of open) if (dropWhere((i) => !at.includes(i) && at.every((j) => clash(i, j)))) return true;
    for (const [from, to] of [[2, 0], [2, 1], [0, 2], [1, 2]]) {
      const group = open.filter(({ u }) => Math.floor(u / n) === from).map(({ u, at }) => ({ id: u % n, inside: at.reduce((mask, i) => mask | (1 << unit[to][i]), 0) }));
      for (let a = 0; a < group.length; a++) {
        // One alone (a === b) or two together.
        for (let b = a; b < group.length; b++) {
          const inside = group[a].inside | group[b].inside;
          let count = 0;
          for (let bits = inside; bits; bits &= bits - 1) count++;
          if (count === (a === b ? 1 : 2) && dropWhere((i) => (inside >> unit[to][i]) % 2 === 1 && unit[from][i] !== group[a].id && unit[from][i] !== group[b].id)) return true;
        }
      }
    }
    return false;
  };
  while (crowns.length < n) if (!step()) return undefined;
  return crowns.sort((a, b) => a - b).map((i) => i % n);
}

export function newCrowns(rng: Rng, n = CR_SIZE): CrownsGame {
  for (;;) {
    const solution = placeCrowns(rng, n);
    const regions = growRegions(rng, solution);
    // An area of one cell gives its crown away: one at most. And none takes over the board.
    const cells = solution.map((_, k) => regions.filter((at) => at === k).length);
    if (cells.filter((count) => count === 1).length > 1 || Math.max(...cells) > n * n / 3 || !solveCrowns(regions, n)) continue;
    // Colours are dealt apart from the rows, or the area of the first row would always be the same one.
    const colour = shuffle(rng, solution.map((_, k) => k));
    return { size: n, regions: regions.map((k) => colour[k]), solution, marks: new Array<number>(n * n).fill(0), history: [] };
  }
}

// ---------- Playing ----------

const change = (game: CrownsGame, cells: readonly number[], mark: number): CrownsGame => {
  const changed = cells.filter((i) => game.marks[i] !== mark);
  if (!changed.length) return game;
  const marks = [...game.marks];
  for (const i of changed) marks[i] = mark;
  return { ...game, marks, history: [...game.history, changed.map((i): [number, number] => [i, game.marks[i]])].slice(-CR_HISTORY) };
};

// A tap goes round: empty, cross, crown, empty.
export const tapCrowns = (game: CrownsGame, cell: number): CrownsGame => (isCrownsDone(game) ? game : change(game, [cell], (game.marks[cell] + 1) % 3));

// A finger dragged over the board crosses out what is empty, or clears crosses if it started on one. Crowns stay.
export type CrownsStroke = 'cross' | 'clear';
export const strokeCrowns = (game: CrownsGame, cell: number): CrownsStroke => (game.marks[cell] === 1 ? 'clear' : 'cross');
// `first` opens the stroke; the cells after it join the same step back.
export function paintCrowns(game: CrownsGame, cell: number, stroke: CrownsStroke, first: boolean): CrownsGame {
  const [from, to] = stroke === 'cross' ? [0, 1] : [1, 0];
  if (isCrownsDone(game) || game.marks[cell] !== from) return game;
  const next = change(game, [cell], to);
  return first || game.history.length === 0 ? next : { ...next, history: [...next.history.slice(0, -2), [...next.history[next.history.length - 2], ...next.history[next.history.length - 1]]] };
}

export function undoCrowns(game: CrownsGame): CrownsGame {
  const last = game.history[game.history.length - 1];
  if (!last || isCrownsDone(game)) return game;
  const marks = [...game.marks];
  for (const [i, was] of last) marks[i] = was;
  return { ...game, marks, history: game.history.slice(0, -1) };
}

export function clearCrowns(game: CrownsGame): CrownsGame {
  if (isCrownsDone(game)) return game;
  const used = game.marks.flatMap((mark, i) => (mark ? [i] : []));
  const next = change(game, used, 0);
  return next === game ? game : { ...next, history: [...game.history, used.map((i): [number, number] => [i, game.marks[i]])].slice(-CR_HISTORY) };
}

const crownsOf = (game: CrownsGame): number[] => game.marks.flatMap((mark, i) => (mark === 2 ? [i] : []));
export const crownCount = (game: CrownsGame): number => crownsOf(game).length;

export type CrownsRule = 'row' | 'col' | 'region' | 'touch';
// The crowns that break a rule, and the first rule broken.
export function crownClash(game: CrownsGame): { cells: Set<number>; rule?: CrownsRule } {
  const n = game.size;
  const crowns = crownsOf(game);
  const cells = new Set<number>();
  let rule: CrownsRule | undefined;
  crowns.forEach((a, k) => crowns.slice(k + 1).forEach((b) => {
    const dr = Math.abs(Math.floor(a / n) - Math.floor(b / n));
    const dc = Math.abs((a % n) - (b % n));
    const broken = !dr ? 'row' : !dc ? 'col' : game.regions[a] === game.regions[b] ? 'region' : dr < 2 && dc < 2 ? 'touch' : undefined;
    if (!broken) return;
    cells.add(a).add(b);
    rule ??= broken;
  }));
  return { cells, rule };
}

export const isCrownsDone = (game: CrownsGame): boolean => crownCount(game) === game.size && !crownClash(game).cells.size;

export function isCrownsGame(value: unknown): value is CrownsGame {
  const game = value as CrownsGame;
  if (!game || game.size !== CR_SIZE) return false;
  const total = CR_SIZE * CR_SIZE;
  const list = (raw: unknown, length: number, max: number): boolean => Array.isArray(raw) && raw.length === length && raw.every((v) => isIndex(v, 0, max));
  return list(game.regions, total, CR_SIZE) && list(game.solution, CR_SIZE, CR_SIZE) && list(game.marks, total, 3)
    && new Set(game.solution.map((c, r) => game.regions[r * CR_SIZE + c])).size === CR_SIZE
    && Array.isArray(game.history) && game.history.length <= CR_HISTORY
    && game.history.every((stroke) => Array.isArray(stroke) && stroke.every((step) => Array.isArray(step) && step.length === 2 && isIndex(step[0], 0, total) && isIndex(step[1], 0, 3)));
}
