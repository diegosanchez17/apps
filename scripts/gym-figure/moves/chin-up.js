import { mix, track } from './timing.js';
import { pullUp } from './pull-up.js';
import { fromHips } from './trunk.js';

const lift = track([[1.35, 1, .95], [1, 1], [1.95, 0, 1.08], [.5, 0]]);
const blades = track([[.7, 1], [2.6, 1], [1.2, 0], [.3, 0]]);
const effort = track([[.5, .8], [.75, 1], [1.1, 1], [1.95, .25], [.5, .15]]);
const air = track([[1.4, 0], [.9, 0], [2, 1], [.5, .9]]);

// Palms towards the face, hands closer than the shoulders; the trunk almost upright, arched at the waist.
const BAR = [0, 2.2, 0], HIPS = -5, WAIST = -9;
const SHOULDER = fromHips([1.398, 0], HIPS, WAIST);
// Hips when the arms are straight and when the head is level with the bar.
const HANG = [1.584 - SHOULDER[0], -.045 - SHOULDER[1]], UP = [2.015 - SHOULDER[0], -.185 - SHOULDER[1]];

export const chinUp = {
  ...pullUp,
  total: lift.total,
  views: { front: { yaw: .42, y: 1.44, d: 5.4 }, back: { yaw: Math.PI - .42, y: 1.44, d: 5.4 } },
  pose(t) {
    const k = lift.at(t), set = blades.at(t), late = lift.at(t - .12);
    return {
      body: { at: [0, mix(HANG[0], UP[0], k), mix(HANG[1], UP[1], k)], pitch: HIPS },
      spine: WAIST,
      neck: mix(-2, 5, k),
      arm: { world: { at: BAR, width: .145, tip: mix(0, 6, k), spin: 180, pole: [mix(.35, .22, k), mix(-.5, -1, k), mix(1, .35, k)] } },
      girdle: [mix(.004, -.006, set), mix(.034, -.010, set), mix(.004, -.012, set)],
      leg: { hip: 2 + (k - late) * 14, knee: 74 + (k - late) * 10, ankle: 30, out: 2 },
      bulge: k,
      breath: air.at(t),
      heat: effort.at(t),
    };
  },
};
