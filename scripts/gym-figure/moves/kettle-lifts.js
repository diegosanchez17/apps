// Kettlebells thrown from the hips: swings, cleans, snatches and jerks.
import { freeBell, kettlebells, RESTS, sharedBell } from '../gear.js';
import { keyed } from './keys.js';

const VIEWS = { front: { yaw: .72, y: .98, d: 5.9 }, back: { yaw: Math.PI - .72, y: .98, d: 5.9 } };
export const LOW_VIEWS = { front: { yaw: .72, y: .86, d: 5.2 }, back: { yaw: Math.PI - .72, y: .86, d: 5.2 } };
// Top of the handle of a kettlebell of the usual size, standing on the floor.
export const STANDS = .233;
const FEET = { x: .205, z: -.004, y: 0, toes: 18, knees: 17, heel: 0 };
const body = (y, z, pitch) => ({ at: [0, y, z], pitch });

// The hand, for one kettlebell in the middle or (`two`) for one at each side.
const HANG = { pole: [.8, 0, -1], spin: 0 };
export const RACK = { rel: [-.045, -.040, .160], pole: [.25, -1, -.15], spin: 100 };
export const TOP = { far: .586, up: 180, out: 2, pole: [1, -.6, .5], spin: 50 };
export const MID = { rel: [.020, .190, .125], pole: [.75, -1, .10], spin: 72 };
const OFF = { elbow: 24, raise: 6, out: 24, twist: 55, wrist: 0 }, BACK = { elbow: 22, raise: 18, out: 34, twist: 40, wrist: 0 }, WIDE = { elbow: 14, raise: 12, out: 62, twist: 20, wrist: 0 };

const lifts = (two) => {
  const x = two ? .100 : .005, inward = two ? -7 : -15, arms = (arm, other) => (two ? arm : [arm, other]);
  return {
    floor: { body: body(.530, -.285, 60), neck: -24, arm: arms({ ...HANG, at: [x, STANDS, .100] }, BACK), plumb: 1, bell: 0, heat: .6, breath: .8, thigh: .7 },
    hang: { body: body(.640, -.235, 62), neck: -26, arm: arms({ ...HANG, far: .586, up: -8, out: inward }, BACK), plumb: 0, bell: 0, heat: .7, breath: 1, thigh: .7 },
    behind: { body: body(.735, -.205, 63), neck: -26, arm: arms({ ...HANG, far: .586, up: -31, out: inward }, BACK), plumb: 0, bell: 0, heat: .7, breath: 1, thigh: .5 },
    drive: { body: body(.800, -.085, 28), neck: -10, arm: arms({ ...HANG, far: .584, up: 6, out: inward }, OFF), plumb: 0, bell: 0, heat: 1, breath: .4, thigh: .8 },
    // The hips are straight and the kettlebell goes up on its own, close to the body.
    pull: { body: body(.872, .004, -3), neck: 0, girdle: [0, .018, 0], arm: arms({ far: .400, up: 34, out: two ? 2 : -6, pole: [.7, -.15, -1], spin: 45 }, OFF), plumb: 0, bell: 8, heat: 1, breath: .1, thigh: .5 },
    high: { body: body(.872, .004, -3), neck: 0, girdle: [0, .020, 0], arm: arms({ far: .400, up: 78, out: two ? 4 : 0, pole: [1, -.10, -.6], spin: 40 }, OFF), plumb: 0, bell: 4, heat: 1, breath: .1, thigh: .4 },
    over: { body: body(.866, -.002, -1), neck: -3, girdle: [0, .018, 0], arm: arms({ far: .470, up: 142, out: 2, pole: [1, -.6, .2], spin: 48 }, WIDE), plumb: 0, bell: 48, heat: .8, breath: .1, thigh: .3 },
    rack: { body: body(.872, -.006, -1), arm: arms(RACK, OFF), plumb: 0, bell: RESTS, heat: .35, breath: .6 },
    caught: { body: body(.845, -.020, 1), arm: arms(RACK, OFF), plumb: 0, bell: RESTS, heat: .6, breath: .2, thigh: .4 },
    dip: { body: body(.790, -.018, 3), arm: arms(RACK, OFF), plumb: 0, bell: RESTS, heat: .7, breath: .9, thigh: .7 },
    push: { body: body(.872, .000, 0), neck: -3, girdle: [0, .010, 0], arm: arms(MID, OFF), plumb: 0, bell: RESTS, heat: 1, breath: .4, thigh: .6 },
    squat: { body: body(.745, -.075, 11), neck: -8, girdle: [0, .022, -.004], arm: arms(TOP, WIDE), plumb: 0, bell: RESTS, heat: .9, breath: .3, thigh: .8 },
    top: { body: body(.872, -.006, 0), neck: -2, girdle: [0, .022, -.004], arm: arms(TOP, WIDE), plumb: 0, bell: RESTS, heat: .5, breath: .4 },
    lower: { body: body(.866, -.006, 0), neck: -2, girdle: [0, .010, 0], arm: arms(MID, OFF), plumb: 0, bell: RESTS, heat: .5, breath: .8 },
  };
};
const ONE = lifts(false), TWO = lifts(true);
const single = { base: { foot: FEET }, only: 'left', views: VIEWS, ground: [1.0, .8, 0], gear: (fig) => kettlebells(fig, { sides: [0], size: .85 }) };
const double = { ...single, base: { foot: { ...FEET, x: .250, toes: 24, knees: 24 } }, only: null, gear: (fig) => kettlebells(fig, { size: .85 }) };
const low = { views: LOW_VIEWS };

