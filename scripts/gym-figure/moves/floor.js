// On the floor or on a bench, with the body as the only weight.
import { abWheel, barbell, bench } from '../gear.js';
import { DEG, mix, track } from './timing.js';
import { legTo, onBall } from './legs.js';
import { fromHips } from './trunk.js';

const nothing = () => ({ show() {} });
// From the ankles to the hips and from the hips to the shoulders, with the body in one line.
export const LEG = .8155, TRUNK = .505;
// Face down on the toes with a straight body: the hips and the lean that put the shoulders at a height.
export function straightBody(ankle, shoulders) {
  const pitch = Math.acos((shoulders - ankle[0]) / (LEG + TRUNK)) / DEG;
  return { pitch, hips: [ankle[0] + LEG * Math.cos(pitch * DEG), ankle[1] + LEG * Math.sin(pitch * DEG)] };
}

const down = track([[1.5, 1, 1], [.15, 1], [1.05, 0, .95], [.5, 0]]);
const push = track([[1.3, .5], [.4, 1], [.8, 1], [.5, .45], [.2, .4]]);
const pushAir = track([[1.5, 1], [.2, 1], [1.05, 0], [.45, .1]]);
const TOES = -.92, HEEL = 66, PUSH_FEET = onBall(TOES, HEEL);

// `feet` and `heel`: the ankles and how far they are up on the toes; `hand`: where the palms rest.
export const pushUpWith = ({ width, top, low, pole, feet = PUSH_FEET, heel = HEEL, hand = [-.010, .52], neck = -9, ...rest }) => ({
  total: down.total,
  views: { front: { yaw: .95, y: .24, d: 4.5, up: .75, z: -.10 }, back: { yaw: Math.PI - .95, y: .24, d: 4.5, up: 1.5, z: -.10 } },
  ground: [1.1, 2.1, -.10],
  gear: nothing,
  ...rest,
  pose(t) {
    const k = down.at(t), { pitch, hips } = straightBody(feet, mix(top, low, k));
    return {
      open: true,
      body: { at: [0, ...hips], pitch },
      neck,
      arm: { world: { at: [0, ...hand], width, tip: 90, spin: 4, lean: 6, pole } },
      girdle: [0, 0, mix(.012, -.014, k)],
      leg: { ...legTo(hips, pitch, feet, heel), toe: heel, out: 1 },
      breath: pushAir.at(t),
      heat: push.at(t),
    };
  },
});
export const pushUp = pushUpWith({ width: .40, top: .478, low: .172, pole: [.8, -.55, -.7] });
export const widePushUp = pushUpWith({ width: .47, top: .428, low: .166, pole: [1, -.35, -.7] });
export const closePushUp = pushUpWith({ width: .125, top: .526, low: .176, pole: [.30, -1, -.5] });

// Held still: only the breathing moves.
const hold = track([[1.6, 1], [1.9, 0], [.3, 0]]);
const strain = track([[1.7, .82], [1.8, 1], [.3, 1]]);
export const PLANK_FEET = onBall(-.88, 68), PLANK = straightBody(PLANK_FEET, .326);
export const [, ELBOW] = [0, PLANK.hips[1] + fromHips([1.398, 0], PLANK.pitch)[1]];

export const plank = {
  total: hold.total,
  views: { front: { yaw: 1.12, y: .22, d: 4.7, up: .14, z: .02 }, back: { yaw: Math.PI - 1.0, y: .20, d: 4.7, up: 1.4, z: .02 } },
  ground: [.9, 2.0, -.10],
  gear: nothing,
  pose: (t) => ({
    body: { at: [0, ...PLANK.hips], pitch: PLANK.pitch },
    neck: -5,
    arm: { world: { at: [0, .046, ELBOW + .268], width: .150, tip: 92, spin: 90, pole: [.25, -1, 1] } },
    leg: { ...legTo(PLANK.hips, PLANK.pitch, PLANK_FEET, 68), toe: 68, out: 1 },
    breath: hold.at(t),
    heat: strain.at(t),
  }),
};

const curlUp = track([[1.05, 1, .95], [1, 1], [1.45, 0, 1.05], [.45, 0]]);
const squeeze = track([[.7, .85], [.4, 1], [.95, 1], [1.45, .3], [.45, .2]]);
const curlAir = track([[1.05, 0], [.9, 0], [1.5, 1], [.5, .9]]);

