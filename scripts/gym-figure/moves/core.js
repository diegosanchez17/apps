// The trunk bends aside or turns: obliques. Left is where the left arm is.
import { barbell, bench, cableHandle, dumbbells, heldPlate, lowPulley, post, together } from '../gear.js';
import { ON_HIP } from './aim.js';
import { legTo } from './legs.js';
import { DEG, mix, track } from './timing.js';

const nothing = () => ({ show() {} });
// To one side and to the other, from −1 (right) to 1 (left), with a second at each end.
const sides = track([[.65, 1, .95], [1, 1], [1.7, -1, 1], [1, -1], [.75, 0, 1.05]]);
const sidesEffort = track([[.5, .8], [.3, 1], [.85, 1], [.85, .45], [.65, .9], [.2, 1], [1, 1], [.75, .4]]);
const sidesAir = track([[.65, 1], [1, .8], [.8, 0], [.9, 1], [1, .8], [.75, 0]]);
const lap = { total: sides.total, breathing: (t) => ({ breath: sidesAir.at(t), heat: sidesEffort.at(t) }) };

const STAND = { move: [0, -.007, 0], foot: { x: .155, z: 0, toes: 10, knees: 10 } };
const upright = { front: { yaw: .18, y: .92, d: 5.0 }, back: { yaw: Math.PI - .22, y: .92, d: 5.0 } };

// One dumbbell, in the left hand; the other hand on the waist. The arm hangs from the shoulder, or slides down the thigh.
export const dumbbellSideBend = {
  total: lap.total,
  views: upright,
  gear: (fig) => dumbbells(fig, { sides: [0] }),
  pose(t) {
    const k = sides.at(t);
    return { ...STAND, bend: (k > 0 ? 30 : 21) * k, arm: [{ elbow: 6, out: 6 + (k > 0 ? 24 : 12) * k, raise: 1, twist: 86 }, ON_HIP], ...lap.breathing(t) };
  },
};

const BAR = [0, 1.427, -.106], onBack = (fig) => barbell(fig, { parent: fig.chest, at: BAR });
const holding = { arm: { bar: { at: BAR, width: .34, tip: -8, pole: [.35, -1, -.42] } }, girdle: [-.006, .010, -.010] };
export const barbellSideBend = {
  total: lap.total,
  views: { front: { yaw: .18, y: .98, d: 5.6 }, back: { yaw: Math.PI - .22, y: .98, d: 5.6 } },
  gear: onBack,
  pose: (t) => ({ ...STAND, ...holding, bend: 27 * sides.at(t), ...lap.breathing(t) }),
};

// Side on to a high pulley, with the handle held beside the shoulder: the trunk crunches towards its own side.
const crunch = track([[1.2, 1, .95], [1, 1], [1.7, 0, 1.05], [.4, 0]]);
const crunchEffort = track([[.8, .85], [.4, 1], [1, 1], [1.7, .4], [.4, .35]]), crunchAir = track([[1.2, 0], [.9, 0], [1.75, 1], [.45, .9]]);
export const cableSideBend = {
  total: crunch.total,
  only: 'left',
  views: { front: { yaw: .20, y: 1.05, d: 5.2, x: .06 }, back: { yaw: Math.PI - .22, y: 1.05, d: 5.2, x: .06 } },
  gear: (fig) => cableHandle(fig, { pulley: [.62, 2.45, .10] }),
  pose(t) {
    const k = crunch.at(t);
    return {
      ...STAND,
      bend: mix(-2, 29, k),
      arm: [{ bar: { at: [0, 1.405, .150], width: .275, tip: -8, spin: 180, lean: 14, pole: [.25, -1, .05] } }, ON_HIP],
      breath: crunchAir.at(t),
      heat: crunchEffort.at(t),
    };
  },
};

// Hands together ahead of the chest: `turn` degrees to the left of straight ahead, `up` from level, on the resting body.
export const joined = ({ turn, up, reach, gap = .022, from = 1.385, spin = 90, tip = 0 }) => [1, -1].map((sign) => {
  const x = Math.sin(turn * DEG) * Math.cos(up * DEG) * reach, y = from + Math.sin(up * DEG) * reach, z = Math.cos(turn * DEG) * Math.cos(up * DEG) * reach;
  return { bar: { at: [0, y, z], width: sign * x + gap, tip: 90 - up + tip, lean: sign * turn * .8, spin, pole: [.55, -1, -.2] } };
});