export const oneArmSwing = keyed([[.52, { ...ONE.drive, arm: [{ ...HANG, far: .586, up: 14, out: -13 }, OFF] }], [.42, { ...ONE.pull, arm: [{ ...HANG, far: .586, up: 82, out: -10, spin: 0 }, OFF], bell: 0 }], [.16, { ...ONE.pull, arm: [{ ...HANG, far: .586, up: 86, out: -10, spin: 0 }, OFF], bell: 0, heat: .7 }], [.52, { ...ONE.drive, heat: .5, arm: [{ ...HANG, far: .586, up: 12, out: -13 }, OFF] }], [.36, ONE.behind], [.08, ONE.behind]], { ...single, ...low });

// From the floor each time, or from hanging between the legs.
const cleanOf = (at, from, back = .75) => [[.42, at.drive], [.24, at.pull], [.28, at.caught], [.30, at.rack], [.75, at.rack], [.40, { ...at.pull, heat: .4 }], [back, from], [.30, from]];
export const oneArmClean = keyed(cleanOf(ONE, ONE.floor), { ...single, ...low });
export const deadClean = keyed(cleanOf(ONE, ONE.floor, .95), { ...single, ...low });
export const hangClean = keyed([[.40, ONE.drive], [.24, ONE.pull], [.28, ONE.caught], [.30, ONE.rack], [.70, ONE.rack], [.40, { ...ONE.pull, heat: .4 }], [.65, ONE.hang], [.12, ONE.hang]], { ...single, ...low });
export const twoArmClean = keyed(cleanOf(TWO, TWO.floor), { ...double, ...low });
// One goes up while the other one hangs.
const uneven = (left, right) => ({ ...left, arm: [left.arm, right.arm], bell: [left.bell, right.bell], plumb: 0 });
const turnClean = (order) => {
  const one = (at, still) => (order ? uneven({ ...at, arm: still.arm, bell: still.bell }, at) : uneven(at, still));
  return [[.42, one(TWO.drive, TWO.drive)], [.24, one(TWO.pull, { ...TWO.drive, arm: { ...HANG, far: .584, up: 5, out: 4 } })], [.28, one(TWO.caught, { arm: { ...HANG, far: .584, up: 6, out: 6 }, bell: 0 })], [.65, one(TWO.rack, { arm: { ...HANG, far: .584, up: 5, out: 6 }, bell: 0 })], [.42, one({ ...TWO.pull, heat: .4 }, { arm: { ...HANG, far: .584, up: 5, out: 4 }, bell: 0 })], [.62, { ...TWO.hang, bell: [0, 0], arm: [TWO.hang.arm, TWO.hang.arm] }], [.10, { ...TWO.hang, bell: [0, 0], arm: [TWO.hang.arm, TWO.hang.arm] }]];
};
export const alternateClean = keyed([...turnClean(0), ...turnClean(1)], { ...double, ...low });

