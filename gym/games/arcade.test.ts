import { describe, expect, it } from 'vitest';
import { isArcadeGame, isArcadePassed } from './arcade';
import { dropStack, newStack, STACK_BASE, stackScore, stepStack } from './stack';
import { dangerLine, dropDisc, MG_HEIGHT, MG_LINE, MG_POINTS, MG_TIERS, newMerge, nextTier, stepMerge } from './merge';
import { jumpRope, newRope, RP_AIR, stepRope } from './rope';
import { moveLane, newSprint, sprintScore, stepSprint, SP_LANES } from './sprint';
import { createRng } from './random';

const run = <T,>(n: number, f: () => T) => { for (let i = 0; i < n; i++) f(); };

describe('arcade result', () => {
  it('passes only at the mark, once over', () => {
    expect(isArcadePassed('stack', { score: 12, over: true })).toBe(true);
    expect(isArcadePassed('stack', { score: 11, over: true })).toBe(false);
    expect(isArcadePassed('stack', { score: 30, over: false })).toBe(false);
    expect(isArcadeGame({ score: 3, over: true })).toBe(true);
    expect(isArcadeGame({ score: -1, over: true })).toBe(false);
  });
});

describe('Torre de discos', () => {
  it('keeps the width on a perfect drop and cuts the overhang otherwise', () => {
    const world = newStack();
    world.mover.x = world.plates[0].x;
    expect(dropStack(world)).toBe('perfect');
    expect(world.plates[1].w).toBeCloseTo(STACK_BASE);
    world.mover.x = world.plates[1].x + 0.1;
    expect(dropStack(world)).toBe('cut');
    expect(world.plates[2].w).toBeCloseTo(STACK_BASE - 0.1);
    expect(world.chips).toHaveLength(1);
    expect(stackScore(world)).toBe(2);
  });

  it('ends when the plate misses the tower', () => {
    const world = newStack();
    world.mover.x = world.plates[0].x + STACK_BASE + 0.01;
    expect(dropStack(world)).toBe('miss');
    expect(world.over).toBe(true);
    expect(stackScore(world)).toBe(0);
  });

  it('slides faster as the tower grows', () => {
    const world = newStack();
    const start = world.speed;
    run(5, () => { world.mover.x = world.plates[world.plates.length - 1].x; dropStack(world); });
    expect(world.speed).toBeGreaterThan(start);
    stepStack(world, 0.1);
  });
});

describe('Fusiona pesos', () => {
  it('fuses two equal plates into the next weight and scores it', () => {
    const world = newMerge(createRng(1));
    world.discs.push({ x: 0.5, y: MG_HEIGHT - 0.05, vx: 0, vy: 0, tier: 0, age: 2 }, { x: 0.55, y: MG_HEIGHT - 0.05, vx: 0, vy: 0, tier: 0, age: 2 });
    const fusions = stepMerge(world, 1 / 60);
    expect(fusions).toHaveLength(1);
    expect(world.discs.map((d) => d.tier)).toEqual([1]);
    expect(world.score).toBe(MG_POINTS[1]);
  });

  it('keeps different plates apart and inside the bucket', () => {
    const world = newMerge(createRng(2));
    world.discs.push({ x: 0.5, y: 1, vx: 0, vy: 0, tier: 0, age: 0 }, { x: 0.52, y: 1, vx: 0, vy: 0, tier: 3, age: 0 });
    run(240, () => stepMerge(world, 1 / 60));
    const [a, b] = world.discs;
    expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan((MG_TIERS[0].r + MG_TIERS[3].r) * 0.95);
    for (const d of world.discs) {
      expect(d.x).toBeGreaterThanOrEqual(MG_TIERS[d.tier].r - 1e-6);
      expect(d.y).toBeLessThanOrEqual(MG_HEIGHT - MG_TIERS[d.tier].r + 1e-6);
    }
  });

  it('waits between drops and ends when the pile stays over the line', () => {
    const rng = createRng(3);
    const world = newMerge(rng);
    expect(dropDisc(world, rng)).toBe(true);
    expect(dropDisc(world, rng)).toBe(false);
    for (let i = 0; i < 400 && !world.over; i++) {
      world.cooldown = 0;
      world.next = 3 + (i % 3);
      world.aim = (i % 5) / 4;
      dropDisc(world, rng);
      run(40, () => stepMerge(world, 1 / 60));
    }
    expect(world.over).toBe(true);
  });

  it('always ends, even dropping nonstop in a corner with the real plates', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const rng = createRng(seed);
      const world = newMerge(rng);
      let t = 0;
      while (!world.over && t < 600) {
        world.aim = 0;
        dropDisc(world, rng);
        stepMerge(world, 1 / 30);
        t += 1 / 30;
      }
      expect(world.over).toBe(true);
    }
  }, 30000);

  it('gets harder as the run goes on', () => {
    expect(dangerLine(0)).toBe(MG_LINE);
    expect(dangerLine(400)).toBeGreaterThan(MG_LINE);
    const rng = createRng(6);
    const heavy = (drops: number) => Array.from({ length: 500 }, () => nextTier(drops, rng)).filter((t) => t >= 2).length;
    expect(heavy(300)).toBeGreaterThan(heavy(0) * 2);
  });
});

