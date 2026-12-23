// Squats, deadlifts and leg machines that are not in the main families.
import { barbell, bench, chestPlate, dumbbells, looseBar, platform, post, together } from '../gear.js';
import { calfBlock, calfPress, donkeyLever, gluteHam, hackSled, kneelingPad, leverArms, smithRails } from '../machines.js';
import { ON_HIP } from './aim.js';
import { seatedCalfRaise } from './calf-raise.js';
import { deadliftWith, trapDeadlift } from './deadlift.js';
import { PALMS } from './floor.js';
import { hingeWith } from './hinge.js';
import { hackSquat } from './leg-machines.js';
import { legTo, onBall } from './legs.js';
import { splitSquat } from './lunge.js';
import { squatWith } from './squat.js';
import { DEG, mix, track } from './timing.js';
import { fromHips } from './trunk.js';

const BAR = [0, 1.427, -.106], BEHIND = { arm: { bar: { at: BAR, width: .34, tip: -8, pole: [.35, -1, -.38] } }, girdle: [-.006, .010, -.010] };
const onBack = (fig) => barbell(fig, { parent: fig.chest, at: BAR });

const slow = track([[1.7, 1, 1.02], [.25, 1], [1.3, 0, 1], [.65, 0]]), slowEffort = track([[1.4, .55], [.5, 1], [.8, 1], [.6, .4], [.6, .3]]), slowAir = track([[1.7, 1], [.3, 1], [1.3, 0], [.6, .1]]);
const held = track([[1.05, 1, .95], [1, 1], [1.5, 0, 1.05], [.45, 0]]), heldEffort = track([[.7, .85], [.35, 1], [1, 1], [1.5, .4], [.45, .3]]), heldAir = track([[1.05, 0], [.9, 0], [1.55, 1], [.5, .9]]);
const squatting = (t) => ({ breath: slowAir.at(t), heat: slowEffort.at(t) }), raising = (t) => ({ breath: heldAir.at(t), heat: heldEffort.at(t) });

// Down under control and up as fast as possible.
export const speedSquat = squatWith({ times: { down: track([[.85, 1, 1], [.05, 1], [.55, 0, .9], [.75, 0]]), effort: track([[.7, .5], [.2, 1], [.35, 1], [.45, .2], [.5, .1]]), air: track([[.85, 1], [.15, 1], [.45, 0], [.55, .6], [.2, .8]]) } });

// The instep of the back foot on a bench, and the bar on the shoulders.
export const oneLegSquat = {
  ...splitSquat,
  views: { front: { ...splitSquat.views.front, d: 5.3, y: .90 }, back: { ...splitSquat.views.back, d: 5.3, y: .90 } },
  gear: (fig) => together(bench(fig, { top: .40, from: -.42, to: .42, across: -.62 }), onBack(fig)),
  pose: (t) => ({ ...splitSquat.pose(t), ...BEHIND }),
};

// On rails with the feet well ahead: as on a chair, over upright shins.
const RAIL = -.106, AHEAD = .43;
export const chairSquat = {
  total: slow.total,
  views: { front: { yaw: .95, y: .92, d: 5.5, z: .10 }, back: { yaw: Math.PI - .85, y: .92, d: 5.5, z: .10 } },
  gear: (fig) => together(onBack(fig), smithRails(fig, { z: RAIL })),
  pose(t) {
    const k = slow.at(t), pitch = 2, [, z] = fromHips([BAR[1], BAR[2]], pitch);
    return { body: { at: [0, mix(.752, .450, k), RAIL - z], pitch }, neck: -2, thigh: Math.max(k, .2), ...BEHIND, foot: { x: .150, z: AHEAD, toes: 12, knees: 14 }, ...squatting(t) };
  },
};

// Lying under the bar of the rails, with the middle of the soles on it.
const FLOOR = [.106, 0], OVER = .030, SOLE = .087, soleBar = (ankle) => [ankle + SOLE + .014, OVER - .045];
export const smithLegPress = {
  total: slow.total,
  views: { front: { yaw: 1.05, y: .62, d: 5.8, up: .55, z: -.10 } },
  ground: [1.1, 1.7, -.15],
  gear: (fig) => together(looseBar(fig), smithRails(fig, { z: OVER - .045, height: 1.55, follow: (pose) => pose.sled[0] })),
  pose(t) {
    const k = slow.at(t + 2.0), ankle = mix(.900, .625, k);
    return { open: true, body: { at: [0, ...FLOOR], pitch: -90 }, neck: 4, arm: PALMS, leg: { ...legTo(FLOOR, -90, [ankle, OVER], -180), out: 4 }, sled: soleBar(ankle), thigh: mix(.2, 1, k), ...squatting(t + 2.0) };
  },
};

