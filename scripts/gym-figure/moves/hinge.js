import { barbell, dumbbells } from '../gear.js';
import { DEG, mix, track } from './timing.js';
import { fromHips } from './trunk.js';

// Romanian deadlift: the hips go back over upright shins and the bar slides down the leg.
const down = track([[2, 1, 1.02], [.2, 1], [1.35, 0, 1], [.75, 0]]);
const effort = track([[1.8, .7], [.4, 1], [.75, 1], [.6, .3], [.75, .25]]);
const air = track([[2, 1], [.5, 1], [1.2, 0], [.6, .3]]);

const KNEE = .47, THIGH = .423, WIDTH = .275, ARM = .586;
const STRAIGHT = Math.sqrt(ARM ** 2 - (WIDTH - .166) ** 2);

const hingeWith = ({ knees, lean }) => ({
  total: down.total,
  views: { front: { yaw: .95, y: .86, d: 4.9 }, back: { yaw: Math.PI - .85, y: .86, d: 4.9 } },
  gear: (fig) => barbell(fig),
  pose(t) {
    const k = down.at(t), trunk = down.at(t + .06), head = down.at(t - .06);
    const knee = mix(...knees, k), pitch = mix(0, lean, trunk), spine = mix(0, -2, trunk);
    const hips = [KNEE - .004 + THIGH * Math.cos(knee * DEG), -.004 - THIGH * Math.sin(knee * DEG)];
    const reach = fromHips([1.392, .004], pitch, spine), shoulder = [hips[0] + reach[0], hips[1] + reach[1]];
    // Front of the leg at a height, with the bar touching it.
    const leg = (y) => (y > KNEE ? mix(-.004, hips[1], (y - KNEE) / (hips[0] - KNEE)) + mix(.082, .125, Math.min(1, (y - KNEE) / .33)) : .078 - (KNEE - y) * .05);
    // As low as straight arms let it.
    let low = .1, high = shoulder[0];
    for (let i = 0; i < 30; i++) {
      const y = (low + high) / 2;
      if (Math.hypot(shoulder[0] - y, shoulder[1] - leg(y)) > STRAIGHT) low = y; else high = y;
    }
    const bar = [0, high, leg(high)];
    return {
      body: { at: [0, ...hips], pitch },
      spine,
      neck: mix(0, -28, head),
      arm: { world: { at: bar, width: WIDTH, tip: Math.atan2(bar[2] - shoulder[1], bar[1] - shoulder[0]) / DEG, pole: [.8, 0, -1] } },
      girdle: [0, -.006, .004],
      foot: { x: .105, z: -.004, toes: 8, knees: 6 },
      breath: air.at(t),
      heat: effort.at(t),
    };
  },
});
export const hinge = hingeWith({ knees: [9, 22], lean: 84 });
// The knees do not move, and the bar goes on down.
export const stiffLegs = hingeWith({ knees: [9, 12], lean: 96 });

// With dumbbells: at the sides standing up, and close to the shins on the way down.
const SIDE = .243, HANG = Math.sqrt(.592 ** 2 - (SIDE - .166) ** 2);
export const dumbbellHinge = {
  ...hinge,
  gear: dumbbells,
  pose(t) {
    const k = down.at(t), trunk = down.at(t + .06), pitch = mix(0, 82, trunk), spine = mix(0, -2, trunk), knee = mix(10, 20, k);
    const hips = [KNEE - .004 + THIGH * Math.cos(knee * DEG), -.004 - THIGH * Math.sin(knee * DEG)];
    const reach = fromHips([1.392, .004], pitch, spine), shoulder = [hips[0] + reach[0], hips[1] + reach[1]];
    // Under the shoulder until it goes past the foot, and then over it.
    const free = shoulder[1] + .02, z = (free + .175 - Math.sqrt((free - .175) ** 2 + .0016)) / 2, y = shoulder[0] - Math.sqrt(HANG ** 2 - (shoulder[1] - z) ** 2);
    const pose = hinge.pose(t);
    return {
      ...pose,
      body: { at: [0, ...hips], pitch },
      spine,
      arm: { world: { at: [0, y, z], width: SIDE, tip: Math.atan2(z - shoulder[1], y - shoulder[0]) / DEG, spin: mix(88, 62, k), pole: [.8, 0, -1] } },
    };
  },
};

// The bar stays on the back, as in a squat.
const BACK_BAR = [0, 1.427, -.106], bowed = hingeWith({ knees: [10, 20], lean: 80 });
export const goodMorning = {
  ...bowed,
  gear: (fig) => barbell(fig, { parent: fig.chest, at: BACK_BAR }),
  pose: (t) => ({ ...bowed.pose(t), arm: { bar: { at: BACK_BAR, width: .34, tip: -8, pole: [.35, -1, -.36] } }, girdle: [-.006, .010, -.010], foot: { x: .13, z: -.004, toes: 10, knees: 8 } }),
};