// The base looks up: the fist squeezes with the forearm upright.
const UPSIDE = { rel: [.030, -.005, .205], pole: [.30, -1, -.10], spin: 95 };
export const bottomsUpClean = keyed([[.40, ONE.behind], [.42, ONE.drive], [.26, { ...ONE.pull, arm: [{ far: .420, up: 48, out: 0, pole: [.6, -.6, -1], spin: 60 }, OFF], bell: 0 }], [.32, { ...ONE.caught, body: body(.868, -.006, 0), arm: [UPSIDE, OFF], bell: 0, heat: 1 }], [.95, { ...ONE.rack, arm: [UPSIDE, OFF], bell: 0, heat: 1 }], [.42, { ...ONE.pull, arm: [{ far: .440, up: 46, out: -2, pole: [.6, -.6, -1], spin: 50 }, OFF], bell: 0, heat: .5 }], [.45, { ...ONE.rack, body: body(.872, -.006, 0), arm: [{ ...HANG, far: .584, up: 6, out: 3, spin: 40 }, OFF], bell: 0, heat: .3 }], [.35, { ...ONE.rack, body: body(.872, -.006, 0), arm: [{ ...HANG, far: .584, up: 5, out: 3, spin: 40 }, OFF], bell: 0, heat: .3 }]], { ...single, ...low });

// Let go on the way up: the ball lands in the palm; thrown ahead, the hand finds the handle again on the way down.
// `held`: 1 with the handle in the hand, 0 with the ball in the palm.
const PALM = { rel: [.045, .010, .150], pole: [.45, -1, .10], spin: 20, cock: -40 };
const openPalm = (two) => {
  const at = two ? TWO : ONE, arms = (arm, other = OFF) => (two ? { spin: 0, ...arm } : [arm, other]), width = two ? .045 : 0;
  const middle = (posture, held) => { const arm = two ? posture.arm : posture.arm[0]; return { ...posture, held, arm: arms({ ...arm, ...(two && arm.at ? { at: [width, .268, .08] } : {}), ...(two && !arm.at && !arm.rel ? { out: held === 1 ? (arm.up > 20 ? -17 : -12) : arm.out } : {}) }, two ? undefined : posture.arm[1]) }; };
  const palm = two ? { ...PALM, rel: [-.085, -.010, .215], spin: 30, pole: [.35, -1, .05] } : PALM;
  const own = (posture, arm, held) => ({ ...posture, arm: arms(arm), held });
  return keyed([
    [.45, middle(at.drive, 1)], [.26, middle(at.pull, 1)], [.30, own(at.caught, { ...palm, rel: [palm.rel[0], palm.rel[1] - .05, palm.rel[2] + .02] }, 0)], [.28, own(at.rack, palm, 0)], [.70, own(at.rack, palm, 0)],
    [.36, middle({ ...at.pull, heat: .5 }, 1)], [.85, middle(at.floor, 1)], [.30, middle(at.floor, 1)],
  ], {
    ...(two ? { ...double, base: { foot: { ...FEET, x: .230 } } } : single), ...low,
    gear: (fig) => freeBell(fig, { size: two ? .98 : .85 }),
    finish(pose, { held }) {
      const size = two ? .98 : .85, [left, right] = pose.arm.map((arm) => arm.world), hand = two ? [0, (left.at[1] + right.at[1]) / 2, (left.at[2] + right.at[2]) / 2] : [left.width, left.at[1], left.at[2]];
      // The ball turns towards the body as the hand goes under it.
      const angle = (1 - held) * -62 * Math.PI / 180, down = [0, -Math.cos(angle), Math.sin(angle)], ball = [hand[0], hand[1] + .094 * size + .012, hand[2] - .008];
      const inPalm = ball.map((v, i) => v - down[i] * .178 * size);
      return { ...pose, open: held < .5, free: { at: hand.map((v, i) => v * held + inPalm[i] * (1 - held)), down, along: [1, 0, 0] } };
    },
  });
};
export const oneOpenPalm = openPalm(false);
export const bothOpenPalms = openPalm(true);

