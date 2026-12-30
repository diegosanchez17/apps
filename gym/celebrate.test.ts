// The celebrations without a canvas: what they throw, where it ends up and that they always finish.
import { describe, expect, it } from 'vitest';
import { stage, type CelebrationStyle } from './celebrate-shows';
import { alphaOf, createWorld, scaleOf, type Look, type Piece, type World } from './celebrate-world';
import { shopFamily } from './shop';

const FRAME = 1 / 60;
const COLORS = ['#84cc16', '#ef4444', '#eab308'];

// Chance that always falls the same way.
function dice(seed = 7): () => number {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}
// Plays it to the end, or for a minute if it has none.
function play(world: World, look?: (pieces: readonly Piece[]) => void): number {
  let seconds = 0;
  while (!world.isOver() && seconds < 60) {
    world.step(FRAME);
    seconds += FRAME;
    look?.(world.pieces);
  }
  return seconds;
}
function show(style: CelebrationStyle, { waves, colors = COLORS, height = 812 }: { waves?: number; colors?: string[]; height?: number } = {}) {
  const world = createWorld(375, height, dice());
  stage(world, style, colors, waves);
  const seen = new Set<Look>();
  let most = 0;
  let odd = 0;
  const seconds = play(world, (pieces) => {
    most = Math.max(most, pieces.length);
    for (const piece of pieces) {
      seen.add(piece.look);
      if (![piece.x, piece.y, piece.rot, scaleOf(piece), alphaOf(piece)].every(Number.isFinite)) odd++;
    }
  });
  return { seconds, seen, most, odd };
}

const STYLES = ['fireworks', ...shopFamily('celebration').map((item) => item.id)] as CelebrationStyle[];

describe.each(STYLES)('%s', (style) => {
  it('fills the screen, leaves nothing behind and stays light enough for a phone', () => {
    const { seconds, most, odd } = show(style);
    expect(seconds).toBeGreaterThan(3);
    expect(seconds).toBeLessThan(12);
    expect(most).toBeGreaterThan(20);
    expect(most).toBeLessThan(500);
    expect(odd).toBe(0);
  });
  it('is shorter with fewer waves, and works in a low box and with a single colour', () => {
    expect(show(style, { waves: 3 }).seconds).toBeLessThan(show(style).seconds);
    const { odd, seconds } = show(style, { colors: ['#ef4444'], height: 350 });
    expect(odd).toBe(0);
    expect(seconds).toBeLessThan(12);
  });
});

describe('what each one throws', () => {
  it.each<[CelebrationStyle, Look[]]>([
    ['fireworks', ['spark', 'glow', 'twinkle']], ['confetti', ['paper', 'ribbon']], ['stars', ['star', 'glow', 'twinkle']], ['gold', ['coin', 'gem', 'twinkle']], ['hearts', ['heart']],
    ['bubbles', ['bubble', 'ring', 'spark']], ['snow', ['crystal', 'fluff']], ['balloons', ['balloon', 'ring', 'paper', 'ribbon']], ['dumbbells', ['dumbbell', 'kettlebell', 'plate', 'puff']],
  ])('%s', (style, looks) => {
    expect([...show(style).seen].sort()).toEqual([...looks].sort());
  });
});

describe('a piece', () => {
  const fall = { look: 'coin', color: '#ffe08a', x: 50, y: 0, size: 10, gravity: 980, bounce: 0.5, life: 5, floor: 200 } as const;

  it('bounces lower each time, lies flat on the floor and goes away', () => {
    const world = createWorld(100, 210, dice());
    let landings = 0;
    const heights: number[] = [];
    world.add({ ...fall, spin: 4, rot: 1, onLand: () => { landings++; } });
    let last: Piece | undefined;
    let rising = false;
    const seconds = play(world, ([piece]) => {
      if (!piece) return;
      expect(piece.y).toBeLessThanOrEqual(200);
      if (rising && piece.vy >= 0) heights.push(200 - piece.y);
      rising = piece.vy < 0;
      last = piece;
    });
    expect(landings).toBe(1);
    expect(heights.length).toBeGreaterThan(1);
    expect(heights).toEqual([...heights].sort((a, b) => b - a));
    expect(last).toMatchObject({ isDown: true, y: 200 });
    expect(Math.abs(Math.sin(last!.rot))).toBeLessThan(0.01);
    expect(seconds).toBeLessThan(3);
  });
  it('waits for its turn unseen, and says when it ends', () => {
    const world = createWorld(100, 100, dice());
    const ends: number[] = [];
    world.add({ look: 'bubble', color: '#8cc6ff', x: 50, y: 90, size: 8, vy: -60, age: -0.5, life: 9, ceiling: 30, onEnd: (piece) => ends.push(piece.y) });
    world.step(0.25);
    expect(world.pieces[0].y).toBe(90);
    expect(alphaOf(world.pieces[0])).toBe(0);
    play(world);
    expect(ends).toHaveLength(1);
    expect(ends[0]).toBeLessThan(30);
  });
  it('opens from nothing to its size', () => {
    const world = createWorld(100, 100, dice());
    world.add({ look: 'star', color: '#eab308', x: 0, y: 0, size: 8, grow: 0.2 });
    world.step(0);
    expect(scaleOf(world.pieces[0])).toBeCloseTo(0);
    world.step(0.3);
    expect(scaleOf(world.pieces[0])).toBe(1);
  });
});
