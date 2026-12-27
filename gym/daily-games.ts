// The games passed each day, in a workout or from «Minimi»: they lock in both places, and the first block completed
// in a day pays its coin right then. Pure; the draw is in blocks.ts.

import type { GymData, Session } from './data';
import { GAME_IDS, type GameId } from './games/state';

export interface Play {
  // Local date, YYYY-MM-DD.
  day: string;
  games: GameId[];
  // A block was completed that day.
  paid?: true;
}

// The games of the day and the ones already passed.
export interface GamesToday { block: readonly GameId[]; done: readonly GameId[] }

export const dayKey = (at: Date): string =>
  `${at.getFullYear()}-${String(at.getMonth() + 1).padStart(2, '0')}-${String(at.getDate()).padStart(2, '0')}`;

export const playedOn = (data: GymData, at: Date): readonly GameId[] => data.plays?.find((play) => play.day === dayKey(at))?.games ?? [];

// A workout's block counts for the day it was drawn, also past midnight.
export const blockDay = (draft: Session): Date => new Date(draft.blockAt ?? draft.date);

export const passedIn = (data: GymData, draft: Session): GameId[] => [...new Set([...draft.games ?? [], ...playedOn(data, blockDay(draft))])];

// Notes the games as passed that day. Returns whether it has just earned the coin.
export function recordPlay(data: GymData, block: readonly GameId[], passed: readonly GameId[], at: Date): boolean {
  if (!passed.length) return false;
  const day = dayKey(at);
  const plays = data.plays ??= [];
  let play = plays.find((one) => one.day === day);
  if (!play) plays.push(play = { day, games: [] });
  play.games = [...new Set([...play.games, ...passed])];
  const { games } = play;
  if (play.paid || !block.length || !block.every((id) => games.includes(id))) return false;
  play.paid = true;
  return true;
}

export const mergePlay = (_base: Play | undefined, a: Play, b: Play): Play => ({
  day: a.day, games: [...new Set([...a.games, ...b.games])], ...((a.paid || b.paid) && { paid: true }),
});

export function fixPlays(raw: unknown): Play[] {
  if (!Array.isArray(raw)) return [];
  const byDay = new Map<string, Play>();
  for (const item of raw as (Partial<Record<keyof Play, unknown>> | null)[]) {
    const { day, games, paid } = item ?? {};
    if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day) || Number.isNaN(Date.parse(day)) || !Array.isArray(games)) continue;
    const play: Play = { day, games: GAME_IDS.filter((id) => games.includes(id)), ...(paid === true && { paid }) };
    const known = byDay.get(day);
    byDay.set(day, known ? mergePlay(undefined, known, play) : play);
  }
  return [...byDay.values()].sort((a, b) => (a.day < b.day ? -1 : 1));
}
