// Shoulder raises and presses on benches, with one arm and by turns.
import { bench, cableHandle, dumbbells, heavyDumbbell, placed, post, raisedBench, together as all } from '../gear.js';
import { aimed, oneSide } from './aim.js';
import { arc, flatReverseFly, reverseFly } from './fly.js';
import { together } from './front-raise.js';
import { lateralRaise } from './lateral-raise.js';
import { overheadRaise } from './raises.js';
import { row } from './row.js';
import { alternatePress, palmsInPress, standingPress } from './seated-press.js';
import { DEG, mix, track } from './timing.js';
import { fromHips } from './trunk.js';
import { dumbbellUprightRow } from './upright-row.js';

const raise = track([[1.15, 1, .95], [1, 1], [1.7, 0, 1.05], [.45, 0]]), raiseEffort = track([[.9, .85], [.3, 1], [.95, 1], [1.7, .25], [.45, .1]]), raiseAir = track([[1.2, 0], [.9, 0], [1.75, 1], [.45, .9]]);
const life = (t) => ({ breath: raiseAir.at(t), heat: raiseEffort.at(t) });
const drawn = (k, z = [.012, -.020]) => [mix(.002, -.012, k), 0, mix(...z, k)];

// Upper arms level like a scarecrow's: the forearms turn up, and then the press.
const cuban = track([[1.10, 1, 1], [.20, 1], [.95, 2, .95], [.35, 2], [1.0, 1, 1], [.15, 1], [1.15, 0, 1], [.40, 0]]);
const cubanEffort = track([[.9, .85], [.5, .9], [.6, 1], [.6, .6], [1.0, .6], [.6, .5], [1.10, .45]]), cubanAir = track([[2.2, 0], [.40, 0], [2.3, 1], [.40, .9]]);
const LEVEL = 1.392, BENT = [.412, LEVEL, .010];
export const cubanPress = {
  total: cuban.total,
  views: { front: { yaw: .45, y: 1.10, d: 5.8 }, back: { yaw: Math.PI - .45, y: 1.10, d: 5.8 } },
  gear: dumbbells,
  pose(t) {
    const s = cuban.at(t), turn = Math.min(1, s), k = Math.max(0, s - 1), a = mix(4, 178, turn) * DEG, hand = aimed(BENT, [0, -Math.cos(a), Math.sin(a)], .322, {});
    return {
      move: [0, -.010, 0],
      arm: { bar: { at: [0, mix(hand.at[1], 2.000, k), mix(hand.at[2], .020, k)], width: mix(hand.width, .185, k ** 1.2), tip: hand.tip, pole: [1, mix(0, -.8, k), mix(-.02, .2, k)] } },
      girdle: [0, mix(.004, .024, k), 0], foot: { x: .15, z: 0, toes: 10, knees: 10 }, breath: cubanAir.at(t), heat: cubanEffort.at(t),
    };
  },
};

// Straight arms with dumbbells from the thighs to over the head.
export const dumbbellOverheadRaise = { ...overheadRaise, gear: dumbbells, pose(t) { const pose = overheadRaise.pose(t); return { ...pose, arm: { world: { ...pose.arm.world, width: .172, spin: 6 } } }; } };

// One dumbbell held by its head with both hands, over a wide stance.
const both = together((fig) => heavyDumbbell(fig), (k) => {
  const angle = mix(10, 104, k) * DEG;
  return { bar: { at: [0, 1.390 + .010 * k - .556 * Math.cos(angle), .004 + .556 * Math.sin(angle)], width: .042, tip: 180 - angle / DEG, spin: 90, pole: [1, mix(0, -.5, k), mix(-1, -.1, k)] } };
});
export const singleDumbbellRaise = { ...both, pose: (t) => ({ ...both.pose(t), move: [0, -.050, 0], foot: { x: .300, z: 0, toes: 20, knees: 20 } }) };

