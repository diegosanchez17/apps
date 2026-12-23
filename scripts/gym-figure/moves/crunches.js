// Curling the trunk or the pelvis up: on the floor, on a sloping bench, with a cable and in a machine.
import { ankleCuff, barbell, bench, cableHandle, cableRope, heldPlate, lowPulley, raisedBench, together } from '../gear.js';
import { crunchMachine } from '../machines.js';
import { elbowToKnee, cableLift, joined, planted } from './core.js';
import { DECLINED } from './decline.js';
import { ELBOW, LEG, lyingLegs, overTrunk, PALMS, plank, PLANK_FEET, straightBody, TRUNK, crunch } from './floor.js';
import { legRaise } from './hanging.js';
import { legTo, onBall } from './legs.js';
import { DEG, mix, track } from './timing.js';
import { fromHips } from './trunk.js';

const nothing = () => ({ show() {} });
// Up, a second there, and slowly back.
const up = track([[1.1, 1, .95], [1, 1], [1.5, 0, 1.05], [.45, 0]]);
const effort = track([[.75, .85], [.4, 1], [.95, 1], [1.5, .3], [.45, .2]]), air = track([[1.1, 0], [.9, 0], [1.55, 1], [.5, .9]]);
const life = (t) => ({ breath: air.at(t), heat: effort.at(t) });
// To one side and then to the other, with a rest in between: 1, 0, −1, 0.
const both = track([[1.05, 1, .95], [.5, 1], [1.25, 0, 1.03], [.25, 0], [1.05, -1, .95], [.5, -1], [1.25, 0, 1.03], [.25, 0]]);
const bothEffort = track([[.75, .9], [.8, 1], [1.25, .4], [.25, .35], [.75, .9], [.8, 1], [1.25, .4], [.25, .35]]), bothAir = track([[1.05, 0], [.45, 0], [1.3, 1], [.25, .9], [1.05, 0], [.45, 0], [1.3, 1], [.25, .9]]);
const bothLife = (t) => ({ breath: bothAir.at(t), heat: bothEffort.at(t) });

const FLOOR = .106, LIES = { at: [0, FLOOR, 0], pitch: -90 };
// Fingertips behind the ears.
const HEAD = { bar: { at: [0, 1.575, .010], width: .124, tip: -16, lean: -38, spin: 84, pole: [1, 0, .10] } };
const floor = { total: up.total, views: crunch.views, ground: crunch.ground, gear: nothing };

// A plate held on the chest.
export const weightedCrunch = {
  ...floor,
  gear: (fig) => heldPlate(fig, { radius: .120 }),
  pose(t) {
    const k = up.at(t);
    return {
      body: LIES, spine: 19 * k, neck: mix(4, 9, k),
      arm: { bar: { at: [0, 1.285, .178], width: .126, tip: 74, lean: -24, spin: 88, pole: [1, -.7, -.5] } },
      foot: crunch.pose(0).foot,
      ...life(t),
    };
  },
};

// Each elbow to the other knee, which comes to meet it.
export const crossBodyCrunch = {
  ...floor,
  total: both.total,
  views: elbowToKnee.views,
  pose(t) {
    const k = both.at(t), high = Math.abs(k), rest = planted([FLOOR, 0], -90, .36, 2);
    return {
      open: true, body: LIES, spine: 25 * high, twist: -36 * k, neck: mix(4, 9, high),
      arm: HEAD, girdle: [0, .012, 0],
      // The left elbow goes to the right knee.
      leg: [Math.max(0, -k), Math.max(0, k)].map((lift) => ({ hip: mix(rest.hip, 108, lift), knee: mix(rest.knee, 108, lift), ankle: mix(rest.ankle, 8, lift), out: 2 })),
      ...bothLife(t),
    };
  },
};

