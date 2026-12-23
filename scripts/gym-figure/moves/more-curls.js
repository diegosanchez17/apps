// Curls on every bench and cable, and wrists over the edge of one.
import { barbell, bench, cableBar, dumbbells, lowPulley, placed, raisedBench, together } from '../gear.js';
import { aimed, oneSide } from './aim.js';
import { BEND, dumbbellWristDown, dumbbellWristUp, inclineCurl, seatedCurl, spiderCurl, wristCurlDown, wristCurlUp } from './curl.js';
import { preacherDumbbells } from './preacher-curl.js';
import { row } from './row.js';
import { DEG, mix, track } from './timing.js';
import { fromHips } from './trunk.js';

const FOREARM = .322, UPPER = .274, clear = (k) => Math.min(1, k * 1.6);
const lift = track([[1.25, 1, .88], [1, 1], [1.95, 0, 1.08], [.55, 0]]), effort = track([[.4, .75], [.75, 1], [1.1, 1], [1.95, .2], [.55, 0]]), air = track([[1.4, 0], [.85, 0], [1.9, 1], [.6, .85]]);
const life = (t, k = lift.at(t)) => ({ bulge: Math.max(k, effort.at(t) * .35), breath: air.at(t), heat: effort.at(t) });
// In the plane of the body: the hand, for a forearm `angle` degrees from hanging down towards the front.
const swung = ([y, z], angle, reach = FOREARM) => [0, y - reach * Math.cos(angle * DEG), z + reach * Math.sin(angle * DEG)];

// Down with the palms down, up with the palms up; it starts at the top.
const palm = track([[1.80, 0], [.50, 180], [1.10, 180], [.65, 0], [.25, 0]]);
export const zottmanPreacher = { ...preacherDumbbells, pose(t) { const pose = preacherDumbbells.pose(t), spin = palm.at(t); return { ...pose, arm: { world: { ...pose.arm.world, spin, lean: mix(2, -12, spin / 180) } } }; } };

// Standing behind a raised bench, with the arm down its slope.
const ARM = 45, LEANS = 16, STANDS = [.835, -.200], [upTo, ahead] = fromHips([1.392, .004], LEANS), S = [STANDS[0] + upTo - .010, STANDS[1] + ahead + .018];
const slope = (long, off) => [S[0] - long * Math.cos(ARM * DEG) - off * Math.sin(ARM * DEG), S[1] + long * Math.sin(ARM * DEG) - off * Math.cos(ARM * DEG)], REST = slope(.266, 0);
export const benchTopCurl = {
  total: lift.total, only: 'left',
  views: { front: { yaw: .80, y: .92, d: 4.9, z: .16 } }, ground: [.9, 1.2, .15],
  gear: (fig) => together(raisedBench(placed(fig, { at: [.150, 0, 0] }), { lean: ARM, middle: slope(.385, .092), length: .60, seat: { top: .43, from: slope(.70, 0)[1] - .10, to: slope(.70, 0)[1] + .26 } }), dumbbells(fig, { sides: [0] })),
  pose(t) {
    const k = lift.at(t), angle = ARM + mix(14, 130, k);
    return {
      body: { at: [0, ...STANDS], pitch: LEANS }, neck: 8,
      arm: [{ world: { at: swung(REST, angle), width: .185, tip: 180 - angle + mix(4, -6, k), spin: 180, pole: [.10, -1, .3] } }, { world: { at: [0, S[0] - .118, S[1] + .060], width: -.060, tip: 88, lean: -40, spin: 6, pole: [1, -.8, -.1] } }],
      girdle: [[0, -.010, .018], [0, 0, .010]], foot: { x: .200, z: -.05, toes: 14, knees: 12 }, ...life(t), bulge: [k, 0],
    };
  },
};

// The forearms go out to the sides, with the elbows against the body.
const HINGE = [.222, 1.124, .006], outward = (k, from = 12, most = 132) => { const a = mix(from, most, k) * DEG, turn = mix(10, 48, clear(k)) * DEG; return aimed(HINGE, [Math.sin(a) * Math.sin(turn), -Math.cos(a), Math.sin(a) * Math.cos(turn)], FOREARM, { spin: mix(90, 180, clear(k)), pole: [.12, -1, mix(-.6, 0, clear(k))] }); };
export const innerCurl = {
  total: lift.total, views: { front: { yaw: .42, y: 1.18, d: 3.6 } }, gear: dumbbells,
  pose(t) { const k = lift.at(t); return { move: [0, -.008, 0], arm: { bar: outward(k) }, girdle: [0, .004 * k, 0], foot: { x: .12, z: 0, toes: 9, knees: 8 }, ...life(t) }; },
};
export const seatedInnerCurl = {
  ...seatedCurl, total: lift.total, views: { front: { yaw: .45, y: .84, d: 4.5, up: .2, z: .10 } },
  pose(t) { const { body, foot } = seatedCurl.pose(0), k = lift.at(t); return { body, foot, arm: { bar: outward(k) }, girdle: [0, .004 * k, 0], ...life(t) }; },
};