export const crunch = {
  total: curlUp.total,
  views: { front: { yaw: 1.05, y: .26, d: 3.9, up: 1.15, z: -.16 } },
  ground: [.9, 1.7, -.15],
  gear: nothing,
  pose(t) {
    const k = curlUp.at(t);
    return {
      open: true,
      body: { at: [0, .106, 0], pitch: -90 },
      // The waist stays down; the chest rolls up from there.
      spine: 18 * k,
      neck: mix(4, 9, k),
      // Fingertips beside the ears.
      arm: { bar: { at: [0, 1.575, .030], width: .128, tip: -14, lean: -24, spin: 92, pole: [1, -.10, .35] } },
      girdle: [0, .012, mix(0, .006, k)],
      foot: { x: .075, z: .40, toes: -5, knees: 1 },
      breath: curlAir.at(t),
      heat: squeeze.at(t),
    };
  },
};

const sit = track([[1.35, 1, 1], [.9, 1], [1.7, 0, 1.02], [.45, 0]]);
const sitEffort = track([[.7, .95], [.65, .9], [.9, 1], [1.7, .4], [.45, .25]]);
const sitAir = track([[1.35, 0], [.8, 0], [1.75, 1], [.5, .9]]);
// The trunk comes off the floor from the head down, turning over the hips.
export const sitUp = {
  total: sit.total,
  views: { front: { yaw: 1.05, y: .34, d: 4.0, up: .9, z: -.10 } },
  ground: [.9, 1.7, -.15],
  gear: nothing,
  pose(t) {
    const k = sit.at(t), early = sit.at(t + .16);
    return {
      open: true,
      body: { at: [0, mix(.106, .098, k), 0], pitch: mix(-90, -34, k) },
      spine: 16 * early,
      neck: mix(3, 8, early),
      arm: { bar: { at: [0, 1.575, .010], width: .124, tip: -20, lean: -30, spin: 92, pole: [1, 0, .25] } },
      girdle: [0, .012, 0],
      foot: { x: .095, z: .40, toes: 3, knees: 3 },
      breath: sitAir.at(t),
      heat: sitEffort.at(t),
    };
  },
};

// Hands on the edge of a bench, or feet on it.
const EDGE = .43, STOOD = onBall(-.98, 38), LEANING = straightBody(STOOD, .894), ahead = STOOD[1] + 1.3205 * Math.sin(LEANING.pitch * DEG) + .285;
export const inclinePushUp = pushUpWith({
  width: .285, top: .894, low: .600, pole: [.7, -.6, -.7], feet: STOOD, heel: 38, hand: [EDGE - .010, ahead], neck: -7,
  gear: (fig) => bench(fig, { top: EDGE, from: -.55, to: .55, across: ahead + .075 }),
  views: { front: { yaw: .95, y: .50, d: 4.9, up: .55, z: -.12 }, back: { yaw: Math.PI - .95, y: .50, d: 4.9, up: .9, z: -.12 } },
});
const RAISED = onBall(-.92, 78, .40);
export const declinePushUp = pushUpWith({
  width: .40, top: .478, low: .190, pole: [.8, -.55, -.7], feet: RAISED, heel: 78, hand: [-.010, .53], neck: -12,
  gear: (fig) => bench(fig, { top: .40, from: -.55, to: .55, across: -.875 }),
  views: { front: { yaw: .95, y: .34, d: 5.2, up: .75, z: -.22 }, back: { yaw: Math.PI - .95, y: .34, d: 5.2, up: 1.3, z: -.22 } },
});

// Hands on a bench behind, heels far ahead: the hips go down close to the bench.
const HEELS = [.062, .812];
export const benchDip = {
  total: down.total,
  views: { front: { yaw: .95, y: .52, d: 4.6, up: .35, z: .22 }, back: { yaw: Math.PI - .95, y: .52, d: 4.6, up: .55, z: .22 } },
  ground: [1.0, 1.6, .25],
  gear: (fig) => bench(fig, { top: EDGE, from: -.55, to: .55, across: -.155 }),
  pose(t) {
    const k = down.at(t), hips = [mix(.434, .244, k), mix(.092, .070, k)];
    return {
      open: true,
      body: { at: [0, ...hips], pitch: mix(0, -2, k) },
      neck: 3,
      arm: { world: { at: [0, EDGE - .010, -.045], width: .195, tip: 98, spin: 4, pole: [.12, .1, -1] } },
      girdle: [0, mix(-.010, .014, k), mix(-.004, .008, k)],
      leg: { ...legTo(hips, mix(0, -2, k), HEELS, -48), out: 2 },
      breath: pushAir.at(t),
      heat: push.at(t),
    };
  },
};

