import { barbell, bench, together } from '../gear.js';
import { mix, track } from './timing.js';
import { fromHips } from './trunk.js';

const lift = track([[1.15, 1, .95], [.7, 1], [1.7, 0, 1.05], [.4, 0]]);
const effort = track([[.8, .8], [.35, 1], [.7, 1], [1.7, .4], [.4, .4]]);
const air = track([[1.2, 0], [.6, 0], [1.75, 1], [.4, .9]]);

const BENCH = .42;
// The shoulder blades rest on the edge of the bench and the body turns around them.
const BLADES = [1.29, -.108], EDGE = [BENCH, -.40];
// On the crease of the hips, with its foam.
const BAR = [0, .925, .158];

export const hipThrust = {
  total: lift.total,
  views: { front: { yaw: 1.10, y: .44, d: 4.2, up: .48, z: -.05 } },
  ground: [1.1, 1.7, 0],
  gear: (fig) => together(bench(fig, { top: BENCH, from: -.55, to: .55, across: EDGE[1] - .10 }), barbell(fig, { parent: fig.root, at: BAR, pad: true })),
  pose(t) {
    const k = lift.at(t), pitch = mix(-47, -90, k), away = fromHips(BLADES, pitch);
    return {
      body: { at: [0, EDGE[0] - away[0], EDGE[1] - away[1]], pitch },
      neck: mix(10, 24, lift.at(t - .05)),
      arm: { bar: { at: BAR, width: .33, tip: 165, pole: [1, .2, -.8] } },
      foot: { x: .165, z: .415, toes: 14, knees: 9 },
      breath: air.at(t),
      heat: effort.at(t),
    };
  },
};
