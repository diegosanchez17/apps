import * as THREE from 'three';
// The recorded figure: every muscle of the app has its piece, every movement loops, and what reaches the app is light.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import bankData from '../../gym/bank-data.json';
import { MUSCLES } from '../../gym/figure-muscles';
import { PIECES } from './pieces.js';
import { MOVES } from './moves/index.js';
import { createRig } from './rig.js';

const here = (path: string): URL => new URL(path, import.meta.url);
const built = existsSync(here('model/figure.json'));
if (!built) console.warn('Without model/figure.json some checks are skipped: node scripts/gym-figure/build.mjs');
const meta = built ? JSON.parse(readFileSync(here('model/figure.json'), 'utf8')) : { names: [], hidden: {} };
const names: string[] = [...meta.names, ...Object.values(meta.hidden).flat()];

describe('muscles of the figure', () => {
  it.each(MUSCLES)('%s has its pieces', (muscle) => {
    expect(PIECES[muscle]).toBeInstanceOf(RegExp);
  });

  it.skipIf(!built).each(MUSCLES)('%s is on both sides of the model', (muscle) => {
    const own = names.filter((name) => PIECES[muscle].test(name));
    expect(own.some((name) => /left/i.test(name))).toBe(true);
    expect(own.some((name) => /right/i.test(name))).toBe(true);
  });

  it('tells neighbours apart', () => {
    expect(PIECES.brachialis.test('Left brachialis')).toBe(true);
    expect(PIECES.brachialis.test('Left coracobrachialis')).toBe(false);
    expect(PIECES.brachialis.test('Long head of left biceps brachii')).toBe(false);
    expect(PIECES['glute-med'].test('Left gluteus maximus')).toBe(false);
    expect(PIECES['bi-short'].test('Short head of left biceps femoris')).toBe(false);
    expect(PIECES['wrist-extensors'].test('Left extensor digitorum longus')).toBe(false);
  });
});

describe('movements', () => {
  const list = Object.entries(MOVES);

  it.each(list)('%s is an exercise of the bank', (id) => {
    expect((bankData as { id: string }[]).some((exercise) => exercise.id === id)).toBe(true);
  });

  it.each(list)('%s ends where it starts', (_, move) => {
    const numbers = (value: unknown): number[] => (typeof value === 'number' ? [value] : value && typeof value === 'object' ? Object.values(value).flatMap(numbers) : []);
    const first = numbers(move.pose(0));
    numbers(move.pose(move.total)).forEach((value, i) => expect(value).toBeCloseTo(first[i], 6));
  });
});

// A straight leg that aims its knee the wrong way ends up turned round on itself, back to front.
describe.skipIf(!built)('legs', () => {
  it.each(Object.entries(MOVES))('%s: no leg turns round on itself', (_, move) => {
    const rig = createRig(meta);
    for (let i = 0; i < 40; i++) {
      rig.pose(move.pose(i * move.total / 40));
      expect(Math.max(rig.info.hip ?? 0, rig.info.right.hip ?? 0), `second ${(i * move.total / 40).toFixed(1)}`).toBeLessThan(145);
    }
  });
});

// Where the left hand holds, in the room: the hand's own point of the handle, moved with everything above it.
describe.skipIf(!built)('hands on a bar that stands in the room', () => {
  const moments = (id: string) => {
    const rig = createRig(meta), move = MOVES[id as keyof typeof MOVES];
    return Array.from({ length: 20 }, (_, i) => {
      const pose = move.pose(i * move.total / 20) as { arm: { world: { at: number[]; width: number } } };
      rig.pose(pose);
      const hold = rig.grip.clone().applyMatrix4(rig.held[0]).applyMatrix4(rig.root);
      return { bar: pose.arm.world, hold, elbow: rig.info.elbow as number };
    });
  };

  const onBar = ['Barbell_Bench_Press_-_Medium_Grip', 'Pullups', 'Romanian_Deadlift', 'Standing_Military_Press', 'Wide-Grip_Lat_Pulldown', 'Bent_Over_Barbell_Row',
    'Barbell_Incline_Bench_Press_-_Medium_Grip', 'Close-Grip_Barbell_Bench_Press', 'EZ-Bar_Skullcrusher', 'Barbell_Curl', 'Barbell_Deadlift', 'Chin-Up', 'Underhand_Cable_Pulldowns',
    'Barbell_Shrug', 'Upright_Barbell_Row', 'Straight-Arm_Pulldown', 'Preacher_Curl', 'Stiff-Legged_Barbell_Deadlift'];
  it.each(onBar)('%s: the hand stays on the bar', (id) => {
    for (const { bar, hold, elbow } of moments(id)) {
      expect(Math.hypot(hold.x - bar.width, hold.y - bar.at[1], hold.z - bar.at[2])).toBeLessThan(.005);
      expect(elbow).toBeLessThan(150);
    }
  });

  it('the pull-up bar does not move', () => {
    const [first, ...rest] = moments('Pullups').map(({ bar }) => bar);
    for (const bar of rest) expect(bar).toMatchObject({ at: first.at, width: first.width });
  });

  it('the bench press goes from straight arms to the chest', () => {
    const elbows = moments('Barbell_Bench_Press_-_Medium_Grip').map(({ elbow }) => elbow);
    expect(Math.min(...elbows)).toBeLessThan(15);
    expect(Math.max(...elbows)).toBeGreaterThan(85);
  });

  it('the pull-up goes from straight arms to the bar at the upper chest', () => {
    const elbows = moments('Pullups').map(({ elbow }) => elbow);
    expect(Math.min(...elbows)).toBeLessThan(15);
    expect(Math.max(...elbows)).toBeGreaterThan(100);
  });
});

describe.skipIf(!built)('each side on its own', () => {
  const hold = (rig: ReturnType<typeof createRig>, side: number) => {
    const at = rig.grip.clone();
    if (side) at.x *= -1;
    return at.applyMatrix4(rig.held[side]).applyMatrix4(rig.root);
  };
  const reachFor = (width: number, y: number) => ({ world: { at: [0, y, .3], width, tip: 90, pole: [.3, -1, -.3] } });

  it('two hands reach two different places', () => {
    const rig = createRig(meta);
    rig.pose({ arm: [reachFor(.2, 1.2), reachFor(.3, 1.4)] });
    const [left, right] = [hold(rig, 0), hold(rig, 1)];
    expect(Math.hypot(left.x - .2, left.y - 1.2, left.z - .3)).toBeLessThan(.005);
    expect(Math.hypot(right.x + .3, right.y - 1.4, right.z - .3)).toBeLessThan(.005);
  });

  it('feet stay where each one is put, also with the hips to one side', () => {
    const rig = createRig(meta), flat = { x: .1, toes: 0, knees: 0 };
    rig.pose({ move: [.03, -.15, 0], foot: [{ ...flat, z: .3 }, { ...flat, z: -.2, y: .05 }] });
    const [left, right] = rig.ankles;
    expect([left.x, left.y, left.z].map((n) => Math.round(n * 1000) / 1000)).toEqual([.1, .075, .3]);
    expect([right.x, right.y, right.z].map((n) => Math.round(n * 1000) / 1000)).toEqual([-.1, .125, -.2]);
  });

  it('one leg can stand while the other one swings', () => {
    const rig = createRig(meta);
    rig.pose({ foot: [null, { x: .07, z: 0, toes: 0, knees: 0 }], leg: [{ hip: -30, knee: 10 }, null] });
    expect(rig.ankles[0].z).toBeLessThan(-.3);
    expect(Math.abs(rig.ankles[1].z)).toBeLessThan(.002);
    expect(rig.info.knee).toBe(10);
  });

  it('a single value still moves both sides alike', () => {
    const rig = createRig(meta);
    rig.pose({ arm: { elbow: 90, raise: 20 }, girdle: [0, .01, 0], bulge: 1 });
    const [left, right] = [hold(rig, 0), hold(rig, 1)];
    expect(right.x).toBeCloseTo(-left.x, 6);
    expect(right.y).toBeCloseTo(left.y, 6);
    expect(rig.shape.bulge[1].x).toBe(rig.shape.bulge[0].x);
  });
});

// Left is where the left arm is (x > 0): bends lower that shoulder, twists take it back.
describe.skipIf(!built)('a trunk that bends and turns', () => {
  const shoulders = (rig: ReturnType<typeof createRig>) => [1, -1].map((sign) => { const at = rig.J.shoulder.clone(); at.x *= sign; return at.applyMatrix4(rig.chest).applyMatrix4(rig.root); });
  const hold = (rig: ReturnType<typeof createRig>, side: number) => { const at = rig.grip.clone(); if (side) at.x *= -1; return at.applyMatrix4(rig.held[side]).applyMatrix4(rig.root); };

  it('bends to the left and turns to the left from the waist, with the hips still', () => {
    const rig = createRig(meta);
    rig.pose({ bend: 25 });
    const [low, high] = shoulders(rig);
    expect(high.y - low.y).toBeGreaterThan(.12);
    rig.pose({ twist: 45 });
    const [back, front] = shoulders(rig);
    expect(front.z - back.z).toBeGreaterThan(.2);
    expect(rig.ankles[0].x).toBeCloseTo(-rig.ankles[1].x, 6);
  });

  it('the whole body lies on its left side or faces the left', () => {
    const rig = createRig(meta);
    rig.pose({ body: { at: [0, .3, 0], pitch: 0, roll: 90 } });
    const [under, over] = shoulders(rig);
    expect(over.y - under.y).toBeGreaterThan(.3);
    expect(under.x).toBeGreaterThan(.45);
    rig.pose({ body: { at: [0, .893, 0], pitch: 20, turn: 90 } });
    expect(shoulders(rig)[0].x).toBeGreaterThan(.1);
  });

  it('hands and feet stay where they are put meanwhile', () => {
    const rig = createRig(meta), foot = { x: .15, z: .02, toes: 10, knees: 10 };
    rig.pose({ body: { at: [.02, .82, 0], pitch: 12, roll: 6, turn: 15 }, bend: 10, twist: 20, foot, arm: { world: { at: [0, 1.25, .35], width: .16, tip: 80, pole: [.4, -1, -.4] } } });
    for (const side of [0, 1]) {
      const hand = hold(rig, side), ankle = rig.ankles[side], sign = side ? -1 : 1;
      expect(Math.hypot(hand.x - sign * .16, hand.y - 1.25, hand.z - .35)).toBeLessThan(.005);
      expect(Math.hypot(ankle.x - sign * .15, ankle.y - .075, ankle.z - .02)).toBeLessThan(.005);
    }
  });

  it('the head can look where it did while the trunk turns', () => {
    const rig = createRig(meta);
    rig.pose({ twist: 40, look: -40 });
    expect(rig.trunk[1].w).toBeGreaterThan(.5);
    expect(rig.trunk[0].y * rig.trunk[0].w).toBeCloseTo(-rig.trunk[1].y * rig.trunk[1].w, 6);
  });

  it('a bent leg can turn about its own thigh, bringing the foot across', () => {
    const rig = createRig(meta);
    rig.pose({ leg: { hip: 70, knee: 90, roll: 60 } });
    const knee = rig.knees[0].clone();
    expect(knee.x - rig.ankles[0].x).toBeGreaterThan(.3);
    rig.pose({ leg: { hip: 70, knee: 90 } });
    expect(knee.distanceTo(rig.knees[0])).toBeLessThan(.02);
  });
});

describe.skipIf(!built)('feet and hands that change', () => {
  const round = (n: number): number => Math.round(n * 1000) / 1000;

  it('up on the ball of the foot, the ball stays put and the toes stay flat', () => {
    const rig = createRig(meta), ball = { x: .1, z: 0, toes: 0, knees: 0, ball: true };
    const ballOf = (heel: number) => {
      rig.pose({ move: [0, heel ? .02 : -.05, 0], foot: { ...ball, heel } });
      const turned = heel * Math.PI / 180, [, up, ahead] = rig.ball, [, y, z] = meta.joints.ankle;
      const [dy, dz] = [up - y, ahead - z];
      return [rig.ankles[0].y + dy * Math.cos(turned) - dz * Math.sin(turned), rig.ankles[0].z + dy * Math.sin(turned) + dz * Math.cos(turned)].map(round);
    };
    expect(ballOf(0)).toEqual(ballOf(35));
    expect(rig.toes[0]).toBeCloseTo(-35 * Math.PI / 180, 6);
    rig.pose({ foot: { x: .1, z: 0, toes: 0, knees: 0, heel: 35 } });
    expect(rig.toes[0]).toBeCloseTo(0, 6);
  });

  it('there is an open hand for each closed one, drawn one or the other', () => {
    for (const side of ['left', 'right']) for (const kind of ['Hand', 'Open hand']) expect(meta.names).toContain(`${kind} ${side}`);
    // [start, count] of the triangles drawn: the body is in both.
    const { closed, open } = meta.hands;
    expect(closed[0]).toBe(0);
    expect(open[0]).toBeGreaterThan(0);
    expect(closed[1]).toBeGreaterThan(open[0]);
    expect(open[0] + open[1]).toBe(meta.triangles * 3);
    expect(closed[1]).toBeLessThan(meta.triangles * 3);
  });
});

// What each sheet asks for, measured on the skeleton (degrees).
describe.skipIf(!built)('technique', () => {
  const laps = (id: string) => {
    const rig = createRig(meta), move = MOVES[id as keyof typeof MOVES];
    return Array.from({ length: 40 }, (_, i) => {
      rig.pose(move.pose(i * move.total / 40));
      return { ...rig.info } as Record<string, number>;
    });
  };
  const range = (list: Record<string, number>[], key: string): [number, number] => [Math.min(...list.map((at) => at[key])), Math.max(...list.map((at) => at[key]))];
  const within = ([low, high]: [number, number], from: number, to: number): void => {
    expect(low).toBeGreaterThanOrEqual(from);
    expect(high).toBeLessThanOrEqual(to);
  };

  it('Romanian deadlift: soft knees, upright shins, straight arms and a deep hinge', () => {
    const lap = laps('Romanian_Deadlift');
    within(range(lap, 'knee'), 8, 25);
    within(range(lap, 'shin'), -6, 6);
    within(range(lap, 'elbow'), 0, 12);
    const [up, down] = range(lap, 'trunk');
    expect(Math.abs(up)).toBeLessThan(5);
    expect(down).toBeGreaterThan(65);
  });

  it('hip thrust: at the top the trunk and the thigh line up, with the knee at a right angle', () => {
    const lap = laps('Barbell_Hip_Thrust'), top = lap.reduce((a, b) => (a.trunk < b.trunk ? a : b));
    expect(top.hip).toBeLessThan(15);
    within([top.knee, top.knee], 80, 100);
    expect(range(lap, 'hip')[1]).toBeGreaterThan(50);
  });

  it('military press: from the collarbones to locked arms', () => {
    const [locked, bent] = range(laps('Standing_Military_Press'), 'elbow');
    expect(locked).toBeLessThan(12);
    expect(bent).toBeGreaterThan(100);
  });

  it('lateral raise: soft elbows, up to arms level with the floor', () => {
    const lap = laps('Side_Lateral_Raise');
    within(range(lap, 'elbow'), 10, 20);
    within([range(lap, 'upperArm')[1], range(lap, 'upperArm')[1]], 84, 94);
  });

  it('lat pulldown: the trunk stays 30° back, from straight arms to the upper chest', () => {
    const lap = laps('Wide-Grip_Lat_Pulldown');
    within(range(lap, 'trunk'), -32, -28);
    expect(range(lap, 'elbow')[0]).toBeLessThan(15);
    expect(range(lap, 'elbow')[1]).toBeGreaterThan(100);
  });

  it('barbell row: the trunk stays almost level and the elbows close to it', () => {
    const lap = laps('Bent_Over_Barbell_Row');
    within(range(lap, 'trunk'), 65, 75);
    within(range(lap, 'knee'), 12, 30);
    expect(range(lap, 'elbow')[0]).toBeLessThan(12);
    expect(range(lap, 'elbow')[1]).toBeGreaterThan(75);
  });

  // From (almost) locked arms to a bend of at least `bent`.
  it.each([
    ['Dumbbell_Bench_Press', 85], ['Barbell_Incline_Bench_Press_-_Medium_Grip', 85], ['Incline_Dumbbell_Press', 85],
    ['Close-Grip_Barbell_Bench_Press', 85], ['Dumbbell_Shoulder_Press', 100], ['Barbell_Curl', 110], ['Hammer_Curls', 110],
    ['EZ-Bar_Skullcrusher', 90], ['Chin-Up', 110], ['Underhand_Cable_Pulldowns', 100],
  ])('%s: full range at the elbow', (id, bent) => {
    const [straight, most] = range(laps(id), 'elbow');
    expect(straight).toBeLessThan(22);
    within([most, most], bent, 150);
  });

  it.each([['Dumbbell_Flyes', 70], ['Reverse_Flyes', 70]])('%s: soft elbows that do not move, only the shoulder', (id, sweep) => {
    const lap = laps(id), [low, high] = range(lap, 'elbow');
    within([low, high], 8, 32);
    expect(high - low).toBeLessThan(6);
    const arms = laps(id).map((at) => at.sweep);
    expect(Math.max(...arms) - Math.min(...arms)).toBeGreaterThan(sweep);
  });

  it.each(['Barbell_Curl', 'EZ-Bar_Skullcrusher'])('%s: the upper arm stays still', (id) => {
    const [low, high] = range(laps(id), 'upperArm');
    expect(high - low).toBeLessThan(10);
  });

  it('deadlift: starts bent over the bar with straight arms and ends standing', () => {
    const lap = laps('Barbell_Deadlift');
    within(range(lap, 'elbow'), 0, 12);
    expect(range(lap, 'trunk')[1]).toBeGreaterThan(50);
    expect(Math.abs(range(lap, 'trunk')[0])).toBeLessThan(6);
    within([range(lap, 'knee')[1], range(lap, 'knee')[1]], 60, 100);
  });

  it('dumbbell Romanian deadlift: knees fixed, straight arms, deep hinge', () => {
    const lap = laps('Stiff-Legged_Dumbbell_Deadlift'), [low, high] = range(lap, 'knee');
    expect(high - low).toBeLessThan(16);
    within(range(lap, 'elbow'), 0, 14);
    expect(range(lap, 'trunk')[1]).toBeGreaterThan(65);
  });

  it('front squat: deeper than the back squat, with the trunk more upright', () => {
    const front = laps('Front_Squat_Clean_Grip'), back = laps('Barbell_Squat');
    expect(range(front, 'knee')[1]).toBeGreaterThan(range(back, 'knee')[1]);
    expect(range(front, 'trunk')[1]).toBeLessThan(range(back, 'trunk')[1] - 5);
  });

  it('chin-up: the trunk stays almost upright', () => within(range(laps('Chin-Up'), 'trunk'), -22, -5));

  it('underhand pulldown: the trunk stays 30° back', () => within(range(laps('Underhand_Cable_Pulldowns'), 'trunk'), -32, -28));

  it('glute bridge: from the floor to the hips in line with the trunk', () => {
    const lap = laps('Barbell_Glute_Bridge'), top = lap.reduce((a, b) => (a.trunk < b.trunk ? a : b));
    expect(top.hip).toBeLessThan(15);
    expect(range(lap, 'hip')[1]).toBeGreaterThan(35);
  });
});

