// Secuencia: nine gym icons light up in an order; tap them back in the same order. Starts at 3, one more each
// round, up to 8. One slip ends it. The playback is the screen's; this keeps the order and how far you got.

import { isIndex, randomInt, type Rng } from './random';

export const SQ_ICONS = ['dumbbell', 'kettlebell', 'timer', 'trophy', 'heart', 'target', 'star', 'coffee', 'mountain'] as const;
export const SQ_START = 3;
export const SQ_GOAL = 8;

export interface SequenceGame {
  // The whole order up front (SQ_GOAL long): round n plays its first n.
  order: number[];
  // Length being played now, and what was tapped of it so far.
  level: number;
  input: number[];
  failed: boolean;
}

export function newSequence(rng: Rng): SequenceGame {
  const order: number[] = [];
  while (order.length < SQ_GOAL) {
    const next = randomInt(rng, SQ_ICONS.length);
    // No icon twice in a row: a double flash is hard to see.
    if (next !== order.at(-1)) order.push(next);
  }
  return { order, level: SQ_START, input: [], failed: false };
}

export function sequenceStatus(game: SequenceGame): 'playing' | 'won' | 'lost' {
  if (game.failed) return 'lost';
  return game.level > game.order.length ? 'won' : 'playing';
}

// The round's order to play back now.
export const roundOrder = (game: SequenceGame): number[] => game.order.slice(0, Math.min(game.level, game.order.length));

// A tap: right and last of the round moves to the next round (level + 1, input cleared).
export function tapSequence(game: SequenceGame, cell: number): SequenceGame {
  if (sequenceStatus(game) !== 'playing' || !isIndex(cell, 0, SQ_ICONS.length)) return game;
  const expected = game.order[game.input.length];
  if (cell !== expected) return { ...game, failed: true };
  const input = [...game.input, cell];
  return input.length === game.level ? { ...game, level: game.level + 1, input: [] } : { ...game, input };
}

// Rounds cleared: 0 while on the first, SQ_GOAL - SQ_START + 1 once all are done.
export const sequenceCleared = (game: SequenceGame): number => game.level - SQ_START;

export function isSequenceGame(value: unknown): value is SequenceGame {
  const game = value as SequenceGame;
  if (!game || !Array.isArray(game.order) || game.order.length < 1 || game.order.length > 20) return false;
  return game.order.every((cell) => isIndex(cell, 0, SQ_ICONS.length)) && isIndex(game.level, 1, game.order.length + 2)
    && Array.isArray(game.input) && game.input.length < game.level && game.input.every((cell) => isIndex(cell, 0, SQ_ICONS.length))
    && typeof game.failed === 'boolean';
}
