import { barbell } from '../gear.js';
import { mix, track } from './timing.js';

// Starts with the arms locked, as its sheet says.
const down = track([[1.8, 1, 1], [.25, 1], [1.2, 0, .92], [.85, 0]]);
const effort = track([[1.5, .5], [.5, 1], [.8, 1], [.55, .45], [.75, .45]]);
const air = track([[1.8, 1], [.35, 1], [1.1, 0], [.85, 0]]);

export const overheadPress = {
  total: down.total,
  views: { front: { yaw: .62, y: 1.10, d: 5.8 }, back: { yaw: Math.PI - .55, y: 1.10, d: 5.8 } },
  gear: (fig) => barbell(fig),
  pose(t) {
    const k = down.at(t), pass = Math.sin(Math.PI * k);
    return {
      move: [0, -.010, 0],
      spine: -pass * 2.5,
      neck: -pass * 7,
      // Round the face on the way, over the shoulders at the top.
      arm: { world: { at: [0, mix(1.985, 1.452, k), mix(.05, .098, k) + pass * .058], width: .30, tip: mix(-6, -22, k), pole: [mix(.8, .32, k), -1, mix(.4, .22, k)] } },
      girdle: [mix(-.004, 0, k), mix(.026, .002, k), 0],
      foot: { x: .15, z: 0, toes: 10, knees: 10 },
      breath: air.at(t),
      heat: effort.at(t),
    };
  },
};
