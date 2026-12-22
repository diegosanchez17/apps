import { barbell } from '../gear.js';
import { mix, track } from './timing.js';
import { fromHips } from './trunk.js';

const lift = track([[1.1, 1, .95], [.7, 1], [1.5, 0, 1.05], [.4, 0]]);
const effort = track([[.8, .8], [.3, 1], [.7, 1], [1.5, .35], [.4, .35]]);
const air = track([[1.15, 0], [.6, 0], [1.55, 1], [.4, .9]]);

// The upper back stays on the floor and the body turns around it.
const BLADES = [1.40, -.100], FLOOR = [.004, -.44];
// On the crease of the hips, with its foam.
const BAR = [0, .925, .158];

export const gluteBridge = {
  total: lift.total,
  views: { front: { yaw: 1.10, y: .34, d: 3.9, up: .75, z: -.05 } },
  ground: [1.1, 1.8, -.1],
  gear: (fig) => barbell(fig, { parent: fig.root, at: BAR, pad: true }),
  pose(t) {
    const k = lift.at(t), pitch = mix(-90, -115, k), spine = mix(0, 14, k), away = fromHips(BLADES, pitch, spine);
    return {
      body: { at: [0, FLOOR[0] - away[0], FLOOR[1] - away[1]], pitch },
      // The back rolls off the floor from the hips up; the head stays on it.
      spine,
      neck: mix(3, 13, k),
      arm: { bar: { at: BAR, width: .33, tip: 165, pole: [1, .2, -.8] } },
      foot: { x: .165, z: .49, toes: 14, knees: 9 },
      breath: air.at(t),
      heat: effort.at(t),
    };
  },
};

// With no weight, and the hands flat on the floor.
export const floorBridge = {
  ...gluteBridge,
  gear: () => ({ show() {} }),
  pose: (t) => ({ ...gluteBridge.pose(t), open: true, arm: { world: { at: [0, -.004, .115], width: .285, tip: 90, spin: 4, pole: [1, .1, -.2] } } }),
};

// The left leg does it all, with the right knee over the chest.
export const singleBridge = {
  ...floorBridge,
  only: 'left',
  pose(t) {
    const pose = floorBridge.pose(t), k = lift.at(t);
    return { ...pose, foot: [{ ...pose.foot, x: .095, toes: 6, knees: 3 }, null], leg: [null, { hip: mix(106, 84, k), knee: 98, ankle: 4, out: 2 }] };
  },
};
