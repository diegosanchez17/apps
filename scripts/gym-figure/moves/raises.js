// Raises that change direction or lean, and what the shoulder does upside down or lying on its side.
import { barbell, bench, cableHandle, dumbbells, lowPulley, post, together } from '../gear.js';
import { wall } from '../machines.js';
import { aimed } from './aim.js';
import { arc } from './fly.js';
import { lateralRaise } from './lateral-raise.js';
import { row } from './row.js';
import { DEG, mix, track } from './timing.js';
import { fromHips } from './trunk.js';

const REACH = .576, STAND = { move: [0, -.008, 0], foot: { x: .12, z: 0, toes: 9, knees: 8 } };
// `up` degrees from hanging, `aside` from straight ahead; the palm looks down when the arm is level.
const pointing = (up, aside, girdle) => {
  const [u, a] = [up * DEG, aside * DEG], hand = aimed([.166 + girdle[0], 1.396 + girdle[1], .002 + girdle[2]], [Math.sin(u) * Math.sin(a), -Math.cos(u), Math.sin(u) * Math.cos(a)], REACH);
  return { bar: { ...hand, spin: hand.tip - 90, pole: [mix(.5, .2, a / 1.5), mix(-.1, -.6, Math.sin(u)), -1] } };
};
const raising = (total, direction, effort, air) => ({
  total,
  views: { front: { yaw: .62, y: .92, d: 5.0, z: .05 }, back: { yaw: Math.PI - .55, y: .92, d: 5.0, z: .05 } },
  gear: dumbbells,
  pose(t) {
    const [up, aside] = direction(t), level = up / 88, girdle = [0, .011 * level, .004 * level * (1 - aside / 80)];
    return { ...STAND, arm: pointing(up, aside, girdle), girdle, breath: air.at(t), heat: effort.at(t) };
  },
});

// One to the front, the next one to the sides.
const HANGS = 7, LEVEL = 88, lift = track([[1.2, 1, .97], [.5, 1], [1.6, 0, 1.03], [.45, 0]]);
const liftEffort = track([[.9, .85], [.35, 1], [.45, 1], [1.6, .25], [.45, .15]]), liftAir = track([[1.2, 0], [.45, 0], [1.65, 1], [.45, .9]]);
const LAP = lift.total, twice = (curve) => ({ at: (t) => curve.at(t % LAP) });
export const alternateRaise = raising(LAP * 2, (t) => [mix(HANGS, LEVEL, lift.at(t % LAP)), t % (LAP * 2) < LAP ? 9 : 80], twice(liftEffort), twice(liftAir));

// Up ahead, open to the sides at that height, and down.
const high = track([[1.2, 1, .97], [1.75, 1], [1.5, 0, 1.03], [.45, 0]]), aside = track([[1.35, 0], [1.2, 1, 1], [1.7, 1], [.5, 0], [.15, 0]]);
export const frontToSide = raising(high.total, (t) => [mix(HANGS, LEVEL, high.at(t)), mix(9, 80, aside.at(t))],
  track([[.9, .85], [.35, 1], [1.7, 1], [1.5, .25], [.45, .15]]), track([[1.2, 0], [1.3, .15], [.35, .2], [1.6, 1], [.45, .9]]));

// Straight arms from the thighs to over the head.
export const overheadRaise = {
  total: LAP,
  views: { front: { yaw: .85, y: 1.12, d: 6.5, z: .06 }, back: { yaw: Math.PI - .75, y: 1.12, d: 6.5, z: .06 } },
  gear: (fig) => barbell(fig),
  pose(t) {
    const k = lift.at(t), angle = mix(12, 174, k) * DEG, past = Math.max(0, k * 2 - 1);
    return {
      ...STAND,
      neck: -4 * Math.sin(Math.PI * k),
      arm: { world: { at: [0, 1.388 + .024 * past - .578 * Math.cos(angle), .004 + .578 * Math.sin(angle)], width: .150, tip: 180 - angle / DEG, pole: [mix(1, .8, k), mix(0, -.4, k), mix(-1, .8, past)] } },
      girdle: [-.006 * past, .024 * past, .006 * Math.sin(Math.PI * k)],
      breath: liftAir.at(t),
      heat: liftEffort.at(t),
    };
  },
};

// Leaning towards the arm that works, the other hand on a post.
const TILT = 12, HOLDS = -.60;
export const leaningRaise = {
  ...lateralRaise,
  only: 'left',
  views: { front: { yaw: .36, y: .92, d: 5.2, x: -.02 }, back: { yaw: Math.PI - .36, y: .92, d: 5.2, x: -.02 } },
  ground: [1.2, .7, 0],
  gear: (fig) => together(post(fig, { at: [HOLDS, .06], height: 1.45 }), dumbbells(fig, { sides: [0] })),
  pose(t) {
    const pose = lateralRaise.pose(t), k = (pose.arm.out - 3) / 77;
    return {
      ...pose,
      move: undefined,
      body: { at: [-.030, .860, -.010], pitch: 0, roll: TILT },
      look: -4,
      arm: [{ ...pose.arm, out: mix(13, 96, k), raise: mix(3, 9, k) }, { world: { at: [0, 1.17, .060], width: -HOLDS - .012, tip: 90, lean: 62, spin: 90, pole: [.2, -1, -.4] } }],
      girdle: [pose.girdle, [0, 0, .004]],
      foot: [{ x: -.055, z: 0, toes: 9, knees: 8 }, { x: .300, z: 0, toes: 9, knees: 8 }],
    };
  },
};

