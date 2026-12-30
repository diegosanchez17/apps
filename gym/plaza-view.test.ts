import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Card } from './card';
import { DEFAULT_CHARACTER } from './character';
import type { FriendsState } from './friends-view';
import type { Person } from './plaza';
import { apart, bubbleHtml, figureArt, figureHtml, fitScene, GRASS, grassFor, plazaCard, plazaNote, spotsFor, walkTarget, WALK_AREA } from './plaza-view';
import { frontAir, SCENE, skyAir, SQUARE } from './plaza-scene';

const now = new Date(2026, 11, 22, 12).getTime();
const person = (id: string, ago: number | null, over: Partial<Person> = {}): Person => {
  const card: Card = { character: null, name: null, level: 1, streak: 0, last_workout: ago === null ? null : `2026-12-${String(22 - ago).padStart(2, '0')}` };
  return { id, name: id, isMe: false, character: DEFAULT_CHARACTER, card, ...over };
};
// Me and nine friends, `counts` of them with each number of days.
const crowd = (...counts: [ago: number, howMany: number][]): Person[] =>
  counts.flatMap(([ago, howMany]) => Array.from({ length: howMany }, () => ago)).map((ago, i) => person(`p${i}`, ago, { isMe: i === 0 }));
const seeded = (seed: number) => () => (seed = (seed * 48271) % 2147483647) / 2147483647;

describe('places', () => {
  it('finds one for whoever rests, however many they are, and never twice the same', () => {
    for (const people of [crowd([3, 10]), crowd([4, 10])]) {
      const spots = [...spotsFor(people, now).values()];
      expect(spots).toHaveLength(10);
      expect(new Set(spots.map(({ x, y }) => `${x},${y}`)).size).toBe(10);
    }
  });

  it('hangs two friends at most from the bar, never me; who walks has no place', () => {
    const spots = spotsFor(crowd([0, 5], [1, 5]), now);
    expect([...spots.keys()]).toEqual(['p1', 'p2']);
    expect([...spots.values()].every((spot) => spot.pose === 'hang')).toBe(true);
    expect(spotsFor([person('new', null, { card: null })], now).size).toBe(0);
  });

  it('gives no seat to the sad ones: they wander, the first three on the grass', () => {
    const people = crowd([9, 5], [1, 2]);
    expect(spotsFor(people, now).size).toBe(0);
    expect([...grassFor(people, now)]).toEqual(['p0', 'p1', 'p2']);
    // Whoever was already there stays while they are sad.
    expect([...grassFor(people, now, new Set(['p3', 'p6']))]).toEqual(['p3', 'p0', 'p1']);
    const random = seeded(7919);
    for (let i = 0; i < 50; i++) {
      const { x, y } = walkTarget([], random, [], GRASS);
      expect(x >= GRASS.left && x <= GRASS.right && y >= GRASS.top && y <= GRASS.bottom).toBe(true);
    }
  });

  it('keeps the place of whoever stays as they were', () => {
    const people = crowd([3, 4]);
    const before = spotsFor(people, now);
    const after = spotsFor(people.slice(1), now, before);
    for (const { id } of people.slice(1)) expect(after.get(id)).toEqual(before.get(id));
  });

  it('leaves room for a finger between neighbours on the narrowest phone', () => {
    const { k } = fitScene(320, 568, 58, 80);
    for (const people of [crowd([3, 10]), crowd([0, 10])]) {
      const spots = [...spotsFor(people, now).values()];
      for (const a of spots) for (const b of spots) if (a !== b && Math.abs(a.y - b.y) < 40) expect(Math.abs(a.x - b.x) * k).toBeGreaterThanOrEqual(44);
    }
  });

  // Everyone's feet, one after another, as they choose where to stop.
  const stops = (many: number, seed: number, seats: Parameters<typeof walkTarget>[2] = []): { x: number; y: number }[] => {
    const random = seeded(seed * 7919);
    const taken: { x: number; y: number }[] = [];
    for (let i = 0; i < many; i++) taken.push(walkTarget(taken, random, seats));
    return taken;
  };
  const closest = (points: { x: number; y: number }[]): number => Math.min(...points.flatMap((a, i) => points.slice(i + 1).map((b) => apart(a, b))));

  it('spreads out whoever walks, inside the paving', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const points = stops(10, seed);
      for (const { x, y } of points) {
        expect(x >= WALK_AREA.left && x <= WALK_AREA.right && y >= WALK_AREA.top && y <= WALK_AREA.bottom).toBe(true);
        expect(((x - SQUARE.x) / SQUARE.rx) ** 2 + ((y - SQUARE.y) / SQUARE.ry) ** 2).toBeLessThan(1);
      }
      expect(closest(points)).toBeGreaterThan(0.4);
    }
  });

  it('with the usual few on their feet, nobody stops covering anyone', () => {
    for (let seed = 1; seed <= 200; seed++) expect(closest(stops(5, seed))).toBeGreaterThanOrEqual(0.9);
  });

  it('nobody stops in front of who sits on a wall while there is room elsewhere', () => {
    const seats = [...spotsFor(crowd([3, 6]), now).values()].filter((spot) => spot.y > 400);
    expect(seats).toHaveLength(4);
    for (const sitting of [seats.slice(0, 1), seats.slice(0, 2)]) {
      for (let seed = 1; seed <= 200; seed++) {
        for (const next of stops(4, seed, sitting)) for (const seat of sitting) expect(apart(next, { x: seat.x, y: seat.y + 30 })).toBeGreaterThanOrEqual(0.9);
      }
    }
  });

  it('there is still somewhere to go with every wall taken', () => {
    const seats = [...spotsFor(crowd([3, 10]), now).values()];
    for (let seed = 1; seed <= 50; seed++) expect(Math.abs(stops(1, seed, seats)[0].x - 195)).toBeLessThan(60);
  });

  it('who sits on the walls does not cover the names of who is on the bench or the bar', () => {
    const [behind, walls] = [[...spotsFor(crowd([0, 3]), now).values()], [...spotsFor(crowd([3, 10]), now).values()]];
    const bench = walls.filter((spot) => spot.y < 400);
    // Under the feet of the pose, the gap and the height of the name.
    const names = [...behind.map((spot) => spot.y + 148 * spot.scale), ...bench.map((spot) => spot.y + 41 * spot.scale)].map((feet) => feet + 25);
    const heads = walls.filter((spot) => spot.y > 400).map((spot) => spot.y - 106 * spot.scale);
    expect(names).toHaveLength(4);
    expect(Math.min(...heads)).toBeGreaterThanOrEqual(Math.max(...names));
  });
});