// Pedalling with the shoulders off the floor: the elbow meets the knee that comes in while the other leg stretches.
const pedal = track([[.95, 1, 1], [.30, 1], [.95, -1, 1], [.30, -1]]), pedalAir = track([[.95, 0], [.30, .5], [.95, 1], [.30, .5]]), pedalEffort = track([[.95, 1], [.30, 1], [.95, .8], [.30, .8]]);
export const airBike = {
  ...floor,
  total: pedal.total,
  views: { front: { yaw: 1.05, y: .30, d: 4.5, up: 1.05, z: .06 } },
  ground: [.9, 1.9, 0],
  pose(t) {
    const k = pedal.at(t);
    return {
      open: true, body: LIES, spine: 21, twist: -36 * k, neck: 9,
      arm: HEAD, girdle: [0, .012, 0],
      leg: [-k, k].map((side) => { const near = (side + 1) / 2; return { hip: mix(38, 110, near), knee: mix(10, 104, near), ankle: mix(24, 10, near), out: 1 }; }),
      breath: pedalAir.at(t), heat: pedalEffort.at(t),
    };
  },
};

// On a bench that goes down towards the head.
const { lying, bench: sloping } = DECLINED, SLOPED = lying.body;
export const declineCrunch = {
  ...floor,
  views: { front: { yaw: 1.0, y: .62, d: 4.4, up: .95, z: -.08 } },
  gear: sloping,
  pose(t) {
    const k = up.at(t);
    return { open: true, ...lying, spine: 20 * k, neck: mix(4, 9, k), arm: HEAD, girdle: [0, .012, 0], ...life(t) };
  },
};
// The trunk waits halfway up; the right elbow goes to the left knee with the other hand on the thigh.
const HOOKED = kneeAndAnkle();
function kneeAndAnkle() {
  const hips = SLOPED.at.slice(1), thigh = (lying.leg.hip - SLOPED.pitch) * DEG, shin = thigh - lying.leg.knee * DEG, knee = [hips[0] - .423 * Math.cos(thigh), hips[1] + .423 * Math.sin(thigh)];
  return { knee, ankle: [knee[0] - .395 * Math.cos(shin), knee[1] + .395 * Math.sin(shin)] };
}
export const declineOblique = {
  ...declineCrunch,
  views: { front: { yaw: .75, y: .72, d: 4.6, up: .85, z: .02 } },
  pose(t) {
    const k = up.at(t), pitch = mix(-60, -16, k), hips = SLOPED.at.slice(1);
    return {
      open: true, body: { at: [0, ...hips], pitch }, spine: mix(8, 36, k), twist: 46 * k, neck: mix(6, 10, k),
      arm: [{ world: { at: [0, mix(hips[0], HOOKED.knee[0], .46) + .092, mix(hips[1], HOOKED.knee[1], .46)], width: .120, tip: 84, spin: 6, pole: [1, -.2, -.6] } }, { bar: { ...HEAD.bar, pole: [mix(1, .35, k), mix(0, -.9, k), mix(.1, .9, k)] } }],
      girdle: [[0, 0, .006], [0, .012, 0]],
      leg: { ...legTo(hips, pitch, HOOKED.ankle), ankle: 14, out: 5 },
      ...life(t),
    };
  },
};