// Bent over, the upper arm hanging still.
const FOLD = 66, HIPS = [.822, -.255], [hangs, forward] = fromHips([1.392, .004], FOLD), HUNG = [HIPS[0] + hangs - UPPER + .014, HIPS[1] + forward + .010];
export const bentConcentration = {
  total: lift.total, only: 'left',
  views: { front: { yaw: .62, y: .74, d: 4.6, up: .25, z: .12 } }, ground: [1.0, 1.1, .05],
  gear: (fig) => dumbbells(fig, { sides: [0] }),
  pose(t) {
    const k = lift.at(t), a = mix(12, 128, k) * DEG, turn = mix(-6, -28, k) * DEG;
    return {
      ...row.pose(0), body: { at: [0, ...HIPS], pitch: FOLD }, neck: -14,
      arm: [{ world: aimed([.205, ...HUNG], [Math.sin(a) * Math.sin(turn), -Math.cos(a), Math.sin(a) * Math.cos(turn)], FOREARM, { spin: 180, pole: [.6, -.9, -.3] }) }, { world: { at: [0, .612, .010], width: .155, tip: 180, lean: -14, spin: 8, pole: [1, -.1, -.6] } }],
      girdle: [[0, 0, .008], [0, 0, .004]], foot: { x: .180, z: 0, toes: 13, knees: 12 }, ...life(t), bulge: [k, 0],
    };
  },
};

// On the raised bench: palms always ahead with the wrists back, and with the forearms out to the sides.
const lying = (() => { const { body, neck, girdle, foot } = inclineCurl.pose(0); return { body, neck, girdle, foot }; })();
export const flexorInclineCurl = { ...inclineCurl, pose(t) { const pose = inclineCurl.pose(t), { world } = pose.arm; return { ...pose, arm: { world: { ...world, tip: world.tip + 20 } } }; } };
export const inclineInnerCurl = {
  ...inclineCurl, total: lift.total, views: { front: { yaw: .70, y: .72, d: 4.6, up: .5, z: -.04 } },
  pose(t) { const k = lift.at(t), a = mix(16, 146, k) * DEG, turn = mix(48, 74, k) * DEG; return { ...lying, arm: { world: aimed([.232, BEND[0] + .008, BEND[1]], [Math.sin(a) * Math.sin(turn), -Math.cos(a), Math.sin(a) * Math.cos(turn)], FOREARM, { spin: 180, pole: [.3, -.9, -.6] }) }, ...life(t) }; },
};

// Flat on a tall bench, the arms hanging beside it.
const TALL = .74, LIES = [TALL + .106, 0], DROP = 50, CROOK = [LIES[0] - .010 - .262 * Math.sin(DROP * DEG), -.499 + .262 * Math.cos(DROP * DEG)];
export const supineCurl = {
  total: lift.total, views: { front: { yaw: .92, y: .72, d: 5.0, up: 1.0, z: -.10 } }, ground: [1.0, 1.9, 0],
  gear: (fig) => together(bench(fig, { top: TALL, from: -.96, to: .84 }), dumbbells(fig)),
  pose(t) {
    const k = lift.at(t), angle = mix(90 - DROP + 14, 90 - DROP + 126, k);
    return { body: { at: [0, ...LIES], pitch: -90 }, neck: 3, arm: { world: { at: swung(CROOK, angle), width: .250, tip: 180 - angle + mix(2, -6, k), spin: mix(90, 180, clear(k)), pole: [.35, -.6, -1] } }, girdle: [0, -.004, -.008], leg: { hip: 1, knee: 3, ankle: 30, out: 2 }, ...life(t) };
  },
};

export const inclineBarCurl = { ...spiderCurl, pose(t) { const pose = spiderCurl.pose(t); return { ...pose, arm: { world: { ...pose.arm.world, width: .235 } } }; } };

// Leaning over open legs, the elbows on the inside of the thighs and the hands close.
const SEAT = .46, SITS = [SEAT + .092, 0], OVER = 42, ROUND = 16, over = fromHips([1.392, .002], OVER, ROUND), KNEES = [SITS[0] + over[0] - .272, SITS[1] + over[1] + .030];
export const closeConcentration = {
  total: lift.total, views: { front: { yaw: .55, y: .62, d: 4.7, up: .35, z: .24 } }, ground: [1.1, 1.2, .15],
  gear: (fig) => together(bench(fig, { top: SEAT, from: -.42, to: .42, across: -.02 }), barbell(fig)),
  pose(t) {
    const k = lift.at(t), angle = mix(22, 134, k);
    return { body: { at: [0, ...SITS], pitch: OVER }, spine: ROUND, neck: -8, arm: { world: { at: swung(KNEES, angle, .300), width: .072, tip: 180 - angle + mix(4, -8, k), lean: -18, spin: 180, pole: [.10, -.9, -.5] } }, girdle: [-.004, 0, .010], foot: { x: .335, z: .335, toes: 28, knees: 38 }, ...life(t) };
  },
};