// The working side is the left one, but in the lunges: there the right leg goes in front.
describe.skipIf(!built)('technique, one side and cables', () => {
  type Info = Record<string, number> & { right: Record<string, number> };
  const laps = (id: string) => {
    const rig = createRig(meta), move = (MOVES as Record<string, { total: number; pose: (t: number) => object }>)[id];
    return Array.from({ length: 40 }, (_, i) => {
      rig.pose(move.pose(i * move.total / 40));
      const info = rig.info as Info;
      return { ...info, right: { ...info.right }, ankles: rig.ankles.map((at: { x: number; y: number; z: number }) => ({ ...at })) };
    });
  };
  const span = (values: number[]): [number, number] => [Math.min(...values), Math.max(...values)];
  const within = ([low, high]: [number, number], from: number, to: number): void => {
    expect(low).toBeGreaterThanOrEqual(from);
    expect(high).toBeLessThanOrEqual(to);
  };

  it('lunges: a step of the right leg, front shin upright, trunk upright, back foot in place', () => {
    const lap = laps('Dumbbell_Lunges'), low = lap.reduce((a, b) => (a.right.knee > b.right.knee ? a : b));
    within([low.right.knee, low.right.knee], 75, 105);
    within([low.right.shin, low.right.shin], -8, 8);
    within(span(lap.map((at) => at.trunk)), -4, 10);
    expect(low.ankles[1].z - low.ankles[0].z).toBeGreaterThan(.55);
    expect(Math.abs(lap[0].ankles[1].z - lap[0].ankles[0].z)).toBeLessThan(.02);
  });

  it('split squat: the back foot stays up on the bench and the front one on the floor', () => {
    const lap = laps('Split_Squat_with_Dumbbells');
    within(span(lap.map((at) => at.ankles[0].y)), .35, .60);
    within(span(lap.map((at) => at.ankles[1].y)), .07, .08);
    const [up, down] = span(lap.map((at) => at.right.knee));
    expect(up).toBeLessThan(35);
    within([down, down], 80, 110);
  });

  it('one-arm row: level and still trunk, only the left arm pulls', () => {
    const lap = laps('One-Arm_Dumbbell_Row');
    within(span(lap.map((at) => at.trunk)), 74, 90);
    const [straight, bent] = span(lap.map((at) => at.elbow)), [low, high] = span(lap.map((at) => at.right.elbow));
    expect(straight).toBeLessThan(15);
    expect(bent).toBeGreaterThan(75);
    expect(high - low).toBeLessThan(4);
  });

  it('seated row: upright still trunk, soft knees, from straight arms to the belly', () => {
    const lap = laps('Seated_Cable_Rows');
    within(span(lap.map((at) => at.trunk)), -10, 4);
    within(span(lap.map((at) => at.knee)), 10, 35);
    const [straight, bent] = span(lap.map((at) => at.elbow));
    expect(straight).toBeLessThan(15);
    expect(bent).toBeGreaterThan(75);
  });

  it.each([['Triceps_Pushdown', 90], ['Triceps_Pushdown_-_Rope_Attachment', 90], ['Standing_Biceps_Cable_Curl', 110]])('%s: only the forearms move', (id, most) => {
    const lap = laps(id), [straight, bent] = span(lap.map((at) => at.elbow)), [low, high] = span(lap.map((at) => at.upperArm));
    expect(straight).toBeLessThan(22);
    within([bent, bent], most, 145);
    expect(high - low).toBeLessThan(10);
    expect(high).toBeLessThan(22);
  });

  it('cable crossover: soft fixed elbows and a wide arc', () => {
    const lap = laps('Cable_Crossover'), [low, high] = span(lap.map((at) => at.elbow)), [closed, open] = span(lap.map((at) => at.sweep));
    within([low, high], 8, 35);
    expect(high - low).toBeLessThan(8);
    expect(open - closed).toBeGreaterThan(65);
  });

  it('face pull: ends with the upper arms level with the floor and out to the sides', () => {
    const lap = laps('Face_Pull'), end = lap.reduce((a, b) => (a.elbow > b.elbow ? a : b));
    expect(span(lap.map((at) => at.elbow))[0]).toBeLessThan(18);
    within([end.upperArm, end.upperArm], 80, 100);
    expect(end.sweep).toBeGreaterThan(65);
  });

  it('cable lateral raise: the left arm crosses the body and goes up to the shoulder; the right one holds on', () => {
    const lap = laps('Standing_Low-Pulley_Deltoid_Raise');
    within([span(lap.map((at) => at.upperArm))[1], 90], 82, 95);
    within(span(lap.map((at) => at.elbow)), 5, 25);
    const [low, high] = span(lap.map((at) => at.right.upperArm));
    expect(high - low).toBeLessThan(3);
  });

  it('cable kickback: the left leg goes from the front to well behind and the right one stands', () => {
    const lap = laps('One-Legged_Cable_Kickback'), [back, front] = span(lap.map((at) => at.ankles[0].z));
    expect(front).toBeGreaterThan(.05);
    expect(back).toBeLessThan(-.40);
    within(span(lap.map((at) => at.ankles[0].y)), .08, 1);
    const stand = lap.map((at) => at.ankles[1].z);
    expect(Math.max(...stand) - Math.min(...stand)).toBeLessThan(.002);
  });
});

describe.skipIf(!built)('technique, floor and machines', () => {
  const laps = (id: string) => {
    const rig = createRig(meta), move = (MOVES as Record<string, { total: number; pose: (t: number) => object }>)[id];
    return Array.from({ length: 40 }, (_, i) => {
      rig.pose(move.pose(i * move.total / 40));
      const at = (point: { x: number; y: number; z: number }) => ({ x: point.x, y: point.y, z: point.z });
      const place = (joint: { clone: () => unknown }) => at((joint.clone() as ReturnType<typeof rig.J.shoulder.clone>).applyMatrix4(rig.chest).applyMatrix4(rig.root));
      return { ...(rig.info as Record<string, number>), shoulder: place(rig.J.shoulder), hips: at(rig.J.hip.clone().applyMatrix4(rig.root)), hand: at(rig.grip.clone().applyMatrix4(rig.held[0]).applyMatrix4(rig.root)), ankle: at(rig.ankles[0]), kneeAt: at(rig.knees[0]) };
    });
  };
  const span = (values: number[]): [number, number] => [Math.min(...values), Math.max(...values)];
  const within = ([low, high]: [number, number], from: number, to: number): void => {
    expect(low).toBeGreaterThanOrEqual(from);
    expect(high).toBeLessThanOrEqual(to);
  };
  const still = (points: { x: number; y: number; z: number }[], slack = .004): void => {
    for (const axis of ['x', 'y', 'z'] as const) { const [low, high] = span(points.map((point) => point[axis])); expect(high - low).toBeLessThan(slack); }
  };
  // How far the hips are from the line between the shoulders and the ankles.
  const sag = ({ shoulder: s, hips: h, ankle: a }: ReturnType<typeof laps>[number]): number => Math.abs((s.z - a.z) * (h.y - a.y) - (s.y - a.y) * (h.z - a.z)) / Math.hypot(s.z - a.z, s.y - a.y);

  it('push-ups: a straight body, hands and feet in place, from straight arms to the chest near the floor', () => {
    const lap = laps('Pushups');
    for (const at of lap) expect(sag(at)).toBeLessThan(.02);
    still(lap.map((at) => at.hand));
    still(lap.map((at) => at.ankle), .012);
    const [straight, bent] = span(lap.map((at) => at.elbow));
    expect(straight).toBeLessThan(15);
    expect(bent).toBeGreaterThan(85);
    within([span(lap.map((at) => at.shoulder.y))[0], .2], .15, .2);
  });

  it('parallel bar dips: from straight arms to past a right angle, hands in place', () => {
    const lap = laps('Parallel_Bar_Dip'), [straight, bent] = span(lap.map((at) => at.elbow));
    expect(straight).toBeLessThan(15);
    within([bent, bent], 90, 115);
    still(lap.map((at) => at.hand));
    within(span(lap.map((at) => at.trunk)), 0, 25);
  });

  it('plank: straight body on the forearms, elbows under the shoulders', () => {
    const lap = laps('Plank');
    for (const at of lap) expect(sag(at)).toBeLessThan(.02);
    within(span(lap.map((at) => at.elbow)), 80, 100);
    within(span(lap.map((at) => at.upperArm)), 70, 100);
    still(lap.map((at) => at.hand));
  });

  it('crunch: the shoulders rise about 10 cm and the hips do not move', () => {
    const lap = laps('Crunches'), [low, high] = span(lap.map((at) => at.shoulder.y));
    within([high - low, high - low], .08, .13);
    still(lap.map((at) => at.hips));
    still(lap.map((at) => at.ankle));
  });

  it('hanging leg raise: straight legs up to a right angle with the trunk', () => {
    const lap = laps('Hanging_Leg_Raise');
    within(span(lap.map((at) => at.knee)), 0, 12);
    within(span(lap.map((at) => at.elbow)), 0, 15);
    const [low, high] = span(lap.map((at) => at.hip));
    expect(low).toBeLessThan(8);
    within([high, high], 85, 100);
    still(lap.map((at) => at.hand));
  });

  it('back extension: legs still, from a deep hinge up to the straight line and no further', () => {
    const lap = laps('Hyperextensions_Back_Extensions');
    still(lap.map((at) => at.ankle));
    const [up, down] = span(lap.map((at) => at.hip));
    within([up, up], 0, 8);
    expect(down).toBeGreaterThan(60);
    for (const at of lap) expect(Math.abs(at.trunk - lap[0].trunk) - (at.hip - lap[0].hip)).toBeLessThan(8);
  });

  it('leg press: never locked, down to a right angle at the knee, trunk still', () => {
    const lap = laps('Leg_Press');
    const [open, bent] = span(lap.map((at) => at.knee));
    within([open, open], 8, 22);
    within([bent, bent], 85, 95);
    still(lap.map((at) => at.shoulder));
  });

  it('leg extension: from a right angle to straight legs, thighs still', () => {
    const lap = laps('Leg_Extensions'), [straight, bent] = span(lap.map((at) => at.knee));
    expect(straight).toBeLessThan(10);
    within([bent, bent], 84, 91);
    still(lap.map((at) => at.kneeAt));
  });

  it('lying leg curl: from straight legs as far as they go, thighs on the pad', () => {
    const lap = laps('Lying_Leg_Curls'), [straight, bent] = span(lap.map((at) => at.knee));
    expect(straight).toBeLessThan(10);
    within([bent, bent], 110, 130);
    still(lap.map((at) => at.kneeAt));
  });

  it('standing calf raise: soft still knees, the heel goes from below the block to well above it', () => {
    const lap = laps('Standing_Calf_Raises'), [low, high] = span(lap.map((at) => at.knee));
    within([low, high], 4, 14);
    expect(high - low).toBeLessThan(3);
    const rise = span(lap.map((at) => at.ankle.y));
    expect(rise[1] - rise[0]).toBeGreaterThan(.08);
    within(span(lap.map((at) => at.trunk)), -4, 4);
  });

  it('seated calf raise: knees at a right angle, only the heels go up and down', () => {
    const lap = laps('Seated_Calf_Raise');
    within(span(lap.map((at) => at.knee)), 75, 105);
    still(lap.map((at) => at.hips));
    const rise = span(lap.map((at) => at.ankle.y));
    expect(rise[1] - rise[0]).toBeGreaterThan(.07);
  });

  it('pec deck: upper arms level with the floor, soft fixed elbows, from open to together', () => {
    const lap = laps('Butterfly'), [low, high] = span(lap.map((at) => at.elbow));
    within([low, high], 8, 35);
    expect(high - low).toBeLessThan(6);
    within(span(lap.map((at) => at.upperArm)), 78, 95);
    const [together, open] = span(lap.map((at) => at.sweep));
    expect(open).toBeGreaterThan(75);
    expect(together).toBeLessThan(15);
    still(lap.map((at) => at.hips));
  });

  it('hip abduction: seated and still, the knees open wide', () => {
    const lap = laps('Thigh_Abductor'), [closed, open] = span(lap.map((at) => at.kneeAt.x));
    expect(closed).toBeLessThan(.14);
    expect(open).toBeGreaterThan(.26);
    still(lap.map((at) => at.shoulder));
    within(span(lap.map((at) => at.knee)), 75, 95);
  });

  it('incline flyes: soft fixed elbows and a wide arc', () => {
    const lap = laps('Incline_Dumbbell_Flyes'), [low, high] = span(lap.map((at) => at.elbow)), [together, open] = span(lap.map((at) => at.sweep));
    within([low, high], 8, 32);
    expect(high - low).toBeLessThan(6);
    expect(open - together).toBeGreaterThan(65);
  });

  it.each(['Barbell_Shrug', 'Dumbbell_Shrug'])('%s: straight arms, only the shoulders go up', (id) => {
    const lap = laps(id), [low, high] = span(lap.map((at) => at.hand.y));
    within(span(lap.map((at) => at.elbow)), 0, 14);
    within([high - low, high - low], .04, .08);
    still(lap.map((at) => at.hips));
  });

  it('front raise: straight arms, one after the other, a little past level', () => {
    const lap = laps('Front_Dumbbell_Raise'), [low, high] = span(lap.map((at) => at.upperArm));
    within(span(lap.map((at) => at.elbow)), 6, 22);
    expect(low).toBeLessThan(22);
    within([high, high], 90, 108);
    const [first, half] = [lap[0], lap[lap.length / 2]];
    expect(Math.abs(first.hand.y - half.hand.y)).toBeGreaterThan(.4);
  });

  it('seated lateral raise: soft elbows, up to arms level with the floor, trunk still', () => {
    const lap = laps('Seated_Side_Lateral_Raise'), [, high] = span(lap.map((at) => at.upperArm));
    within(span(lap.map((at) => at.elbow)), 8, 20);
    within([high, high], 84, 94);
    still(lap.map((at) => at.shoulder));
  });

  it('Arnold press: from bent arms in front of the chest to straight ones overhead', () => {
    const lap = laps('Arnold_Dumbbell_Press'), [straight, bent] = span(lap.map((at) => at.elbow));
    expect(straight).toBeLessThan(16);
    within([bent, bent], 110, 150);
    const low = lap.reduce((a, b) => (a.hand.y < b.hand.y ? a : b));
    expect(low.hand.z - low.shoulder.z).toBeGreaterThan(.12);
  });

  it('upright row: the bar goes up close to the body and the elbows end above the hands', () => {
    const lap = laps('Upright_Barbell_Row'), top = lap.reduce((a, b) => (a.hand.y > b.hand.y ? a : b));
    expect(top.hand.y - top.shoulder.y).toBeGreaterThan(-.10);
    expect(top.upperArm).toBeGreaterThan(88);
    within([top.elbow, top.elbow], 100, 150);
    for (const at of lap) expect(at.hand.z - at.shoulder.z).toBeLessThan(.22);
  });

  it('straight-arm pulldown: trunk 30° forward and still, straight arms down to the thighs', () => {
    const lap = laps('Straight-Arm_Pulldown'), low = lap.reduce((a, b) => (a.hand.y < b.hand.y ? a : b));
    within(span(lap.map((at) => at.trunk)), 27, 33);
    within(span(lap.map((at) => at.elbow)), 6, 24);
    expect(low.hand.y).toBeLessThan(low.hips.y);
    expect(Math.max(...lap.map((at) => at.hand.y - at.shoulder.y))).toBeGreaterThan(.05);
    still(lap.map((at) => at.shoulder));
  });

  it('dumbbell row: trunk almost level and still, from hanging arms to the sides', () => {
    const lap = laps('Bent_Over_Two-Dumbbell_Row'), [straight, bent] = span(lap.map((at) => at.elbow));
    within(span(lap.map((at) => at.trunk)), 65, 78);
    expect(straight).toBeLessThan(14);
    expect(bent).toBeGreaterThan(75);
  });

  it.each(['Incline_Dumbbell_Curl', 'Preacher_Curl'])('%s: the upper arm stays still and the elbow does it all', (id) => {
    const lap = laps(id), [low, high] = span(lap.map((at) => at.upperArm)), [straight, bent] = span(lap.map((at) => at.elbow));
    expect(high - low).toBeLessThan(8);
    expect(straight).toBeLessThan(20);
    within([bent, bent], 105, 145);
  });

  it('incline curl: the arms hang straight down behind the trunk', () => {
    for (const at of laps('Incline_Dumbbell_Curl')) within([-at.trunk, -at.trunk], 30, 55);
  });

  it.each([['Goblet_Squat', 118], ['Bodyweight_Squat', 105]])('%s: deep, with the feet in place', (id, deep) => {
    const lap = laps(id);
    expect(Math.max(...lap.map((at) => at.knee))).toBeGreaterThan(deep);
    expect(Math.max(...lap.map((at) => at.trunk))).toBeLessThan(40);
    still(lap.map((at) => at.ankle));
  });

  it('stiff-legged deadlift: knees fixed and soft, straight arms, lower than the Romanian one', () => {
    const lap = laps('Stiff-Legged_Barbell_Deadlift'), [low, high] = span(lap.map((at) => at.knee));
    within([low, high], 6, 18);
    expect(high - low).toBeLessThan(5);
    within(span(lap.map((at) => at.elbow)), 0, 12);
    expect(Math.min(...lap.map((at) => at.hand.y))).toBeLessThan(Math.min(...laps('Romanian_Deadlift').map((at) => at.hand.y)));
  });

  it('floor glute bridge: up to the line of the trunk and the thigh, hands and feet in place', () => {
    const lap = laps('Butt_Lift_Bridge'), top = lap.reduce((a, b) => (a.hips.y > b.hips.y ? a : b));
    expect(top.hip).toBeLessThan(15);
    still(lap.map((at) => at.hand));
    still(lap.map((at) => at.ankle));
  });

  it('hip adduction: seated and still, the knees come together from wide', () => {
    const lap = laps('Thigh_Adductor'), [closed, open] = span(lap.map((at) => at.kneeAt.x));
    expect(closed).toBeLessThan(.16);
    expect(open).toBeGreaterThan(.26);
    expect(lap[0].kneeAt.x).toBeGreaterThan(.26);
    still(lap.map((at) => at.shoulder));
  });
});