// The pelvis rolls up with the knees going to the chest, over shoulders that stay down.
const rolled = (hips, pitch, curl) => {
  const waist = fromHips([1.06, -.035], pitch - curl), rest = fromHips([1.06, -.035], pitch);
  return { body: { at: [0, hips[0] + rest[0] - waist[0], hips[1] + rest[1] - waist[1]], pitch: pitch - curl }, spine: curl };
};
const tucks = (k) => ({ hip: mix(90, 122, k), knee: mix(90, 106, k), ankle: mix(16, 12, k), out: 1 });
export const reverseCrunch = {
  ...lyingLegs,
  total: up.total,
  pose: (t) => ({ open: true, ...rolled([FLOOR, 0], -90, 20 * up.at(t - .1)), neck: 4, arm: PALMS, leg: tucks(up.at(t)), ...life(t) }),
};
const FROM = [0, .46, 1.42];
export const cableReverseCrunch = {
  ...reverseCrunch,
  views: { front: { yaw: .95, y: .36, d: 4.9, up: .95, z: .30 } },
  ground: [.9, 2.1, .30],
  gear: (fig) => together(lowPulley(fig, { at: FROM }), ...[0, 1].map((side) => ankleCuff(fig, { pulley: FROM, side }))),
  pose: (t) => ({ ...reverseCrunch.pose(t), arm: HEAD, girdle: [0, .012, 0] }),
};
// Holding on to the top of a sloping bench, with the head at the high end.
const TILT = -72, LOW = [.50, .10], onSlope = (at) => { const [y, z] = fromHips(at, TILT); return [LOW[0] + y, LOW[1] + z]; };
export const declineReverseCrunch = {
  ...floor,
  views: { front: { yaw: 1.0, y: .66, d: 4.9, up: .80, z: .02 } },
  ground: [.9, 1.9, 0],
  gear: (fig) => raisedBench(fig, { lean: -TILT, middle: onSlope([1.285, -.150]), length: .98 }),
  pose(t) {
    const k = up.at(t);
    return {
      ...rolled(LOW, TILT, 20 * up.at(t - .1)),
      neck: 3,
      arm: { world: { at: [0, ...onSlope([1.690, -.110])], width: .160, tip: 240, lean: -20, spin: 90, pole: [.4, 1, .6] } },
      girdle: [-.004, .020, .006],
      leg: { hip: mix(overTrunk(7, TILT), 118, k), knee: mix(12, 106, k), ankle: mix(24, 12, k), out: 0 },
      ...life(t),
    };
  },
};

// Lying on the right side: the left shoulder and elbow go up and in towards the hip.
export const sideCrunch = {
  ...floor,
  only: 'left',
  views: { front: { yaw: -.20, y: .24, d: 4.6, up: .75, x: .02 }, back: { yaw: Math.PI + .20, y: .24, d: 4.6, up: .9, x: .02 } },
  ground: [1.8, .9, .05],
  pose(t) {
    const k = up.at(t);
    return {
      open: true, body: { at: [0, .182, -.02], pitch: 0, roll: -90 }, bend: 27 * k, neck: 2,
      arm: [{ bar: { ...HEAD.bar, pole: [1, 0, .35] } }, { world: { at: [0, .012, .40], width: .44, tip: 90, spin: 0, pole: [.2, .5, -1] } }],
      girdle: [[0, mix(.012, -.006, k), 0], [-.024, .004, .014]],
      leg: [{ hip: 34, knee: 42, ankle: 22, out: -3 }, { hip: 28, knee: 38, ankle: 22, out: 1 }],
      ...life(t),
    };
  },
};

// The arms stretch past the head, one palm over the other, and go up in line with it.
export const overheadCrunch = {
  ...floor,
  views: { front: { yaw: 1.05, y: .26, d: 4.6, up: 1.0, z: -.30 } },
  ground: [.9, 2.1, -.30],
  pose(t) {
    const k = up.at(t);
    return {
      open: true, body: LIES, spine: 18 * k, neck: mix(3, 6, k),
      arm: { bar: { at: [0, 1.975, .012], width: .026, tip: -2, lean: -14, spin: 12, pole: [1, 0, .35] } },
      girdle: [-.012, .034, .004],
      foot: crunch.pose(0).foot,
      ...life(t),
    };
  },
};

// The calves rest on a bench; one hand on the floor and the other elbow to the opposite knee.
const REST = .468;
export const obliqueCrunch = {
  ...floor,
  views: { front: { yaw: 1.0, y: .32, d: 4.4, up: 1.05, z: .06 } },
  ground: [1.1, 1.8, .05],
  gear: (fig) => bench(fig, { top: REST, from: -.42, to: .42, across: .640 }),
  pose(t) {
    const k = up.at(t);
    return {
      open: true, body: LIES, spine: 27 * k, twist: -40 * k, neck: mix(4, 9, k),
      arm: [HEAD, { world: { at: [0, -.008, -.16], width: .46, tip: 90, lean: 40, spin: 4, pole: [.4, .6, -1] } }],
      girdle: [[0, .012, 0], [0, 0, 0]],
      leg: { hip: 90, knee: 90, ankle: 4, out: 2 },
      ...life(t),
    };
  },
};