// The knees point up, with the soles on the floor at depth `z`.
export const planted = (hips, pitch, z, out) => ({ ...legTo(hips, pitch, [.075, z], 0), out });
const sitting = { total: lap.total, ground: [1.0, 1.5, .25], gear: nothing };
// Sitting back with the feet held, straight arms square to the trunk.
export const russianTwist = {
  ...sitting,
  views: { front: { yaw: .62, y: .40, d: 4.0, up: .45, z: .16 } },
  pose(t) {
    const k = sides.at(t);
    return {
      body: { at: [0, .104, 0], pitch: -40 },
      spine: 5,
      twist: 50 * k,
      look: -16 * k,
      neck: 8,
      arm: joined({ turn: 7 * k, up: -4, reach: .572 }),
      girdle: [-.006, 0, .012],
      leg: planted([.104, 0], -40, .50, 4),
      ...lap.breathing(t),
    };
  },
};

// A plate from side to side until it almost touches the floor, with the crossed feet in the air.
const RIM = .132;
export const plateTwist = {
  ...sitting,
  views: { front: { yaw: .55, y: .34, d: 3.9, up: .55, z: .22 } },
  gear: (fig) => heldPlate(fig, { radius: RIM }),
  pose(t) {
    const k = sides.at(t), aside = Math.abs(k);
    const leg = { hip: 90, knee: 38, ankle: 16 };
    return {
      body: { at: [0, .104, 0], pitch: -26 },
      spine: 6,
      twist: 46 * k,
      look: -14 * k,
      neck: 8,
      arm: [1, -1].map((sign) => ({ bar: { at: [0, mix(1.165, 1.035, aside), mix(.335, .285, aside)], width: sign * .150 * k + RIM + .006, tip: mix(96, 122, aside), spin: 90, pole: [.8, -1, -.3] } })),
      girdle: [0, 0, .008],
      leg: [{ ...leg, out: -8 }, { ...leg, hip: leg.hip + 5, out: -6 }],
      ...lap.breathing(t),
    };
  },
};

// On the edge of a bench with the bar on the shoulders: the hips, the feet and the head stay.
const SEAT = .46;
export const barbellTwist = {
  total: lap.total,
  views: { front: { yaw: .42, y: .88, d: 5.4, up: .5 }, back: { yaw: Math.PI - .42, y: .88, d: 5.4, up: .6 } },
  ground: [1.1, 1.3, 0],
  gear: (fig) => together(bench(fig, { top: SEAT, from: -.42, to: .42, across: -.02 }), onBack(fig)),
  pose(t) {
    const k = sides.at(t);
    return { ...holding, body: { at: [0, SEAT + .092, 0], pitch: 0 }, twist: 40 * k, look: -34 * k, foot: { x: .19, z: .40, toes: 14, knees: 12 }, ...lap.breathing(t) };
  },
};

// Press ahead, then turn away from the pulley with straight arms, and all the way back.
const press = track([[1.0, 1, 1], [3.3, 1], [1.0, 0, 1], [.5, 0]]), away = track([[1.1, 0], [1.0, 1, 1], [.9, 1], [1.1, 0, 1], [1.7, 0]]);
const pressEffort = track([[.9, .8], [1.0, 1], [1.2, 1], [1.1, .8], [1.1, .5], [.5, .5]]), pressAir = track([[1.0, .4], [1.1, 0], [.9, .1], [1.2, 1], [1.1, .6], [.5, .5]]);
export const pallofTurn = {
  total: press.total,
  views: { front: { yaw: .45, y: .98, d: 5.0, x: -.12, z: .12 } },
  ground: [1.2, .7, .05],
  gear: (fig) => together(post(fig, { at: [-.98, .12], height: 1.62 }), cableHandle(fig, { pulley: [-.96, 1.29, .14], side: 1 })),
  pose(t) {
    const k = press.at(t), turn = away.at(t);
    return {
      body: { at: [0, .872, -.012], pitch: 0 },
      twist: 46 * turn,
      look: -12 * turn,
      arm: { bar: { at: [0, mix(1.268, 1.300, k), mix(.215, .560, k)], width: .040, tip: mix(80, 92, k), lean: mix(-26, -10, k), spin: 90, pole: [mix(.9, .7, k), -1, mix(-.3, -.1, k)] } },
      girdle: [mix(0, -.006, k), 0, mix(-.004, .012, k)],
      foot: { x: .135, z: 0, toes: 8, knees: 8 },
      breath: pressAir.at(t),
      heat: pressEffort.at(t),
    };
  },
};

