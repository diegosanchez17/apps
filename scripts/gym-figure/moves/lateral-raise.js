import { bench, dumbbells, together } from '../gear.js';
import { mix, track } from './timing.js';

const lift = track([[1.2, 1, .95], [1, 1], [1.7, 0, 1.05], [.45, 0]]);
const effort = track([[.9, .85], [.3, 1], [1, 1], [1.7, .2], [.45, .05]]);
const air = track([[1.25, 0], [.9, 0], [1.75, 1], [.45, .9]]);

export const lateralRaise = {
  total: lift.total,
  views: { front: { yaw: .42, y: .90, d: 4.9 }, back: { yaw: Math.PI - .42, y: .90, d: 4.9 } },
  gear: dumbbells,
  pose(t) {
    const k = lift.at(t), late = lift.at(t - .06);
    return {
      move: [0, -.008, 0],
      // Slightly in front of the body, with the little finger a bit higher, as if pouring water.
      arm: { elbow: mix(12, 17, k), out: mix(3, 80, k), raise: mix(2, 9, k), twist: mix(84, 100, late), wrist: 2 },
      girdle: [0, mix(0, .012, late), 0],
      foot: { x: .12, z: 0, toes: 9, knees: 8 },
      breath: air.at(t),
      heat: effort.at(t),
    };
  },
};

// On the edge of a flat bench.
const SEAT = .46;
export const seatedLateralRaise = {
  ...lateralRaise,
  views: { front: { yaw: .42, y: .84, d: 4.9, up: .2, z: .10 }, back: { yaw: Math.PI - .55, y: .84, d: 4.9, up: .4, z: .02 } },
  ground: [.9, 1.3, -.1],
  gear: (fig) => together(bench(fig, { top: SEAT, from: -.90, to: .14 }), dumbbells(fig)),
  pose: (t) => ({ ...lateralRaise.pose(t), move: undefined, body: { at: [0, SEAT + .092, 0], pitch: 0 }, foot: { x: .17, z: .40, toes: 12, knees: 10 } }),
};