// Thighs up with the legs crossed and the arms folded over the chest.
const FOLDED = [.010, -.022].map((high) => ({ bar: { at: [0, 1.318 + high, .165], width: -.085, tip: 30, lean: -62, spin: 20, pole: [.8, -1, .3] } }));
export const tuckCrunch = {
  ...floor,
  views: { front: { yaw: 1.0, y: .34, d: 4.1, up: 1.0, z: -.10 } },
  pose(t) {
    const k = up.at(t);
    return {
      open: true, body: LIES, spine: 21 * k, neck: mix(4, 9, k), arm: FOLDED, girdle: [0, 0, .012],
      leg: [{ hip: 90, knee: 72, ankle: 14, out: 3, roll: 13 }, { hip: 88, knee: 86, ankle: 14, out: 3, roll: 13 }],
      ...life(t),
    };
  },
};

// Forearm plank: the hips go up into a bridge over feet and elbows that stay.
const bow = track([[1.35, 1, 1], [.45, 1], [1.5, 0, 1.02], [.5, 0]]), bowEffort = track([[1.0, .9], [.6, 1], [.4, 1], [1.4, .6], [.4, .55]]), bowAir = track([[1.35, 0], [.4, 0], [1.6, 1], [.45, .9]]);
// Hips and lean of a body folded between the ankles and the shoulders, with straight legs.
const folded = ([ay, az], [sy, sz]) => {
  const far = Math.hypot(sy - ay, sz - az), along = (LEG ** 2 - TRUNK ** 2 + far ** 2) / (2 * far), high = Math.sqrt(Math.max(0, LEG ** 2 - along ** 2)), u = [(sy - ay) / far, (sz - az) / far];
  const hips = [ay + u[0] * along + u[1] * high, az + u[1] * along - u[0] * high];
  return { hips, pitch: Math.atan2(sz - hips[1], sy - hips[0]) / DEG };
};
export const buttUps = {
  ...plank,
  total: bow.total,
  views: { front: { yaw: 1.12, y: .32, d: 4.8, up: .20, z: .02 } },
  pose(t) {
    const k = bow.at(t), swing = mix(-.4, 31, k) * DEG, { hips, pitch } = folded(PLANK_FEET, [.046 + .280 * Math.cos(swing), ELBOW - .280 * Math.sin(swing)]);
    return {
      ...plank.pose(0),
      body: { at: [0, ...hips], pitch },
      neck: mix(-5, -14, k),
      leg: { ...legTo(hips, pitch, PLANK_FEET, 68), toe: 68, out: 1 },
      breath: bowAir.at(t), heat: bowEffort.at(t),
    };
  },
};
// Push-up position with the hands on a loaded bar: the hips go up and the bar rolls to the feet, under the shoulders.
const BAR = .205, ARM = .578, FEET = onBall(-.80, 58), START = straightBody(FEET, BAR + ARM - .004), OVER = START.hips[1] + TRUNK * Math.sin(START.pitch * DEG);
export const barbellRollIn = {
  ...buttUps,
  views: { front: { yaw: 1.05, y: .52, d: 6.0, up: .45, z: -.04 } },
  ground: [1.1, 2.1, -.05],
  gear: (fig) => barbell(fig),
  pose(t) {
    const k = bow.at(t), at = OVER - .330 * k, { hips, pitch } = folded(FEET, [BAR + ARM - .004, at]);
    return {
      body: { at: [0, ...hips], pitch }, neck: mix(-6, -16, k),
      arm: { world: { at: [0, BAR, at + .010], width: .200, tip: 180, pole: [1, -.2, -.6] } },
      leg: { ...legTo(hips, pitch, FEET, 58), toe: 58, out: 1 },
      breath: bowAir.at(t), heat: bowEffort.at(t),
    };
  },
};