describe('Comba infinita', () => {
  it('clears the rope when in the air and counts a jump on time as perfect', () => {
    const world = newRope();
    // Jump so the pass falls at the top of the jump.
    const untilJump = (Math.ceil(world.phase) - world.phase) * world.period - RP_AIR / 2;
    stepRope(world, untilJump);
    expect(jumpRope(world)).toBe(true);
    const events = stepRope(world, RP_AIR / 2 + 0.001);
    expect(events).toEqual([{ kind: 'clear', perfect: true }]);
    expect(world.jumps).toBe(1);
  });

  it('trips when on the ground as the rope passes', () => {
    const world = newRope();
    const events = stepRope(world, (Math.ceil(world.phase) - world.phase) * world.period + 0.01);
    expect(events).toEqual([{ kind: 'trip' }]);
    expect(world.over).toBe(true);
  });

  it('cannot jump again while rising', () => {
    const world = newRope();
    jumpRope(world);
    stepRope(world, 0.05);
    expect(jumpRope(world)).toBe(false);
  });
});

describe('Sprint', () => {
  it('moves between the three lanes only', () => {
    const world = newSprint();
    expect(moveLane(world, -1)).toBe(true);
    expect(moveLane(world, -1)).toBe(false);
    run(4, () => moveLane(world, 1));
    expect(world.lane).toBe(SP_LANES - 1);
  });

  it('always leaves a free lane in every row', () => {
    const rng = createRng(4);
    const world = newSprint();
    // Dodge nothing: just keep the obstacles and look at the rows they form.
    for (let i = 0; i < 2000; i++) {
      world.lane = -5;
      stepSprint(world, 1 / 30, rng);
    }
    const rows = new Map<number, Set<number>>();
    for (const t of world.things) if (t.kind !== 'shake') {
      const key = Math.round(t.z * 100);
      rows.set(key, (rows.get(key) ?? new Set()).add(t.lane));
    }
    expect(rows.size).toBeGreaterThan(0);
    for (const lanes of rows.values()) expect(lanes.size).toBeLessThan(SP_LANES);
    expect(world.speed).toBeGreaterThan(13);
  });

  it('ends on a hit and adds a bonus for a shake', () => {
    const rng = createRng(5);
    const world = newSprint();
    world.things.push({ lane: 1, z: 0.5, kind: 'shake' });
    stepSprint(world, 1 / 60, rng);
    expect(world.bonus).toBe(15);
    world.things.push({ lane: 1, z: 0.3, kind: 'bench' });
    expect(stepSprint(world, 1 / 60, rng).some((e) => e.kind === 'hit')).toBe(true);
    expect(world.over).toBe(true);
    expect(sprintScore(world)).toBeGreaterThanOrEqual(15);
  });
});