// On its right side over a raised bench that lies across: from the navel to the ceiling.
const TILT = 50, up = [Math.cos(TILT * DEG), -Math.sin(TILT * DEG)], down = [-Math.sin(TILT * DEG), -Math.cos(TILT * DEG)], LIES = [.60, 0], onPad = (along) => [0, 1].map((i) => LIES[i] + up[i] * along + down[i] * .222);
const S = [.166, 1.392, .002];
export const inclineSideRaise = {
  total: raise.total, only: 'left',
  views: { front: { yaw: .10, y: .78, d: 5.2, up: .55, x: -.10 }, back: { yaw: Math.PI - .10, y: .78, d: 5.2, up: .70, x: -.10 } },
  ground: [1.6, .9, 0],
  gear: (fig) => all(raisedBench(placed(fig, { turn: 90 }), { lean: TILT, middle: onPad(.34), length: .72, seat: { top: .43, from: -.10, to: .30 } }), dumbbells(fig, { sides: [0] })),
  pose(t) {
    const k = raise.at(t), a = mix(-58, 84, k) * DEG, high = mix(-.62, .16, k), flat = Math.sqrt(1 - high * high);
    return {
      body: { at: [LIES[1], LIES[0], 0], pitch: 0, roll: -TILT }, bend: -3,
      arm: [{ bar: aimed(S, [Math.sin(a) * flat, high, Math.cos(a) * flat], .574, { spin: mix(80, 0, k), pole: [.4, -1, mix(-.2, -1, k)] }) }, { bar: { at: [0, 1.585, .020], width: .130, tip: -10, lean: -20, spin: 92, pole: [.25, 1, .9] } }],
      girdle: [[0, 0, mix(.012, -.006, k)], [-.010, .030, .010]],
      foot: [{ x: .420, z: .10, toes: 6, knees: 10 }, { x: -.300, z: .20, toes: -4, knees: -8 }],
      ...life(t),
    };
  },
};

// Face down on a flat bench, one arm; the other hand holds the leg of the bench.
export const proneOneRaise = oneSide({ ...flatReverseFly, total: raise.total, pose(t) { const k = raise.at(t), girdle = drawn(k); return { ...flatReverseFly.pose(0), arm: arc(mix(1, 86, k), { reach: .568, low: .02, girdle }), girdle, ...life(t) }; } }, {
  gear: (fig) => all(bench(fig, { top: .66, from: -1.12, to: .10 }), dumbbells(fig, { sides: [0] })),
  other: { world: { at: [0, .390, -.060], width: .044, tip: 200, spin: 88, pole: [1, -.3, -.4] } },
});

// Standing, one arm, the other hand on the top of a raised bench.
export const oneArmPalmsIn = oneSide(palmsInPress, {
  gear: (fig) => all(dumbbells(fig, { sides: [0] }), raisedBench(placed(fig, { at: [-.400, 0, 0] }), { lean: 32, middle: [.700, .220], length: .66, seat: { top: .44, from: .34, to: .70 } })),
  other: { world: { at: [0, 1.018, .050], width: .400, tip: 140, spin: 4, pole: [1, -.2, -.7] } },
});

// Face down on a bench raised by `90 - pitch` degrees.
const LOW = [.62, .16], along = (at, pitch) => { const [y, z] = fromHips(at, pitch); return [LOW[0] + y, LOW[1] + z]; };
const prone = (pitch, { end = 86, rise = 0, turned = null } = {}) => ({
  total: raise.total,
  views: { back: { yaw: Math.PI - .60, y: .62, d: 5.0, up: 1.1, z: .10 }, front: { yaw: .80, y: .62, d: 5.0, up: .5, z: .14 } },
  ground: [1.0, 1.6, .05],
  gear: (fig) => all(raisedBench(fig, { lean: -pitch, middle: along([1.17, .178], pitch), length: .60 }), dumbbells(fig)),
  pose(t) {
    const k = raise.at(t), girdle = drawn(raise.at(t + .06));
    return { ...reverseFly.pose(0), body: { at: [0, ...LOW], pitch }, neck: -14, arm: arc(mix(1, end, k), { reach: .574, low: .02, girdle, rise: rise * k, ...(turned ? { spin: mix(...turned, k) } : {}) }), girdle, ...life(t) };
  },
});
export const lyingRearRaise = prone(75);
export const lyingOneRearRaise = oneSide(lyingRearRaise, {
  gear: (fig) => all(raisedBench(fig, { lean: -75, middle: along([1.17, .178], 75), length: .60 }), dumbbells(fig, { sides: [0] })),
  other: { world: { at: [0, .360, .490], width: .044, tip: 196, spin: 88, pole: [1, -.2, -.4] } },
});
export const turningReverseFly = prone(60, { end: 80, rise: 22, turned: [0, 90] });

