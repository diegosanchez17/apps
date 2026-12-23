import { barbell, dumbbells, platform, together } from '../gear.js';
import { hanging } from './lunge.js';
import { mix, track } from './timing.js';

// Right foot up, the left one follows; the left one goes down first, and then the right one.
const TOP = .34, AHEAD = .400;
const right = track([[.75, 1, 1], [3.05, 1], [.75, 0, 1], [.45, 0]]), left = track([[1.15, 0], [.85, 1, 1], [.55, 1], [.85, 0, 1], [1.6, 0]]);
const climb = track([[.70, 0], [1.10, 1, 1], [.95, 1], [1.10, 0, 1], [1.15, 0]]), shift = track([[.10, 0], [1.20, 1, 1], [1.95, 1], [1.20, 0, 1], [.55, 0]]);
const effort = track([[.7, .3], [.5, 1], [.6, .85], [.7, .3], [.5, .7], [.6, .7], [.8, .2], [.6, .15]]), air = track([[.7, 1], [1.15, 0], [.7, .3], [1.3, 1], [1.15, .9]]);

export const dumbbellStepUp = {
  total: climb.total,
  views: { front: { yaw: -.90, y: 1.02, d: 5.7, z: .20 }, back: { yaw: Math.PI + .80, y: 1.02, d: 5.7, z: .20 } },
  ground: [.8, 1.2, .20],
  gear: (fig) => together(platform(fig, { top: TOP, from: AHEAD - .125, to: AHEAD + .30, width: .62 }), dumbbells(fig)),
  pose(t) {
    const up = climb.at(t), s = shift.at(t), feet = [left.at(t), right.at(t)], bow = Math.sin(Math.PI * Math.min(1, Math.max(0, s))), pitch = 1 + 17 * bow;
    const hips = [.884 - .052 * bow + TOP * up, mix(-.004, AHEAD - .004, s) - .075 * bow];
    const foot = (k, lazy) => { const lift = Math.sin(Math.PI * k); return { x: .100, z: AHEAD * k ** 1.3 - .004, y: TOP * Math.min(1, k * 1.25) + .075 * lift, toes: 7, knees: 5, heel: lazy ? 34 * Math.max(bow * (1 - k), lift * .6) : 0 }; };
    return {
      body: { at: [0, ...hips], pitch },
      neck: -pitch * .6,
      arm: hanging(hips, pitch),
      foot: [foot(feet[0], true), foot(feet[1], false)],
      thigh: [.2, Math.max(bow, .2)],
      breath: air.at(t),
      heat: effort.at(t),
    };
  },
};

const BAR = [0, 1.427, -.106];
export const barbellStepUp = {
  ...dumbbellStepUp,
  gear: (fig) => together(platform(fig, { top: TOP, from: AHEAD - .125, to: AHEAD + .30, width: .62 }), barbell(fig, { parent: fig.chest, at: BAR })),
  pose: (t) => ({ ...dumbbellStepUp.pose(t), arm: { bar: { at: BAR, width: .34, tip: -8, pole: [.35, -1, -.38] } }, girdle: [-.006, .010, -.010] }),
};

// Left foot up; as that leg stretches, the other knee goes on up in front.
const placed = track([[.70, 1, 1], [3.10, 1], [.70, 0, 1], [.45, 0]]), rise = track([[.62, 0], [1.13, 1, 1], [.65, 1], [1.20, 0, 1], [1.35, 0]]), over = track([[.10, 0], [1.25, 1, 1], [1.05, 1], [1.30, 0, 1], [1.25, 0]]), knee = track([[.95, 0], [.95, 1, 1], [.45, 1], [1.05, 0, 1], [1.55, 0]]);
const kneeEffort = track([[.7, .4], [.6, 1], [1.1, .9], [.9, .7], [.8, .5], [.85, .15]]), kneeAir = track([[.7, 1], [1.10, 0], [.55, .2], [1.40, 1], [1.20, .8]]);
export const kneeStepUp = {
  ...dumbbellStepUp,
  total: placed.total,
  views: { front: { yaw: .90, y: 1.06, d: 5.8, z: .24 }, back: { yaw: Math.PI - .80, y: 1.06, d: 5.8, z: .24 } },
  gear: (fig) => platform(fig, { top: TOP, from: AHEAD - .125, to: AHEAD + .30, width: .62 }),
  pose(t) {
    const p = placed.at(t), k = rise.at(t), s = over.at(t), high = knee.at(t), bow = Math.sin(Math.PI * Math.min(1, Math.max(0, s))) * (1 - high * .6), pitch = 1 + 15 * bow;
    return {
      open: true,
      body: { at: [0, .880 - .052 * bow + TOP * k, mix(-.004, AHEAD - .004, s) - .075 * bow], pitch },
      neck: -pitch * .6,
      arm: [{ elbow: mix(16, 62, high), raise: mix(2, 32, high), out: 7, twist: 86 }, { elbow: mix(16, 40, high), raise: mix(2, -24, high), out: 7, twist: 86 }],
      foot: [
        { x: .090, z: AHEAD * p ** 1.3 - .004, y: TOP * Math.min(1, p * 1.25) + .075 * Math.sin(Math.PI * p), toes: 7, knees: 5 },
        { x: .090, z: (AHEAD + .385) * high ** 1.25 - .004, y: (TOP + .440) * Math.min(1, high * 1.12), toes: 6, knees: 4, heel: 34 * Math.sin(Math.PI * Math.min(1, s * .5 + high * .5)) * (1 - high) + 12 * high },
      ],
      thigh: [Math.max(bow, .2), .2],
      breath: kneeAir.at(t),
      heat: kneeEffort.at(t),
    };
  },
};
