import { describe, expect, it } from 'vitest';
import type { Card } from './card';
import { DEFAULT_CHARACTER } from './character';
import type { FriendsState } from './friends-view';
import type { Person } from './plaza';
import { bubbleHtml, figureArt, figureHtml, fitScene, GRASS, grassFor, plazaCard, plazaNote, spotsFor, walkTarget, WALK_AREA } from './plaza-view';
import { frontAir, SCENE } from './plaza-scene';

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

  it('spreads out whoever walks, inside the paving', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const random = seeded(seed * 7919);
      const taken: { x: number; y: number }[] = [];
      for (let i = 0; i < 10; i++) {
        const next = walkTarget(taken, random);
        expect(next.x >= WALK_AREA.left && next.x <= WALK_AREA.right && next.y >= WALK_AREA.top && next.y <= WALK_AREA.bottom).toBe(true);
        for (const one of taken) expect(Math.hypot(one.x - next.x, (one.y - next.y) * 1.5)).toBeGreaterThan(40);
        taken.push(next);
      }
    }
  });

  it('nobody stops in front of who sits on a wall while there is room elsewhere', () => {
    const seats = [...spotsFor(crowd([3, 6]), now).values()].filter((spot) => spot.y > 400);
    expect(seats).toHaveLength(4);
    for (const sitting of [seats.slice(0, 1), seats.slice(0, 2)]) {
      for (let seed = 1; seed <= 200; seed++) {
        const random = seeded(seed * 7919);
        const taken: { x: number; y: number }[] = [];
        for (let i = 0; i < 4; i++) {
          const next = walkTarget(taken, random, sitting);
          for (const seat of sitting) expect(Math.abs(seat.x - next.x)).toBeGreaterThanOrEqual(45);
          taken.push(next);
        }
      }
    }
  });

  it('there is still somewhere to go with every wall taken', () => {
    const seats = [...spotsFor(crowd([3, 10]), now).values()];
    const random = seeded(7919);
    for (let i = 0; i < 50; i++) expect(Math.abs(walkTarget([], random, seats).x - 195)).toBeLessThan(60);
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
  expect(fitScene(320, 568, 58, 80).k).toBeCloseTo(320 / 390);
});

describe('what is drawn', () => {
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
