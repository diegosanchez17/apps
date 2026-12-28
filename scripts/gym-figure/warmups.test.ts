// The warm-up's figures: one per movement of the app, hands and feet where they are put, and light files.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { WARMUPS } from '../../gym/warmups';
import { WARMUP_MOVES } from './moves/warmups.js';
import { createClash } from './clash.js';
import { createRig } from './rig.js';

const here = (path: string): URL => new URL(path, import.meta.url);
const built = existsSync(here('model/figure.json'));
const meta = built ? JSON.parse(readFileSync(here('model/figure.json'), 'utf8')) : {};
type Place = { world?: { at: number[]; width: number } };
const moves = Object.entries(WARMUP_MOVES) as unknown as [string, { total: number; only?: string; pose(t: number): { arm: Place | Place[] } }][];
const both = <T>(value: T | T[]): T[] => (Array.isArray(value) ? value : [value, value]);
const MOMENTS = [0, .125, .25, .375, .5, .625, .75, .875];
const numbers = (value: unknown): number[] => (typeof value === 'number' ? [value] : value && typeof value === 'object' ? Object.values(value).flatMap(numbers) : []);

describe('figures of the warm-up', () => {
  it('there is one for each movement', () => {
    expect(Object.keys(WARMUP_MOVES).sort()).toEqual(WARMUPS.map(({ id }) => id).sort());
  });

  it.each(WARMUPS.map((move) => [move.id, move] as const))('%s colours one side only when it is done per side', (id, { perSide }) => {
    expect((WARMUP_MOVES[id as keyof typeof WARMUP_MOVES] as { only?: string }).only).toBe(perSide ? 'left' : undefined);
  });

  it.each(moves)('%s ends where it starts', (_, move) => {
    const first = numbers(move.pose(0));
    numbers(move.pose(move.total)).forEach((value, i) => expect(value).toBeCloseTo(first[i], 6));
  });

  it.skipIf(!built).each(moves)('%s: the hands reach their place all the way', (_, move) => {
    const rig = createRig(meta);
    for (const moment of MOMENTS) {
      const pose = move.pose(moment * move.total);
      rig.pose(pose as never);
      both(pose.arm).forEach((arm, side) => {
        if (!arm.world) return;
        const hold = rig.grip.clone();
        if (side) hold.x *= -1;
        hold.applyMatrix4(rig.held[side]).applyMatrix4(rig.root);
        const { at, width } = arm.world;
        expect(Math.hypot(hold.x * (side ? -1 : 1) - width, hold.y - at[1], hold.z - at[2]), `hand ${side} at ${moment}`).toBeLessThan(.02);
      });
    }
  });
});

// As with the stretches, what a hand rests on is only looked at the other way round.
describe.skipIf(!built)('no part of the body goes through another nor the floor', () => {
  const rig = createRig(meta), clash = built ? createClash(meta, readFileSync(here('model/figure.bin')), 11) : undefined;
  // The bridge is the bank's own figure: the outline of its thighs, taken standing, is wider than they are bent that far.
  it.each(moves.filter(([id]) => id !== 'puente'))('%s, all the way round', (_, move) => {
    const bad = MOMENTS.flatMap((moment) => {
      rig.pose(move.pose(moment * move.total) as never);
      return clash!(rig).filter(([a, b, deep]) => deep > .02 && !(/hand/.test(b) && !/hand/.test(a)) && !(a.startsWith('hand') && b === 'floor'))
        .map(([a, b, deep]) => `${moment}: ${a} in ${b} ${Math.round(deep * 1000)} mm`);
    });
    expect(bad).toEqual([]);
  });
});

describe('files that reach the app', () => {
  it.each(WARMUPS.map(({ id }) => id))('%s has its video and its picture, both light', (id) => {
    expect(statSync(here(`../../gym/warmups/${id}.mp4`)).size).toBeLessThan(350 * 1024);
    expect(statSync(here(`../../gym/warmups/${id}.webp`)).size).toBeLessThan(30 * 1024);
  });
});
