import { bench, together } from '../gear.js';
import { ankleStrap, hyperBench } from '../machines.js';
import { legTo } from './legs.js';
import { DEG, mix, track } from './timing.js';

const down = track([[1.8, 1, 1], [.35, 1], [1.35, 0, 1], [.7, 0]]);
const effort = track([[1.5, .5], [.7, .9], [1.0, 1], [.6, 1], [.4, .7]]);
const air = track([[1.8, 1], [.35, 1], [1.35, 0], [.7, 0]]);

// Straight line at 45°, face down; the legs do not move and the trunk turns about the hips.
const LEAN = 45, ANKLE = [.27, -.62], HIPS = [ANKLE[0] + .8165 * Math.cos(LEAN * DEG), ANKLE[1] + .8165 * Math.sin(LEAN * DEG)];

export const backExtension = {
  total: down.total,
  views: { back: { yaw: Math.PI - .92, y: .74, d: 5.0, up: .75, z: .02 }, front: { yaw: 1.05, y: .74, d: 5.0, up: .3, z: .02 } },
  ground: [.9, 1.5, -.05],
  gear: (fig) => hyperBench(fig, { ankle: ANKLE, hips: HIPS, lean: LEAN }),
  pose(t) {
    const k = down.at(t), pitch = mix(LEAN, 120, k);
    return {
      body: { at: [0, ...HIPS], pitch },
      neck: mix(-3, -6, k),
      // Hands behind the head, without pulling on it.
      open: true,
      arm: { bar: { at: [0, 1.575, .010], width: .122, tip: -22, lean: -34, spin: 92, pole: [1, .05, .15] } },
      girdle: [0, .012, -.004],
      leg: { ...legTo(HIPS, pitch, ANKLE, LEAN), out: 1 },
      breath: air.at(t),
      heat: effort.at(t),
    };
  },
};

// On a flat bench with the hips at its edge and the legs held: from the straight line, down until the head is near the floor.
const TOP = .62, EDGE = [TOP + .100, .10];
export const benchExtension = {
  ...backExtension,
  views: { back: { yaw: Math.PI - .95, y: .62, d: 5.0, up: .95, z: .02 }, front: { yaw: 1.05, y: .62, d: 5.0, up: .5, z: .02 } },
  ground: [.9, 1.9, 0],
  gear: (fig) => together(bench(fig, { top: TOP, from: -.98, to: .02 }), ankleStrap(fig, { top: TOP, at: -.60 })),
  pose(t) {
    const k = down.at(t), pitch = mix(89, 124, k);
    return {
      ...backExtension.pose(t),
      body: { at: [0, ...EDGE], pitch },
      neck: mix(-6, -10, k),
      // Arms crossed on the chest.
      open: false,
      arm: [.010, -.022].map((high) => ({ bar: { at: [0, 1.318 + high, .165], width: -.085, tip: 30, lean: -62, spin: 20, pole: [.8, -1, .3] } })),
      girdle: [0, 0, .012],
      leg: { hip: pitch - 89, knee: 2, ankle: 62, out: 0 },
    };
  },
};