// The sled of the hack squat, much closer to lying.
const LAID = { pitch: -60, sole: -48, ankle: [.44, .52] }, axis = [Math.cos(LAID.pitch * DEG), Math.sin(LAID.pitch * DEG)], facing = [-axis[1], axis[0]];
const hipsAt = (along) => [0, 1].map((i) => LAID.ankle[i] + axis[i] * along - facing[i] * .150);
export const lyingSquat = {
  ...hackSquat,
  views: { front: { yaw: 1.05, y: .70, d: 5.8, up: .60, z: -.16 } },
  ground: [1.0, 1.9, -.15],
  gear: (fig) => hackSled(fig, { ...LAID, hips: hipsAt(.785) }),
  pose(t) {
    const pose = hackSquat.pose(t), k = slow.at(t), hips = hipsAt(mix(.803, .530, k));
    return { ...pose, body: { at: [0, ...hips], pitch: LAID.pitch }, neck: 10, leg: { ...legTo(hips, LAID.pitch, LAID.ankle, LAID.sole), out: 6 }, sled: hips, thigh: mix(.2, 1, k), ...squatting(t) };
  },
};
lyingSquat.total = slow.total;

// Between the low handles of a lever machine.
export const leverDeadlift = {
  ...trapDeadlift,
  views: { front: { ...trapDeadlift.views.front, d: 5.5 }, back: { ...trapDeadlift.views.back, d: 5.5 } },
  ground: [1.0, 1.4, -.15],
  gear: (fig) => leverArms(fig, { pivot: [.30, -1.02], out: .400 }),
};

// Up on the toes, knees ahead and the trunk back in one line with the thighs; one hand on an upright.
const HOLD = { x: .430, y: 1.02, z: .16 };
export const sissySquat = {
  total: slow.total + .8,
  views: { front: { yaw: 1.00, y: .88, d: 5.2, z: -.02 }, back: { yaw: Math.PI - .95, y: .88, d: 5.2, z: -.02 } },
  ground: [1.0, 1.4, 0],
  gear: (fig) => together(post(fig, { at: [-HOLD.x - .012, HOLD.z + .030], height: 1.55 }), chestPlate(fig, { at: [1.235, .166], lean: 6 })),
  pose(time) {
    // A second at the bottom.
    const t = time < 1.8 ? time : time < 2.6 ? 1.8 : time - .8, k = slow.at(t), heel = mix(20, 50, k), ankle = onBall(0, heel), shin = mix(3, 50, k) * DEG, back = mix(1, 43, k) * DEG;
    const hips = [ankle[0] + .395 * Math.cos(shin) + .423 * Math.cos(back), ankle[1] + .395 * Math.sin(shin) - .423 * Math.sin(back)], pitch = -back / DEG;
    return {
      body: { at: [0, ...hips], pitch },
      neck: mix(0, 16, k),
      arm: [{ bar: { at: [0, 1.200, .222], width: .030, tip: 40, lean: -58, spin: 16, pole: [.9, -1, .2] } }, { world: { at: [0, HOLD.y, HOLD.z], width: HOLD.x, tip: 88, lean: 20, spin: 90, pole: [.7, -1, -.4] } }],
      girdle: [[0, 0, .006], [0, 0, mix(0, .014, k)]],
      leg: { ...legTo(hips, pitch, ankle, heel), toe: heel, out: 3 },
      thigh: Math.max(k, .2),
      ...squatting(t),
    };
  },
};

// From level, with the feet held, until the trunk is upright over the knees.
const KNEE = [.82, 0], CROSSED = [.010, -.022].map((high) => ({ bar: { at: [0, 1.318 + high, .165], width: -.085, tip: 30, lean: -62, spin: 20, pole: [.8, -1, .3] } }));
export const gluteHamRaise = {
  total: held.total,
  views: { front: { yaw: 1.10, y: .92, d: 5.6, up: .45, z: .20 }, back: { yaw: Math.PI - .95, y: .92, d: 5.6, up: .65, z: .20 } },
  ground: [.9, 1.7, .15],
  gear: (fig) => gluteHam(fig, { knee: KNEE, ankle: [KNEE[0], KNEE[1] - .395] }),
  pose(t) {
    const lean = mix(89, 7, held.at(t)), a = lean * DEG;
    return { body: { at: [0, KNEE[0] + .423 * Math.cos(a), KNEE[1] + .423 * Math.sin(a)], pitch: lean }, neck: mix(-10, -2, held.at(t)), arm: CROSSED, girdle: [0, 0, .012], leg: { hip: 0, knee: 90 - lean, ankle: 2, out: 0 }, ...raising(t) };
  },
};

