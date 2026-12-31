import { describe, expect, it } from 'vitest';
import { isArcadeGame, isArcadePassed } from './arcade';
import { dropStack, newStack, STACK_BASE, stackScore, stepStack } from './stack';
import { dangerLine, dropDisc, MG_HEIGHT, MG_LINE, MG_LINE_LOWEST, MG_POINTS, MG_TIERS, newMerge, nextTier, stepMerge } from './merge';
import { jumpRope, newRope, ropeCue, ropeFever, RP_AIR, RP_FEVER, stepRope } from './rope';
import { jumpSprint, moveLane, newSprint, sprintScore, stepSprint, SP_AIR, SP_LANES, SP_LEAP } from './sprint';
import { isOpen, MAZES, MU_COLS, MU_LIVES, MU_POINTS, MU_ROWS, newMunch, STEP, steerMunch, stepMunch, whereIs } from './munch';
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
    // The next one comes in along the other side, and only that side is cut.
    expect(world.mover.axis).toBe('z');
    world.mover.z = world.plates[1].z + 0.1;
    expect(dropStack(world)).toBe('cut');
    expect(world.plates[2].d).toBeCloseTo(STACK_BASE - 0.1);
    expect(world.plates[2].w).toBeCloseTo(STACK_BASE);
    expect(world.chips[0].d).toBeCloseTo(0.1);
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
    run(5, () => { const { x, z } = world.plates[world.plates.length - 1]; Object.assign(world.mover, { x, z }); dropStack(world); });
    expect(world.speed).toBeGreaterThan(start);
    stepStack(world, 0.1);
  });

  it('gives some width back after three perfect ones, never past the first slab', () => {
    const world = newStack();
    world.mover.x = world.plates[0].x + 0.1;
    dropStack(world);
    const narrow = world.plates[1].w;
    run(3, () => { const { x, z } = world.plates[world.plates.length - 1]; Object.assign(world.mover, { x, z }); dropStack(world); });
    expect(world.plates[4].w).toBeGreaterThan(narrow);
    run(20, () => { const { x, z } = world.plates[world.plates.length - 1]; Object.assign(world.mover, { x, z }); dropStack(world); });
    expect(world.plates.every((p) => p.w <= STACK_BASE + 1e-9 && p.d <= STACK_BASE + 1e-9)).toBe(true);
  });

  it('goes back and forth over the tower without leaving it for good', () => {
    const world = newStack();
    run(600, () => { stepStack(world, 1 / 60); expect(Math.abs(world.mover.x - world.plates[0].x)).toBeLessThanOrEqual(0.67); });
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

  it('pays a little more for each fusion of a chain', () => {
    const world = newMerge(createRng(1));
    const pair = (x: number) => world.discs.push({ x, y: MG_HEIGHT - 0.05, vx: 0, vy: 0, tier: 0, age: 2 }, { x: x + 0.05, y: MG_HEIGHT - 0.05, vx: 0, vy: 0, tier: 0, age: 2 });
    pair(0.1);
    expect(stepMerge(world, 1 / 60)[0]).toMatchObject({ chain: 1, points: MG_POINTS[1] });
    pair(0.8);
    expect(stepMerge(world, 1 / 60)[0]).toMatchObject({ chain: 2, points: MG_POINTS[1] + 1 });
    run(90, () => stepMerge(world, 1 / 60));
    pair(0.8);
    expect(stepMerge(world, 1 / 60)[0]).toMatchObject({ chain: 1 });
  });

  it('shows the plate that comes after the next one', () => {
    const rng = createRng(8);
    const world = newMerge(rng);
    const { after } = world;
    dropDisc(world, rng);
    expect(world.next).toBe(after);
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
    // The line is felt within a rest: moving by the 15th plate and halfway down the bucket by the 60th.
    expect(dangerLine(15)).toBeGreaterThan(MG_LINE);
    expect(dangerLine(60)).toBeGreaterThan(MG_HEIGHT / 2 - 0.02);
    expect(dangerLine(400)).toBe(MG_LINE_LOWEST);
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
    expect(events).toEqual([{ kind: 'clear', perfect: true, points: 1 }]);
    expect(world.jumps).toBe(1);
  });

  it('trips when on the ground as the rope passes', () => {
    const world = newRope();
    const events = stepRope(world, (Math.ceil(world.phase) - world.phase) * world.period + 0.01);
    expect(events).toEqual([{ kind: 'trip' }]);
    expect(world.over).toBe(true);
  });

  it('starts a fever after five on time, where jumps count twice, and ends it with a late one', () => {
    const world = newRope();
    const jump = (early = 0) => {
      const wait = ropeCue(world) - early;
      stepRope(world, wait > 0 ? wait : wait + world.period);
      jumpRope(world);
      return stepRope(world, RP_AIR / 2 + early + 0.001)[0];
    };
    run(RP_FEVER - 1, () => expect(jump()).toMatchObject({ perfect: true, points: 1 }));
    expect(ropeFever(world)).toBe(false);
    expect(jump()).toMatchObject({ points: 2 });
    expect(ropeFever(world)).toBe(true);
    expect(world.score).toBe(world.jumps + 1);
    expect(jump(0.1)).toMatchObject({ perfect: false, points: 1 });
    expect(ropeFever(world)).toBe(false);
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

  it('jumps over a bench for a bonus, but not over a dumbbell', () => {
    const rng = createRng(5);
    const inTheAir = () => {
      const world = newSprint();
      expect(jumpSprint(world)).toBe(true);
      expect(jumpSprint(world)).toBe(false);
      stepSprint(world, SP_AIR / 2, rng);
      return world;
    };
    const over = inTheAir();
    over.things.push({ lane: 1, z: 0.5, kind: 'bench' });
    expect(stepSprint(over, 1 / 60, rng)).toEqual([{ kind: 'leap', lane: 1 }]);
    expect(over.bonus).toBe(SP_LEAP);
    run(30, () => stepSprint(over, 1 / 60, rng));
    expect(over.bonus).toBe(SP_LEAP);
    const into = inTheAir();
    into.things.push({ lane: 1, z: 0.5, kind: 'dumbbell' });
    expect(stepSprint(into, 1 / 60, rng)).toEqual([{ kind: 'hit', lane: 1 }]);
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

describe('Comecocos', () => {
  // Past the opening pause, with every pillow shut in its bedroom for good.
  const alone = (seed = 1) => {
    const rng = createRng(seed);
    const world = newMunch(rng);
    stepMunch(world, 2, rng);
    for (const pillow of world.pillows) Object.assign(pillow, { r: 9, c: 6, t: 0, mode: 'bed', wait: Infinity });
    return { world, rng };
  };

  it('has mazes with no dead ends and everything within reach', () => {
    for (const maze of MAZES) {
      expect(maze).toHaveLength(MU_ROWS);
      expect(new Set(maze.map((row) => row.length))).toEqual(new Set([MU_COLS]));
      const start = 16 * MU_COLS + 6;
      const seen = new Set([start]);
      for (const cell of seen) {
        const [r, c] = [Math.floor(cell / MU_COLS), cell % MU_COLS];
        const ways = Object.values(STEP).filter(([dr, dc]) => isOpen(maze, r + dr, c + dc));
        expect(ways.length).toBeGreaterThan(1);
        for (const [dr, dc] of ways) seen.add((r + dr) * MU_COLS + ((c + dc + MU_COLS) % MU_COLS));
      }
      maze.forEach((row, r) => [...row].forEach((cell, c) => { if ('.o'.includes(cell)) expect(seen.has(r * MU_COLS + c)).toBe(true); }));
      expect(maze.join('').split('o')).toHaveLength(5);
    }
  });

  it('eats what it goes over and stops at the wall', () => {
    const { world, rng } = alone();
    run(180, () => stepMunch(world, 1 / 60, rng));
    expect(world.player).toMatchObject({ r: 16, c: 1, moving: false });
    expect(world.score).toBeGreaterThan(3);
    expect(world.score).toBe((world.total - world.left) * MU_POINTS.dot);
  });

  it('keeps a turn until there is a gap for it, and turns back at once', () => {
    const { world, rng } = alone();
    steerMunch(world, 'up');
    run(180, () => stepMunch(world, 1 / 60, rng));
    expect(world.player.r).toBeLessThan(16);
    const before = { ...world.player };
    world.player.t = 0.4;
    const at = whereIs(world.player);
    steerMunch(world, before.dir === 'up' ? 'down' : before.dir === 'left' ? 'right' : before.dir === 'right' ? 'left' : 'up');
    expect(whereIs(world.player).r).toBeCloseTo(at.r);
    expect(whereIs(world.player).c).toBeCloseTo(at.c);
    expect(world.player.dir).not.toBe(before.dir);
  });

  it('loses a life to a pillow, and the run with the last one', () => {
    const { world, rng } = alone();
    for (let lives = MU_LIVES; lives > 0; lives--) {
      expect(world.lives).toBe(lives);
      Object.assign(world.pillows[0], { ...whereIs(world.player), t: 0, mode: 'roam', scared: false });
      expect(stepMunch(world, 1 / 60, rng).some((e) => e.kind === 'hit')).toBe(true);
      stepMunch(world, 5, rng);
      stepMunch(world, 5, rng);
    }
    expect(world.over).toBe(true);
  });

  it('turns the chase round with a shake: each pillow caught is worth more', () => {
    const { world, rng } = alone();
    const cell = world.player.r * MU_COLS + world.player.c - 1;
    world.food[cell] = 2;
    const events = [];
    for (let i = 0; i < 30 && !world.fright; i++) events.push(...stepMunch(world, 1 / 60, rng));
    expect(events.some((e) => e.kind === 'shake')).toBe(true);
    const points = [0, 1].map((k) => {
      Object.assign(world.pillows[k], { ...whereIs(world.player), t: 0, mode: 'roam', scared: true });
      return stepMunch(world, 1 / 600, rng).flatMap((e) => (e.kind === 'pillow' ? [e.points] : []))[0];
    });
    expect(points).toEqual([MU_POINTS.pillow, MU_POINTS.pillow * 2]);
    expect(world.pillows[0].mode).toBe('home');
  });

  it('opens the next maze, faster, when this one is clean', () => {
    const { world, rng } = alone();
    const { maze } = world;
    world.food.fill(0);
    world.food[world.player.r * MU_COLS + world.player.c - 1] = 1;
    world.left = 1;
    const events = [];
    for (let i = 0; i < 30 && !world.pause; i++) events.push(...stepMunch(world, 1 / 60, rng));
    expect(events.some((e) => e.kind === 'clear')).toBe(true);
    stepMunch(world, 2, rng);
    expect(world).toMatchObject({ level: 2, maze: (maze + 1) % MAZES.length, lives: MU_LIVES });
    expect(world.left).toBeGreaterThan(90);
  });
});
