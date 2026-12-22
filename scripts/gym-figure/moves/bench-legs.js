// Lying on a flat bench, only the legs move.
import { bench } from '../gear.js';
import { mix, track } from './timing.js';

const raise = track([[1.35, 1, .98], [1, 1], [1.8, 0, 1.02], [.35, 0]]);
const effort = track([[.8, .9], [.5, 1], [1.05, .85], [1.8, .9], [.35, .8]]);
const air = track([[1.35, 0], [.9, 0], [1.85, 1], [.4, .9]]);
const BENCH = .43;

export const benchLegRaise = {
  total: raise.total,
  views: { front: { yaw: 1.05, y: .66, d: 4.9, up: 1.0, z: .10 } },
  ground: [1.0, 1.9, .05],
  gear: (fig) => bench(fig, { top: BENCH, from: -.96, to: .10 }),
  pose(t) {
    const k = raise.at(t), late = raise.at(t - .1);
    return {
      body: { at: [0, BENCH + .106, 0], pitch: -90 },
      neck: 3,
      // Hands on the edges of the bench, beside the hips.
      arm: { world: { at: [0, BENCH - .020, -.045], width: .158, tip: 96, spin: 78, pole: [1, 0, -.9] } },
      leg: { hip: mix(-1, 88, k), knee: 6, ankle: 24 + (k - late) * 8, out: 0 },
      breath: air.at(t),
      heat: effort.at(t),
    };
  },
};