// On hands and knees: one bent leg goes up until the thigh is in line with the back, and then the other one.
const kick = track([[1.05, 1, .98], [1, 1], [1.25, 0, 1.02], [3.40, 0]]);
const kickEffort = track([[.7, .85], [.4, 1], [.95, 1], [1.25, .35], [.05, .35]]), kickAir = track([[1.05, 0], [.9, 0], [1.3, 1], [.1, .9]]);
const FOURS = { hips: [.480, -.20], pitch: 83 };
export const donkeyKick = {
  total: kick.total,
  views: { front: { yaw: 1.15, y: .42, d: 4.3, up: .45, z: -.04 }, back: { yaw: Math.PI - .85, y: .42, d: 4.3, up: .85, z: -.04 } },
  ground: [.9, 1.5, -.05],
  gear: nothing,
  pose(t) {
    const legs = [kick.at(t), kick.at(t + kick.total / 2)];
    return {
      open: true,
      body: { at: [0, ...FOURS.hips], pitch: FOURS.pitch },
      neck: -24,
      arm: { world: { at: [0, -.010, FOURS.hips[1] + .512], width: .172, tip: 90, spin: 4, pole: [.35, -.3, -1] } },
      girdle: [0, 0, .010],
      leg: legs.map((k) => ({ hip: mix(FOURS.pitch, 1, k), knee: mix(90, 88, k), ankle: mix(56, 4, k), out: 2 })),
      breath: kickAir.at(t % kickAir.total),
      heat: kickEffort.at(t % kickEffort.total),
    };
  },
};

// Kneeling, the wheel rolls away on straight arms and the hips open.
const roll = track([[1.9, 1, 1], [.7, 1], [1.5, 0, 1], [.55, 0]]);
const rollEffort = track([[1.6, .85], [.4, 1], [1.2, 1], [.95, .6], [.5, .5]]), rollAir = track([[1.9, 1], [.5, 1], [1.6, 0], [.65, .1]]);
// `held`: height of the hands; `apart`: half the distance between them.
const rollOut = ({ held, apart, arm = .580, gear }) => ({
  total: roll.total,
  views: { front: { yaw: 1.10, y: .36, d: 4.9, up: .45, z: .42 }, back: { yaw: Math.PI - .95, y: .36, d: 4.9, up: 1.0, z: .42 } },
  ground: [.9, 2.0, .40],
  gear,
  pose(t) {
    const k = roll.at(t), thigh = mix(-2, -57, k), pitch = mix(67, 87, k), hips = [.055 + .423 * Math.cos(thigh * DEG), -.423 * Math.sin(thigh * DEG)];
    const [y, z] = fromHips([1.398, 0], pitch), shoulder = [hips[0] + y, hips[1] + z], drop = shoulder[0] - held, on = shoulder[1] + Math.sqrt(Math.max(0, arm ** 2 - drop ** 2));
    return {
      body: { at: [0, ...hips], pitch },
      neck: mix(-6, -14, k),
      arm: { world: { at: [0, held, on], width: apart, tip: 180 - Math.atan2(on - shoulder[1], drop) / DEG, pole: [1, mix(-.3, -.5, k), mix(-.6, -.3, k)] } },
      leg: { hip: thigh + pitch, knee: thigh + 90, ankle: 58, out: 1 },
      breath: rollAir.at(t),
      heat: rollEffort.at(t),
    };
  },
});
export const abRoller = rollOut({ held: .090, apart: .105, gear: (fig) => abWheel(fig) });
// On the plates of a loaded bar.
export const barbellRollOut = { ...rollOut({ held: .205, apart: .215, gear: (fig) => barbell(fig) }), views: { front: { yaw: 1.10, y: .40, d: 6.1, up: .65, z: .56 }, back: { yaw: Math.PI - .95, y: .40, d: 6.1, up: 1.1, z: .56 } } };

