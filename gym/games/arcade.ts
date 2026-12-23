// The arcade games: endless runs in a canvas, played for a score. Only the result of the last run is kept in
// the games state (a run in progress is not saved: leaving it ends it); the best score is kept per phone.
// A run counts for the workout's block when it reaches the game's mark.

import { createSyncedStore } from '../../shared/storage';

export type ArcadeId = 'stack' | 'merge' | 'rope' | 'sprint' | 'munch';
export const ARCADE_IDS: readonly ArcadeId[] = ['stack', 'merge', 'rope', 'sprint', 'munch'];

export interface ArcadeGame {
  score: number;
  over: boolean;
}

export const ARCADE_RULES: Record<ArcadeId, { target: number; unit: (n: number) => string }> = {
  stack: { target: 12, unit: (n) => (n === 1 ? 'disco' : 'discos') },
  merge: { target: 150, unit: (n) => (n === 1 ? 'punto' : 'puntos') },
  rope: { target: 25, unit: (n) => (n === 1 ? 'salto' : 'saltos') },
  sprint: { target: 400, unit: () => 'm' },
  munch: { target: 120, unit: (n) => (n === 1 ? 'punto' : 'puntos') },
};

export const isArcadeId = (id: string): id is ArcadeId => (ARCADE_IDS as readonly string[]).includes(id);
export const newArcade = (): ArcadeGame => ({ score: 0, over: false });
export const isArcadeDone = (game: ArcadeGame): boolean => game.over;
export const isArcadePassed = (id: ArcadeId, game: ArcadeGame): boolean => game.over && game.score >= ARCADE_RULES[id].target;
export const scoreLabel = (id: ArcadeId, score: number): string => `${score} ${ARCADE_RULES[id].unit(score)}`;

export function isArcadeGame(value: unknown): value is ArcadeGame {
  const game = value as ArcadeGame;
  return !!game && typeof game.over === 'boolean' && Number.isInteger(game.score) && game.score >= 0 && game.score < 1e7;
}

const bestStore = createSyncedStore<Partial<Record<ArcadeId, number>>>('gym-arcade-best', {});

export function bestScore(id: ArcadeId): number {
  const value = bestStore.load()[id];
  return Number.isInteger(value) && value! > 0 ? value! : 0;
}

// Keeps `score` if it beats the record; says whether it did.
export function saveBest(id: ArcadeId, score: number): boolean {
  if (score <= bestScore(id)) return false;
  bestStore.save({ ...bestStore.load(), [id]: score });
  return true;
}
