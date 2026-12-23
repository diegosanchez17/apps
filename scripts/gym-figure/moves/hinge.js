import { barbell, bench, cableRope, dumbbells, lowPulley, platform, together } from '../gear.js';
import { smithRails } from '../machines.js';
import { DEG, mix, track } from './timing.js';
import { fromHips } from './trunk.js';

// Romanian deadlift: the hips go back over upright shins and the bar slides down the leg.
const down = track([[2, 1, 1.02], [.2, 1], [1.35, 0, 1], [.75, 0]]);
const effort = track([[1.8, .7], [.4, 1], [.75, 1], [.6, .3], [.75, .25]]);
const air = track([[2, 1], [.5, 1], [1.2, 0], [.6, .3]]);

const KNEE = .47, THIGH = .423, WIDTH = .275, ARM = .586;
const STRAIGHT = Math.sqrt(ARM ** 2 - (WIDTH - .166) ** 2);

// `stand`: height of what the feet are on.
export const hingeWith = ({ knees, lean, stand = 0, width = WIDTH, stance = null, drop = 0 }) => ({
  total: down.total,
  views: { front: { yaw: .95, y: .86, d: 4.9 }, back: { yaw: Math.PI - .85, y: .86, d: 4.9 } },
  gear: (fig) => barbell(fig),
  pose(t) {
    const k = down.at(t), trunk = down.at(t + .06), head = down.at(t - .06);
    const knee = mix(...knees, k), pitch = mix(0, lean, trunk), spine = mix(0, -2, trunk);
    const hips = [KNEE - .004 - drop + THIGH * Math.cos(knee * DEG), -.004 - THIGH * Math.sin(knee * DEG)];
    const reach = fromHips([1.392, .004], pitch, spine), shoulder = [hips[0] + reach[0], hips[1] + reach[1]];
    // Front of the leg at a height, with the bar touching it.
    const leg = (y) => (y > KNEE ? mix(-.004, hips[1], (y - KNEE) / (hips[0] - KNEE)) + mix(.082, .125, Math.min(1, (y - KNEE) / .33)) : .078 - (KNEE - y) * .05);
    // As low as straight arms let it.
    const straight = width === WIDTH ? STRAIGHT : Math.sqrt(.586 ** 2 - (width - .166) ** 2);
    let low = .1, high = shoulder[0];
    for (let i = 0; i < 30; i++) {
      const y = (low + high) / 2;
      if (Math.hypot(shoulder[0] - y, shoulder[1] - leg(y)) > straight) low = y; else high = y;
    }
    const bar = [0, high, leg(high)];
    return {
      body: { at: [0, hips[0] + stand, hips[1]], pitch },
      spine,
      neck: mix(0, -28, head),
      arm: { world: { at: [0, bar[1] + stand, bar[2]], width, tip: Math.atan2(bar[2] - shoulder[1], bar[1] - shoulder[0]) / DEG, pole: [.8, 0, -1] } },
      girdle: [0, -.006, .004],
      foot: { x: .105, z: -.004, toes: 8, knees: 6, ...(stand ? { y: stand } : {}), ...stance },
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

// With its back to a low pulley: the hands go back between the legs and the hips bring them forward again.
const BEHIND = [0, .12, -1.05], BETWEEN = Math.sqrt(.586 ** 2 - (.166 - .052) ** 2);
export const pullThrough = {
  ...hinge,
  views: { front: { yaw: 1.0, y: .82, d: 5.2, z: -.22 }, back: { yaw: Math.PI - .80, y: .82, d: 5.2, z: -.22 } },
  ground: [.9, 1.4, -.30],
  gear: (fig) => together(lowPulley(fig, { at: BEHIND, facing: 0 }), cableRope(fig, { pulley: BEHIND, length: .20 })),
  pose(t) {
    const k = down.at(t), trunk = down.at(t + .06), pitch = mix(-1, 74, trunk), knee = mix(9, 28, k);
    const hips = [KNEE - .010 + THIGH * Math.cos(knee * DEG), -.004 - THIGH * Math.sin(knee * DEG)], reach = fromHips([1.392, .004], pitch), shoulder = [hips[0] + reach[0], hips[1] + reach[1]];
    const angle = mix(15, -44, k ** 1.15) * DEG;
    return {
      ...hinge.pose(t),
      body: { at: [0, ...hips], pitch },
      spine: 0,
      arm: { world: { at: [0, shoulder[0] - BETWEEN * Math.cos(angle), shoulder[1] + BETWEEN * Math.sin(angle)], width: .052, tip: 180 - angle / DEG, spin: 90, pole: [1, -.2, -.6] } },
      girdle: [0, 0, .006],
      foot: { x: .235, z: -.004, toes: 16, knees: 16 },
    };
  },
};

// Standing on a plate, for a longer way down.
export const deficitHinge = { ...hingeWith({ knees: [9, 24], lean: 92, stand: .06 }), gear: (fig) => together(platform(fig, { top: .06, from: -.20, to: .26, width: .56 }), barbell(fig)) };

// Almost straight, still legs.
const stiffly = hingeWith({ knees: [8, 9], lean: 88 });
export const stiffGoodMorning = { ...goodMorning, pose: (t) => ({ ...goodMorning.pose(t), ...(({ body, spine, neck }) => ({ body, spine, neck }))(stiffly.pose(t)) }) };

// On rails the bar goes straight down over the feet, with the knees fixed.
const RAIL = .128;
export const smithStiffLegs = {
  ...hinge,
  gear: (fig) => together(barbell(fig), smithRails(fig, { z: RAIL })),
  pose(t) {
    const k = down.at(t), pitch = mix(0, 82, k), knee = 11, back = Math.sin(Math.PI / 2 * k);
    const hips = [KNEE - .004 + THIGH * Math.cos((knee + 5 * back) * DEG), -.004 - THIGH * Math.sin((knee + 5 * back) * DEG)];
    const reach = fromHips([1.392, .004], pitch), shoulder = [hips[0] + reach[0], hips[1] + reach[1]], low = shoulder[0] - Math.sqrt(STRAIGHT ** 2 - (shoulder[1] - RAIL) ** 2);
    return { ...hinge.pose(t), body: { at: [0, ...hips], pitch }, spine: 0, arm: { world: { at: [0, low, RAIL], width: WIDTH, tip: Math.atan2(RAIL - shoulder[1], low - shoulder[0]) / DEG, pole: [.8, 0, -1] } } };
  },
};

// Sitting far back on a bench with the feet wide, the trunk goes down between the thighs.
const BOX = .43;
export const seatedGoodMorning = {
  ...goodMorning,
  views: { front: { yaw: .95, y: .78, d: 5.3, up: .35, z: .12 }, back: { yaw: Math.PI - .85, y: .78, d: 5.3, up: .6, z: .12 } },
  ground: [1.1, 1.3, .1],
  gear: (fig) => together(bench(fig, { top: BOX, from: -.45, to: .45, across: -.04 }), barbell(fig, { parent: fig.chest, at: BACK_BAR })),
  pose(t) {
    const k = down.at(t);
    return { ...goodMorning.pose(t), body: { at: [0, BOX + .096, 0], pitch: mix(5, 57, k) }, spine: 0, neck: mix(-3, -24, k), foot: { x: .290, z: .30, toes: 30, knees: 42 } };
  },
};
