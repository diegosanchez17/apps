// The recorded figure: every muscle of the app has its piece, every movement loops, and what reaches the app is light.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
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
  };
  const still = ['EZ-Bar_Curl', 'Reverse_Barbell_Curl', 'Wide-Grip_Standing_Barbell_Curl', 'Close-Grip_Standing_Barbell_Curl', 'Dumbbell_Alternate_Bicep_Curl', 'Alternate_Hammer_Curl',
    'Standing_Dumbbell_Reverse_Curl', 'Zottman_Curl', 'Seated_Dumbbell_Curl', 'Incline_Hammer_Curls', 'Alternate_Incline_Dumbbell_Curl', 'Two-Arm_Dumbbell_Preacher_Curl',
    'Preacher_Hammer_Dumbbell_Curl', 'Reverse_Barbell_Preacher_Curls', 'Cable_Hammer_Curls_-_Rope_Attachment', 'Reverse_Cable_Curl', 'Reverse_Grip_Triceps_Pushdown', 'Triceps_Pushdown_-_V-Bar_Attachment',
    'Lying_Dumbbell_Tricep_Extension', 'Standing_Dumbbell_Triceps_Extension', 'Standing_Overhead_Barbell_Triceps_Extension', 'Seated_Triceps_Press', 'Standing_Bent-Over_Two-Arm_Dumbbell_Triceps_Extension'];

  const lap = (id: string) => {
    const rig = createRig(meta), move = MOVES[id as keyof typeof MOVES];
    return Array.from({ length: 40 }, (_, i) => {
      const pose = move.pose(i * move.total / 40);
      rig.pose(pose);
      const hand = rig.grip.clone().applyMatrix4(rig.held[0]).applyMatrix4(rig.root);
      const arm = Array.isArray(pose.arm) ? pose.arm[0] : pose.arm, to = arm?.world;
      return { ...rig.info, missed: to ? Math.hypot(hand.x - to.width - to.at[0], hand.y - to.at[1], hand.z - to.at[2]) : 0, sole: Math.min(...rig.ankles.map((at: { y: number }) => at.y)) } as unknown as Record<string, number>;
    });
  };

  it.each(Object.entries(VARIANTS))('%s: range and reach', (id, limits) => {
    const all = lap(id);
    for (const [key, [a, b, c, d]] of Object.entries(limits)) {
      const values = all.map((at) => at[key]), low = Math.min(...values), high = Math.max(...values);
      expect([key, low >= a && low <= b, high >= c && high <= d, `${low.toFixed(1)} to ${high.toFixed(1)}`]).toEqual([key, true, true, expect.any(String)]);
    }
    expect(Math.max(...all.map((at) => at.missed))).toBeLessThan(.006);
    // An open hand on the floor bends all the way back; round a bar on the back, as much as in the squat.
    expect(Math.max(...all.map((at) => at.wrist ?? 0))).toBeLessThan(id.startsWith('Push-Up') ? 112 : 60);
    expect(Math.min(...all.map((at) => at.sole))).toBeGreaterThan(.03);
  });

  it.each(still)('%s: the upper arm does not move', (id) => {
    const values = lap(id).map((at) => at.upperArm);
    expect(Math.max(...values) - Math.min(...values)).toBeLessThan(11);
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