// Face up with the arms to the ceiling: one leg stretches just over the floor while the other one waits, bent.
const reach = track([[1.3, 1, 1], [.7, 1], [1.2, 0, 1], [3.6, 0]]);
const reachEffort = track([[1.2, .95], [.7, 1], [1.2, .7], [.3, .7]]), reachAir = track([[1.3, 0], [.6, .1], [1.2, 1], [.3, .9]]);
export const deadBug = {
  total: reach.total,
  views: { front: { yaw: 1.05, y: .36, d: 4.5, up: .95, z: -.02 } },
  ground: [.9, 1.9, 0],
  gear: nothing,
  pose(t) {
    const legs = [reach.at(t + reach.total / 2), reach.at(t)];
    return {
      open: true,
      body: { at: [0, .106, 0], pitch: -90 },
      neck: 4,
      arm: { elbow: 4, raise: 90, out: -2, twist: 86 },
      girdle: [0, 0, .010],
      leg: legs.map((k) => ({ hip: mix(90, 5, k), knee: mix(90, 5, k), ankle: mix(4, 14, k), out: 1 })),
      breath: reachAir.at(t % reachAir.total),
      heat: reachEffort.at(t % reachEffort.total),
    };
  },
};

// Lying face up, with the palms on the floor beside the hips.
export const PALMS = { world: { at: [0, -.008, .045], width: .235, tip: 90, spin: 4, pole: [1, 0, -.4] } };
const tuck = track([[1.15, 1, .98], [1, 1], [1.6, 0, 1.02], [.45, 0]]);
const tuckEffort = track([[.8, .85], [.35, 1], [1, 1], [1.6, .5], [.45, .45]]), tuckAir = track([[1.15, 0], [.9, 0], [1.7, 1], [.45, .9]]);
export const lyingLegs = { total: tuck.total, views: { front: { yaw: 1.05, y: .30, d: 4.6, up: .95, z: .02 } }, ground: [.9, 1.9, .05], gear: nothing };

// The knees keep their bend and the pelvis rolls up off the floor, over a chest that stays down.
export const hipRaise = {
  ...lyingLegs,
  pose(t) {
    const k = tuck.at(t), curl = 20 * tuck.at(t - .12), waist = fromHips([1.06, -.035], -90 - curl, 0), rest = fromHips([1.06, -.035], -90, 0);
    return {
      open: true,
      body: { at: [0, .106 + rest[0] - waist[0], rest[1] - waist[1]], pitch: -90 - curl },
      spine: curl,
      neck: 4,
      arm: PALMS,
      leg: { hip: mix(52, 112, k), knee: 105, ankle: 18, out: 1 },
      breath: tuckAir.at(t),
      heat: tuckEffort.at(t),
    };
  },
};

// The knees come to the chest with the shins level.
const pullIn = (from) => (k) => ({ hip: mix(from, 108, k), knee: mix(4, 108, k), ankle: mix(22, 12, k), out: 1 });
const alongFloor = pullIn(6), offBench = pullIn(-2);
export const legPullIn = {
  ...lyingLegs,
  pose: (t) => ({ open: true, body: { at: [0, .106, 0], pitch: -90 }, neck: 4, arm: PALMS, leg: alongFloor(tuck.at(t)), breath: tuckAir.at(t), heat: tuckEffort.at(t) }),
};
export const benchLegPullIn = {
  ...lyingLegs,
  views: { front: { yaw: 1.05, y: .66, d: 4.9, up: 1.0, z: .10 } },
  gear: (fig) => bench(fig, { top: EDGE, from: -.96, to: .10 }),
  pose: (t) => ({
    body: { at: [0, EDGE + .106, 0], pitch: -90 },
    neck: 3,
    arm: { world: { at: [0, EDGE - .020, -.045], width: .158, tip: 96, spin: 78, pole: [1, 0, -.9] } },
    leg: offBench(tuck.at(t)),
    breath: tuckAir.at(t),
    heat: tuckEffort.at(t),
  }),
};

// Only three quarters of the way down: the back does not rest between one and the next.
export const threeQuarterSitUp = {
  ...sitUp,
  pose(t) {
    const k = sit.at(t);
    return { ...sitUp.pose(t), body: { at: [0, mix(.102, .098, k), 0], pitch: mix(-72, -24, k) }, spine: 12, neck: 8 };
  },
};

