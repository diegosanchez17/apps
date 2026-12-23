import { cableRope, platform, rowSeat, together } from '../gear.js';
import { legTo } from './legs.js';
import { DEG, mix, track } from './timing.js';
import { fromHips } from './trunk.js';

const pull = track([[1.15, 1, .95], [1, 1], [1.75, 0, 1.05], [.5, 0]]);
const blades = track([[.8, 1], [2.1, 1], [1.2, 0], [.3, 0]]);
const effort = track([[.8, .85], [.35, 1], [1, 1], [1.75, .3], [.5, .2]]);
const air = track([[1.15, 0], [.9, 0], [1.85, 1], [.5, .9]]);

export const SEAT = .40, HIPS = [SEAT + .092, 0], PITCH = -3, HIP = 95, KNEE = 24;
const point = (at) => { const [y, z] = fromHips(at, PITCH); return [HIPS[0] + y, HIPS[1] + z]; };
const SHOULDER = point([1.398, 0]), BELLY = point([1.105, .168]), PULLEY = [0, .46, 1.42];
export const ROW = { shoulder: SHOULDER, belly: BELLY, pulley: PULLEY };
// Where the soles end up, from the angles of the legs.
const thigh = (HIP - PITCH) * DEG, shin = thigh - KNEE * DEG;
const ANKLE = [HIPS[0] - .423 * Math.cos(thigh) - .395 * Math.cos(shin), .423 * Math.sin(thigh) + .395 * Math.sin(shin)];

export const rowBench = (fig) => rowSeat(fig, { top: SEAT, feet: [ANKLE[0] + .055, ANKLE[1] + .092], lean: -8, pulley: PULLEY });
export const seatedRow = {
  total: pull.total,
  views: { front: { yaw: 1.0, y: .60, d: 5.3, up: .5, z: .52 }, back: { yaw: Math.PI - .75, y: .60, d: 5.1, up: .6, z: .46 } },
  ground: [.8, 1.9, .5],
  gear: (fig) => together(
    rowBench(fig),
    cableRope(fig, { pulley: PULLEY, rigid: true, length: .16 }),
  ),
  pose(t) {
    const k = pull.at(t), set = blades.at(t);
    return {
      body: { at: [0, ...HIPS], pitch: PITCH },
      neck: 2,
      arm: { world: { at: [0, mix(SHOULDER[0] - .20, BELLY[0], k), mix(SHOULDER[1] + .562, BELLY[1], k)], width: .065, tip: mix(108, 88, k), spin: 90, pole: [.16, -1, -.3] } },
      girdle: [mix(.004, -.010, set), mix(0, -.006, set), mix(.020, -.018, set)],
      leg: { hip: HIP, knee: KNEE, ankle: -4, out: 4 },
      bulge: k * .7,
      breath: air.at(t),
      heat: effort.at(t),
    };
  },
};

// Sitting on a step on top of the seat, the hands come from lower.
const STEP = .11, RAISED = [SEAT + STEP + .092, .015], CLOSER = ANKLE;
const above = (at) => { const [y, z] = fromHips(at, PITCH); return [RAISED[0] + y, RAISED[1] + z]; }, HIGH_SHOULDER = above([1.398, 0]), WAIST = above([1.095, .168]);
export const raisedRow = {
  ...seatedRow,
  views: { front: { ...seatedRow.views.front, y: .66 }, back: { ...seatedRow.views.back, y: .66 } },
  gear: (fig) => together(seatedRow.gear(fig), platform(fig, { top: SEAT + STEP, from: -.17, to: .17, width: .36, bottom: SEAT })),
  pose(t) {
    const k = pull.at(t);
    return {
      ...seatedRow.pose(t),
      body: { at: [0, ...RAISED], pitch: PITCH },
      arm: { world: { at: [0, mix(HIGH_SHOULDER[0] - .285, WAIST[0], k), mix(HIGH_SHOULDER[1] + .525, WAIST[1], k)], width: .065, tip: mix(118, 96, k), spin: 90, pole: [.16, -1, -.3] } },
      leg: { ...legTo(RAISED, PITCH, CLOSER, -10), out: 4 },
    };
  },
};

// With a rope and the elbows up, level with the shoulders. `end`: where the hands finish.
const highRope = ({ end, width, tip, lean, spin, low }) => ({
  ...seatedRow,
  views: { back: { yaw: Math.PI - .75, y: .70, d: 5.2, up: .7, z: .40 }, front: { yaw: .95, y: .70, d: 5.3, up: .5, z: .46 } },
  gear: (fig) => together(rowSeat(fig, { top: SEAT, feet: [ANKLE[0] + .055, ANKLE[1] + .092], lean: -8, pulley: PULLEY }), cableRope(fig, { pulley: PULLEY, length: .27 })),
  pose(t) {
    const k = pull.at(t), set = blades.at(t), [y, z] = point(end);
    return {
      ...seatedRow.pose(t),
      arm: { world: { at: [0, mix(SHOULDER[0] - low, y, k), mix(SHOULDER[1] + .588, z, k)], width: mix(.070, width, k), tip: mix(98, tip, k), lean: mix(0, lean, k), spin: mix(40, spin, k), pole: [1, mix(-.10, -.06, k), mix(-.2, -.45, k)] } },
      girdle: [mix(.004, -.010, set), mix(.004, 0, set), mix(.020, -.018, set)],
    };
  },
});
export const rowToNeck = highRope({ end: [1.520, .135], width: .235, tip: 58, lean: -18, spin: 40, low: .06 });
export const ropeRearRow = highRope({ end: [1.380, .160], width: .215, tip: 84, lean: -16, spin: 34, low: .04 });

// Kneeling below a high pulley: the rope comes to the upper chest with the elbows out.
const KNEES = [.478, -.010], LEANT = 6, kneels = (at) => { const [y, z] = fromHips(at, LEANT); return [KNEES[0] + y, KNEES[1] + z]; }, JOINT = kneels([1.398, 0]), UPPER = kneels([1.375, .170]);
export const kneelingRow = {
  ...seatedRow,
  views: { back: { yaw: Math.PI - .75, y: .84, d: 4.9, up: .4, z: .16 }, front: { yaw: .95, y: .84, d: 4.9, up: .35, z: .20 } },
  ground: [.9, 1.3, 0],
  gear: (fig) => cableRope(fig, { pulley: [0, 2.35, 1.25], length: .27 }),
  pose(t) {
    const k = pull.at(t), set = blades.at(t);
    return {
      ...seatedRow.pose(t),
      body: { at: [0, ...KNEES], pitch: LEANT },
      neck: -8,
      arm: { world: { at: [0, mix(JOINT[0] + .362, UPPER[0], k), mix(JOINT[1] + .468, UPPER[1], k)], width: mix(.070, .225, k), tip: mix(52, 48, k), lean: mix(0, -14, k), spin: mix(84, 50, k), pole: [1, mix(-.6, -.55, k), mix(.1, -.45, k)] } },
      leg: { hip: LEANT + 1, knee: 91, ankle: 58, out: 2 },
    };
  },
};