// From a low pulley on the right to over the left shoulder, turning on the back foot.
const chop = track([[1.35, 1, .98], [.7, 1], [1.6, 0, 1.02], [.45, 0]]);
const chopEffort = track([[.9, .9], [.4, 1], [.7, 1], [1.6, .4], [.5, .4]]), chopAir = track([[1.35, 0], [.6, 0], [1.7, 1], [.45, .9]]);
const LOW = [-1.02, .10, .16];
export const cableLift = {
  total: chop.total,
  views: { front: { yaw: .30, y: 1.02, d: 5.7, x: -.16 }, back: { yaw: Math.PI - .30, y: 1.02, d: 5.7, x: -.16 } },
  ground: [1.4, .8, 0],
  gear: (fig) => together(lowPulley(fig, { at: LOW, facing: 90 }), cableHandle(fig, { pulley: [LOW[0], .13, LOW[2]], side: 1 })),
  pose(t) {
    const k = chop.at(t), pivot = Math.max(0, k * 1.25 - .25);
    return {
      body: { at: [mix(-.045, .050, k), mix(.800, .880, k), mix(-.045, -.010, k)], pitch: mix(14, 1, k), turn: mix(-20, 20, k) },
      twist: mix(-26, 18, k),
      look: mix(-4, 8, k),
      neck: mix(6, -10, k),
      arm: joined({ turn: mix(-22, 14, k), up: mix(-46, 72, k), reach: mix(.560, .590, k), gap: .036 }),
      girdle: [-.004, mix(-.004, .014, k), .010],
      foot: [{ x: .185, z: 0, toes: 14, knees: mix(6, 14, k) }, { x: .185, z: 0, toes: mix(18, -26, pivot), knees: mix(18, -14, pivot), heel: 30 * pivot }],
      breath: chopAir.at(t),
      heat: chopEffort.at(t),
    };
  },
};

// Lying face up with bent knees, the shoulders off the floor: each hand to its own heel.
export const heelTouch = {
  total: lap.total,
  views: { front: { yaw: .85, y: .24, d: 3.9, up: 1.7, z: -.10 } },
  ground: [.9, 1.7, -.15],
  gear: nothing,
  pose(t) {
    const k = sides.at(t);
    return {
      open: true,
      body: { at: [0, .106, 0], pitch: -90 },
      spine: 17,
      bend: 26 * k,
      neck: 9,
      arm: [1, -1].map((sign) => ({ elbow: 5, raise: 13, out: 9 - 5 * sign * k, twist: 86 })),
      girdle: [1, -1].map((sign) => [0, -.012 * Math.max(0, sign * k), .006]),
      leg: planted([.106, 0], -90, .275, 9),
      ...lap.breathing(t),
    };
  },
};

// The right ankle rests on the left knee; the left elbow goes to meet the right knee.
const roll = track([[1.1, 1, .95], [.6, 1], [1.5, 0, 1.05], [.45, 0]]);
const rollEffort = track([[.75, .85], [.35, 1], [.6, 1], [1.5, .3], [.45, .2]]), rollAir = track([[1.1, 0], [.5, 0], [1.6, 1], [.45, .9]]);
export const elbowToKnee = {
  total: roll.total,
  views: { front: { yaw: 1.0, y: .30, d: 4.0, up: 1.1, z: -.12 } },
  ground: [.9, 1.7, -.15],
  gear: nothing,
  pose(t) {
    const k = roll.at(t);
    return {
      open: true,
      body: { at: [0, .106, 0], pitch: -90 },
      spine: 25 * k,
      twist: -38 * k,
      neck: mix(4, 9, k),
      arm: { bar: { at: [0, 1.575, .010], width: .124, tip: -16, lean: -38, spin: 84, pole: [1, 0, mix(.10, .30, k)] } },
      girdle: [0, .012, 0],
      leg: [planted([.106, 0], -90, .40, 2), { hip: 105, knee: 110, out: 30, roll: 35, ankle: 6 }],
      breath: rollAir.at(t),
      heat: rollEffort.at(t),
    };
  },
};

// Lying on the left side, up on that forearm and on the edge of the foot, in one straight line.
const hold = track([[1.6, 1], [1.9, 0], [.3, 0]]), strain = track([[1.7, .82], [1.8, 1], [.3, 1]]);
const SIDE = { roll: 73.5, y: .344 }, along = [Math.sin(SIDE.roll * DEG), Math.cos(SIDE.roll * DEG)];
const PROP = .166 * along[1] + .505 * along[0];
export const sidePlank = {
  total: hold.total,
  views: { front: { yaw: .30, y: .34, d: 4.6, up: .35, x: -.12 }, back: { yaw: Math.PI - .30, y: .34, d: 4.6, up: .35, x: -.12 } },
  ground: [1.9, .9, .10],
  gear: nothing,
  pose: (t) => ({
    body: { at: [0, SIDE.y, 0], pitch: 0, roll: SIDE.roll },
    bend: -1.5,
    arm: [{ world: { at: [0, .050, .270], width: PROP - .004, tip: 90, spin: 0, pole: [1, 0, -.3] } }, { elbow: 8, out: 5, raise: 3, twist: 86 }],
    girdle: [[.006, .006, 0], [0, 0, 0]],
    leg: [{ hip: 0, knee: 2, ankle: 4, out: 0 }, { hip: 1, knee: 2, ankle: 4, out: -8 }],
    breath: hold.at(t),
    heat: strain.at(t),
  }),
};