// Straight arms and legs meet over the hips. A limb `up` degrees from the floor, with the trunk leaning `pitch`.
export const overTrunk = (up, pitch) => up + 90 + pitch;
export const jackknife = {
  ...sitUp,
  total: tuck.total,
  views: { front: { yaw: 1.10, y: .34, d: 4.9, up: .75, z: -.02 } },
  ground: [.9, 2.2, -.05],
  pose(t) {
    const k = tuck.at(t), pitch = mix(-90, -58, k), spine = 13 * k;
    return {
      open: true,
      body: { at: [0, mix(.106, .098, k), 0], pitch },
      spine,
      neck: mix(2, 8, k),
      arm: { elbow: 4, raise: mix(174, overTrunk(38, pitch + spine), k), out: mix(4, 0, k), twist: 86 },
      girdle: [mix(-.010, 0, k), mix(.022, 0, k), mix(0, .012, k)],
      leg: { hip: overTrunk(mix(1, 40, k), pitch), knee: 4, ankle: 26, out: 0 },
      breath: tuckAir.at(t),
      heat: tuckEffort.at(t),
    };
  },
};
// The same start; the knees come to the chest and the arms go past them.
export const cocoon = {
  ...jackknife,
  pose(t) {
    const k = tuck.at(t), pitch = mix(-90, -78, k), spine = 24 * k;
    return {
      ...jackknife.pose(t),
      body: { at: [0, .106, 0], pitch },
      spine,
      arm: { elbow: mix(4, 10, k), raise: mix(174, overTrunk(26, pitch + spine), k), out: mix(4, 6, k), twist: 86 },
      leg: { hip: mix(1, 112, k), knee: mix(4, 112, k), ankle: mix(26, 14, k), out: 0 },
    };
  },
};

// Knees to the chest, legs to the ceiling, and the pelvis up off the floor; then back the same way.
const gather = track([[.95, 1, 1], [3.05, 1], [1.0, 0, 1], [.45, 0]]), stretch = track([[.85, 0], [.85, 1, 1], [1.35, 1], [.85, 0, 1], [1.55, 0]]), lift = track([[1.65, 0], [.55, 1, 1], [.45, 1], [.55, 0, 1], [2.25, 0]]);
const upEffort = track([[.7, .7], [.9, .8], [.6, 1], [.5, 1], [1.2, .6], [1.1, .5], [.45, .4]]), upAir = track([[.95, .3], [1.25, 0], [.5, .1], [1.3, 1], [1.45, .5]]);
export const bottomsUp = {
  ...lyingLegs,
  total: gather.total,
  views: { front: { yaw: 1.05, y: .44, d: 4.9, up: .75, z: .02 } },
  pose(t) {
    const a = gather.at(t), b = stretch.at(t), curl = 21 * lift.at(t), waist = fromHips([1.06, -.035], -90 - curl, 0), rest = fromHips([1.06, -.035], -90, 0);
    return {
      open: true,
      body: { at: [0, .106 + rest[0] - waist[0], rest[1] - waist[1]], pitch: -90 - curl },
      spine: curl,
      neck: 4,
      arm: PALMS,
      leg: { hip: mix(mix(4, 108, a), 90, b), knee: mix(mix(4, 108, a), 4, b), ankle: mix(20, 16, a), out: 0 },
      breath: upAir.at(t),
      heat: upEffort.at(t),
    };
  },
};

// Sitting on the end of a bench, leaning back on the hands: the knees and the trunk come together.
export const seatedTuck = {
  ...lyingLegs,
  views: { front: { yaw: 1.05, y: .74, d: 4.9, up: .45, z: .16 } },
  ground: [.9, 1.7, .10],
  gear: (fig) => bench(fig, { top: EDGE, from: -.96, to: .10 }),
  pose(t) {
    const k = tuck.at(t), pitch = mix(-45, -26, k);
    return {
      body: { at: [0, EDGE + .096, 0], pitch },
      neck: mix(10, 6, k),
      arm: { world: { at: [0, EDGE - .022, -.215], width: .158, tip: 168, spin: 84, pole: [.8, .1, -1] } },
      girdle: [0, .010, -.006],
      leg: { hip: mix(overTrunk(-9, pitch), 107, k), knee: mix(6, 104, k), ankle: mix(24, 12, k), out: 0 },
      breath: tuckAir.at(t),
      heat: tuckEffort.at(t),
    };
  },
};

// Hands far apart with the feet on a bench, and the hands on a bench, far apart or together.
export const wideDeclinePushUp = pushUpWith({
  width: .412, top: .462, low: .192, pole: [1, -.40, -.7], feet: RAISED, heel: 78, hand: [-.010, .52], neck: -12,
  gear: declinePushUp.gear, views: declinePushUp.views,
});
const onBench = { feet: STOOD, heel: 38, hand: [EDGE - .010, ahead], neck: -7, gear: inclinePushUp.gear, views: inclinePushUp.views };
export const wideInclinePushUp = pushUpWith({ ...onBench, width: .420, top: .850, low: .598, pole: [1, -.40, -.7] });
export const closeInclinePushUp = pushUpWith({ ...onBench, width: .090, top: .908, low: .612, pole: [.35, -1, -.5] });
