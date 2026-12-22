import { pulldown } from '../gear.js';
import { mix, track } from './timing.js';
import { fromHips } from './trunk.js';

const pull = track([[1.2, 1, .95], [1, 1], [1.85, 0, 1.06], [.5, 0]]);
// The shoulder blades go down before the elbows bend, and are the last to let go.
const blades = track([[.65, 1], [2.3, 1], [1.2, 0], [.4, 0]]);
const effort = track([[.8, .85], [.4, 1], [1, 1], [1.85, .25], [.5, .15]]);
const air = track([[1.2, 0], [.9, 0], [1.95, 1], [.5, .9]]);

const SEAT = .47, HIPS = [SEAT + .092, 0], PITCH = -20, WAIST = -10;
const point = (at) => { const [y, z] = fromHips(at, PITCH, WAIST); return [HIPS[0] + y, HIPS[1] + z]; };
const SHOULDER = point([1.398, 0]), CHEST = point([1.345, .143]);

// `high`: height of the bar over the shoulders with straight arms; from there to the upper chest. `poles`: where the
// elbows point at both ends.
const pulldownWith = ({ width, high, spin = 0, poles: [from, to] }) => ({
  total: pull.total,
  views: { front: { yaw: .75, y: .86, d: 4.7, z: .05 }, back: { yaw: Math.PI - .55, y: .86, d: 4.7, z: .05 } },
  ground: [.9, 1.1, .2],
  gear: (fig) => pulldown(fig, { seat: SEAT, thighs: [.675, .30] }),
  pose(t) {
    const k = pull.at(t), set = blades.at(t), HIGH = [SHOULDER[0] + high, SHOULDER[1] + .085];
    return {
      body: { at: [0, ...HIPS], pitch: PITCH },
      spine: WAIST,
      neck: mix(2, 10, k),
      arm: { world: { at: [0, mix(HIGH[0], CHEST[0], k), mix(HIGH[1], CHEST[1], k)], width, tip: 0, spin, pole: from.map((value, i) => mix(value, to[i], k)) } },
      girdle: [mix(.004, -.008, set), mix(.034, -.012, set), mix(.004, -.014, set)],
      foot: { x: .15, z: .40, toes: 10, knees: 8 },
      bulge: k * .8,
      breath: air.at(t),
      heat: effort.at(t),
    };
  },
});

export const latPulldown = pulldownWith({ width: .39, high: .553, poles: [[1, -.4, .35], [.55, -1, .05]] });
// Palms towards the face, hands closer than the shoulders and the elbows along the trunk.
export const underhandPulldown = pulldownWith({ width: .145, high: .592, spin: 180, poles: [[.35, -.5, 1], [.22, -1, .15]] });
// Palms to the front, hands closer than the shoulders.
export const closePulldown = pulldownWith({ width: .130, high: .604, poles: [[.7, -.5, .8], [.40, -1, .15]] });
