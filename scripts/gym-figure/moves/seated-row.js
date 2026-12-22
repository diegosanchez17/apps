import { cableRope, rowSeat, together } from '../gear.js';
import { DEG, mix, track } from './timing.js';
import { fromHips } from './trunk.js';

const pull = track([[1.15, 1, .95], [1, 1], [1.75, 0, 1.05], [.5, 0]]);
const blades = track([[.8, 1], [2.1, 1], [1.2, 0], [.3, 0]]);
const effort = track([[.8, .85], [.35, 1], [1, 1], [1.75, .3], [.5, .2]]);
const air = track([[1.15, 0], [.9, 0], [1.85, 1], [.5, .9]]);

const SEAT = .40, HIPS = [SEAT + .092, 0], PITCH = -3, HIP = 95, KNEE = 24;
const point = (at) => { const [y, z] = fromHips(at, PITCH); return [HIPS[0] + y, HIPS[1] + z]; };
const SHOULDER = point([1.398, 0]), BELLY = point([1.105, .168]), PULLEY = [0, .46, 1.42];
// Where the soles end up, from the angles of the legs.
const thigh = (HIP - PITCH) * DEG, shin = thigh - KNEE * DEG;
const ANKLE = [HIPS[0] - .423 * Math.cos(thigh) - .395 * Math.cos(shin), .423 * Math.sin(thigh) + .395 * Math.sin(shin)];

export const seatedRow = {
  total: pull.total,
  views: { front: { yaw: 1.0, y: .60, d: 5.3, up: .5, z: .52 }, back: { yaw: Math.PI - .75, y: .60, d: 5.1, up: .6, z: .46 } },
  ground: [.8, 1.9, .5],
  gear: (fig) => together(
    rowSeat(fig, { top: SEAT, feet: [ANKLE[0] + .055, ANKLE[1] + .092], lean: -8, pulley: PULLEY }),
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