// Face down with the hips past the end of a tall bench: the legs swing back until they are level.
const TALL = .86;
export const reverseHyper = {
  total: held.total,
  views: { back: { yaw: Math.PI - .95, y: .78, d: 5.6, up: .75, z: -.02 }, front: { yaw: 1.10, y: .78, d: 5.6, up: .45, z: -.02 } },
  ground: [.9, 1.8, 0],
  gear: (fig) => bench(fig, { top: TALL, from: .035, to: 1.00 }),
  pose(t) {
    const k = held.at(t);
    return {
      body: { at: [0, TALL + .108, 0], pitch: 90 }, neck: -12,
      arm: { world: { at: [0, TALL - .060, .640], width: .185, tip: 200, lean: -40, spin: 60, pole: [1, .1, -.5] } }, girdle: [0, .010, .012],
      leg: { hip: mix(80, 1, k), knee: mix(8, 3, k), ankle: mix(20, 44, k), out: 0 }, ...raising(t),
    };
  },
};

// On the floor with the ankles held: a straight line down until the hands catch it.
const PAD = .07, KNEEL = [PAD + .054, 0], low = track([[2.2, 1, 1.05], [.35, 1], [1.5, 0, .95], [.6, 0]]), lowEffort = track([[.8, .6], [1.1, 1], [1.2, 1], [.9, .55], [.65, .35]]), lowAir = track([[2.2, 1], [.35, 1], [1.4, 0], [.7, .1]]);
export const floorGluteHam = {
  total: low.total,
  views: { front: { yaw: 1.15, y: .62, d: 5.4, up: .35, z: .30 }, back: { yaw: Math.PI - 1.0, y: .62, d: 5.4, up: .55, z: .30 } },
  ground: [.9, 1.9, .30],
  gear: (fig) => kneelingPad(fig, { top: PAD, from: -.16, to: .16, roller: [KNEEL[0] + .092, -.350] }),
  pose(t) {
    const k = low.at(t), lean = mix(2, 74, k), a = lean * DEG, ready = k ** 2.2;
    return {
      open: true, body: { at: [0, KNEEL[0] + .423 * Math.cos(a), KNEEL[1] + .423 * Math.sin(a)], pitch: lean }, neck: mix(0, -16, k),
      arm: { bar: { at: [0, mix(1.270, 1.292, ready), mix(.230, .366, ready)], width: mix(.165, .235, ready), tip: mix(28, 14, ready), spin: mix(30, 4, ready), pole: [mix(.4, .7, k), -1, -.2] } },
      leg: { hip: 0, knee: 91 - lean, ankle: 34, out: 0 }, breath: lowAir.at(t), heat: lowEffort.at(t),
    };
  },
};

// The starts of the Olympic lifts: lower hips and a more upright trunk, and for the snatch a very wide grip.
export const cleanDeadlift = deadliftWith({ crouch: [100, 24] });
export const snatchDeadlift = { ...deadliftWith({ width: .440, lean: 22, crouch: [102, 26] }), views: { front: { yaw: .85, y: .86, d: 5.2 }, back: { yaw: Math.PI - .80, y: .86, d: 5.2 } } };
export const wideStiffLegs = hingeWith({ knees: [9, 13], lean: 92, width: .185, drop: .045, stance: { x: .330, toes: 24, knees: 22 } });

// Kneeling on a mat: the hips go back to the calves.
const MAT = .04, KNEES = [MAT + .054, .10];
export const kneelingSquat = {
  total: slow.total,
  views: { front: { yaw: .95, y: .68, d: 5.0, up: .25 }, back: { yaw: Math.PI - .85, y: .68, d: 5.0, up: .35 } },
  gear: (fig) => together(platform(fig, { top: MAT, from: -.62, to: .30, width: .70 }), onBack(fig)),
  pose(t) {
    const k = slow.at(t), away = mix(1, 55, k), pitch = mix(3, 36, k), hips = [KNEES[0] + .423 * Math.cos(away * DEG), KNEES[1] - .423 * Math.sin(away * DEG)];
    return { body: { at: [0, ...hips], pitch }, neck: -pitch * .55, ...BEHIND, leg: { hip: away + pitch, knee: 90 + away, ankle: 58, out: 7 }, thigh: Math.max(k, .2), ...squatting(t) };
  },
};

