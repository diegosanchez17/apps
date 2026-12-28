import { describe, expect, it } from 'vitest';
import { besideOf, GAP, meetingAt, pickScene, routeTo, type Extra } from './plaza-meet';
import { apart, GRASS, WALK_AREA } from './plaza-view';

const seeded = (seed: number) => () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const one = (id: string, over: Partial<Extra> = {}): Extra => ({ id, isSad: false, isCheered: false, ...over });
const many = (cast: Extra[], turns = 300) => {
  const random = seeded(7919);
  let last = undefined as ReturnType<typeof pickScene>;
  return Array.from({ length: turns }, () => (last = pickScene(cast, last, random)));
};

describe('who gets together in the plaza', () => {
  it('needs two', () => {
    expect(pickScene([], undefined)).toBeUndefined();
    expect(pickScene([one('me')], undefined)).toBeUndefined();
  });

  it('does everything sooner or later, with different people each and never the same twice in a row', () => {
    const scenes = many([one('me'), one('a'), one('b'), one('c'), one('d', { isSad: true })]);
    expect(new Set(scenes.map((scene) => scene!.kind))).toEqual(new Set(['five', 'chat', 'photo', 'comfort', 'dance', 'squats']));
    scenes.forEach((scene, i) => {
      expect(new Set(scene!.ids).size).toBe(scene!.ids.length);
      if (i) expect(scene!.kind).not.toBe(scenes[i - 1]!.kind);
    });
    expect(new Set(scenes.flatMap((scene) => scene!.ids)).size).toBe(5);
  });

  it('is two at a time, up to four dancing and three doing squats', () => {
    for (const scene of many(Array.from({ length: 9 }, (_, i) => one(`p${i}`)))) {
      const most = { five: 2, chat: 2, photo: 2, comfort: 2, dance: 4, squats: 3 }[scene!.kind];
      expect(scene!.ids.length).toBeGreaterThanOrEqual(2);
      expect(scene!.ids.length).toBeLessThanOrEqual(most);
    }
  });

  it('only comforts who is sad, first in the list, and leaves them alone once cheered up', () => {
    const cast = [one('me'), one('a'), one('sad', { isSad: true })];
    for (const scene of many(cast)) {
      if (scene!.kind === 'comfort') expect(scene!.ids[0]).toBe('sad');
      else expect(scene!.ids).not.toContain('sad');
    }
    expect(many([one('me'), one('sad', { isSad: true, isCheered: true })]).every((scene) => !scene)).toBe(true);
  });

  it('has the sad ones comfort each other when there is nobody else', () => {
    const scenes = many([one('a', { isSad: true }), one('b', { isSad: true })], 20);
    expect(scenes.every((scene) => scene?.kind === 'comfort')).toBe(true);
  });
});

describe('where they meet', () => {
  it('stands them in a row on the paving, in the order they come from, covering nobody', () => {
    const random = seeded(48271);
    const others = [{ x: 80, y: 500 }, { x: 300, y: 640 }];
    for (let i = 0; i < 50; i++) {
      const spots = meetingAt([{ x: 300, y: 500 }, { x: 60, y: 600 }], GAP.five, others, random)!;
      expect(spots[0].x - spots[1].x).toBeCloseTo(GAP.five);
      expect(spots[0].y).toBe(spots[1].y);
      for (const spot of spots) {
        expect(spot.x >= WALK_AREA.left && spot.x <= WALK_AREA.right && spot.y >= WALK_AREA.top && spot.y <= WALK_AREA.bottom).toBe(true);
        for (const other of others) expect(apart(spot, other)).toBeGreaterThanOrEqual(1);
      }
    }
  });

  it('gives up when the square is full', () => {
    const others = Array.from({ length: 40 }, (_, i) => ({ x: 40 + (i % 8) * 44, y: 474 + Math.floor(i / 8) * 46 }));
    expect(meetingAt([{ x: 60, y: 500 }, { x: 90, y: 500 }], GAP.chat, others, seeded(3))).toBeUndefined();
  });

  it('goes to the side of the sad one with more room, always on the ground', () => {
    expect(besideOf({ x: GRASS.left, y: 720 }, [])!.x).toBeGreaterThan(GRASS.left);
    expect(besideOf({ x: GRASS.right, y: 720 }, [])!.x).toBeLessThan(GRASS.right);
    expect(besideOf({ x: 195, y: 720 }, [{ x: 240, y: 720 }])!.x).toBeLessThan(195);
    expect(besideOf({ x: 195, y: 720 }, [{ x: 240, y: 720 }, { x: 150, y: 720 }])).toBeUndefined();
  });

  it('goes around the walls between the paving and the grass', () => {
    expect(routeTo({ x: 60, y: 500 }, { x: 300, y: 600 })).toEqual([{ x: 300, y: 600 }]);
    const [gate, end] = routeTo({ x: 50, y: 640 }, { x: 60, y: 720 });
    expect(end).toEqual({ x: 60, y: 720 });
    expect(gate.x).toBeGreaterThanOrEqual(140);
    expect(gate.x).toBeLessThanOrEqual(250);
    expect(routeTo({ x: 60, y: 720 }, { x: 50, y: 640 })).toHaveLength(2);
  });
});
