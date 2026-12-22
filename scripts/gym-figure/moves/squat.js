import { barbell } from '../gear.js';
import { DEG, mix, settle, track } from './timing.js';

const down = track([[1.75, 1, 1.05], [.22, 1], [1.35, 0, 1.08], [.78, 0]]);
const effort = track([[1.4, .55], [.5, 1], [.75, 1], [.72, .1], [.73, 0]]);
const air = track([[2.75, 1], [.55, 0], [.62, 1], [.18, 1]]);
// Where the bar rests on the back, on the standing figure.
const BAR = [0, 1.427, -.106];

const squatWith = ({ depth = .43, lean: most = 35, stance = { x: .155, toes: 14 }, knees = [24, 28], rest = .012 } = {}) => ({
  total: down.total,
  views: { front: { yaw: .8, y: .85, d: 4.9 }, back: { yaw: .8 + Math.PI * .92, y: .85, d: 4.9 } },
  gear: (fig) => barbell(fig, { parent: fig.chest, at: BAR }),
  pose(t) {
    const k = down.at(t), hips = down.at(t + .09), head = down.at(t - .08), go = effort.at(t);
    const stop = settle(t, down.total, 3.3), rising = Math.max(0, down.at(t - .12) - down.at(t + .12));
    const tilt = mix(6, most, hips) + rising * 7, lean = tilt * DEG;
    const up = BAR[1] - .893, back = BAR[2] + .001;
    return {
      // The bar travels in a straight line over the middle of the foot.
      move: [Math.sin(t * 2 * Math.PI / down.total) * .0025, mix(-rest, -depth, k) + stop * .003, .045 - (up * Math.sin(lean) + back * Math.cos(lean))],
      tilt,
      spine: mix(-2, -4, k) + rising * 2,
      neck: mix(-3, -21, head) - rising * 3,
      thigh: Math.max(k, go * .8),
      arm: { bar: { at: BAR, width: .34, tip: -8, pole: [.35, -1, mix(-.42, -.30, k)] } },
      girdle: [-.006, .010, -.010],
      foot: { x: stance.x, z: -.004, toes: stance.toes, knees: mix(...knees, k) - rising * 3 },
      breath: air.at(t),
      heat: go,
    };
  },
});
export const squat = squatWith();
export const fullSquat = squatWith({ depth: .555, lean: 36, stance: { x: .170, toes: 20 }, knees: [28, 34], rest: .022 });
export const wideSquat = squatWith({ depth: .475, lean: 33, stance: { x: .290, toes: 30 }, knees: [34, 40], rest: .050 });
export const narrowSquat = squatWith({ depth: .430, lean: 38, stance: { x: .090, toes: 8 }, knees: [8, 11] });