// Hanging from the bar, one knee and then the other, fast.
const run = track([[.55, 1, 1], [.12, 1], [.55, 0, 1], [1.22, 0]]), runAir = track([[.6, 0], [.62, 1], [.6, 0], [.62, 1]]), runEffort = track([[.6, 1], [.62, .85], [.6, 1], [.62, .85]]);
export const windSprint = {
  ...legRaise,
  total: run.total,
  views: { front: { yaw: .85, y: 1.30, d: 5.8, z: .10 } },
  pose(t) {
    const k = [run.at(t), run.at(t + run.total / 2)], pitch = -7, spine = 7, away = fromHips([1.398, 0], pitch, spine);
    return {
      ...legRaise.pose(0),
      body: { at: [0, 1.598 - away[0], -.025 - away[1]], pitch }, spine, neck: 4,
      leg: k.map((v) => ({ hip: mix(4, 106, v), knee: mix(8, 104, v), ankle: mix(28, 14, v), out: 0 })),
      breath: runAir.at(t), heat: runEffort.at(t),
    };
  },
};

// Kneeling below a high pulley with the rope beside the face: only the trunk folds.
const KNEELS = [.478, -.010], ROPE = [0, 2.35, .62], BESIDE = { bar: { at: [0, 1.520, .110], width: .118, tip: -8, lean: -10, spin: 88, pole: [.50, -1, .55] } };
const kneeling = { front: { yaw: 1.0, y: .78, d: 4.9, up: .30, z: .18 }, back: { yaw: Math.PI - .85, y: .78, d: 4.9, up: .45, z: .18 } };
const kneelingFold = (k) => { const pitch = mix(12, 46, k); return { body: { at: [0, ...KNEELS], pitch }, spine: mix(8, 44, k), neck: mix(4, 14, k), leg: { hip: pitch + 1, knee: 91, ankle: 58, out: 2 } }; };
export const cableCrunch = {
  total: up.total,
  views: { front: kneeling.front },
  ground: [.9, 1.5, .10],
  gear: (fig) => cableRope(fig, { pulley: ROPE, length: .30 }),
  pose: (t) => ({ ...kneelingFold(up.at(t)), arm: BESIDE, girdle: [0, .004, .008], ...life(t) }),
};
// The same; down there, each elbow goes in turn towards the other knee.
const fold = track([[1.15, 1, .98], [4.3, 1], [1.3, 0, 1.03], [.45, 0]]), wring = track([[1.2, 0], [.75, 1, 1], [.45, 1], [1.2, -1, 1], [.45, -1], [.75, 0, 1], [2.4, 0]]);
const wringEffort = track([[.9, .9], [.6, .95], [1.0, 1], [1.2, .9], [.8, 1], [.9, .8], [1.4, .35], [.4, .3]]), wringAir = track([[1.15, 0], [.5, .6], [.4, .1], [.5, .1], [.6, .8], [.6, .1], [.5, .1], [2.5, 1], [.45, .9]]);
export const kneelingTwists = {
  ...cableCrunch,
  total: fold.total,
  pose(t) {
    const turn = wring.at(t);
    return { ...kneelingFold(fold.at(t)), twist: 32 * turn, look: -6 * turn, arm: { bar: { ...BESIDE.bar, at: [0, 1.560, .070], tip: -14, lean: -16 } }, girdle: [0, .008, .004], breath: wringAir.at(t), heat: wringEffort.at(t) };
  },
};