describe('files that reach the app', () => {
  const files = readdirSync(here('../../gym/moves/')).filter((name) => /\.(mp4|webp)$/.test(name));

  it('are light, and every video has its picture', () => {
    for (const name of files) {
      expect(statSync(here(`../../gym/moves/${name}`)).size, name).toBeLessThanOrEqual((name.endsWith('.mp4') ? 350 : 30) * 1024);
      if (name.endsWith('.mp4')) expect(files).toContain(name.replace('.mp4', '.webp'));
    }
  });
});

// Variants of the movements above. For each measure, where its lowest and its highest value have to be along the lap.
describe.skipIf(!built)('variants', () => {
  const meta = JSON.parse(built ? readFileSync(here('model/figure.json'), 'utf8') : '{}');
  type Limits = [number, number, number, number];
  const curls: Record<string, Limits> = { elbow: [0, 26, 105, 150] };
  const lying: Record<string, Limits> = { elbow: [0, 22, 85, 150] };
  const wrists: Record<string, Limits> = { trunk: [18, 75, 18, 75], elbow: [40, 125, 40, 125] };
  const VARIANTS: Record<string, Record<string, Limits>> = {
    'EZ-Bar_Curl': curls, Reverse_Barbell_Curl: curls, 'Wide-Grip_Standing_Barbell_Curl': curls, 'Close-Grip_Standing_Barbell_Curl': curls,
    Dumbbell_Alternate_Bicep_Curl: curls, Alternate_Hammer_Curl: curls, Standing_Dumbbell_Reverse_Curl: curls, Zottman_Curl: curls,
    Seated_Dumbbell_Curl: curls, Incline_Hammer_Curls: curls, Alternate_Incline_Dumbbell_Curl: curls, 'Two-Arm_Dumbbell_Preacher_Curl': curls,
    Preacher_Hammer_Dumbbell_Curl: curls, Reverse_Barbell_Preacher_Curls: curls, 'Cable_Hammer_Curls_-_Rope_Attachment': curls, Reverse_Cable_Curl: curls,
    'Wide-Grip_Barbell_Bench_Press': lying, Dumbbell_Bench_Press_with_Neutral_Grip: lying, Hammer_Grip_Incline_DB_Bench_Press: lying,
    'Push-Up_Wide': { elbow: [0, 22, 68, 110] }, 'Push-Ups_-_Close_Triceps_Position': lying,
    'Dips_-_Chest_Version': { elbow: [0, 14, 85, 130], trunk: [10, 24, 27, 35] },
    'Reverse_Grip_Bent-Over_Rows': { elbow: [0, 14, 75, 140], trunk: [65, 75, 65, 75] },
    'Close-Grip_Front_Lat_Pulldown': { elbow: [0, 22, 100, 150], trunk: [-32, -28, -32, -28] },
    'Rope_Straight-Arm_Pulldown': { elbow: [4, 25, 4, 25], trunk: [27, 40, 27, 40], upperArm: [0, 45, 95, 150] },
    Barbell_Full_Squat: { knee: [0, 20, 122, 150], trunk: [-5, 8, 25, 48] },
    Wide_Stance_Barbell_Squat: { knee: [0, 25, 95, 130], trunk: [-5, 8, 20, 45] },
    Narrow_Stance_Squats: { knee: [0, 20, 95, 125], trunk: [-5, 8, 20, 48] },
    Dumbbell_Squat: { knee: [0, 20, 95, 125], trunk: [-5, 8, 15, 40], elbow: [0, 14, 0, 14] },
    Plie_Dumbbell_Squat: { knee: [0, 30, 85, 125], trunk: [-5, 6, 0, 18], elbow: [0, 25, 0, 25] },
    Sumo_Deadlift: { knee: [0, 14, 70, 115], trunk: [-6, 6, 35, 65], elbow: [0, 14, 0, 14] },
    Good_Morning: { knee: [5, 20, 10, 28], trunk: [-3, 6, 65, 88] },
    Barbell_Lunge: { trunk: [0, 6, 0, 8], knee: [0, 40, 85, 130] },
    Dumbbell_Rear_Lunge: { trunk: [0, 6, 0, 14], knee: [0, 20, 80, 110], shin: [-6, 9, -2, 14], elbow: [0, 14, 0, 14] },
    Narrow_Stance_Leg_Press: { knee: [5, 25, 85, 97] },
    Calf_Press_On_The_Leg_Press_Machine: { knee: [2, 14, 2, 14] },
    Front_Barbell_Squat: { knee: [0, 20, 95, 135], trunk: [-3, 6, 15, 30] },
    Standing_Barbell_Calf_Raise: { knee: [1, 16, 1, 16], trunk: [-3, 6, -3, 6] },
    Standing_Dumbbell_Calf_Raise: { knee: [0, 16, 0, 16], elbow: [0, 14, 0, 14] },
    Seated_Barbell_Military_Press: { elbow: [0, 16, 100, 150] },
    Standing_Dumbbell_Press: { elbow: [0, 22, 85, 130] },
    'Standing_Palms-In_Dumbbell_Press': { elbow: [0, 18, 85, 125] },
    'Front_Two-Dumbbell_Raise': { elbow: [5, 22, 5, 25], upperArm: [0, 22, 90, 108] },
    Front_Plate_Raise: { elbow: [5, 25, 5, 28], upperArm: [0, 25, 90, 112] },
    'Seated_Bent-Over_Rear_Delt_Raise': { elbow: [8, 32, 8, 32], trunk: [60, 80, 60, 80], sweep: [-20, 40, 70, 110] },
    Standing_Barbell_Press_Behind_Neck: { elbow: [0, 16, 100, 150] },
    Standing_Dumbbell_Upright_Row: { elbow: [5, 25, 100, 150], upperArm: [0, 25, 85, 125] },
    Upright_Cable_Row: { elbow: [5, 25, 100, 150], upperArm: [0, 25, 85, 125] },
    Cable_Shrugs: { elbow: [0, 14, 0, 14] },
    Barbell_Shrug_Behind_The_Back: { elbow: [0, 20, 0, 20] },
    Reverse_Grip_Triceps_Pushdown: { elbow: [0, 25, 85, 125] },
    'Triceps_Pushdown_-_V-Bar_Attachment': { elbow: [0, 25, 85, 130] },
    Lying_Dumbbell_Tricep_Extension: { elbow: [0, 22, 95, 140] },
    Standing_Dumbbell_Triceps_Extension: { elbow: [0, 25, 105, 150], upperArm: [145, 180, 145, 180] },
    Standing_Overhead_Barbell_Triceps_Extension: { elbow: [0, 25, 105, 150], upperArm: [145, 180, 145, 180] },
    Seated_Triceps_Press: { elbow: [0, 25, 105, 150], upperArm: [145, 180, 145, 180] },
    'Standing_Bent-Over_Two-Arm_Dumbbell_Triceps_Extension': { elbow: [0, 22, 75, 105], trunk: [65, 80, 65, 80] },
    'Sit-Up': { trunk: [-92, -86, -38, 0] },
    Flat_Bench_Lying_Leg_Raise: { hip: [-6, 6, 82, 95], knee: [0, 14, 0, 14] },
    Single_Leg_Glute_Bridge: { hip: [0, 16, 35, 80] },
    Smith_Machine_Bench_Press: lying, 'Smith_Machine_Close-Grip_Bench_Press': lying, Smith_Machine_Incline_Bench_Press: lying,
    Smith_Machine_Squat: { knee: [0, 20, 100, 125], trunk: [-5, 8, 20, 48] },
    Smith_Machine_Bent_Over_Row: { elbow: [0, 16, 75, 140], trunk: [65, 75, 65, 75] },
    Smith_Machine_Overhead_Shoulder_Press: { elbow: [0, 18, 85, 150] },
    Smith_Machine_Calf_Raise: { knee: [1, 16, 1, 16], trunk: [-3, 6, -3, 6] },
    Decline_Barbell_Bench_Press: { ...lying, trunk: [-112, -100, -112, -100] },
    Decline_Dumbbell_Bench_Press: { ...lying, trunk: [-112, -100, -112, -100] },
    Decline_Dumbbell_Flyes: { elbow: [8, 32, 8, 32], sweep: [-15, 15, 72, 105] },
    Decline_EZ_Bar_Triceps_Extension: { elbow: [0, 22, 90, 140] },
    One_Arm_Dumbbell_Bench_Press: lying,
    'Straight-Arm_Dumbbell_Pullover': { elbow: [0, 25, 0, 28], upperArm: [60, 110, 150, 180], trunk: [-85, -65, -85, -65] },
    'Bent-Arm_Dumbbell_Pullover': { elbow: [40, 75, 40, 80], trunk: [-85, -65, -85, -65] },
    'Bent-Arm_Barbell_Pullover': { elbow: [40, 75, 40, 80], trunk: [-90, -90, -90, -90] },
    'Incline_Push-Up': { elbow: [0, 25, 80, 125], trunk: [40, 70, 45, 75] },
    'Push-Ups_With_Feet_Elevated': { elbow: [0, 25, 70, 120], trunk: [88, 105, 95, 115] },
    Low_Cable_Crossover: { elbow: [5, 32, 5, 32], upperArm: [0, 45, 72, 100] },
    Leverage_Chest_Press: { elbow: [0, 25, 80, 130], trunk: [-12, 0, -12, 0] },
    Flat_Bench_Cable_Flyes: { elbow: [8, 32, 8, 32], sweep: [-15, 15, 72, 105] },
    Incline_Cable_Flye: { elbow: [8, 32, 8, 32], sweep: [-20, 15, 70, 105], trunk: [-50, -40, -50, -40] },
    Weighted_Pull_Ups: { elbow: [0, 15, 95, 150], trunk: [-32, -28, -32, -28] },
    'V-Bar_Pullup': { elbow: [0, 18, 100, 150], trunk: [-32, -8, -32, -8] },
    'V-Bar_Pulldown': { elbow: [0, 22, 100, 150], trunk: [-32, -28, -32, -28] },
    One_Arm_Lat_Pulldown: { elbow: [0, 22, 100, 150] },
    Dumbbell_Incline_Row: { elbow: [0, 15, 70, 140], trunk: [40, 60, 40, 60] },
    'T-Bar_Row_with_Handle': { elbow: [0, 16, 75, 140], trunk: [40, 60, 40, 60], knee: [10, 45, 10, 45] },
    Inverted_Row: { elbow: [0, 20, 80, 140], knee: [0, 10, 0, 10], hip: [-3, 8, -3, 8] },
    'Bent_Over_Two-Dumbbell_Row_With_Palms_In': { elbow: [0, 14, 75, 140], trunk: [65, 78, 65, 78] },
    Rack_Pulls: { elbow: [0, 14, 0, 14], trunk: [-6, 6, 25, 60], knee: [0, 14, 20, 60] },
    Deficit_Deadlift: { elbow: [0, 14, 0, 14], trunk: [-6, 6, 50, 80], knee: [0, 14, 65, 105] },
    Trap_Bar_Deadlift: { elbow: [0, 14, 0, 14], trunk: [-6, 6, 35, 60], knee: [0, 20, 70, 110] },
    Barbell_Squat_To_A_Bench: { knee: [0, 20, 80, 118], trunk: [-5, 8, 25, 48] },
    Dumbbell_Squat_To_A_Bench: { knee: [0, 20, 80, 118], trunk: [-5, 8, 15, 42], elbow: [0, 14, 0, 14] },
    Box_Squat: { knee: [0, 25, 75, 110], trunk: [-5, 12, 35, 58], shin: [-14, 3, 0, 24] },
    Hack_Squat: { knee: [5, 25, 95, 120], trunk: [-45, -20, -45, -20] },
    Overhead_Squat: { elbow: [0, 14, 0, 14], knee: [0, 25, 95, 130], trunk: [-5, 8, 15, 40] },
    'Single-Leg_Leg_Extension': { knee: [0, 10, 84, 91] },
    Seated_Leg_Curl: { knee: [0, 12, 95, 125], trunk: [-20, 0, -20, 0] },
    Dumbbell_Step_Ups: { elbow: [0, 14, 0, 14], trunk: [-2, 5, 5, 30] },
    Barbell_Step_Ups: { trunk: [-2, 5, 5, 30] },
    Glute_Kickback: { hip: [-5, 10, 80, 92], knee: [80, 95, 80, 95], elbow: [0, 25, 0, 25] },
    Pull_Through: { elbow: [0, 18, 0, 18], trunk: [-6, 6, 60, 88], knee: [0, 18, 14, 40] },
    Barbell_Seated_Calf_Raise: { knee: [75, 105, 75, 110] },
    Machine_Shoulder_Military_Press: { elbow: [0, 20, 95, 150] },
    Reverse_Machine_Flyes: { elbow: [8, 32, 8, 32], sweep: [-15, 30, 80, 115], upperArm: [78, 100, 78, 100] },
    Front_Cable_Raise: { elbow: [0, 25, 5, 28], upperArm: [0, 25, 90, 112] },
    Standing_Alternating_Dumbbell_Press: { elbow: [0, 22, 85, 130] },
    Push_Press: { elbow: [0, 18, 100, 150], knee: [0, 20, 30, 65], trunk: [-4, 6, -4, 10] },
    'Dumbbell_One-Arm_Shoulder_Press': { elbow: [0, 22, 85, 130] },
    Cable_Shoulder_Press: { elbow: [0, 22, 85, 130] },
    Front_Incline_Dumbbell_Raise: { elbow: [0, 22, 0, 22], trunk: [-60, -30, -60, -30] },
    Dumbbell_Scaption: { elbow: [0, 22, 0, 22], upperArm: [0, 22, 82, 100] },
    Barbell_Rear_Delt_Row: { elbow: [0, 16, 75, 130], trunk: [72, 90, 72, 90], sweep: [-180, 60, 70, 140] },
    Cable_Rear_Delt_Fly: { elbow: [0, 28, 0, 28], sweep: [-40, 5, 75, 110] },
    External_Rotation_with_Cable: { elbow: [64, 98, 64, 98], upperArm: [0, 15, 0, 20] },
    Cross_Body_Hammer_Curl: curls, One_Arm_Dumbbell_Preacher_Curl: curls, Machine_Preacher_Curls: curls, 'Standing_One-Arm_Cable_Curl': curls,
    Spider_Curl: curls, 'Close-Grip_EZ_Bar_Curl': curls,
    Concentration_Curls: { elbow: [0, 26, 105, 150], trunk: [25, 60, 25, 60] },
    Overhead_Cable_Curl: { elbow: [0, 26, 105, 150], upperArm: [80, 100, 80, 105] },
    Drag_Curl: { elbow: [0, 30, 85, 140], upperArm: [0, 25, 30, 85] },
    Cable_Rope_Overhead_Triceps_Extension: { elbow: [0, 25, 105, 150], upperArm: [145, 180, 145, 180] },
    Tricep_Dumbbell_Kickback: { elbow: [0, 22, 75, 105], trunk: [65, 80, 65, 80] },
    'Dips_-_Triceps_Version': { elbow: [0, 16, 78, 100], trunk: [0, 6, 2, 12] },
    Bench_Dips: { elbow: [0, 18, 74, 115], trunk: [-8, 8, -8, 8], knee: [0, 25, 4, 60] },
    Floor_Press: { elbow: [0, 22, 75, 110] }, Dumbbell_Floor_Press: { elbow: [0, 22, 75, 110] },
    Cable_One_Arm_Tricep_Extension: { elbow: [0, 25, 90, 130] },
    'Close-Grip_EZ-Bar_Press': lying,
    'Dumbbell_One-Arm_Triceps_Extension': { elbow: [0, 25, 105, 150], upperArm: [145, 180, 145, 180] },
    'Seated_Palm-Up_Barbell_Wrist_Curl': { trunk: [30, 72, 30, 72] }, 'Seated_Palms-Down_Barbell_Wrist_Curl': { trunk: [30, 72, 30, 72] },
    Knee_Hip_Raise_On_Parallel_Bars: { elbow: [68, 98, 68, 98], hip: [-5, 6, 82, 100], knee: [0, 14, 0, 14], trunk: [-8, 4, -8, 4] },
    Ab_Roller: { elbow: [0, 24, 0, 24], hip: [0, 45, 45, 100], trunk: [55, 80, 76, 98] },
    Dead_Bug: { hip: [0, 16, 86, 94], knee: [0, 14, 86, 94], trunk: [-90, -90, -90, -90] },
    'Bent-Knee_Hip_Raise': { hip: [35, 65, 95, 135], knee: [95, 112, 95, 112] },
    Pallof_Press: { elbow: [0, 26, 95, 150], trunk: [-6, 6, -6, 6] },
    'Leg_Pull-In': { hip: [0, 14, 95, 125], knee: [0, 14, 80, 125] }, 'Flat_Bench_Leg_Pull-In': { hip: [-6, 14, 95, 125], knee: [0, 14, 80, 125] },
    'Barbell_Ab_Rollout_-_On_Knees': { elbow: [0, 24, 0, 24], hip: [0, 50, 45, 100], trunk: [50, 80, 70, 98] },
    Dumbbell_Side_Bend: { bend: [-40, -20, 20, 40], elbow: [0, 14, 0, 14], trunk: [-3, 3, -3, 3] },
    Barbell_Side_Bend: { bend: [-40, -20, 20, 40], knee: [0, 14, 0, 14], trunk: [-3, 3, -3, 3] },
    'One-Arm_High-Pulley_Cable_Side_Bends': { bend: [-6, 6, 20, 40], elbow: [100, 150, 100, 150] },
    'Jackknife_Sit-Up': { trunk: [-90, -90, -60, -35], hip: [0, 8, 60, 95], knee: [0, 10, 0, 10], elbow: [0, 14, 0, 14] },
    Alternate_Heel_Touchers: { bend: [-40, -15, 15, 40], trunk: [-82, -62, -82, -62] },
    Russian_Twist: { twist: [-60, -35, 35, 60], trunk: [-55, -30, -55, -30], elbow: [0, 28, 0, 45] },
    Standing_Cable_Lift: { twist: [-45, -10, 5, 45], upperArm: [25, 90, 125, 175], elbow: [0, 32, 0, 60] },
    Cocoons: { hip: [0, 8, 95, 135], knee: [0, 8, 90, 125], trunk: [-90, -90, -75, -50] },
    Elbow_to_Knee: { twist: [-50, -25, 0, 0], trunk: [-90, -90, -80, -60] },
    Bottoms_Up: { hip: [0, 8, 90, 130], knee: [0, 8, 90, 125] },
    'Seated_Flat_Bench_Leg_Pull-In': { trunk: [-50, -40, -35, -12], hip: [28, 46, 85, 125], knee: [0, 12, 80, 120] },
    Seated_Leg_Tucks: { trunk: [-50, -40, -35, -12], hip: [28, 46, 85, 125], knee: [0, 12, 80, 120] },
    Plate_Twist: { twist: [-60, -30, 30, 60], trunk: [-40, -12, -40, -12] },
    Seated_Barbell_Twist: { twist: [-55, -30, 30, 55], trunk: [-5, 5, -5, 5] },
    Pallof_Press_With_Rotation: { twist: [-2, 2, 35, 60], elbow: [0, 26, 95, 150] },
    Hanging_Pike: { knee: [0, 15, 80, 95], hip: [80, 95, 110, 145], elbow: [0, 14, 0, 14] },
    Side_Bridge: { knee: [0, 6, 0, 6], hip: [-3, 5, -3, 5], elbow: [70, 105, 70, 105] },
    '3_4_Sit-Up': { trunk: [-80, -55, -35, 0] },
    Smith_Machine_Decline_Press: { ...lying, trunk: [-112, -100, -112, -100] },
    'Wide-Grip_Decline_Barbell_Bench_Press': { ...lying, trunk: [-112, -100, -112, -100] },
    Leverage_Incline_Chest_Press: { elbow: [0, 25, 80, 135], trunk: [-12, 0, -12, 0] },
    Leverage_Decline_Chest_Press: { elbow: [0, 25, 80, 130], trunk: [-12, 0, -12, 0] },
    'Single-Arm_Cable_Crossover': { elbow: [5, 32, 5, 32], sweep: [-25, 10, 60, 100] },
    'One-Arm_Flat_Bench_Dumbbell_Flye': { elbow: [8, 32, 8, 32], sweep: [-15, 15, 72, 105] },
    Around_The_Worlds: { elbow: [5, 32, 5, 32], upperArm: [0, 30, 140, 178], trunk: [-90, -90, -90, -90] },
    'Decline_Push-Up': { elbow: [0, 25, 70, 120], trunk: [88, 105, 95, 115] },
    'Incline_Push-Up_Wide': { elbow: [0, 28, 75, 125], trunk: [40, 70, 45, 75] },
    'Incline_Push-Up_Close-Grip': { elbow: [0, 28, 85, 140], trunk: [40, 70, 45, 75] },
    Cable_Chest_Press: { elbow: [0, 25, 75, 125], trunk: [-12, 0, -12, 0] },
    Standing_Cable_Chest_Press: { elbow: [0, 25, 75, 125], trunk: [0, 14, 0, 14] },
    Incline_Cable_Chest_Press: { elbow: [0, 25, 75, 125], trunk: [-55, -30, -55, -30] },
    Incline_Bench_Pull: { elbow: [0, 18, 65, 115], trunk: [40, 62, 40, 62], upperArm: [30, 65, 65, 110] },
    'Bent_Over_One-Arm_Long_Bar_Row': { elbow: [0, 16, 75, 140], trunk: [58, 82, 58, 82] },
    'Bent_Over_Two-Arm_Long_Bar_Row': { elbow: [0, 26, 75, 140], trunk: [58, 82, 58, 82] },
    Leverage_High_Row: { elbow: [0, 25, 90, 145], trunk: [-10, 14, -10, 14], upperArm: [0, 50, 110, 170] },
    Leverage_Iso_Row: { elbow: [0, 25, 80, 140], trunk: [-10, 10, -10, 10] },
    Mixed_Grip_Chin: { elbow: [0, 16, 95, 150] },
    'Wide-Grip_Rear_Pull-Up': { elbow: [0, 24, 85, 150], trunk: [0, 22, 0, 22] },
    'Wide-Grip_Pulldown_Behind_The_Neck': { elbow: [0, 24, 85, 150], trunk: [0, 22, 0, 22] },
    Kneeling_High_Pulley_Row: { elbow: [0, 24, 85, 145], knee: [75, 105, 75, 105] },
    Elevated_Cable_Rows: { elbow: [0, 22, 75, 130], trunk: [-6, 3, -6, 3], knee: [5, 45, 5, 45] },
    'Scapular_Pull-Up': { elbow: [0, 14, 0, 14] },
    Smith_Machine_Upright_Row: { elbow: [5, 28, 100, 150], upperArm: [0, 28, 85, 125] },
    Smith_Machine_Behind_the_Back_Shrug: { elbow: [0, 20, 0, 20] },
    Stiff_Leg_Barbell_Good_Morning: { trunk: [-6, 8, 80, 95], knee: [0, 18, 0, 18] },
    Seated_Good_Mornings: { trunk: [0, 10, 45, 78], knee: [65, 118, 65, 118] },
    Hyperextensions_With_No_Hyperextension_Bench: { trunk: [85, 92, 110, 135], hip: [-2, 6, 20, 45], knee: [0, 8, 0, 8] },
    Cable_Preacher_Curl: curls, Machine_Bicep_Curl: curls, Dumbbell_Prone_Incline_Curl: curls,
    High_Cable_Curls: { elbow: [0, 26, 105, 150], upperArm: [80, 100, 80, 105] },
    'Seated_Dumbbell_Palms-Up_Wrist_Curl': { trunk: [30, 72, 30, 72] }, 'Seated_Dumbbell_Palms-Down_Wrist_Curl': { trunk: [30, 72, 30, 72] },
    'Standing_Palms-Up_Barbell_Behind_The_Back_Wrist_Curl': { elbow: [0, 20, 0, 20], trunk: [-3, 6, -3, 6] },
    Standing_Leg_Curl: { knee: [0, 14, 90, 125], trunk: [28, 48, 28, 48] },
    'Smith_Machine_Stiff-Legged_Deadlift': { knee: [0, 20, 0, 24], trunk: [-6, 8, 65, 95], elbow: [0, 14, 0, 14] },
    Natural_Glute_Ham_Raise: { knee: [5, 40, 80, 92], hip: [-3, 8, -3, 8] },
    Romanian_Deadlift_from_Deficit: { knee: [0, 20, 10, 32], trunk: [-6, 6, 78, 100], elbow: [0, 14, 0, 14] },
    Barbell_Walking_Lunge: { knee: [0, 26, 85, 130], trunk: [0, 12, 0, 16] },
    Bodyweight_Walking_Lunge: { knee: [0, 26, 85, 130], trunk: [0, 12, 0, 16] },
    'Smith_Single-Leg_Split_Squat': { trunk: [0, 14, 3, 22] },
    Cable_Deadlifts: { elbow: [0, 16, 0, 16], trunk: [-6, 6, 35, 60], knee: [0, 20, 70, 115] },
    Zercher_Squats: { knee: [0, 20, 90, 125], trunk: [-3, 8, 10, 38], elbow: [75, 150, 75, 150] },
    Front_Barbell_Squat_To_A_Bench: { knee: [0, 20, 80, 118], trunk: [-3, 8, 12, 40] },
    Barbell_Hack_Squat: { knee: [0, 20, 80, 125], trunk: [-5, 8, 10, 48], elbow: [0, 16, 0, 16] },
    Narrow_Stance_Hack_Squats: { knee: [5, 25, 95, 120], trunk: [-45, -20, -45, -20] },
    Barbell_Side_Split_Squat: { knee: [0, 30, 80, 125], trunk: [-3, 12, 5, 35] },
    Olympic_Squat: { knee: [0, 20, 118, 150], trunk: [-5, 8, 10, 32] },
    'Step-up_with_Knee_Raise': { trunk: [-2, 5, 5, 30] },
    Leg_Lift: { hip: [-40, -15, -3, 14], knee: [0, 14, 0, 16] },
    Flutter_Kicks: { hip: [-25, -4, 4, 25], knee: [0, 10, 0, 10] },
    Cable_Hip_Adduction: { knee: [0, 16, 0, 16], trunk: [-3, 10, -3, 10] },
    Leverage_Shoulder_Press: { elbow: [0, 20, 95, 150] },
    Alternating_Deltoid_Raise: { elbow: [5, 26, 5, 28], upperArm: [0, 22, 78, 102], sweep: [-20, 25, 70, 110] },
    Power_Partials: { elbow: [5, 26, 5, 28], upperArm: [0, 22, 75, 100] },
    Standing_Front_Barbell_Raise_Over_Head: { elbow: [5, 26, 5, 28], upperArm: [0, 24, 145, 180] },
    'One-Arm_Side_Laterals': { elbow: [5, 26, 5, 28], upperArm: [0, 25, 75, 105] },
    Side_Laterals_to_Front_Raise: { elbow: [5, 26, 5, 28], upperArm: [0, 24, 78, 102], sweep: [-20, 25, 70, 110] },
    Lying_Rear_Delt_Raise: { elbow: [8, 32, 8, 32], trunk: [84, 96, 84, 96], sweep: [-20, 40, 70, 110] },
    'Handstand_Push-Ups': { elbow: [0, 25, 65, 115], trunk: [165, 188, 165, 188] },
    Standing_Bradford_Press: { elbow: [8, 40, 85, 150] },
    Alternating_Cable_Shoulder_Press: { elbow: [0, 22, 85, 130] },
    Seated_Cable_Shoulder_Press: { elbow: [0, 22, 85, 130] },
    'Push_Press_-_Behind_the_Neck': { elbow: [0, 22, 90, 150], knee: [0, 20, 30, 65] },
    'Bent_Over_Low-Pulley_Side_Lateral': { elbow: [8, 32, 8, 32], trunk: [65, 90, 65, 90], sweep: [-40, 20, 70, 110] },
    'Dumbbell_One-Arm_Upright_Row': { elbow: [5, 25, 100, 150], upperArm: [0, 25, 85, 125] },
    Low_Pulley_Row_To_Neck: { elbow: [0, 24, 95, 150], trunk: [-6, 6, -6, 6], upperArm: [60, 95, 75, 115] },
    'Cable_Rope_Rear-Delt_Rows': { elbow: [0, 24, 80, 145], trunk: [-6, 6, -6, 6], upperArm: [60, 92, 70, 105] },
    External_Rotation: { elbow: [70, 105, 70, 105], upperArm: [0, 18, 0, 22] },
    Machine_Triceps_Extension: { elbow: [0, 30, 90, 140] },
    Dip_Machine: { elbow: [5, 35, 78, 120], trunk: [-12, 6, -12, 6] },
    Tate_Press: { elbow: [0, 28, 95, 145] },
    'Standing_Low-Pulley_One-Arm_Triceps_Extension': { elbow: [0, 25, 105, 150], upperArm: [145, 180, 145, 180] },
    Decline_Dumbbell_Triceps_Extension: { elbow: [0, 22, 90, 145], trunk: [-112, -100, -112, -100] },
    Incline_Barbell_Triceps_Extension: { elbow: [0, 25, 95, 150], trunk: [-60, -40, -60, -40], upperArm: [120, 180, 120, 180] },
    'Standing_Bent-Over_One-Arm_Dumbbell_Triceps_Extension': { elbow: [0, 22, 75, 105], trunk: [65, 80, 65, 80] },
    Triceps_Overhead_Extension_with_Rope: { elbow: [0, 25, 105, 150], upperArm: [145, 180, 145, 180] },
    'Seated_Bent-Over_Two-Arm_Dumbbell_Triceps_Extension': { elbow: [0, 24, 75, 105], trunk: [55, 82, 55, 82] },
    Reverse_Triceps_Bench_Press: { elbow: [0, 20, 78, 130] },
    // Trunk.
    Weighted_Crunches: { trunk: [-90, -90, -78, -60], elbow: [90, 150, 90, 150] },
    'Cross-Body_Crunch': { twist: [-50, -20, 20, 50], trunk: [-90, -90, -80, -55], knee: [70, 125, 85, 130] },
    Air_Bike: { twist: [-50, -20, 20, 50], hip: [15, 50, 90, 125], knee: [0, 25, 80, 125], trunk: [-85, -62, -85, -62] },
    Decline_Crunch: { trunk: [-112, -100, -95, -78] },
    Decline_Reverse_Crunch: { hip: [5, 25, 95, 135], knee: [5, 25, 80, 125], trunk: [-82, -65, -82, -65] },
    Reverse_Crunch: { hip: [84, 96, 108, 140], knee: [80, 100, 80, 120], trunk: [-90, -90, -90, -90] },
    'Oblique_Crunches_-_On_The_Floor': { bend: [-8, 4, 18, 40], knee: [20, 60, 20, 60] },
    'Crunch_-_Hands_Overhead': { trunk: [-90, -90, -78, -60], elbow: [0, 38, 0, 38], upperArm: [150, 180, 150, 180] },
    Oblique_Crunches: { twist: [-50, -25, 0, 0], trunk: [-90, -90, -80, -52] },
    Decline_Oblique_Crunch: { twist: [-3, 3, 25, 50], trunk: [-62, -43, -38, 30] },
    'Butt-Ups': { hip: [-6, 14, 38, 85], knee: [0, 10, 0, 10], elbow: [50, 115, 65, 120] },
    Wind_Sprints: { hip: [-5, 14, 85, 125], knee: [0, 20, 80, 125], elbow: [0, 14, 0, 14] },
    Tuck_Crunch: { trunk: [-90, -90, -78, -58], hip: [82, 98, 82, 98] },
    Cable_Crunch: { trunk: [5, 45, 75, 130], knee: [80, 115, 80, 125], elbow: [90, 150, 90, 150] },
    Cable_Reverse_Crunch: { hip: [82, 98, 105, 140], knee: [80, 100, 80, 115], trunk: [-90, -90, -90, -90] },
    Standing_Cable_Wood_Chop: { twist: [-45, -5, 10, 50], elbow: [0, 36, 0, 60], upperArm: [10, 75, 100, 160] },
    Standing_Rope_Crunch: { trunk: [-8, 15, 42, 85], elbow: [90, 150, 90, 150] },
    Kneeling_Cable_Crunch_With_Alternating_Oblique_Twists: { trunk: [5, 45, 70, 130], twist: [-50, -15, 15, 50], elbow: [90, 150, 90, 150] },
    Cable_Seated_Crunch: { trunk: [-14, 5, 40, 80], elbow: [90, 150, 90, 150] },
    Barbell_Ab_Rollout: { hip: [-6, 25, 50, 110], knee: [0, 14, 0, 14], elbow: [0, 22, 0, 22] },
    Ab_Crunch_Machine: { trunk: [-16, 5, 22, 60], elbow: [70, 110, 70, 110] },
    // Chest.
    Neck_Press: lying, Barbell_Guillotine_Bench_Press: lying,
    'Wide-Grip_Decline_Barbell_Pullover': { elbow: [0, 25, 0, 28], upperArm: [60, 110, 145, 180], trunk: [-112, -100, -112, -100] },
    'Incline_Dumbbell_Flyes_-_With_A_Twist': { elbow: [8, 32, 8, 32], sweep: [-20, 15, 68, 105], trunk: [-75, -58, -75, -58] },
    Svend_Press: { elbow: [0, 40, 100, 150], trunk: [-6, 6, -6, 6] },
    'Incline_Push-Up_Reverse_Grip': { elbow: [0, 28, 75, 140], trunk: [30, 70, 35, 75] },
    // Back.
    Middle_Back_Shrug: { elbow: [0, 14, 0, 14], trunk: [40, 65, 40, 65] },
    'Lying_T-Bar_Row': { elbow: [0, 24, 75, 140], trunk: [40, 75, 40, 75] },
    Straight_Bar_Bench_Mid_Rows: { elbow: [0, 16, 75, 140], trunk: [55, 82, 55, 82] },
    Lying_Cambered_Barbell_Row: { elbow: [0, 18, 70, 140], trunk: [84, 96, 84, 96] },
    'Seated_One-arm_Cable_Pulley_Rows': { elbow: [0, 22, 75, 140], trunk: [-8, 6, -8, 6] },
    Cable_Incline_Pushdown: { elbow: [0, 24, 0, 31], upperArm: [0, 45, 115, 175], trunk: [-60, -30, -60, -30] },
    'Kneeling_Single-Arm_High_Pulley_Row': { elbow: [0, 30, 85, 145], trunk: [-12, 20, -12, 20], knee: [75, 110, 75, 110] },
    Shotgun_Row: { elbow: [0, 26, 70, 140], trunk: [0, 35, 0, 35] },
    Leverage_Shrug: { elbow: [0, 20, 0, 20], trunk: [-4, 10, -4, 10] },
    // Biceps and forearms.
    Zottman_Preacher_Curl: curls, 'Standing_One-Arm_Dumbbell_Curl_Over_Incline_Bench': curls, 'Standing_Inner-Biceps_Curl': curls, Seated_Dumbbell_Inner_Biceps_Curl: curls,
    Flexor_Incline_Dumbbell_Curls: curls, Incline_Inner_Biceps_Curl: curls,
    Standing_Concentration_Curl: { ...curls, trunk: [40, 82, 40, 82] },
    Lying_Supine_Dumbbell_Curl: { ...curls, trunk: [-90, -90, -90, -90] },
    Barbell_Curls_Lying_Against_An_Incline: { ...curls, trunk: [35, 60, 35, 60] },
    'Seated_Close-Grip_Concentration_Barbell_Curl': { elbow: [0, 30, 104, 150], trunk: [25, 65, 25, 65] },
    Lying_Cable_Curl: { elbow: [10, 45, 105, 150], trunk: [-90, -90, -90, -90], knee: [0, 14, 0, 14] },
    'Lying_Close-Grip_Bar_Curl_On_High_Pulley': { elbow: [0, 26, 95, 150], upperArm: [78, 102, 78, 102], trunk: [-90, -90, -90, -90] },
    'Palms-Up_Barbell_Wrist_Curl_Over_A_Bench': wrists, 'Palms-Down_Wrist_Curl_Over_A_Bench': wrists, 'Palms-Up_Dumbbell_Wrist_Curl_Over_A_Bench': wrists, 'Palms-Down_Dumbbell_Wrist_Curl_Over_A_Bench': wrists,
    'Seated_One-Arm_Dumbbell_Palms-Down_Wrist_Curl': wrists, 'Seated_One-Arm_Dumbbell_Palms-Up_Wrist_Curl': wrists, 'Seated_Two-Arm_Palms-Up_Low-Pulley_Wrist_Curl': wrists,
    // Legs.
    Speed_Squats: { knee: [0, 20, 95, 125], trunk: [-5, 8, 20, 48] },
    One_Leg_Barbell_Squat: { trunk: [0, 14, 5, 32] },
    Chair_Squat: { knee: [0, 20, 88, 125], trunk: [-12, 8, -12, 14] },
    Smith_Machine_Leg_Press: { knee: [5, 28, 90, 135], trunk: [-90, -90, -90, -90] },
    Lying_Machine_Squat: { knee: [0, 20, 86, 118], trunk: [-95, -55, -95, -55] },
    Leverage_Deadlift: { elbow: [0, 18, 0, 18], knee: [0, 20, 65, 112], trunk: [-6, 8, 20, 60] },
    Weighted_Sissy_Squat: { knee: [0, 25, 75, 105], trunk: [-65, -25, -6, 6] },
    Glute_Ham_Raise: { knee: [0, 15, 75, 95], trunk: [-2, 20, 80, 110], hip: [-10, 10, -10, 10] },
    Reverse_Hyperextension: { hip: [-8, 8, 65, 105], trunk: [84, 96, 84, 96] },
    'Floor_Glute-Ham_Raise': { knee: [5, 40, 80, 92], hip: [-3, 8, -3, 8] },
    Clean_Deadlift: { elbow: [0, 14, 0, 14], knee: [0, 14, 80, 118], trunk: [-6, 6, 40, 70] },
    Snatch_Deadlift: { elbow: [0, 14, 0, 14], knee: [0, 14, 80, 125], trunk: [-6, 6, 45, 80] },
    Wide_Stance_Stiff_Legs: { elbow: [0, 14, 0, 14], knee: [0, 20, 0, 28], trunk: [-6, 6, 75, 110] },
    Kneeling_Squat: { knee: [82, 110, 122, 158], trunk: [-3, 10, 12, 50] },
    Donkey_Calf_Raises: { knee: [0, 14, 0, 14], trunk: [60, 95, 60, 95] },
    Calf_Press: { knee: [0, 25, 0, 25], trunk: [-35, 0, -35, 0] },
    'Dumbbell_Seated_One-Leg_Calf_Raise': { knee: [70, 105, 75, 112], trunk: [-6, 12, -6, 12] },
    // Shoulders.
    Cuban_Press: { elbow: [0, 22, 80, 105], upperArm: [75, 100, 145, 180] },
    'Standing_Dumbbell_Straight-Arm_Front_Delt_Raise_Above_Head': { elbow: [5, 26, 5, 28], upperArm: [0, 24, 145, 180] },
    Single_Dumbbell_Raise: { elbow: [0, 28, 0, 32], upperArm: [0, 30, 90, 128] },
    'One-Arm_Incline_Lateral_Raise': { elbow: [0, 28, 0, 28], sweep: [-45, 0, 45, 110] },
    'Lying_One-Arm_Lateral_Raise': { elbow: [8, 32, 8, 32], trunk: [84, 96, 84, 96], sweep: [-20, 40, 70, 110] },
    'Standing_Palm-In_One-Arm_Dumbbell_Press': { elbow: [0, 22, 80, 125], trunk: [-6, 12, -6, 12] },
    'Dumbbell_Lying_One-Arm_Rear_Lateral_Raise': { elbow: [8, 32, 8, 32], trunk: [68, 82, 68, 82], sweep: [-20, 40, 70, 110] },
    Dumbbell_Lying_Rear_Lateral_Raise: { elbow: [8, 32, 8, 32], trunk: [68, 82, 68, 82], sweep: [-20, 40, 70, 110] },
    Bent_Over_Dumbbell_Rear_Delt_Raise_With_Head_On_Bench: { elbow: [5, 32, 5, 32], trunk: [70, 95, 70, 95], sweep: [-20, 40, 70, 110] },
    Reverse_Flyes_With_External_Rotation: { elbow: [5, 32, 5, 32], trunk: [50, 70, 50, 70], sweep: [-20, 40, 60, 110] },
    Dumbbell_Raise: { elbow: [5, 28, 90, 150], upperArm: [0, 25, 72, 125] },
    'See-Saw_Press_Alternating_Side_Press': { elbow: [0, 24, 85, 150], bend: [-30, -5, 5, 30] },
    Cable_Internal_Rotation: { elbow: [60, 108, 60, 108], upperArm: [0, 22, 0, 24] },
    // Triceps.
    JM_Press: { elbow: [0, 22, 80, 140], trunk: [-90, -90, -90, -90] },
    'Lying_Close-Grip_Barbell_Triceps_Extension_Behind_The_Head': { elbow: [0, 26, 70, 115], upperArm: [125, 180, 125, 180] },
    'Lying_Close-Grip_Barbell_Triceps_Press_To_Chin': { elbow: [0, 24, 90, 150], upperArm: [75, 100, 75, 100] },
    Pin_Presses: { elbow: [0, 22, 55, 115] },
    'Bench_Press_-_Powerlifting': { elbow: [0, 22, 75, 130] },
    One_Arm_Pronated_Dumbbell_Triceps_Extension: { elbow: [0, 22, 90, 150] }, One_Arm_Supinated_Dumbbell_Triceps_Extension: { elbow: [0, 22, 90, 150] },
    'Dumbbell_Tricep_Extension_-Pronated_Grip': { elbow: [0, 22, 90, 145] },
    'Seated_Bent-Over_One-Arm_Dumbbell_Triceps_Extension': { elbow: [0, 24, 75, 105], trunk: [55, 85, 55, 85] },
    'Close-Grip_Dumbbell_Press': { elbow: [0, 28, 85, 150], trunk: [-95, -65, -95, -65] },
    Kneeling_Cable_Triceps_Extension: { elbow: [0, 26, 75, 140], trunk: [60, 100, 60, 100], upperArm: [120, 180, 120, 180] },
    Cable_Incline_Triceps_Extension: { elbow: [0, 26, 85, 150], trunk: [-60, -30, -60, -30], upperArm: [90, 180, 90, 180] },
    Low_Cable_Triceps_Extension: { elbow: [0, 22, 75, 105], trunk: [-90, -90, -90, -90], upperArm: [78, 102, 78, 102] },
    Cable_Lying_Triceps_Extension: { elbow: [0, 22, 90, 145], trunk: [-90, -90, -90, -90] },
    Weighted_Bench_Dip: { elbow: [0, 18, 74, 118], knee: [0, 20, 0, 20], trunk: [-8, 8, -8, 8] },
    // Kettlebells, bands and chains.
    Bent_Press: { elbow: [0, 17, 115, 150], upperArm: [0, 30, 150, 175], trunk: [-4, 6, 80, 105] },
    Kettlebell_Figure_8: { knee: [30, 70, 60, 85], trunk: [45, 70, 50, 75] },
    Kettlebell_Pass_Between_The_Legs: { knee: [30, 70, 60, 85], trunk: [45, 70, 50, 75] },
    Advanced_Kettlebell_Windmill: { elbow: [0, 17, 0, 17], trunk: [-4, 6, 75, 105] },
    Double_Kettlebell_Windmill: { elbow: [0, 17, 0, 17], trunk: [-4, 6, 75, 105] },
    Kettlebell_Windmill: { elbow: [0, 17, 0, 17], trunk: [-4, 6, 75, 105] },
    Plyo_Kettlebell_Pushups: { elbow: [0, 55, 85, 150], hip: [-3, 10, -3, 10] },
    'One-Arm_Kettlebell_Floor_Press': { elbow: [0, 32, 75, 105], trunk: [-92, -88, -92, -88] },
    Alternating_Floor_Press: { elbow: [0, 32, 75, 105], trunk: [-92, -88, -92, -88] },
    'Extended_Range_One-Arm_Kettlebell_Floor_Press': { elbow: [0, 36, 75, 105], trunk: [-92, -88, -92, -88] },
    'Leg-Over_Floor_Press': { elbow: [0, 32, 75, 105], trunk: [-92, -88, -92, -88] },
    'Bottoms-Up_Clean_From_The_Hang_Position': { elbow: [0, 22, 105, 140], trunk: [-8, 4, 40, 70] },
    Double_Kettlebell_Alternating_Hang_Clean: { elbow: [0, 22, 115, 150], knee: [0, 26, 60, 95], trunk: [-8, 4, 45, 70] },
    'One-Arm_Kettlebell_Clean': { elbow: [0, 22, 115, 150], knee: [0, 26, 80, 110], trunk: [-8, 4, 45, 70], hip: [0, 32, 110, 144] },
    'One-Arm_Open_Palm_Kettlebell_Clean': { elbow: [0, 22, 120, 155], knee: [0, 26, 80, 110], trunk: [-8, 4, 45, 70] },
    Open_Palm_Kettlebell_Clean: { elbow: [0, 22, 120, 155], knee: [0, 26, 80, 110], trunk: [-8, 4, 45, 70] },
    Kettlebell_Dead_Clean: { elbow: [0, 22, 115, 150], knee: [0, 26, 80, 110], trunk: [-8, 4, 45, 70], hip: [0, 32, 110, 144] },
    Kettlebell_Hang_Clean: { elbow: [0, 22, 115, 150], knee: [0, 26, 60, 95], trunk: [-8, 4, 45, 70] },
    'One-Arm_Kettlebell_Swings': { elbow: [0, 18, 0, 22], upperArm: [0, 40, 75, 95], knee: [0, 26, 45, 75], trunk: [-8, 4, 50, 75] },
    'Kettlebell_One-Legged_Deadlift': { elbow: [0, 17, 0, 17], knee: [0, 26, 25, 45], trunk: [-4, 8, 72, 92] },
    Lunge_Pass_Through: { knee: [0, 26, 110, 140], trunk: [-4, 6, 30, 55] },
    Alternating_Kettlebell_Row: { elbow: [0, 60, 90, 130], trunk: [60, 78, 60, 78] },
    'Two-Arm_Kettlebell_Row': { elbow: [0, 60, 90, 130], trunk: [60, 78, 60, 78] },
    'One-Arm_Kettlebell_Row': { elbow: [0, 60, 90, 130], trunk: [60, 78, 60, 78] },
    Alternating_Renegade_Row: { elbow: [0, 25, 75, 130], trunk: [50, 75, 50, 75], hip: [-3, 10, -3, 10], knee: [0, 14, 0, 14] },
    Kettlebell_Pistol_Squat: { knee: [0, 26, 120, 150], trunk: [-4, 6, 20, 50] },
    'One-Arm_Overhead_Kettlebell_Squats': { elbow: [0, 17, 0, 17], upperArm: [145, 175, 150, 180], knee: [0, 30, 100, 130] },
    Front_Squats_With_Two_Kettlebells: { elbow: [115, 150, 115, 150], knee: [0, 28, 100, 130], trunk: [-4, 6, 12, 35] },
    'One-Arm_Kettlebell_Clean_and_Jerk': { elbow: [0, 17, 115, 150], upperArm: [0, 25, 150, 175], knee: [0, 26, 80, 110], trunk: [-8, 4, 45, 70] },
    'Two-Arm_Kettlebell_Clean': { elbow: [0, 22, 115, 150], knee: [0, 26, 80, 110], trunk: [-8, 4, 45, 70], hip: [0, 32, 110, 144] },
    Kettlebell_Halo: { trunk: [-4, 6, -4, 6], knee: [0, 26, 0, 26], upperArm: [0, 40, 130, 175] },
    Kettlebell_Halo_With_Overhead_Extension: { trunk: [-4, 6, -4, 6], knee: [0, 26, 0, 26], upperArm: [0, 40, 130, 175] },
    Double_Kettlebell_Jerk: { elbow: [0, 16, 115, 150], upperArm: [0, 25, 150, 175], knee: [0, 26, 45, 95], trunk: [-5, 6, -5, 16] },
    'One-Arm_Kettlebell_Jerk': { elbow: [0, 16, 115, 150], upperArm: [0, 25, 150, 175], knee: [0, 26, 45, 95], trunk: [-5, 6, -5, 16] },
    'One-Arm_Kettlebell_Para_Press': { elbow: [0, 16, 115, 150], upperArm: [0, 25, 145, 175], trunk: [-4, 6, -4, 6] },
    Kettlebell_Pirate_Ships: { upperArm: [0, 30, 95, 130], knee: [0, 30, 20, 55], trunk: [-4, 6, -4, 12] },
    Kettlebell_Arnold_Press: { elbow: [0, 16, 115, 150], upperArm: [0, 25, 150, 175], trunk: [-4, 6, -4, 6], knee: [0, 26, 0, 26] },
    Kettlebell_Seesaw_Press: { elbow: [0, 16, 115, 150], upperArm: [0, 25, 150, 175], trunk: [-4, 6, -4, 6], knee: [0, 26, 0, 26] },
    Alternating_Kettlebell_Press: { elbow: [0, 16, 115, 150], upperArm: [0, 25, 150, 175], trunk: [-4, 6, -4, 6], knee: [0, 26, 0, 26] },
    'Two-Arm_Kettlebell_Military_Press': { elbow: [0, 16, 115, 150], upperArm: [0, 25, 150, 175], trunk: [-4, 6, -4, 6], knee: [0, 26, 0, 26] },
    'One-Arm_Kettlebell_Military_Press_To_The_Side': { elbow: [0, 16, 115, 150], upperArm: [0, 25, 150, 175], trunk: [-4, 6, -4, 6], knee: [0, 26, 0, 26] },
    Kettlebell_Seated_Press: { elbow: [0, 16, 115, 150], trunk: [-6, 8, -6, 8], hip: [75, 95, 75, 95], knee: [0, 14, 0, 14] },
    Double_Kettlebell_Push_Press: { elbow: [0, 16, 115, 150], knee: [0, 26, 40, 70], trunk: [-5, 6, -5, 12] },
    'One-Arm_Kettlebell_Push_Press': { elbow: [0, 16, 115, 150], knee: [0, 26, 40, 70], trunk: [-5, 6, -5, 12] },
    Double_Kettlebell_Snatch: { elbow: [0, 17, 40, 100], upperArm: [0, 40, 150, 175], knee: [0, 26, 80, 110], trunk: [-8, 4, 45, 70] },
    'One-Arm_Kettlebell_Snatch': { elbow: [0, 17, 40, 100], upperArm: [0, 40, 150, 175], knee: [0, 26, 80, 110], trunk: [-8, 4, 45, 70] },
    'One-Arm_Kettlebell_Split_Jerk': { elbow: [0, 16, 115, 150], upperArm: [0, 25, 150, 175], knee: [0, 26, 45, 95], trunk: [-5, 6, -5, 16] },
    'One-Arm_Kettlebell_Split_Snatch': { elbow: [0, 17, 40, 100], upperArm: [0, 40, 150, 175], knee: [0, 26, 80, 110], trunk: [-8, 4, 45, 70] },
    Kettlebell_Thruster: { elbow: [0, 16, 115, 150], upperArm: [0, 25, 150, 175], knee: [0, 26, 100, 130], trunk: [-4, 6, 12, 35] },
    'Kettlebell_Turkish_Get-Up_Squat_style': { elbow: [0, 17, 0, 17], trunk: [-92, -86, 5, 40], knee: [0, 26, 110, 150] },
    'Kettlebell_Turkish_Get-Up_Lunge_style': { elbow: [0, 17, 0, 17], trunk: [-92, -86, 5, 40], knee: [0, 26, 110, 150] },
    Kettlebell_Sumo_High_Pull: { elbow: [0, 28, 95, 135], upperArm: [0, 20, 85, 110], knee: [0, 34, 80, 110], trunk: [-6, 4, 35, 60] },
    Kettlebell_Overhead_Triceps_Extension: { elbow: [0, 22, 105, 140], upperArm: [145, 180, 145, 180] },
    Band_Hip_Adductions: { knee: [0, 12, 0, 14], trunk: [-3, 6, -3, 6] },
    Monster_Walk: { knee: [30, 60, 45, 80], trunk: [8, 25, 8, 25] },
    'Calf_Raises_-_With_Bands': { knee: [1, 16, 1, 16], trunk: [-3, 6, -3, 6], elbow: [90, 135, 90, 135] },
    'Cross_Over_-_With_Bands': { elbow: [5, 32, 5, 32], upperArm: [40, 70, 72, 92] },
    'Bench_Press_-_With_Bands': { elbow: [0, 26, 80, 95], trunk: [-92, -88, -92, -88] },
    Hip_Extension_with_Bands: { hip: [-35, -12, 12, 35], knee: [0, 14, 5, 18], trunk: [0, 10, 5, 25] },
    Hip_Lift_with_Band: { hip: [0, 18, 45, 75], knee: [80, 115, 90, 125] },
    Band_Good_Morning: { knee: [0, 20, 10, 28], trunk: [-3, 6, 75, 92] },
    Band_Good_Morning_Pull_Through: { knee: [0, 20, 10, 28], trunk: [-3, 6, 75, 92] },
    Hip_Flexion_with_Band: { hip: [-15, 5, 85, 100], knee: [0, 20, 80, 100], trunk: [-5, 5, -5, 5] },
    'Squats_-_With_Bands': { knee: [0, 20, 100, 130], trunk: [-4, 8, 15, 40], elbow: [100, 135, 100, 135] },
    'Lateral_Raise_-_With_Bands': { elbow: [5, 25, 5, 25], upperArm: [0, 22, 92, 105] },
    'Shoulder_Press_-_With_Bands': { elbow: [0, 26, 85, 130] },
    Band_Pull_Apart: { elbow: [0, 25, 0, 25], upperArm: [75, 95, 75, 95], sweep: [0, 25, 80, 100] },
    'Back_Flyes_-_With_Bands': { elbow: [0, 25, 0, 25], upperArm: [75, 95, 75, 95], sweep: [0, 25, 90, 115] },
    External_Rotation_with_Band: { elbow: [64, 98, 64, 98], upperArm: [0, 15, 0, 20] },
    Internal_Rotation_with_Band: { elbow: [64, 98, 64, 98], upperArm: [0, 15, 0, 20] },
    'Upright_Row_-_With_Bands': { elbow: [5, 25, 100, 150], upperArm: [0, 25, 85, 125] },
    Speed_Band_Overhead_Triceps: { elbow: [0, 25, 105, 150], upperArm: [145, 180, 145, 180] },
    Band_Skull_Crusher: { elbow: [0, 22, 80, 120], upperArm: [80, 100, 80, 105] },
    Deadlift_with_Bands: { elbow: [0, 17, 0, 17], trunk: [-6, 6, 50, 80], knee: [0, 14, 65, 105] },
    Deadlift_with_Chains: { elbow: [0, 17, 0, 17], trunk: [-6, 6, 50, 80], knee: [0, 14, 65, 105] },
    Reverse_Band_Deadlift: { elbow: [0, 17, 0, 17], trunk: [-6, 6, 50, 80], knee: [0, 14, 65, 105] },
    Sumo_Deadlift_with_Bands: { knee: [0, 14, 70, 115], trunk: [-6, 6, 35, 65], elbow: [0, 17, 0, 17] },
    Sumo_Deadlift_with_Chains: { knee: [0, 14, 70, 115], trunk: [-6, 6, 35, 65], elbow: [0, 17, 0, 17] },
    Reverse_Band_Sumo_Deadlift: { knee: [0, 14, 70, 115], trunk: [-6, 6, 35, 65], elbow: [0, 17, 0, 17] },
    Rack_Pull_with_Bands: { elbow: [0, 17, 0, 17], trunk: [-6, 6, 25, 60], knee: [0, 14, 20, 60] },
    Squat_with_Bands: { knee: [0, 20, 100, 130], trunk: [-5, 8, 20, 45] },
    Squat_with_Chains: { knee: [0, 20, 100, 130], trunk: [-5, 8, 20, 45] },
    Reverse_Band_Power_Squat: { knee: [0, 25, 90, 125], trunk: [-5, 8, 30, 52] },
    Box_Squat_with_Bands: { knee: [0, 25, 75, 110], trunk: [-5, 12, 35, 58], shin: [-14, 3, 0, 26] },
    Box_Squat_with_Chains: { knee: [0, 25, 75, 110], trunk: [-5, 12, 35, 58], shin: [-14, 3, 0, 26] },
    Reverse_Band_Box_Squat: { knee: [0, 25, 75, 110], trunk: [-5, 12, 35, 58], shin: [-14, 3, 0, 26] },
    Speed_Box_Squat: { knee: [0, 25, 75, 110], trunk: [-5, 12, 35, 58], shin: [-14, 3, 0, 26] },
    Bench_Press_with_Chains: lying,
    Reverse_Band_Bench_Press: lying,
    Floor_Press_with_Chains: lying,
    Chain_Press: { elbow: [0, 26, 80, 95], trunk: [-92, -88, -92, -88] },
    Chain_Handle_Extension: { elbow: [0, 22, 80, 120], upperArm: [80, 100, 80, 105] },
    'Close-Grip_EZ-Bar_Curl_with_Band': curls,
    'Weighted_Sit-Ups_-_With_Bands': { trunk: [-112, -100, -5, 12], elbow: [100, 140, 100, 140] },
    Seated_Band_Hamstring_Curl: { knee: [0, 12, 90, 115], trunk: [-22, -5, -22, -5] },
    'Band_Assisted_Pull-Up': { elbow: [0, 15, 95, 150], trunk: [-32, -28, -32, -28] },
    // The last ones: Olympic lifts, straps, rings, balls and sleds.
    Cable_Wrist_Curl: { elbow: [116, 126, 117, 127], knee: [74, 84, 74, 84], trunk: [62, 72, 62, 72] },
    Wrist_Roller: { elbow: [0, 17, 13, 31], upperArm: [64, 82, 78, 96], knee: [20, 30, 20, 30], trunk: [-7, 3, -7, 3] },
    Plate_Pinch: { elbow: [0, 17, 1, 11], knee: [0, 20, 9, 19], trunk: [-5, 5, -5, 5] },
    Muscle_Up: { elbow: [14, 32, 127, 145], upperArm: [14, 32, 140, 158], knee: [31, 49, 47, 65], trunk: [-35, -17, 17, 35] },
    Inverted_Row_with_Straps: { elbow: [0, 17, 106, 124], knee: [0, 17, 4, 14], trunk: [-84, -66, -66, -48] },
    'Crunch_-_Legs_On_Exercise_Ball': { elbow: [134, 144, 134, 144], knee: [81, 91, 81, 91], trunk: [-99, -81, -81, -63] },
    Bosu_Ball_Cable_Crunch_With_Side_Bends: { elbow: [19, 29, 20, 30], upperArm: [6, 24, 36, 54], knee: [104, 114, 104, 114], trunk: [-93, -75, -55, -37] },
    Suspended_Reverse_Crunch: { elbow: [13, 23, 24, 34], upperArm: [58, 76, 136, 154], knee: [0, 17, 87, 105], trunk: [76, 94, 135, 153] },
    Exercise_Ball_Crunch: { elbow: [109, 119, 109, 119], knee: [46, 56, 46, 56], trunk: [-109, -91, -73, -55] },
    Gorilla_Chin_Crunch: { elbow: [31, 49, 103, 121], upperArm: [48, 66, 134, 152], knee: [79, 97, 95, 113], trunk: [-9, 1, -3, 7] },
    // The chest stays on the bench: only the pelvis rolls up.
    Smith_Machine_Hip_Raise: { knee: [15, 32, 15, 35], trunk: [-95, -85, -95, -85] },
    'Exercise_Ball_Pull-In': { elbow: [13, 23, 19, 29], upperArm: [64, 82, 123, 141], knee: [18, 36, 111, 129], trunk: [82, 100, 125, 143] },
    Suspended_Fallout: { elbow: [14, 24, 14, 24], upperArm: [79, 97, 151, 169], knee: [0, 17, 4, 14], trunk: [24, 42, 50, 68] },
    Weighted_Ball_Side_Bend: { elbow: [87, 97, 87, 97], knee: [0, 17, -1, 9], trunk: [-5, 5, -5, 5] },
    Spider_Crawl: { elbow: [87, 97, 87, 97], knee: [0, 17, 95, 113], trunk: [84, 94, 84, 94] },
    Cable_Judo_Flip: { elbow: [66, 84, 82, 100], upperArm: [17, 35, 50, 68], knee: [25, 43, 48, 66], trunk: [-3, 15, 61, 79] },
    Landmine_180s: { elbow: [15, 33, 82, 100], upperArm: [22, 40, 63, 81], knee: [17, 35, 54, 72], trunk: [2, 12, 11, 21] },
    Side_Jackknife: { elbow: [61, 79, 75, 93], knee: [0, 17, -2, 8], trunk: [-5, 5, -5, 5] },
    'Otis-Up': { elbow: [22, 40, 119, 137], upperArm: [33, 51, 138, 156], knee: [117, 127, 117, 127], trunk: [-95, -77, -17, 1] },
    Barbell_Rollout_from_Bench: { elbow: [14, 24, 14, 24], knee: [31, 49, 77, 95], trunk: [94, 104, 104, 114] },
    Cable_Russian_Twists: { elbow: [19, 29, 28, 38], knee: [73, 83, 73, 83], trunk: [-95, -85, -95, -85] },
    'Janda_Sit-Up': { elbow: [111, 121, 111, 121], knee: [117, 127, 117, 127], trunk: [-99, -81, -29, -11] },
    'Press_Sit-Up': { elbow: [28, 46, 117, 135], upperArm: [8, 26, 127, 145], knee: [75, 85, 75, 85], trunk: [-115, -97, -29, -11] },
    'Frog_Sit-Ups': { elbow: [111, 121, 111, 121], knee: [112, 122, 112, 122], trunk: [-99, -81, -69, -51] },
    'One-Arm_Medicine_Ball_Slam': { elbow: [18, 36, 96, 114], upperArm: [11, 29, 138, 156], knee: [43, 61, 69, 87], trunk: [-18, 0, 59, 77] },
    Spell_Caster: { elbow: [10, 28, 48, 66], knee: [37, 55, 57, 75], trunk: [7, 17, 7, 17] },
    Lying_High_Bench_Barbell_Curl: { elbow: [12, 30, 98, 116], upperArm: [69, 87, 89, 107], knee: [0, 17, -2, 8], trunk: [85, 95, 85, 95] },
    Reverse_Plate_Curls: { elbow: [0, 17, 105, 123], knee: [0, 20, 9, 19], trunk: [-5, 5, -5, 5] },
    Rocking_Standing_Calf_Raise: { elbow: [108, 118, 108, 118], knee: [0, 17, 14, 32], trunk: [-2, 8, -2, 8] },
    Smith_Machine_Reverse_Calf_Raises: { elbow: [108, 118, 108, 118], knee: [0, 19, 8, 18], trunk: [-3, 7, -3, 7] },
    Calf_Raise_On_A_Dumbbell: { elbow: [38, 56, 61, 79], knee: [0, 19, 8, 18], trunk: [-3, 7, -3, 7] },
    Balance_Board: { elbow: [0, 20, 9, 19], upperArm: [29, 47, 61, 79], knee: [34, 52, 50, 68], trunk: [4, 14, 4, 14] },
    Bodyweight_Flyes: { elbow: [0, 23, 24, 42], knee: [0, 17, 4, 14], trunk: [61, 71, 65, 75] },
    Front_Raise_And_Pullover: { elbow: [0, 23, 15, 25], upperArm: [10, 28, 152, 170], knee: [79, 89, 79, 89], trunk: [-95, -85, -95, -85] },
    Pushups_Close_and_Wide_Hand_Positions: { elbow: [0, 20, 117, 135], upperArm: [3, 21, 64, 82], knee: [0, 17, 11, 21], trunk: [65, 83, 79, 97] },
    'Push-Ups_With_Feet_On_An_Exercise_Ball': { elbow: [0, 17, 79, 97], knee: [0, 17, 4, 14], trunk: [89, 107, 101, 119] },
    'Clock_Push-Up': { elbow: [13, 31, 106, 124], knee: [0, 17, 4, 14], trunk: [66, 84, 80, 98] },
    'Suspended_Push-Up': { elbow: [12, 30, 122, 140], knee: [0, 17, 4, 14], trunk: [49, 67, 68, 86] },
    'Single-Arm_Push-Up': { elbow: [0, 17, 112, 130], upperArm: [10, 28, 49, 67], knee: [0, 17, 4, 14], trunk: [64, 82, 79, 97] },
    Push_Up_to_Side_Plank: { elbow: [0, 17, 103, 121], upperArm: [48, 66, 70, 88], knee: [0, 17, 4, 14], trunk: [-4, 14, 80, 98] },
    Cable_Iron_Cross: { elbow: [0, 17, 3, 13], upperArm: [6, 24, 86, 104], knee: [20, 30, 20, 30], trunk: [-3, 7, -3, 7] },
    Isometric_Wipers: { elbow: [0, 17, 107, 125], upperArm: [37, 55, 61, 79], knee: [0, 17, 5, 15], trunk: [80, 90, 80, 90] },
    Standing_Olympic_Plate_Hand_Squeeze: { elbow: [0, 17, 1, 11], knee: [0, 20, 9, 19], trunk: [-5, 5, -5, 5] },
    Finger_Curls: { elbow: [0, 17, 8, 26], knee: [0, 20, 9, 19], trunk: [-5, 5, -5, 5] },
    Wrist_Rotations_with_Straight_Bar: { elbow: [53, 71, 67, 85], knee: [0, 20, 9, 19], trunk: [-5, 5, -5, 5] },
    Dumbbell_Lying_Pronation: { elbow: [63, 73, 66, 76], knee: [0, 17, 1, 11], trunk: [85, 95, 85, 95] },
    Dumbbell_Lying_Supination: { elbow: [63, 81, 76, 94], knee: [35, 45, 35, 45], trunk: [-5, 5, -5, 5] },
    Downward_Facing_Balance: { elbow: [0, 17, 19, 37], knee: [0, 17, 74, 92], trunk: [88, 98, 93, 103] },
    Physioball_Hip_Bridge: { elbow: [73, 83, 73, 83], knee: [66, 84, 106, 124], trunk: [-100, -82, -69, -51] },
    Kneeling_Jump_Squat: { elbow: [108, 118, 108, 118], knee: [17, 35, 144, 162], trunk: [-5, 13, 29, 47] },
    Clean: { elbow: [0, 19, 132, 150], upperArm: [10, 28, 76, 94], knee: [0, 17, 114, 132], trunk: [-14, 4, 48, 66] },
    Dumbbell_Clean: { elbow: [0, 21, 134, 152], upperArm: [0, 18, 49, 67], knee: [0, 17, 103, 121], trunk: [-14, 4, 49, 67] },
    Ball_Leg_Curl: { elbow: [0, 18, 25, 43], knee: [0, 17, 101, 119], trunk: [-120, -102, -100, -82] },
    Platform_Hamstring_Slides: { elbow: [23, 33, 23, 33], knee: [0, 18, 128, 146], trunk: [-95, -85, -95, -85] },
    Prone_Manual_Hamstring: { elbow: [134, 144, 134, 144], knee: [0, 17, 95, 113], trunk: [85, 95, 85, 95] },
    Hanging_Bar_Good_Morning: { elbow: [108, 118, 108, 118], knee: [0, 20, 17, 27], trunk: [-9, 9, 69, 87] },
    Good_Morning_off_Pins: { elbow: [108, 118, 108, 118], knee: [0, 20, 17, 27], trunk: [-9, 9, 69, 87] },
    Smith_Machine_Hang_Power_Clean: { elbow: [0, 18, 127, 145], upperArm: [3, 21, 79, 97], knee: [0, 18, 54, 72], trunk: [-12, 6, 31, 49] },
    Hang_Snatch: { elbow: [0, 21, 93, 111], upperArm: [33, 51, 124, 142], knee: [0, 17, 112, 130], trunk: [-14, 4, 27, 45] },
    'Hang_Snatch_-_Below_Knees': { elbow: [0, 21, 93, 111], upperArm: [33, 51, 124, 142], knee: [0, 17, 112, 130], trunk: [-13, 5, 47, 65] },
    Muscle_Snatch: { elbow: [0, 21, 93, 111], upperArm: [33, 51, 124, 142], knee: [0, 17, 39, 57], trunk: [-14, 4, 27, 45] },
    Power_Clean: { elbow: [0, 19, 132, 150], upperArm: [10, 28, 75, 93], knee: [0, 17, 95, 113], trunk: [-14, 4, 48, 66] },
    Power_Clean_from_Blocks: { elbow: [0, 19, 132, 150], upperArm: [10, 28, 76, 94], knee: [0, 17, 61, 79], trunk: [-14, 4, 41, 59] },
    Power_Snatch: { elbow: [0, 21, 93, 111], upperArm: [33, 51, 124, 142], knee: [0, 17, 97, 115], trunk: [-14, 4, 55, 73] },
    Snatch_Pull: { elbow: [0, 21, 11, 21], upperArm: [33, 51, 52, 70], knee: [0, 17, 97, 115], trunk: [-14, 4, 55, 73] },
    Split_Snatch: { elbow: [0, 21, 93, 111], upperArm: [33, 51, 124, 142], knee: [0, 17, 97, 115], trunk: [-14, 4, 55, 73] },
    'One_Arm_Chin-Up': { elbow: [21, 39, 123, 141], upperArm: [9, 27, 111, 129], knee: [73, 83, 75, 85], trunk: [-35, -25, -35, -25] },
    Gironda_Sternum_Chins: { elbow: [20, 38, 114, 132], upperArm: [11, 29, 102, 120], knee: [0, 18, 9, 19], trunk: [-73, -55, -45, -27] },
    'Rocky_Pull-Ups_Pulldowns': { elbow: [0, 19, 101, 119], upperArm: [13, 31, 132, 150], knee: [69, 79, 73, 83], trunk: [-39, -21, -1, 17] },
    Side_To_Side_Chins: { elbow: [0, 21, 122, 140], upperArm: [33, 51, 116, 134], knee: [73, 83, 73, 83], trunk: [-35, -25, -35, -25] },
    'Full_Range-Of-Motion_Lat_Pulldown': { elbow: [0, 19, 111, 129], upperArm: [20, 38, 130, 148], knee: [76, 86, 76, 86], trunk: [-14, -4, -14, -4] },
    London_Bridges: { elbow: [30, 48, 90, 108], upperArm: [50, 68, 107, 125], knee: [0, 17, 5, 15], trunk: [-75, -57, -15, 3] },
    Kipping_Muscle_Up: { elbow: [14, 32, 127, 145], upperArm: [14, 32, 147, 165], knee: [13, 31, 47, 65], trunk: [-39, -21, 17, 35] },
    Bodyweight_Mid_Row: { elbow: [15, 33, 91, 109], upperArm: [49, 67, 62, 80], knee: [19, 29, 29, 39], trunk: [-97, -87, -97, -87] },
    'One-Arm_Long_Bar_Row': { elbow: [0, 21, 88, 106], upperArm: [1, 19, 46, 64], knee: [21, 31, 21, 31], trunk: [65, 75, 65, 75] },
    Sled_Row: { elbow: [39, 57, 102, 120], upperArm: [19, 37, 42, 60], knee: [35, 53, 65, 83], trunk: [9, 19, 9, 19] },
    Suspended_Row: { elbow: [16, 34, 125, 143], upperArm: [26, 44, 51, 69], knee: [0, 17, 4, 14], trunk: [-60, -42, -38, -20] },
    Rope_Climb: { elbow: [20, 38, 109, 127], upperArm: [61, 79, 158, 176], knee: [13, 31, 98, 116], trunk: [-2, 8, 4, 14] },
    Weighted_Ball_Hyperextension: { elbow: [128, 138, 128, 138], knee: [44, 54, 44, 54], trunk: [47, 65, 91, 109] },
    Clean_from_Blocks: { elbow: [0, 19, 132, 150], upperArm: [10, 28, 75, 93], knee: [0, 17, 114, 132], trunk: [-14, 4, 41, 59] },
    Clean_Pull: { elbow: [0, 19, 8, 18], upperArm: [10, 28, 38, 56], knee: [0, 17, 95, 113], trunk: [-14, 4, 48, 66] },
    Hang_Clean: { elbow: [0, 19, 132, 150], upperArm: [10, 28, 74, 92], knee: [0, 17, 114, 132], trunk: [-14, 4, 25, 43] },
    'Hang_Clean_-_Below_the_Knees': { elbow: [0, 19, 132, 150], upperArm: [10, 28, 75, 93], knee: [0, 17, 114, 132], trunk: [-14, 4, 41, 59] },
    Heaving_Snatch_Balance: { elbow: [0, 21, 91, 109], upperArm: [19, 37, 124, 142], knee: [0, 17, 112, 130], trunk: [-8, 10, 18, 36] },
    'One-Arm_Side_Deadlift': { elbow: [0, 21, 11, 21], upperArm: [13, 31, 38, 56], knee: [15, 33, 101, 119], trunk: [-7, 11, 41, 59] },
    Power_Jerk: { elbow: [0, 19, 135, 153], upperArm: [19, 37, 150, 168], knee: [9, 27, 51, 69], trunk: [-5, 5, 3, 13] },
    Power_Snatch_from_Blocks: { elbow: [0, 21, 93, 111], upperArm: [33, 51, 124, 142], knee: [0, 17, 62, 80], trunk: [-14, 4, 47, 65] },
    Frankenstein_Squat: { elbow: [0, 17, 0, 10], upperArm: [81, 99, 102, 120], knee: [0, 22, 116, 134], trunk: [-9, 9, 12, 30] },
    Jefferson_Squats: { elbow: [13, 23, 17, 27], knee: [24, 42, 105, 123], trunk: [10, 20, 15, 25] },
    Squat_with_Plate_Movers: { elbow: [108, 118, 108, 118], knee: [10, 28, 111, 129], trunk: [-4, 14, 23, 41] },
    Weighted_Squat: { elbow: [0, 17, 5, 15], knee: [0, 17, 101, 119], trunk: [-8, 10, 18, 36] },
    Weighted_Jump_Squat: { elbow: [108, 118, 108, 118], knee: [0, 17, 76, 94], trunk: [-8, 10, 15, 33] },
    Freehand_Jump_Squat: { elbow: [111, 121, 111, 121], knee: [0, 17, 103, 121], trunk: [-8, 10, 18, 36] },
    Jerk_Dip_Squat: { elbow: [139, 149, 139, 149], knee: [9, 27, 49, 67], trunk: [-4, 6, -4, 6] },
    Smith_Machine_Pistol_Squat: { elbow: [108, 118, 108, 118], knee: [13, 31, 105, 123], trunk: [-6, 12, 6, 24] },
    Snatch: { elbow: [0, 21, 93, 111], upperArm: [33, 51, 124, 142], knee: [0, 18, 112, 130], trunk: [-13, 5, 55, 73] },
    Snatch_Balance: { elbow: [0, 21, 91, 109], upperArm: [19, 37, 124, 142], knee: [15, 33, 112, 130], trunk: [-8, 10, 18, 36] },
    Snatch_from_Blocks: { elbow: [0, 21, 93, 111], upperArm: [33, 51, 124, 142], knee: [0, 17, 112, 130], trunk: [-13, 5, 47, 65] },
    Split_Clean: { elbow: [0, 19, 132, 150], upperArm: [10, 28, 76, 94], knee: [0, 17, 95, 113], trunk: [-14, 4, 48, 66] },
    Split_Jerk: { elbow: [0, 19, 135, 153], upperArm: [20, 38, 150, 168], knee: [9, 27, 48, 66], trunk: [-5, 5, -3, 7] },
    Suspended_Split_Squat: { elbow: [73, 83, 73, 83], knee: [31, 49, 97, 115], trunk: [0, 10, 9, 19] },
    Squat_Jerk: { elbow: [0, 19, 135, 153], upperArm: [21, 39, 150, 168], knee: [9, 27, 112, 130], trunk: [-9, 9, 18, 36] },
    'Single-Leg_High_Box_Squat': { elbow: [61, 71, 65, 75], upperArm: [24, 42, 109, 127], knee: [15, 33, 105, 123], trunk: [-7, 11, 16, 34] },
    Elevated_Back_Lunge: { elbow: [108, 118, 108, 118], knee: [0, 23, 116, 134], trunk: [-1, 9, 6, 16] },
    Lunge_Sprint: { elbow: [108, 118, 108, 118], knee: [31, 49, 101, 119], trunk: [-1, 9, -1, 9] },
    Sled_Overhead_Backward_Walk: { elbow: [0, 21, 18, 36], knee: [20, 38, 65, 83], trunk: [-1, 9, -1, 9] },
    Clean_and_Jerk: { elbow: [0, 19, 133, 151], upperArm: [10, 28, 149, 167], knee: [0, 18, 114, 132], trunk: [-12, 6, 48, 66] },
    Clean_and_Press: { elbow: [0, 19, 133, 151], upperArm: [8, 26, 149, 167], knee: [0, 20, 95, 113], trunk: [-13, 5, 48, 66] },
    Iron_Cross: { elbow: [0, 17, 4, 14], upperArm: [38, 56, 82, 100], knee: [16, 34, 30, 48], trunk: [-9, 9, 57, 75] },
    Battling_Ropes: { elbow: [44, 62, 64, 82], upperArm: [27, 45, 82, 100], knee: [64, 74, 70, 80], trunk: [22, 32, 22, 32] },
    Smith_Incline_Shoulder_Raise: { elbow: [17, 35, 39, 57], knee: [72, 82, 72, 82], trunk: [-55, -45, -55, -45] },
    Straight_Raises_on_Incline_Bench: { elbow: [0, 20, 11, 21], upperArm: [52, 70, 144, 162], knee: [0, 18, 7, 17], trunk: [45, 55, 45, 55] },
    Car_Drivers: { elbow: [11, 29, 34, 52], upperArm: [40, 58, 72, 90], knee: [19, 29, 19, 29], trunk: [-7, 3, -7, 3] },
    Jerk_Balance: { elbow: [0, 19, 135, 153], upperArm: [19, 37, 150, 168], knee: [0, 17, 46, 64], trunk: [-4, 6, -3, 7] },
    'Single-Arm_Linear_Jammer': { elbow: [11, 29, 141, 159], upperArm: [17, 35, 115, 133], knee: [0, 17, 48, 66], trunk: [2, 12, 9, 19] },
    Landmine_Linear_Jammer: { elbow: [19, 37, 129, 147], upperArm: [12, 30, 112, 130], knee: [0, 17, 85, 103], trunk: [2, 12, 10, 20] },
    Bradford_Rocky_Presses: { elbow: [28, 46, 108, 126], upperArm: [18, 36, 123, 141], knee: [71, 81, 71, 81], trunk: [-10, 0, -8, 2] },
    'Anti-Gravity_Press': { elbow: [10, 28, 100, 118], upperArm: [97, 115, 136, 154], knee: [0, 18, 7, 17], trunk: [45, 55, 45, 55] },
    Barbell_Incline_Shoulder_Raise: { elbow: [0, 23, 12, 22], knee: [72, 82, 72, 82], trunk: [-55, -45, -55, -45] },
    Dumbbell_Incline_Shoulder_Raise: { elbow: [17, 27, 17, 27], knee: [72, 82, 72, 82], trunk: [-55, -45, -55, -45] },
    Sled_Reverse_Flye: { elbow: [11, 29, 34, 52], upperArm: [45, 63, 76, 94], knee: [39, 57, 65, 83], trunk: [9, 19, 9, 19] },
    Cable_Seated_Lateral_Raise: { elbow: [14, 24, 18, 28], upperArm: [37, 55, 71, 89], knee: [70, 80, 70, 80], trunk: [60, 70, 60, 70] },
    Rack_Delivery: { elbow: [98, 116, 130, 148], upperArm: [13, 31, 86, 104], knee: [13, 23, 13, 23], trunk: [-4, 6, -4, 6] },
    'Smith_Machine_One-Arm_Upright_Row': { elbow: [11, 29, 129, 147], upperArm: [8, 26, 90, 108], knee: [0, 22, 11, 21], trunk: [-5, 5, -5, 5] },
    Clean_Shrug: { elbow: [0, 19, 8, 18], knee: [21, 31, 21, 31], trunk: [9, 19, 9, 19] },
    Snatch_Shrug: { elbow: [0, 22, 11, 21], knee: [21, 31, 21, 31], trunk: [9, 19, 9, 19] },
    'Calf-Machine_Shoulder_Shrug': { elbow: [0, 17, -1, 9], knee: [0, 22, 11, 21], trunk: [-5, 5, -5, 5] },
    Body_Tricep_Press: { elbow: [29, 47, 117, 135], upperArm: [45, 63, 64, 82], knee: [0, 22, 27, 45], trunk: [24, 42, 38, 56] },
    Standing_Towel_Triceps_Extension: { elbow: [0, 23, 105, 123], knee: [0, 20, 9, 19], trunk: [-5, 5, -5, 5] },
    'Body-Up': { elbow: [0, 17, 67, 85], upperArm: [66, 84, 84, 102], knee: [0, 17, 4, 14], trunk: [69, 79, 77, 87] },
    Sled_Overhead_Triceps_Extension: { elbow: [0, 19, 104, 122], knee: [32, 50, 60, 78], trunk: [8, 18, 8, 18] },
    'Close-Grip_Push-Up_off_of_a_Dumbbell': { elbow: [0, 17, 104, 122], upperArm: [-9, 9, 45, 63], knee: [0, 17, 4, 14], trunk: [50, 68, 66, 84] },
    One_Arm_Floor_Press: { elbow: [0, 22, 85, 103], upperArm: [36, 54, 67, 85], knee: [117, 127, 117, 127], trunk: [-95, -85, -95, -85] },
    Ring_Dips: { elbow: [14, 32, 101, 119], upperArm: [14, 32, 67, 85], knee: [35, 53, 47, 65], trunk: [-4, 14, 17, 35] },
    Board_Press: { elbow: [0, 17, 91, 109], upperArm: [48, 66, 77, 95], knee: [79, 89, 79, 89], trunk: [-95, -85, -95, -85] },
    'Decline_Close-Grip_Bench_To_Skull_Crusher': { elbow: [11, 29, 124, 142], upperArm: [-2, 16, 91, 109], knee: [75, 85, 75, 85], trunk: [-111, -101, -111, -101] },
  };
  const still = ['Zottman_Preacher_Curl', 'Standing_One-Arm_Dumbbell_Curl_Over_Incline_Bench', 'Standing_Inner-Biceps_Curl', 'Standing_Concentration_Curl', 'Seated_Dumbbell_Inner_Biceps_Curl', 'Flexor_Incline_Dumbbell_Curls', 'Incline_Inner_Biceps_Curl', 'Lying_Supine_Dumbbell_Curl', 'Barbell_Curls_Lying_Against_An_Incline', 'Seated_Close-Grip_Concentration_Barbell_Curl', 'Lying_Cable_Curl', 'Lying_Close-Grip_Bar_Curl_On_High_Pulley', 'Palms-Up_Barbell_Wrist_Curl_Over_A_Bench', 'Palms-Down_Wrist_Curl_Over_A_Bench', 'Palms-Up_Dumbbell_Wrist_Curl_Over_A_Bench', 'Palms-Down_Dumbbell_Wrist_Curl_Over_A_Bench', 'Seated_One-Arm_Dumbbell_Palms-Down_Wrist_Curl', 'Seated_One-Arm_Dumbbell_Palms-Up_Wrist_Curl', 'Seated_Two-Arm_Palms-Up_Low-Pulley_Wrist_Curl', 'Cable_Internal_Rotation', 'Lying_Close-Grip_Barbell_Triceps_Extension_Behind_The_Head', 'Lying_Close-Grip_Barbell_Triceps_Press_To_Chin', 'One_Arm_Pronated_Dumbbell_Triceps_Extension', 'One_Arm_Supinated_Dumbbell_Triceps_Extension', 'Dumbbell_Tricep_Extension_-Pronated_Grip', 'Seated_Bent-Over_One-Arm_Dumbbell_Triceps_Extension', 'Kneeling_Cable_Triceps_Extension', 'Cable_Incline_Triceps_Extension', 'Low_Cable_Triceps_Extension', 'Cable_Lying_Triceps_Extension',
    'EZ-Bar_Curl', 'Reverse_Barbell_Curl', 'Wide-Grip_Standing_Barbell_Curl', 'Close-Grip_Standing_Barbell_Curl', 'Dumbbell_Alternate_Bicep_Curl', 'Alternate_Hammer_Curl',
    'Standing_Dumbbell_Reverse_Curl', 'Zottman_Curl', 'Seated_Dumbbell_Curl', 'Incline_Hammer_Curls', 'Alternate_Incline_Dumbbell_Curl', 'Two-Arm_Dumbbell_Preacher_Curl',
    'Preacher_Hammer_Dumbbell_Curl', 'Reverse_Barbell_Preacher_Curls', 'Cable_Hammer_Curls_-_Rope_Attachment', 'Reverse_Cable_Curl', 'Reverse_Grip_Triceps_Pushdown', 'Triceps_Pushdown_-_V-Bar_Attachment',
    'Lying_Dumbbell_Tricep_Extension', 'Standing_Dumbbell_Triceps_Extension', 'Standing_Overhead_Barbell_Triceps_Extension', 'Seated_Triceps_Press', 'Standing_Bent-Over_Two-Arm_Dumbbell_Triceps_Extension',
    'Decline_EZ_Bar_Triceps_Extension', 'Cross_Body_Hammer_Curl', 'One_Arm_Dumbbell_Preacher_Curl', 'Machine_Preacher_Curls', 'Standing_One-Arm_Cable_Curl', 'Spider_Curl', 'Close-Grip_EZ_Bar_Curl', 'Concentration_Curls',
    'Overhead_Cable_Curl', 'Cable_Rope_Overhead_Triceps_Extension', 'Tricep_Dumbbell_Kickback', 'Cable_One_Arm_Tricep_Extension', 'Dumbbell_One-Arm_Triceps_Extension', 'External_Rotation_with_Cable',
    'Cable_Preacher_Curl', 'Machine_Bicep_Curl', 'High_Cable_Curls', 'Dumbbell_Prone_Incline_Curl', 'Machine_Triceps_Extension', 'Tate_Press', 'Standing_Low-Pulley_One-Arm_Triceps_Extension', 'Decline_Dumbbell_Triceps_Extension',
    'Incline_Barbell_Triceps_Extension', 'Standing_Bent-Over_One-Arm_Dumbbell_Triceps_Extension', 'Triceps_Overhead_Extension_with_Rope', 'Seated_Bent-Over_Two-Arm_Dumbbell_Triceps_Extension', 'External_Rotation',
    'Speed_Band_Overhead_Triceps', 'Band_Skull_Crusher', 'Chain_Handle_Extension', 'Close-Grip_EZ-Bar_Curl_with_Band', 'Kettlebell_Overhead_Triceps_Extension', 'External_Rotation_with_Band', 'Internal_Rotation_with_Band'];

  const lap = (id: string) => {
    const rig = createRig(meta), move = MOVES[id as keyof typeof MOVES];
    return Array.from({ length: 40 }, (_, i) => {
      const pose = move.pose(i * move.total / 40);
      rig.pose(pose);
      const of = (value: unknown, side: number) => (Array.isArray(value) ? value[side] : value);
      const hands = [0, 1].map((side) => { const at = rig.grip.clone(); if (side) at.x *= -1; return at.applyMatrix4(rig.held[side]).applyMatrix4(rig.root); });
      const missed = hands.map((hand, side) => { const to = of(pose.arm, side)?.world; return to ? Math.hypot(hand.x - to.at[0] - (side ? -to.width : to.width), hand.y - to.at[1], hand.z - to.at[2]) : 0; });
      // How far a foot that should stand flat is from its place.
      const adrift = rig.ankles.map((at: { x: number; y: number; z: number }, side: number) => { const foot = of(pose.foot, side); return foot && !foot.heel ? Math.hypot(at.x - (side ? -foot.x : foot.x), at.y - .075 - (foot.y ?? 0), at.z - foot.z) : 0; });
      return { ...rig.info, handZ: hands[0].z, missed: Math.max(...missed), adrift: Math.max(...adrift), sole: Math.min(...rig.ankles.map((at: { y: number }) => at.y)) } as unknown as Record<string, number>;
    });
  };

  it.each(Object.entries(VARIANTS))('%s: range and reach', (id, limits) => {
    const all = lap(id);
    for (const [key, [a, b, c, d]] of Object.entries(limits)) {
      // An arm that hangs does not point ahead nor aside.
      const values = all.filter((at) => key !== 'sweep' || at.upperArm > 45).map((at) => at[key]), low = Math.min(...values), high = Math.max(...values);
      expect([key, low >= a && low <= b, high >= c && high <= d, `${low.toFixed(1)} to ${high.toFixed(1)}`]).toEqual([key, true, true, expect.any(String)]);
    }
    expect(Math.max(...all.map((at) => at.missed))).toBeLessThan(.006);
    expect(Math.max(...all.map((at) => at.adrift))).toBeLessThan(.016);
    // An open hand on the floor bends all the way back; round a bar on the back, as much as in the squat. A palm under a ball, nearly as much.
    expect(Math.max(...all.map((at) => at.wrist ?? 0))).toBeLessThan(/Push-?_?[Uu]p|Bench_Dip|Glute_Kickback|Floor_Glute-Ham|Suspended_Reverse_Crunch|Ball_Pull-In|Spider_Crawl|Isometric_Wipers|Facing_Balance|Body-Up/.test(id) ? 115 : /Open_Palm/.test(id) ? 80 : 60);
    expect(Math.min(...all.map((at) => at.sole))).toBeGreaterThan(.03);
  });

  it.each(still)('%s: the upper arm does not move', (id) => {
    const values = lap(id).map((at) => at.upperArm);
    expect(Math.max(...values) - Math.min(...values)).toBeLessThan(11);
  });

  it.each(['Smith_Machine_Bench_Press', 'Smith_Machine_Close-Grip_Bench_Press', 'Smith_Machine_Incline_Bench_Press', 'Smith_Machine_Squat', 'Smith_Machine_Bent_Over_Row',
    'Smith_Machine_Overhead_Shoulder_Press', 'Smith_Machine_Calf_Raise', 'Smith_Machine_Decline_Press', 'Smith_Machine_Upright_Row', 'Smith_Machine_Behind_the_Back_Shrug', 'Smith_Machine_Stiff-Legged_Deadlift', 'Smith_Single-Leg_Split_Squat', 'Chair_Squat'])('%s: the bar only goes up and down, as its rails let it', (id) => {
    const depths = lap(id).map((at) => at.handZ);
    expect(Math.max(...depths) - Math.min(...depths)).toBeLessThan(.02);
  });

  it('dead bug: one leg stretches while the other one waits', () => {
    const rig = createRig(meta), move = MOVES.Dead_Bug;
    for (let i = 0; i < 40; i++) { rig.pose(move.pose(i * move.total / 40)); expect(Math.max(rig.info.hip, rig.info.right.hip)).toBeGreaterThan(85); }
  });

  it('wrist curls: the forearms stay on the thighs and only the hands move', () => {
    for (const id of ['Seated_Palm-Up_Barbell_Wrist_Curl', 'Seated_Palms-Down_Barbell_Wrist_Curl', ...still.filter((name) => /Wrist_Curl/.test(name))]) {
      const all = lap(id), spread = (key: string) => Math.max(...all.map((at) => at[key])) - Math.min(...all.map((at) => at[key]));
      expect(spread('elbow')).toBeLessThan(3);
      expect(spread('upperArm')).toBeLessThan(3);
      expect(spread('wrist')).toBeGreaterThan(20);
    }
  });

  it('alternating curls: one arm works while the other one waits', () => {
    for (const id of ['Dumbbell_Alternate_Bicep_Curl', 'Alternate_Hammer_Curl', 'Alternate_Incline_Dumbbell_Curl']) {
      const rig = createRig(meta), move = MOVES[id as keyof typeof MOVES];
      for (let i = 0; i < 40; i++) {
        rig.pose(move.pose(i * move.total / 40));
        expect(Math.min(rig.info.elbow, rig.info.right.elbow)).toBeLessThan(30);
      }
    }
  });
});

// The recorder keeps every exercise's gear on the same stage and only shows its own.
describe('gear on a shared stage', () => {
  it('nothing of an exercise stays in sight once it is hidden', () => {
    const left: string[] = [];
    // The grips draw their pattern on a canvas, which does not matter here.
    const pen = new Proxy({}, { get: () => () => undefined, set: () => true });
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => pen }) });
    for (const [id, move] of Object.entries(MOVES) as [string, { gear: (fig: unknown) => { show: (on: boolean) => void } }][]) {
      const room = new THREE.Group(), chest = new THREE.Group(), root = new THREE.Group();
      root.add(chest);
      const held = [0, 1].map(() => new THREE.Group()), points = () => [0, 1].map(() => new THREE.Vector3());
      const fig = { room, root, chest, held, grip: new THREE.Vector3(), across: new THREE.Vector3(1, 0, 0), info: {}, ankles: points(), knees: points() };
      move.gear(fig).show(false);
      let seen = 0;
      for (const place of [room, chest, ...held]) place.traverseVisible((part) => { if ((part as THREE.Mesh).isMesh) seen++; });
      if (seen) left.push(id);
    }
    vi.unstubAllGlobals();
    expect(left).toEqual([]);
  }, 60000);
});