const snatchOf = (at) => [[.44, at.drive], [.22, at.high], [.26, at.over], [.26, at.squat], [.55, at.top], [.70, at.top], [.42, { ...at.over, heat: .4 }], [.34, { ...at.high, arm: at === TWO ? { ...at.high.arm, far: .50, up: 60 } : [{ ...at.high.arm[0], far: .50, up: 60 }, OFF], heat: .4 }], [.55, at.hang], [.32, at.floor], [.25, at.floor]];
export const oneArmSnatch = keyed(snatchOf(ONE), single);
export const twoArmSnatch = keyed(snatchOf(TWO), double);

// Feet apart front and back to go under it, and together again. The foot of the other side goes ahead.
const stood = { ...FEET, x: .150, toes: 10, knees: 9 };
const ahead = { ...stood, z: .330, toes: 4, knees: 3 }, behind = { ...stood, z: -.400, heel: 42, toes: 4, knees: 4 }, inAir = (foot) => ({ ...foot, z: foot.z * .5, y: .035, heel: foot.heel * .6 });
const SPLIT = (left) => (left ? [ahead, behind] : [behind, ahead]), HOP = (left) => (left ? [inAir(ahead), inAir(behind)] : [inAir(behind), inAir(ahead)]), BOTH = [stood, stood];
const splitting = (posture, foot, y = .745) => ({ ...posture, body: body(y, -.020, 2), neck: -3, foot });
const jerkOf = (at, left) => [[.40, { ...at.dip, foot: BOTH }], [.26, { ...at.push, foot: BOTH }], [.24, { ...splitting(at.over, HOP(left), .830), arm: at.push.arm.map ? [{ far: .50, up: 176, out: 3, pole: [1, -.7, .4], spin: 56 }, WIDE] : { far: .50, up: 176, out: 3, pole: [1, -.7, .4], spin: 56 }, bell: RESTS }], [.24, splitting(at.squat, SPLIT(left))], [.35, splitting(at.squat, SPLIT(left))], [.32, { ...at.top, body: body(.835, -.010, 1), foot: [{ ...SPLIT(left)[0], z: SPLIT(left)[0].z * .45, y: .012, heel: SPLIT(left)[0].heel * .5 }, { ...SPLIT(left)[1], z: SPLIT(left)[1].z * .45, y: .012, heel: SPLIT(left)[1].heel * .5 }] }], [.32, { ...at.top, body: body(.880, -.006, 0), foot: BOTH }], [.60, { ...at.top, body: body(.880, -.006, 0), foot: BOTH }], [.60, { ...at.lower, foot: BOTH }], [.45, { ...at.caught, foot: BOTH }], [.45, { ...at.rack, body: body(.880, -.006, -1), foot: BOTH }], [.35, { ...at.rack, body: body(.880, -.006, -1), foot: BOTH }]];
export const splitJerk = keyed(jerkOf(ONE, false), single);
export const doubleJerk = keyed(jerkOf(TWO, true), { ...double, base: {} });
// Caught in a half squat.
const thrown = (at) => [[.40, at.dip], [.28, at.push], [.34, at.squat], [.25, at.squat], [.60, at.top], [.60, at.top]];
export const oneArmJerk = keyed([...thrown(ONE), [.60, ONE.lower], [.45, ONE.caught], [.40, ONE.rack], [.35, ONE.rack]], single);
export const cleanAndJerk = keyed([[.44, ONE.drive], [.24, ONE.pull], [.28, ONE.caught], [.30, ONE.rack], [.40, ONE.rack], ...thrown(ONE), [.55, ONE.lower], [.40, ONE.caught], [.30, ONE.rack], [.42, { ...ONE.pull, heat: .4 }], [.75, ONE.floor], [.30, ONE.floor]], single);
const spread = (posture, foot, y) => ({ ...posture, foot, ...(y ? splitting(posture, foot, y) : {}) });
export const splitSnatch = keyed([[.44, spread(ONE.drive, BOTH)], [.22, spread(ONE.high, BOTH)], [.24, spread(ONE.over, HOP(false), .820)], [.24, spread(ONE.squat, SPLIT(false), .740)], [.35, spread(ONE.squat, SPLIT(false), .740)], [.36, { ...ONE.top, body: body(.835, -.010, 1), foot: [{ ...behind, z: -.18, y: .012, heel: 20 }, { ...ahead, z: .15, y: .012 }] }], [.36, spread({ ...ONE.top, body: body(.880, -.006, 0) }, BOTH)], [.55, spread({ ...ONE.top, body: body(.880, -.006, 0) }, BOTH)], [.42, spread({ ...ONE.over, heat: .4 }, BOTH)], [.34, spread({ ...ONE.high, arm: [{ ...ONE.high.arm[0], far: .50, up: 60 }, OFF], heat: .4 }, BOTH)], [.55, spread(ONE.hang, BOTH)], [.32, spread(ONE.floor, BOTH)], [.25, spread(ONE.floor, BOTH)]], single);