// With the back to the pulley and the rope over the shoulders, held on the upper chest.
const HELD = { bar: { at: [0, 1.462, .100], width: .116, tip: -4, lean: -12, spin: 62, pole: [.40, -1, .35] } }, NAPE = [1.590, -.150];
export const standingRopeCrunch = {
  total: up.total,
  views: { front: { yaw: .95, y: .98, d: 5.0, up: .15, z: -.02 } },
  gear: (fig) => cableRope(fig, { pulley: [0, 2.42, -.72], behind: NAPE }),
  pose(t) {
    const k = up.at(t), pitch = mix(-1, 17, k), hips = [mix(.880, .862, k), mix(-.015, -.085, k)];
    return { body: { at: [0, ...hips], pitch }, spine: mix(3, 43, k), neck: mix(2, 12, k), arm: HELD, foot: { x: .14, z: 0, toes: 10, knees: 9 }, ...life(t) };
  },
};
const SEAT = .46;
export const seatedRopeCrunch = {
  ...standingRopeCrunch,
  views: { front: { yaw: .95, y: .86, d: 4.8, up: .25, z: .06 } },
  ground: [1.0, 1.4, .10],
  gear: (fig) => together(bench(fig, { top: SEAT, from: -.42, to: .42, across: -.02 }), cableRope(fig, { pulley: [0, 2.35, -.62], behind: NAPE })),
  pose(t) {
    const k = up.at(t);
    return { ...standingRopeCrunch.pose(t), body: { at: [0, SEAT + .092, 0], pitch: mix(-4, 14, k) }, spine: mix(2, 46, k), foot: { x: .17, z: .40, toes: 12, knees: 10 } };
  },
};

// Beside a high pulley: straight arms from up there, across and down to the front knee.
const chop = track([[1.35, 1, .98], [.7, 1], [1.6, 0, 1.02], [.45, 0]]), chopEffort = track([[.9, .9], [.4, 1], [.7, 1], [1.6, .4], [.5, .4]]), chopAir = track([[1.35, 0], [.6, 0], [1.7, 1], [.45, .9]]);
export const woodChop = {
  ...cableLift,
  gear: (fig) => cableHandle(fig, { pulley: [-1.12, 2.40, .16], side: 1 }),
  views: { front: { yaw: .30, y: 1.10, d: 5.9, x: -.16 }, back: { yaw: Math.PI - .30, y: 1.10, d: 5.9, x: -.16 } },
  pose(t) {
    const k = chop.at(t), pivot = Math.max(0, k * 1.25 - .25);
    return {
      body: { at: [mix(-.045, .055, k), mix(.878, .800, k), mix(-.010, -.045, k)], pitch: mix(0, 22, k), turn: mix(-20, 20, k) },
      twist: mix(-22, 20, k), look: mix(-10, 6, k), neck: mix(-10, 8, k),
      arm: joined({ turn: mix(-20, 14, k), up: mix(56, -52, k), reach: mix(.580, .560, k), gap: .036 }),
      girdle: [-.004, mix(.012, -.004, k), .010],
      foot: [{ x: .185, z: 0, toes: 14, knees: mix(8, 14, k) }, { x: .185, z: 0, toes: mix(18, -26, pivot), knees: mix(16, -14, pivot), heel: 30 * pivot }],
      breath: chopAir.at(t), heat: chopEffort.at(t),
    };
  },
};

// In a machine: the chest folds with the handles while the legs lift the rollers.
const CHAIR = [SEAT + .10, 0], BACK = -9, onChair = (at) => { const [y, z] = fromHips(at, BACK); return [CHAIR[0] + y, CHAIR[1] + z]; };
export const machineCrunch = {
  total: up.total,
  views: { front: { yaw: .85, y: .84, d: 5.0, up: .30, z: .08 } },
  ground: [.9, 1.3, .10],
  gear: (fig) => crunchMachine(fig, { seat: SEAT, back: { middle: onChair([1.17, -.112]), facing: 90 + BACK, length: .56 }, hips: onChair([.92, -.01]), waist: onChair([1.06, -.035]), pads: [1.362, .170], hands: [1.700, .262], x: .200 }),
  pose(t) {
    const k = up.at(t);
    return {
      body: { at: [0, ...CHAIR], pitch: BACK }, spine: mix(1, 43, k), neck: mix(3, 9, k),
      arm: { bar: { at: [0, 1.700, .262], width: .200, tip: 2, pole: [.05, -1, .45] } },
      girdle: [0, .006, .010],
      leg: { hip: mix(81, 101, k), knee: 86, ankle: 10, out: 1 },
      ...life(t),
    };
  },
};
