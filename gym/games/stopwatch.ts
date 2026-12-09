// Cronómetro ciego: start a stopwatch, it hides after 2 seconds, stop it as close to the target as you can.
// Within 0,30 s wins; three tries. The running clock lives in the screen; this keeps the target and the tries.

import { isIndex, randomInt, type Rng } from './random';

export const SW_TARGETS = [7, 8, 10, 12] as const;
export const SW_TRIES = 3;
export const SW_TOLERANCE_MS = 300;
// The time stays visible this long, then only the target is left to go by.
export const SW_VISIBLE_MS = 2000;

export interface StopwatchGame {
  target: number;
  // Each try's stopped time, in milliseconds.
  tries: number[];
}

export const newStopwatch = (rng: Rng): StopwatchGame => ({ target: SW_TARGETS[randomInt(rng, SW_TARGETS.length)], tries: [] });

export const swOff = (game: StopwatchGame, ms: number): number => ms - game.target * 1000;
export const swHit = (game: StopwatchGame, ms: number): boolean => Math.abs(swOff(game, ms)) <= SW_TOLERANCE_MS;

export function stopwatchStatus(game: StopwatchGame): 'playing' | 'won' | 'lost' {
  if (game.tries.some((ms) => swHit(game, ms))) return 'won';
  return game.tries.length >= SW_TRIES ? 'lost' : 'playing';
}

export function stopAt(game: StopwatchGame, ms: number): StopwatchGame {
  if (stopwatchStatus(game) !== 'playing' || !(ms >= 0)) return game;
  return { ...game, tries: [...game.tries, Math.round(ms)] };
}

// «+0,42 s» / «−0,08 s»: how far a try was from the target.
export const formatOff = (ms: number): string => `${ms >= 0 ? '+' : '−'}${(Math.abs(ms) / 1000).toFixed(2).replace('.', ',')} s`;

export function isStopwatchGame(value: unknown): value is StopwatchGame {
  const game = value as StopwatchGame;
  return !!game && (SW_TARGETS as readonly number[]).includes(game.target) && Array.isArray(game.tries)
    && isIndex(game.tries.length, 0, SW_TRIES + 1) && game.tries.every((ms) => isIndex(ms, 0, 600_000));
}
