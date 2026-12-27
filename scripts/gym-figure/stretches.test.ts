// The stretches' figures: one per stretch of the app, hands and feet where they are put, and light files.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { STRETCHES } from '../../gym/stretches';
import { STRETCH_MOVES } from './moves/stretches.js';
import { createClash } from './clash.js';
import { createRig } from './rig.js';

const here = (path: string): URL => new URL(path, import.meta.url);
const built = existsSync(here('model/figure.json'));
const meta = built ? JSON.parse(readFileSync(here('model/figure.json'), 'utf8')) : {};
type Place = { world?: { at: number[]; width: number } };
type Step = { at?: number[] };
const moves = Object.entries(STRETCH_MOVES) as unknown as [string, { total: number; only?: string; pose(t: number): { arm: Place | Place[]; leg?: Step | (Step | null)[] | null } }][];
const both = <T>(value: T | T[]): T[] => (Array.isArray(value) ? value : [value, value]);

describe('figures of the stretches', () => {
  it('there is one for each stretch', () => {
    expect(Object.keys(STRETCH_MOVES).sort()).toEqual(STRETCHES.map(({ id }) => id).sort());
  });

  it.each(STRETCHES.map((stretch) => [stretch.id, stretch] as const))('%s colours one side only when it is done per side', (id, { perSide }) => {
    expect(STRETCH_MOVES[id as keyof typeof STRETCH_MOVES].only).toBe(perSide ? 'left' : undefined);
  });

  it.each(moves)('%s ends where it starts', (_, move) => {
    const numbers = (value: unknown): number[] => (typeof value === 'number' ? [value] : value && typeof value === 'object' ? Object.values(value).flatMap(numbers) : []);
    const first = numbers(move.pose(0));
    numbers(move.pose(move.total)).forEach((value, i) => expect(value).toBeCloseTo(first[i], 6));
  });

  it.skipIf(!built).each(moves)('%s: hands and feet reach their place, held', (_, move) => {
    const rig = createRig(meta), pose = move.pose(3);
    rig.pose(pose as never);
    both(pose.arm).forEach((arm, side) => {
      if (!arm.world) return;
      const hold = rig.grip.clone();
      if (side) hold.x *= -1;
      hold.applyMatrix4(rig.held[side]).applyMatrix4(rig.root);
      const { at, width } = arm.world;
      expect(Math.hypot(hold.x * (side ? -1 : 1) - width, hold.y - at[1], hold.z - at[2]), `hand ${side}`).toBeLessThan(.035);
    });
    both(pose.leg ?? null).forEach((leg, side) => {
      if (!leg?.at) return;
      const ankle = rig.ankles[side], [x, y, z] = leg.at;
      expect(Math.hypot(ankle.x * (side ? -1 : 1) - x, ankle.y - y, ankle.z - z), `foot ${side}`).toBeLessThan(.02);
    });
  });
});

// A hand's outline is looser than the hand (its fingers and thumb), so what it holds is only looked at the other way round.
describe.skipIf(!built)('no part of the body goes through another', () => {
  const rig = createRig(meta), clash = built ? createClash(meta, readFileSync(here('model/figure.bin')), 11) : undefined;
  it.each(moves)('%s, all the way in and held', (_, move) => {
    for (const t of [0, .3, .5, .7, .9, 3]) {
      rig.pose(move.pose(t) as never);
      const bad = clash!(rig).filter(([a, b, deep]) => deep > .02 && !(/hand/.test(b) && !/hand/.test(a)));
      // The heel in the palm, as the foot is picked up.
      expect(bad.filter(([a, b, deep]) => !(a === 'handL' && b === 'footL' && deep < .035)).map(([a, b, deep]) => `${t}: ${a} in ${b} ${Math.round(deep * 1000)} mm`)).toEqual([]);
    }
  });
});

describe('files that reach the app', () => {
  it.each(STRETCHES.map(({ id }) => id))('%s has its video and its picture, both light', (id) => {
    expect(statSync(here(`../../gym/stretches/${id}.mp4`)).size).toBeLessThan(350 * 1024);
    expect(statSync(here(`../../gym/stretches/${id}.webp`)).size).toBeLessThan(30 * 1024);
  });
});
