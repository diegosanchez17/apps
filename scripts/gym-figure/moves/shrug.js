import { barbell, cableBar, dumbbells, lowPulley, together } from '../gear.js';
import { smithRails } from '../machines.js';
import { mix, track } from './timing.js';

// Straight arms: only the shoulders go up and down.
const up = track([[.95, 1, .95], [1, 1], [1.35, 0, 1.05], [.5, 0]]);
const effort = track([[.7, .85], [.3, 1], [.95, 1], [1.35, .25], [.5, .15]]);
const air = track([[1, 0], [.9, 0], [1.4, 1], [.5, .9]]);
const HEIGHT = .056, LOW = 1.398 - .008 - .580;

const shrug = ({ gear, arm }) => ({
  total: up.total,
  views: { front: { yaw: .45, y: 1.12, d: 4.5 }, back: { yaw: Math.PI - .45, y: 1.12, d: 4.5 } },
  gear,
  pose(t) {
    const k = up.at(t);
    return {
      move: [0, -.008, 0],
      neck: mix(0, 2, k),
      arm: arm(k),
      girdle: [mix(0, -.006, k), HEIGHT * k, mix(0, -.004, k)],
      foot: { x: .12, z: 0, toes: 9, knees: 8 },
      breath: air.at(t),
      heat: effort.at(t),
    };
  },
});

// The bar slides up the front of the thighs.
export const barbellShrug = shrug({
  gear: (fig) => barbell(fig),
  arm: (k) => ({ world: { at: [0, LOW + .012 + HEIGHT * k, .108], width: .235, tip: 170, pole: [.8, 0, -1] } }),
});
export const dumbbellShrug = shrug({ gear: dumbbells, arm: () => ({ elbow: 7, out: 5, raise: 1, twist: 86, wrist: 0 }) });

const PULLEY = [0, .10, .46];
export const cableShrug = {
  ...barbellShrug,
  views: { front: { yaw: .62, y: .92, d: 4.9, z: .10 }, back: { yaw: Math.PI - .50, y: .92, d: 4.9, z: .10 } },
  ground: [.8, .8, .05],
  gear: (fig) => together(lowPulley(fig, { at: PULLEY }), cableBar(fig, { pulley: PULLEY, half: .32 })),
};
// The bar goes up and down behind the glutes.
export const shrugBehind = shrug({
  gear: (fig) => barbell(fig),
  arm: (k) => ({ world: { at: [0, LOW + .022 + HEIGHT * k, -.150], width: .245, tip: 190, pole: [.9, 0, -1] } }),
});

export const smithShrugBehind = { ...shrugBehind, gear: (fig) => together(barbell(fig), smithRails(fig, { z: -.150 })) };