const DEEP = { ...TWO.rack, body: body(.470, -.185, 25), neck: -12, heat: .8, breath: 1, thigh: 1 };
const RISEN = { ...TWO.rack, body: body(.868, -.006, 0) };
const wide = { ...double, base: { foot: { ...FEET, x: .200, toes: 22, knees: 28 } } };
export const thruster = keyed([[1.25, DEEP], [.10, DEEP], [.72, { ...RISEN, neck: -2, heat: 1, breath: .4, thigh: .6, body: body(.862, 0, 2) }], [.26, TWO.push], [.40, { ...TWO.top, heat: .9 }], [.45, TWO.top], [.55, TWO.lower], [.45, RISEN], [.30, RISEN]], wide);
export const twoBellSquat = keyed([[1.65, DEEP], [.25, DEEP], [1.25, { ...RISEN, heat: .5, breath: .2 }], [.70, { ...RISEN, breath: .3 }]], { ...wide, ...low });

// Both hands on one, very wide feet: the hips straighten and the elbows go on up.
const PLIE = { x: .360, z: -.004, toes: 36, knees: 40 }, PAIR = (at) => ({ at: [.040, ...at], spin: 0 });
export const sumoHighPull = keyed([
  [.62, { body: body(.765, -.060, 18), neck: -8, arm: { ...PAIR([.690, .115]), pole: [.8, 0, -1] }, heat: 1, breath: .4, thigh: .8 }],
  [.42, { body: body(.822, .002, -2), neck: 0, girdle: [0, .022, 0], arm: { ...PAIR([1.315, .195]), pole: [1, .30, -.10] }, heat: 1, breath: 0, thigh: .3 }],
  [.35, { body: body(.822, .002, -2), neck: 0, girdle: [0, .022, 0], arm: { ...PAIR([1.315, .195]), pole: [1, .30, -.10] }, heat: 1, breath: 0, thigh: .3 }],
  [.75, { body: body(.765, -.060, 18), neck: -8, arm: { ...PAIR([.690, .115]), pole: [.8, 0, -1] }, heat: .5, breath: .6, thigh: .6 }],
  [.70, { body: body(.510, -.230, 46), neck: -18, arm: { ...PAIR([.302, .060]), pole: [.8, 0, -1] }, heat: .6, breath: 1, thigh: 1 }],
  [.35, { body: body(.510, -.230, 46), neck: -18, arm: { ...PAIR([.302, .060]), pole: [.8, 0, -1] }, heat: .6, breath: 1, thigh: 1 }],
], { base: { foot: PLIE }, views: LOW_VIEWS, ground: [1.2, .8, 0], gear: (fig) => sharedBell(fig, { size: 1.10 }) });