// Bent over, with the cable passing under the chest from the other side.
const BENT = fromHips([1.398, 0], 72, -2), OVER = -.275 + BENT[1], FROM = [-.86, .10, OVER + .02];
export const lowPulleyReverse = {
  ...lateralRaise,
  only: 'left',
  views: { back: { yaw: Math.PI - .62, y: .74, d: 4.9, up: .55, z: .06 }, front: { yaw: .55, y: .74, d: 4.9, up: .35, z: .10 } },
  ground: [1.3, 1.0, .10],
  gear: (fig) => together(lowPulley(fig, { at: FROM, facing: 90 }), cableHandle(fig, { pulley: [FROM[0], .13, FROM[2]] })),
  pose(t) {
    const pose = lateralRaise.pose(t), k = (pose.arm.out - 3) / 77, girdle = [mix(.004, -.012, k), 0, mix(.012, -.018, k)];
    return {
      ...row.pose(0),
      neck: -20,
      arm: [arc(mix(-10, 86, k), { reach: .568, low: .015, girdle, rise: 6 }), { world: { at: [0, .600, -.020], width: .145, tip: 180, lean: -14, spin: 8, pole: [1, -.1, -.6] } }],
      girdle: [girdle, [0, 0, .004]],
      bulge: 0,
      foot: { x: .18, z: 0, toes: 12, knees: 11 },
      breath: pose.breath,
      heat: pose.heat,
    };
  },
};

// Lying on the right side: the left forearm turns up from level, with the elbow still against the trunk.
const FLAT = .46, FLANK = FLAT + .172, HINGE = [.212, 1.119, .004];
export const lyingRotation = {
  ...lateralRaise,
  only: 'left',
  views: { front: { yaw: -.20, y: .62, d: 5.2, up: .85, x: .03 }, back: { yaw: Math.PI + .20, y: .62, d: 5.2, up: 1.0, x: .03 } },
  ground: [1.8, .9, 0],
  gear: (fig) => together(bench(fig, { top: FLAT, from: -.98, to: .42, across: 0 }), dumbbells(fig, { sides: [0] })),
  pose(t) {
    const pose = lateralRaise.pose(t), k = (pose.arm.out - 3) / 77, turn = mix(-2, 78, k) * DEG;
    return {
      ...pose,
      move: undefined,
      body: { at: [0, FLANK, -.02], pitch: 0, roll: -90 },
      bend: -4,
      neck: 0,
      arm: [
        { bar: aimed([HINGE[0] - .024 * Math.cos(turn), HINGE[1], HINGE[2] + .024 * Math.sin(turn)], [Math.sin(turn), .27, Math.cos(turn)], .322, { spin: 90, pole: [.18, -1, 0] }) },
        { bar: { at: [0, 1.585, .020], width: .130, tip: -10, lean: -20, spin: 92, pole: [.25, 1, .9] } },
      ],
      girdle: [[0, 0, mix(.004, -.008, k)], [-.010, .030, .010]],
      foot: null,
      leg: [{ hip: 26, knee: 40, ankle: 26, out: -3 }, { hip: 20, knee: 34, ankle: 26, out: 1 }],
    };
  },
};

// Upside down, the chest and the toes to the wall: the head comes down almost to the floor.
const down = track([[1.9, 1, 1], [.25, 1], [1.35, 0, .97], [.75, 0]]);
const push = track([[1.6, .6], [.5, 1], [.8, 1], [.6, .6], [.75, .5]]), pushAir = track([[1.9, 1], [.3, 1], [1.3, 0], [.75, .2]]);
const STEEP = 174, HIGHEST = .528, LOWEST = .372, WALL = -.30;
export const handstandPushUp = {
  total: down.total,
  views: { front: { yaw: .95, y: .92, d: 5.6, up: .1, z: -.10 } },
  ground: [1.0, 1.0, -.05],
  gear: (fig) => wall(fig, { z: WALL, width: 1.3, height: 2.05 }),
  pose(t) {
    const k = down.at(t), [y, z] = fromHips([1.398, 0], STEEP);
    return {
      open: true,
      body: { at: [0, mix(HIGHEST, LOWEST, k) - y, -z], pitch: STEEP },
      neck: -14,
      arm: { world: { at: [0, -.010, mix(.075, .075, k)], width: .270, tip: 90, spin: 4, lean: 6, pole: [.75, .2, mix(.8, 1, k)] } },
      girdle: [0, mix(.026, .004, k), 0],
      leg: { hip: 2, knee: 3, ankle: 46, out: 0 },
      breath: pushAir.at(t),
      heat: push.at(t),
    };
  },
};
