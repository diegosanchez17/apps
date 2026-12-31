import { describe, expect, it } from 'vitest';
import { medalsFor } from './achievements';
import { dailyBlock, syncBlock } from './blocks';
import { fixPlays, passedIn, playedOn, recordPlay } from './daily-games';
import { migrate, type GymData, type Session } from './data';
import { createRng } from './games/random';
import { BLOCK_SIZE, GAME_IDS } from './games/state';
import { balance } from './shop';
import { mergeStore } from './store-merge';

const at = (day: number, hour = 18) => new Date(2026, 11, day, hour);
const draftOf = (data: GymData, id: string, now: Date): Session => {
  const draft = data.drafts[id] ??= { id, date: now.toISOString(), routineId: 'r', dayId: id, entries: {} };
  syncBlock(data, draft, createRng(9), now);
  return draft;
};

describe('the games of the day', () => {
  it('are the same in «Minimi» and in the workout, and what was passed counts in both', () => {
    const data = migrate({ sessions: [] });
    const block = dailyBlock(data, createRng(1), at(1, 9));
    expect(block).toHaveLength(BLOCK_SIZE);
    recordPlay(data, block, [block[0]], at(1, 9));
    const draft = draftOf(data, 'a', at(1));
    expect(draft.block).toEqual(block);
    expect(passedIn(data, draft)).toEqual([block[0]]);
  });

  it('stay the same in «Minimi» after the workout, and change the next day', () => {
    const data = migrate({ sessions: [] });
    const block = dailyBlock(data, createRng(1), at(1, 9));
    data.sessions.push({ ...draftOf(data, 'a', at(1, 10)), date: at(1, 11).toISOString() });
    delete data.drafts.a;
    expect(draftOf(data, 'b', at(1, 12)).block).not.toEqual(block);
    expect(dailyBlock(data, createRng(2), at(1, 20))).toEqual(block);
    const next = dailyBlock(data, createRng(3), at(2));
    expect(next.filter((id) => block.includes(id))).toEqual([]);
    expect(playedOn(data, at(2))).toEqual([]);
  });

  it('pay one coin a day, with no workout, once', () => {
    const data = migrate({ sessions: [] });
    const block = dailyBlock(data, createRng(1), at(1));
    expect(block.map((id) => recordPlay(data, block, [id], at(1)))).toEqual(block.map((_, index) => index === BLOCK_SIZE - 1));
    expect(balance(data)).toBe(1);
    const other = GAME_IDS.filter((id) => !block.includes(id)).slice(0, BLOCK_SIZE);
    expect(recordPlay(data, other, other, at(1, 22))).toBe(false);
    expect(balance(data)).toBe(1);
    expect(recordPlay(data, other, other, at(2))).toBe(true);
    expect(balance(migrate(JSON.parse(JSON.stringify(data))))).toBe(2);
  });

  it('count for the medal of all the games', () => {
    const data = migrate({ sessions: [], plays: [{ day: '2027-01-10', games: [...GAME_IDS] }] });
    expect(medalsFor(data).find(({ id }) => id === 'juegos')).toMatchObject({ unlocked: true });
  });

  it('drop what is not valid', () => {
    expect(fixPlays('x')).toEqual([]);
    expect(fixPlays([null, { day: 'ayer', games: [] }, { day: '2026-12-02', games: ['pairs', 'chess'], paid: 1 }, { day: '2026-12-01', games: ['slide'], paid: true }, { day: '2026-12-01', games: ['pairs'] }]))
      .toEqual([{ day: '2026-12-01', games: ['slide', 'pairs'], paid: true }, { day: '2026-12-02', games: ['pairs'] }]);
    expect(migrate({ sessions: [] })).not.toHaveProperty('plays');
  });

  it('are joined when two phones played apart', () => {
    const phone = (plays: object[]) => migrate({ sessions: [], plays });
    const merged = mergeStore('gym', phone([]), phone([{ day: '2026-12-01', games: ['slide'], paid: true }]),
      phone([{ day: '2026-12-01', games: ['pairs'] }, { day: '2026-12-02', games: ['flow'] }])) as GymData;
    expect(merged.plays).toEqual([{ day: '2026-12-01', games: expect.arrayContaining(['slide', 'pairs']), paid: true }, { day: '2026-12-02', games: ['flow'] }]);
  });
});