// Bent over with the lever on the tailbone and the balls of the feet on a block.
const STEP = .12, FOOT = -.10, FOLD = 78, RESTS = { y: .80, z: .60 };
export const donkeyCalf = {
  total: held.total,
  views: { back: { yaw: Math.PI - 1.0, y: .72, d: 5.4, up: .45, z: .02 }, front: { yaw: 1.0, y: .72, d: 5.4, up: .30, z: .02 } },
  ground: [.9, 1.6, 0],
  gear: (fig) => together(donkeyLever(fig, { block: { top: STEP, edge: FOOT + .080 }, pivot: [1.02, -.88] }), post(fig, { at: [0, .82], height: RESTS.y + .06, bar: { y: RESTS.y, z: RESTS.z } })),
  pose(t) {
    const heel = mix(-17, 36, held.at(t)), ankle = onBall(FOOT, heel, STEP), back = FOOT - .030, hips = [ankle[0] + Math.sqrt(.8135 ** 2 - (back - ankle[1]) ** 2), back];
    return {
      body: { at: [0, ...hips], pitch: FOLD }, neck: -26,
      arm: { world: { at: [0, RESTS.y, RESTS.z], width: .190, tip: 108, pole: [.8, -.4, -1] } }, girdle: [0, 0, .006],
      leg: { ...legTo(hips, FOLD, ankle, heel), toe: heel, out: 2 }, pad: [hips[0] + .124, hips[1] - .056], ...raising(t),
    };
  },
};

// Seated with almost straight legs; only the ankles move the plate.
const SEAT = .50, SITS = [SEAT + .092, 0], LEANS = -14, onSeat = (at) => { const [y, z] = fromHips(at, LEANS); return [SITS[0] + y, SITS[1] + z]; }, OUT = [.500, .794], GRIP = { x: .285, y: SEAT + .022, z: .03 };
const turned = (angle) => ({ down: [-Math.cos(angle * DEG), -Math.sin(angle * DEG)], ahead: [-Math.sin(angle * DEG), Math.cos(angle * DEG)] });
export const seatedCalfPress = {
  total: held.total,
  views: { front: { yaw: 1.10, y: .66, d: 5.2, up: .45, z: .30 }, back: { yaw: Math.PI - 1.10, y: .66, d: 5.2, up: .55, z: .30 } },
  ground: [.9, 1.7, .30],
  gear: (fig) => calfPress(fig, { seat: SEAT, back: { middle: onSeat([1.21, -.112]), facing: 90 + LEANS, length: .62 }, grips: GRIP, pivot: [.10, .98] }),
  pose(t) {
    const heel = mix(-16, 34, held.at(t)), { down, ahead } = turned(-88 + heel), ball = [0, 1].map((i) => OUT[i] + down[i] * .055 + ahead[i] * .112);
    return {
      body: { at: [0, ...SITS], pitch: LEANS }, neck: 8,
      arm: { world: { at: [0, GRIP.y, GRIP.z], width: GRIP.x, tip: 172, spin: 90, pole: [.4, 0, -1] } },
      leg: { ...legTo(SITS, LEANS, OUT, -88 + heel), toe: Math.max(0, heel), out: 3 }, sled: [ball[0], ball[1] + .034], ...raising(t),
    };
  },
};

// Seated on a bench, one foot on the block and a dumbbell on that thigh.
export const oneLegSeatedCalf = {
  ...seatedCalfRaise,
  only: 'left',
  views: { back: { yaw: Math.PI - .95, y: .62, d: 4.7, up: .35, z: .12 }, front: { yaw: 1.00, y: .62, d: 4.7, up: .35, z: .14 } },
  gear: (fig) => together(bench(fig, { top: .50, from: -.60, to: .15 }), calfBlock(fig, { top: .11, edge: .410 }), dumbbells(fig, { sides: [0] })),
  pose(t) {
    const pose = seatedCalfRaise.pose(t), [y, z] = pose.pad;
    return {
      ...pose, neck: 6,
      arm: [{ world: { at: [0, y + .016, z - .035], width: .105, tip: 118, pole: [1, -.6, -.6] } }, ON_HIP],
      leg: [pose.leg, null], foot: [null, { x: .150, z: .36, toes: 10, knees: 8 }],
    };
  },
};
