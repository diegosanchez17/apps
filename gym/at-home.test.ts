import { describe, expect, it } from 'vitest';
import { homeFigure, homeState } from './at-home';
import { DEFAULT_CHARACTER, OPTIONS } from './character';
import { friendSheet, renderFriendLists } from './friends-view';
import type { Friend } from './friends';
import { homeSvg } from './home-art';
import { HOMES } from './homes';
import { migrate } from './data';
import { personOf } from './plaza';
import { profileHead } from './profile';

const noon = new Date(2026, 9, 20, 12).getTime();
const night = new Date(2026, 9, 20, 23).getTime();
const friend = (last: string | null, over = {}): Friend =>
  ({ id: 'a', username: 'ana', kind: 'friend', card: { character: { ...DEFAULT_CHARACTER, ...over }, name: 'Ana', level: 3, streak: 0, last_workout: last } });
const mine = (day?: string) => migrate({ character: DEFAULT_CHARACTER, sessions: day ? [{ id: 's', date: `${day}T10:00:00.000Z`, routineId: 'r', dayId: 'd', entries: {} }] : [] });

describe('at home', () => {
  it('everyone sleeps at night, whatever they did; by day the sad ones pace up and down', () => {
    const state = (last: string | null, now: number) => homeState(personOf(friend(last)), now);
    expect([state('2026-10-20', night), state('2026-10-01', night), state(null, night)]).toEqual(['asleep', 'asleep', 'asleep']);
    expect([state('2026-10-20', noon), state('2026-10-17', noon), state('2026-10-01', noon)]).toEqual(['up', 'up', 'sad']);
    expect(homeFigure(personOf(friend('2026-10-20')), noon, 'loft')).toBeUndefined();
  });

  it('shows it on the list, on the sheet and in «Perfil», with the room in the dark', () => {
    const list = (now: number) => renderFriendLists({ status: 'ready', friends: [friend('2026-10-20')], busy: new Set() }, now);
    for (const html of [list(night), friendSheet(friend('2026-10-20'), night), profileHead(mine('2026-10-20'), night), profileHead(mine(), night)]) {
      expect(html).toMatch(/class="home( is-tall)? is-night"[\s\S]*in-bed/);
    }
    for (const html of [list(noon), friendSheet(friend('2026-10-20'), noon), profileHead(mine('2026-10-20'), noon)]) expect(html).not.toMatch(/is-night|in-bed|hm-pace/);
    expect(profileHead(mine('2026-10-01'), noon)).toContain('hm-pace');
  });

  it('does not greet with a sad face whoever has not started yet', () => {
    expect(profileHead(mine(), noon)).not.toContain('hm-pace');
  });

  it('takes the hat and the glasses off to sleep, but never a scarf or a turban', () => {
    const asleep = (over: object) => homeFigure(personOf(friend(null, over)), night, 'habitacion')!.replace(/walk\d+/g, '');
    expect(asleep({ head: 'gorra', glasses: 'sol', item: 'nada' })).toBe(asleep({ head: 'nada', glasses: 'ninguna' }));
    for (const head of ['panuelo', 'turbante']) expect(asleep({ head }), head).not.toBe(asleep({ head: 'nada' }));
  });

  it('sleeps in a bed seen from the side: longer than tall, lying along it', () => {
    const bed = homeFigure(personOf(friend(null)), night, 'habitacion', 'pf-guy')!;
    const [, , width, height] = bed.match(/viewBox="([^"]+)"/)![1].split(' ').map(Number);
    expect(width).toBeGreaterThan(height * 1.3);
    expect(bed).toContain('rotate(-82)');
    expect(bed).toMatch(/^<svg class="chr in-bed pf-guy"/);
  });

  it('has a bed and a night for every room, with sound drawings', () => {
    for (const { id } of HOMES) {
      expect(homeSvg(id, true)).not.toMatch(/NaN|undefined/);
      expect(homeSvg(id)).not.toContain('is-night');
      expect(homeFigure(personOf(friend(null)), night, id)).toMatch(/in-bed/);
    }
    // The hoodie's print is a bitmap, and its letters can say anything.
    for (const { id } of OPTIONS.hair) expect(homeFigure(personOf(friend(null, { hair: id, top: 'camiseta' })), night, 'habitacion')).not.toMatch(/NaN|undefined/);
  });
});
