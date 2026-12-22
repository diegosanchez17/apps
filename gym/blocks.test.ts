import { describe, expect, it } from 'vitest';
import { syncBlock } from './blocks';
import { migrate, type GymData, type Session } from './data';
import { createRng } from './games/random';
import { BLOCK_SIZE, GAME_IDS, type GameId } from './games/state';

const at = (day: number, hour = 18) => new Date(2026, 11, day, hour);
const shared = (a: readonly GameId[], b: readonly GameId[]) => a.filter((id) => b.includes(id));

// Opens a day's tab the way the app does: the draft is created once and stays until the workout is finished.
function open(data: GymData, dayId: string, now: Date, rng: () => number): Session {
  const draft = data.drafts[dayId] ??= { id: dayId, date: now.toISOString(), routineId: 'r', dayId, entries: {} };
  syncBlock(data, draft, rng, now);
  return draft;
}

function finish(data: GymData, dayId: string, now: Date): void {
  data.sessions.push({ ...data.drafts[dayId], date: now.toISOString() });
  delete data.drafts[dayId];
}

const tick = (draft: Session, now: Date) => {
  draft.entries.press = [{ weight: '50', reps: '8', done: true }];
  draft.lastSetAt = now.toISOString();
};

describe('rest games from one day to the next', () => {
  it('never repeats yesterday\'s games, even with every tab opened beforehand', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const rng = createRng(seed);
      const data = migrate({ sessions: [] });
      let before: GameId[] = [];
      for (let day = 1; day <= 20; day++) {
        for (const tab of ['a', 'b', 'c', 'd']) open(data, tab, at(day, 9), rng);
        const today = 'abcd'[day % 4];
        const block = open(data, today, at(day), rng).block!;
        expect(new Set(block).size).toBe(BLOCK_SIZE);
        expect(shared(block, before), `seed ${seed}, day ${day}`).toEqual([]);
        before = block;
        finish(data, today, at(day, 19));
        open(data, today, at(day, 19), rng); // The app shows the same day again after saving.
      }
    }
  });

  it('changes them too when workouts are left unfinished', () => {
    const rng = createRng(4);
    const data = migrate({ sessions: [] });
    let before: GameId[] = [];
    for (let day = 1; day <= 12; day++) {
      const draft = open(data, 'a', at(day), rng);
      expect(shared(draft.block!, before)).toEqual([]);
      expect(draft.games).toBeUndefined();
      tick(draft, at(day));
      draft.games = [draft.block![0]];
      before = draft.block!;
    }
  });

  it('replaces blocks saved before this fix', () => {
    const block = GAME_IDS.slice(0, BLOCK_SIZE);
    const data = migrate({ sessions: [] });
    data.sessions.push({ id: 's', date: at(1).toISOString(), routineId: 'r', dayId: 'a', entries: {}, block });
    data.drafts.b = { id: 'b', date: at(1).toISOString(), routineId: 'r', dayId: 'b', entries: {}, block: [...block] };
    expect(shared(open(data, 'b', at(2), createRng(1)).block!, block)).toEqual([]);
  });

  it('keeps them during the day, after a reload and past midnight', () => {
    const rng = createRng(2);
    let data = migrate({ sessions: [] });
    const block = open(data, 'a', at(1, 9), rng).block!;
    expect(open(data, 'b', at(1, 10), rng).block).toEqual(block);
    data = migrate(JSON.parse(JSON.stringify(data)));
    expect(open(data, 'a', at(1, 22), rng).block).toEqual(block);
    tick(data.drafts.a, at(1, 23));
    expect(open(data, 'a', at(2, 1), rng).block).toEqual(block);
  });

  it('a second workout on the same day gets other games', () => {
    const rng = createRng(3);
    const data = migrate({ sessions: [] });
    open(data, 'b', at(1, 9), rng);
    const first = open(data, 'a', at(1, 9), rng).block!;
    finish(data, 'a', at(1, 10));
    expect(shared(open(data, 'b', at(1, 18), rng).block!, first)).toEqual([]);
  });

  it('drops corrupt saved blocks', () => {
    expect(migrate({ version: 2, blocks: 'x' }).blocks).toBeUndefined();
    expect(migrate({ blocks: [null, { at: 'x', games: ['pairs'] }, { at: at(1).toISOString(), games: ['pairs', 'chess'] }] }).blocks)
      .toEqual([{ at: at(1).toISOString(), games: ['pairs'] }]);
  });
});