// Flat on the floor, with the feet towards a low pulley.
const DOWN = [.106, 0], NEAR = [0, .400, 1.200], ELBOW = [.082, -.499 + .272];
export const floorCableCurl = {
  total: lift.total, views: { front: { yaw: 1.0, y: .30, d: 5.2, up: 1.1, z: .18 } }, ground: [1.0, 2.1, .15],
  gear: (fig) => together(lowPulley(fig, { at: NEAR }), cableBar(fig, { pulley: NEAR, half: .26 })),
  pose(t) {
    const k = lift.at(t), angle = mix(112, 214, k);
    return { body: { at: [0, ...DOWN], pitch: -90 }, neck: 4, arm: { world: { at: swung(ELBOW, angle), width: .190, tip: 180 - angle + mix(4, -6, k), spin: 180, pole: [.35, -1, -.5] } }, girdle: [0, -.002, 0], leg: { hip: 1, knee: 3, ankle: 14, out: 2 }, ...life(t) };
  },
};

// On a bench with the head past its end, the upper arms upright: a high pulley over the feet, and the bar to the chin.
const BENCH = .43, HIGH = [0, 2.30, .60], TOPS = [BENCH + .106 + .272, -.500];
export const highCableCurl = {
  total: lift.total, views: { front: { yaw: 1.0, y: .72, d: 5.4, up: 1.0, z: -.24 } }, ground: [1.0, 2.0, -.30],
  gear: (fig) => together(bench(fig, { top: BENCH, from: -.66, to: .14 }), cableBar(fig, { pulley: HIGH, half: .24 })),
  pose(t) {
    const k = lift.at(t), angle = 180 + mix(8, 122, k);
    return { body: { at: [0, BENCH + .106, 0], pitch: -90 }, neck: 0, arm: { world: { at: swung(TOPS, angle, .312), width: .085, tip: 180 - angle + mix(0, -4, k), lean: -10, spin: 180, pole: [.18, -1, .6] } }, foot: { x: .215, z: .375, toes: 14, knees: 12 }, ...life(t) };
  },
};

// Kneeling before a bench placed across, the forearms on it and the wrists past its edge.
const KNEEL = [.478, 0], BENT = 56, CURVE = 10, [toY, toZ] = fromHips([1.392, .004], BENT, CURVE), JOINT = [KNEEL[0] + toY, KNEEL[1] + toZ], LAID = BENCH + .048;
const FROM = JOINT[1] + Math.sqrt(Math.max(0, .272 ** 2 - (JOINT[0] - LAID) ** 2)), PAST = [LAID + .004, FROM + .244];
const overBench = (move, gear, turn = 0) => ({
  ...move,
  views: { front: { yaw: .80, y: .56, d: 4.7, up: .65, z: .34 } }, ground: [1.0, 1.5, .25],
  gear: (fig) => together(bench(fig, { top: BENCH, from: -.55, to: .55, across: PAST[1] - .180 }), gear(fig)),
  pose(t) {
    const { arm: { world }, breath, heat } = move.pose(t), tip = world.tip + turn, [c, s] = [Math.cos(tip * DEG), Math.sin(tip * DEG)], off = world.spin ? .024 : -.024;
    return { body: { at: [0, ...KNEEL], pitch: BENT }, spine: CURVE, neck: -18, arm: { world: { ...world, tip, at: [0, PAST[0] + .077 * c + off * s, PAST[1] + .077 * s - off * c], width: .175, pole: [.25, -1, -.2] } }, girdle: [0, 0, .010], leg: { hip: BENT + 1, knee: 91, ankle: 58, out: 3 }, breath, heat };
  },
});
const bar = (fig) => barbell(fig);
export const barUpOverBench = overBench(wristCurlUp, bar);
export const barDownOverBench = overBench(wristCurlDown, bar, 8);
export const dumbbellsUpOverBench = overBench(dumbbellWristUp, dumbbells);
export const dumbbellsDownOverBench = overBench(dumbbellWristDown, dumbbells, 8);

// Seated, one forearm on its thigh.
const oneWrist = (move) => oneSide(move, {
  gear: (fig) => together(bench(fig, { top: SEAT, from: -.42, to: .42, across: -.02 }), dumbbells(fig, { sides: [0] })),
  other: { world: { at: [0, .572, .430], width: .165, tip: 118, pole: [1, 0, -.5] } },
});
export const oneWristUp = oneWrist(dumbbellWristUp);
export const oneWristDown = oneWrist(dumbbellWristDown);
const FAR = [0, .12, 1.10];
export const cableWristUp = { ...wristCurlUp, views: { front: { ...wristCurlUp.views.front, yaw: .80, d: 5.0, z: .36 } }, ground: [1.0, 1.5, .30], gear: (fig) => together(bench(fig, { top: SEAT, from: -.42, to: .42, across: -.02 }), lowPulley(fig, { at: FAR }), cableBar(fig, { pulley: FAR, half: .27 })) };