// Bent over with the forehead on the top of a raised bench.
const FOLD = 78, HIPS = [.822, -.275], brow = (() => { const [y, z] = fromHips([1.640, .105], FOLD); return [HIPS[0] + y, HIPS[1] + z]; })(), SLOPE = 38;
const EDGE = [brow[0] - .030, brow[1] + .030], MIDDLE = [EDGE[0] - .32 * Math.cos(SLOPE * DEG), EDGE[1] + .32 * Math.sin(SLOPE * DEG)];
export const browReverseFly = {
  total: raise.total,
  views: { back: { yaw: Math.PI - .62, y: .74, d: 5.2, up: .75, z: .16 }, front: { yaw: .62, y: .74, d: 5.2, up: .45, z: .16 } },
  ground: [1.1, 1.4, .20],
  gear: (fig) => all(raisedBench(fig, { lean: SLOPE, middle: MIDDLE, length: .64, seat: { top: .43, from: MIDDLE[1] + .20, to: MIDDLE[1] + .52 } }), dumbbells(fig)),
  pose(t) {
    const k = raise.at(t), girdle = drawn(k);
    return { ...row.pose(0), body: { at: [0, ...HIPS], pitch: FOLD }, neck: 6, arm: arc(mix(2, 86, k), { reach: .570, low: .015, girdle }), girdle, bulge: 0, foot: { x: .150, z: 0, toes: 10, knees: 9 }, ...life(t) };
  },
};

// Close to the body almost to the chin.
export const closeDumbbellRaise = { ...dumbbellUprightRow, pose(t) { const pose = dumbbellUprightRow.pose(t), k = (pose.arm.world.at[1] - .822) / .530; return { ...pose, arm: { world: { ...pose.arm.world, width: mix(.215, .205, k), spin: mix(20, 0, k) } } }; } };

// One and then the other, with the trunk leaning away from the arm that goes up.
export const seeSawPress = {
  ...alternatePress,
  views: { front: { yaw: .40, y: 1.06, d: 5.8 }, back: { yaw: Math.PI - .40, y: 1.06, d: 5.8 } },
  pose(t) {
    const pose = alternatePress.pose(t), [left, right] = pose.arm.map(({ world }) => (world.at[1] - 1.530) / .469), hand = (k) => ({ bar: { at: [0, mix(1.530, 1.980, k), mix(.060, .020, k)], width: mix(.330, .300, k), tip: -2, lean: 10 * k, spin: 60, pole: [.95, -1, mix(.4, .35, k)] } });
    return { ...pose, bend: 17 * (right - left), neck: 0, arm: [hand(left), hand(right)] };
  },
};

// Sitting with the pulley at its left: the forearm swings in across the abdomen.
const SEAT = .46, HINGE = [.212, 1.119, .004], PULLEY = [.86, SEAT + .092 + 1.135 - .893, .16];
export const internalRotation = {
  ...lateralRaise, total: raise.total, only: 'left',
  views: { front: { yaw: .30, y: .80, d: 4.6, up: .25, x: .12, z: .10 }, back: { yaw: Math.PI - .40, y: .78, d: 5.1, up: .35, x: .14 } },
  ground: [1.2, 1.1, 0],
  gear: (fig) => all(bench(fig, { top: SEAT, from: -.90, to: .14 }), post(fig, { at: [PULLEY[0] + .02, PULLEY[2]], height: 1.25 }), cableHandle(fig, { pulley: PULLEY })),
  pose(t) {
    const k = raise.at(t), turn = mix(52, -50, k) * DEG;
    return {
      body: { at: [0, SEAT + .092, 0], pitch: 0 }, neck: 2,
      arm: [{ bar: aimed([HINGE[0] - .024 * Math.cos(turn), HINGE[1], HINGE[2] + .024 * Math.sin(turn)], [Math.sin(turn), .06, Math.cos(turn)], .322, { spin: 90, pole: [.18, -1, 0] }) }, { world: { at: [0, .625, .290], width: .150, tip: 108, spin: 6, pole: [1, 0, -.6] } }],
      girdle: [[0, 0, mix(-.006, .006, k)], [0, 0, 0]], foot: { x: .16, z: .40, toes: 10, knees: 9 }, ...life(t),
    };
  },
};
