// El último disco: bars loaded with plates, you against the machine. In turn, each takes plates off one bar,
// as many as they like, always from the outside in. Whoever takes the last plate of all wins. You start, from a
// position that can always be won; the machine plays the perfect move most of the time and always at the end,
// so winning takes seeing the pattern (the plate counts written in binary must pair up after your move).

import { isIndex, randomInt, type Rng } from './random';

export const NM_MAX = 7;
// The machine's chance of the best move while many plates are left; with few left it never slips.
const SHARP = 0.6;
const ENDGAME = 5;

export interface NimMove { bar: number; take: number }
export interface NimGame {
  bars: number[];
  // The machine's last move, to show it.
  last?: NimMove;
  // Set once someone takes the last plate.
  result?: 'won' | 'lost';
  turns: number;
}

const xor = (bars: readonly number[]): number => bars.reduce((a, b) => a ^ b, 0);

export function newNim(rng: Rng): NimGame {
  for (;;) {
    const count = 3 + randomInt(rng, 2);
    const bars = Array.from({ length: count }, () => 1 + randomInt(rng, NM_MAX));
    const total = bars.reduce((a, b) => a + b, 0);
    if (xor(bars) !== 0 && total >= 10 && total <= 20) return { bars, turns: 0 };
  }
}

// The perfect reply, if there is one (a move that leaves the binary sums even); otherwise undefined.
export function bestMove(bars: readonly number[]): NimMove | undefined {
  const x = xor(bars);
  if (!x) return undefined;
  const bar = bars.findIndex((n) => (n ^ x) < n);
  return { bar, take: bars[bar] - (bars[bar] ^ x) };
}

function machineMove(bars: readonly number[], rng: Rng): NimMove {
  const total = bars.reduce((a, b) => a + b, 0);
  const best = bestMove(bars);
  if (best && (total <= ENDGAME || rng() < SHARP)) return best;
  const loaded = bars.map((n, i) => (n ? i : -1)).filter((i) => i >= 0);
  const bar = loaded[randomInt(rng, loaded.length)];
  // A slip: one or two plates, so it does not look silly.
  return { bar, take: Math.min(bars[bar], 1 + randomInt(rng, 2)) };
}

export const isNimDone = (game: NimGame): boolean => !!game.result;
export const nimLeft = (game: NimGame): number => game.bars.reduce((a, b) => a + b, 0);

// You take `take` plates off `bar`; then the machine answers at once.
export function playNim(game: NimGame, bar: number, take: number, rng: Rng): NimGame {
  if (game.result || !isIndex(bar, 0, game.bars.length) || !isIndex(take, 1, game.bars[bar] + 1)) return game;
  const bars = game.bars.map((n, i) => (i === bar ? n - take : n));
  if (!bars.some(Boolean)) return { bars, turns: game.turns + 1, result: 'won' };
  const reply = machineMove(bars, rng);
  const after = bars.map((n, i) => (i === reply.bar ? n - reply.take : n));
  return { bars: after, last: reply, turns: game.turns + 1, ...(after.some(Boolean) ? {} : { result: 'lost' as const }) };
}

export function isNimGame(value: unknown): value is NimGame {
  const g = value as NimGame;
  if (!g || typeof g !== 'object' || !Array.isArray(g.bars) || g.bars.length < 3 || g.bars.length > 4) return false;
  if (!g.bars.every((n) => isIndex(n, 0, NM_MAX + 1)) || !isIndex(g.turns, 0, 200)) return false;
  if (g.result !== undefined && g.result !== 'won' && g.result !== 'lost') return false;
  return g.last === undefined || (isIndex(g.last.bar, 0, g.bars.length) && isIndex(g.last.take, 1, NM_MAX + 1));
}
