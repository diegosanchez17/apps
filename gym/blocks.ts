// Which rest games each workout gets. They are drawn once per calendar day and shared by every workout not
// started yet, so opening a day's tab early never leaves it with old games. The last draws are remembered
// (with the data, so a reload keeps them) and the next one starts from the games they left out.

import { hasProgress, MAX_DURATION_SECONDS, type GymData, type Session } from './data';
import { BLOCK_SIZE, GAME_IDS, pickBlock, type GameId } from './games/state';
import type { Rng } from './games/random';

const KEPT_BLOCKS = 3;

const sameDay = (iso: string | undefined, now: Date): boolean => !!iso && new Date(iso).toDateString() === now.toDateString();

const dayStart = (iso: string): number => new Date(iso).setHours(0, 0, 0, 0);

// A started workout keeps its games for the day, and past midnight while sets are still being ticked.
function keepsBlock(draft: Session, now: Date): boolean {
  if (!draft.block?.length || !(hasProgress(draft) || draft.games?.length)) return false;
  return sameDay(draft.blockAt, now)
    || (!!draft.lastSetAt && now.getTime() - Date.parse(draft.lastSetAt) <= MAX_DURATION_SECONDS * 1000);
}

// Today's games: the ones already drawn, or new ones on a new day or once a workout has been finished with them.
function currentBlock(data: GymData, rng: Rng, now: Date): { at: string; games: GameId[] } {
  const latest = data.blocks?.at(-1);
  const lastSession = data.sessions.at(-1);
  if (latest && latest.games.length === BLOCK_SIZE && sameDay(latest.at, now)
    && !(lastSession && Date.parse(lastSession.date) > Date.parse(latest.at))) return latest;
  // Data from before draws were remembered: the last workouts tell what was played.
  // Newest day first and, within a day, its first draw: those are the day's games, while the draw after a workout is
  // often never played. With 22 games they cannot all be avoided, so that one is the first to come back.
  const recent = data.blocks?.length
    ? [...data.blocks].sort((a, b) => dayStart(b.at) - dayStart(a.at)).map((block) => block.games)
    : data.sessions.slice(-KEPT_BLOCKS).map((session) => session.block ?? []).reverse();
  const drawn = { at: now.toISOString(), games: pickBlock(rng, recent) };
  data.blocks = [...(data.blocks ?? []), drawn].slice(-KEPT_BLOCKS);
  return drawn;
}

// The ones to play from «Minimi»: the first ones drawn today, so finishing a workout does not change them.
export const dailyBlock = (data: GymData, rng: Rng, now: Date): GameId[] =>
  (data.blocks?.find((block) => sameDay(block.at, now) && block.games.length === BLOCK_SIZE) ?? currentBlock(data, rng, now)).games;

// Gives the draft the games it should have now. Returns whether anything changed and has to be saved.
export function syncBlock(data: GymData, draft: Session, rng: Rng, now: Date): boolean {
  if (keepsBlock(draft, now)) {
    const kept = draft.block!;
    if (kept.length >= BLOCK_SIZE) return false;
    // A game of the block was taken out of the app: another one fills its place.
    const extra = pickBlock(rng, [kept]).filter((id) => !kept.includes(id)).slice(0, BLOCK_SIZE - kept.length);
    draft.block = GAME_IDS.filter((id) => kept.includes(id) || extra.includes(id));
    return true;
  }
  const block = currentBlock(data, rng, now);
  if (draft.blockAt === block.at && draft.block?.length === BLOCK_SIZE) return false;
  draft.block = [...block.games];
  draft.blockAt = block.at;
  delete draft.games;
  return true;
}