describe('the scene', () => {
  it('always fits between the header and the tab bar', () => {
    for (const [width, height] of [[320, 568], [375, 812], [560, 900], [1280, 600]]) {
      const { k, left, top } = fitScene(width, height, 58, 80);
      expect(k).toBeGreaterThan(0);
      expect(left).toBeGreaterThanOrEqual(-0.01);
      expect(left + SCENE.width * k).toBeLessThanOrEqual(width + 0.01);
      expect(top + SCENE.top * k).toBeGreaterThanOrEqual(57.99);
      expect(top + SCENE.bottom * k).toBeLessThanOrEqual(height - 79.99);
    }
  });
});

it('shows the sky on a wide window instead of zooming in, and still fills a phone', () => {
  const wide = fitScene(616, 889, 61, 80);
  expect(wide.top + SCENE.sky * wide.k).toBeGreaterThanOrEqual(60.99);
  expect(fitScene(390, 844, 58, 90).k).toBe(1);
  expect(fitScene(360, 740, 58, 80).k).toBeCloseTo(360 / 390);
  // On the smallest one, only a little less than its width, to show the bars too.
  expect(fitScene(320, 568, 58, 80).k * 390).toBeGreaterThan(300);
});

describe('what is drawn', () => {
  afterEach(() => { vi.useRealTimers(); });

  it('has fireworks at New Year, and in the way in only that night', () => {
    expect(skyAir(true)).toContain('pz-boom');
    expect(skyAir()).not.toContain('pz-boom');
    vi.setSystemTime(new Date(2026, 11, 31, 22));
    expect(plazaCard([DEFAULT_CHARACTER], 'noche')).toContain('pz-booms');
    vi.setSystemTime(new Date(2026, 11, 31, 12));
    expect(plazaCard([DEFAULT_CHARACTER], 'dia')).not.toContain('pz-booms');
  });

  it('snows only at Christmas', () => {
    expect(frontAir(true)).toContain('pz-snow');
    expect(frontAir(false)).not.toContain('pz-snow');
  });

  it('escapes names, and only friends have a card to open', () => {
    const evil = person('"><b>', 0, { name: '<img onerror=x>' });
    for (const html of [figureHtml(evil, now), bubbleHtml(evil, now)]) expect(html).not.toMatch(/<img|"><b>/);
    expect(bubbleHtml(evil, now)).toContain('Ver ficha');
    expect(bubbleHtml(person('me', 0, { isMe: true, name: 'Tú' }), now)).not.toContain('Ver ficha');
  });

  it('puts a cloud over the sad ones, which goes when somebody touches them', () => {
    expect(figureHtml(person('a', 9), now)).toMatch(/is-sad[\s\S]*walk-gloom/);
    expect(figureHtml(person('a', 1), now)).not.toMatch(/is-sad|walk-gloom/);
    expect(figureArt(person('a', 9), now, undefined, { face: 'sonrisa' })).not.toContain('walk-gloom');
  });

  it('has a place on the card for up to five', () => {
    for (const many of [0, 1, 2, 3, 4, 5, 9]) {
      const html = plazaCard(Array.from({ length: many }, () => DEFAULT_CHARACTER), 'dia');
      expect(html.match(/pz-card-one/g) ?? []).toHaveLength(Math.min(many, 5));
      expect(html).not.toContain('NaN');
    }
  });

  it('says why nobody else is there', () => {
    const state = (over: Partial<FriendsState>): FriendsState => ({ status: 'ready', friends: [], busy: new Set(), ...over });
    expect(plazaNote(state({}))).toContain('Invita a alguien para llenar la plaza');
    expect(plazaNote(state({ status: 'failed' }))).toContain('data-friend-act="retry"');
    expect(plazaNote(state({ status: 'loading' }))).toBe('');
    expect(plazaNote(state({ friends: [{ id: 'a', username: 'a', kind: 'friend', card: null }] }))).toBe('');
  });
});
