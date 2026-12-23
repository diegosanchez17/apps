import { barbell, cableHandle, lowPulley, platform, together, trapBar } from '../gear.js';
import { rackPins } from '../machines.js';
import { DEG, mix, track } from './timing.js';
import { fromHips } from './trunk.js';

// Starts on the floor: the legs push first and the trunk finishes.
const up = track([[1.5, 1, 1.05], [.6, 1], [1.7, 0, 1], [.5, 0]]);
const effort = track([[.45, 1], [.8, 1], [.6, .6], [1.6, .55], [.85, .75]]);
const air = track([[1.5, 0], [.5, 0], [1.7, 1], [.6, 1]]);

const SHIN = .395, THIGH = .423, ANKLE = [.075, -.004], WIDTH = .275, ARM = .586;
const STRAIGHT = Math.sqrt(ARM ** 2 - (WIDTH - .166) ** 2);
// Height of the bar on the floor, held by its plates.
const FLOOR = .205;

// Hips over the legs, for how far up they are; the knees are straight sooner than the hips.
function legsAt(k, [deep, over] = [78, 14]) {
  const left = 1 - k, shin = over * left ** 2.2, knee = 4 + deep * left ** 1.5;
  const joint = [ANKLE[0] + SHIN * Math.cos(shin * DEG), ANKLE[1] + SHIN * Math.sin(shin * DEG)], thigh = (knee - shin) * DEG;
  return { joint, hips: [joint[0] + THIGH * Math.cos(thigh), joint[1] - THIGH * Math.sin(thigh)] };
}
const shoulderAt = (hips, pitch) => { const [y, z] = fromHips([1.392, .004], pitch); return [hips[0] + y, hips[1] + z]; };
// Depth of the bar at a height: against the shin and then against the thigh, rounding the knee without a corner.
function against({ joint, hips }, height) {
  const past = height - joint[0], shin = (joint[1] - ANKLE[1]) / (joint[0] - ANKLE[0]);
  const thigh = (hips[1] - joint[1]) / (hips[0] - joint[0]) + .048 / .33;
  const round = (Math.sqrt(past * past + .0036) + past) / 2;
  return joint[1] + .080 + shin * (past - round) + thigh * Math.min(round, .36);
}
const solve = (low, high, isLow) => { for (let i = 0; i < 40; i++) { const middle = (low + high) / 2; if (isLow(middle)) low = middle; else high = middle; } return high; };
const tooFar = (legs, pitch, height, straight = STRAIGHT) => { const [y, z] = shoulderAt(legs.hips, pitch); return Math.hypot(y - height, z - against(legs, height)) > straight; };
// The trunk leans just enough for straight arms to reach the bar on the floor.
const bentFor = (floor, legs, straight) => solve(30, 88, (pitch) => tooFar(legs, pitch, floor, straight));

// `from`: how far up it starts; `stand`: height of what the feet are on; `width`: of the grip; `crouch`: bend of the knees and lean of the shins on the floor.
export const deadliftWith = ({ from = 0, stand = 0, width = WIDTH, lean, crouch, gear = (fig) => barbell(fig) } = {}) => {
  const straight = Math.sqrt(ARM ** 2 - (width - .166) ** 2), BENT = bentFor(FLOOR - stand, legsAt(0, crouch), straight), { views } = { views: { front: { yaw: .95, y: .86, d: 4.9 }, back: { yaw: Math.PI - .85, y: .86, d: 4.9 } } };
  return {
  total: up.total,
  views,
  gear,
  pose(t) {
    const k = mix(from, 1, up.at(t)), legs = legsAt(k, crouch), { hips } = legs;
    // The trunk rises after the knees, and the bar hangs from it as low as straight arms let it.
    const pitch = BENT * (1 - k ** 1.45), shoulder = shoulderAt(hips, pitch);
    const height = solve(.1, shoulder[0], (at) => tooFar(legs, pitch, at, straight)), front = against(legs, height);
    return {
      body: { at: [0, hips[0] + stand, hips[1]], pitch },
      neck: -pitch * .32,
      arm: { world: { at: [0, height + stand, front], width, tip: Math.atan2(front - shoulder[1], height - shoulder[0]) / DEG, pole: [.8, 0, -1], ...(lean ? { lean } : {}) } },
      girdle: [mix(.002, -.006, k), -.006, mix(.006, -.006, k)],
      foot: { x: .115, z: ANKLE[1], y: stand, toes: 9, knees: 8 },
      breath: air.at(t),
      heat: effort.at(t),
    };
  },
  };
};
export const deadlift = deadliftWith();
export const deficitDeadlift = deadliftWith({ stand: .04, gear: (fig) => together(platform(fig, { top: .04, from: -.20, to: .26, width: .56 }), barbell(fig)) });
// From the pins of a rack, just below the knees.
const RACK = .40, [, PINS, PINNED] = deadliftWith({ from: RACK }).pose(0).arm.world.at;
export const rackPull = deadliftWith({ from: RACK, gear: (fig) => together(barbell(fig), rackPins(fig, { y: PINS, z: PINNED })) });

// Feet wide apart and hands between the legs: the trunk is more upright and the bar goes straight up.
const SUMO = { x: .400, toes: 34, knees: 40 }, GRIP = .160, HANG = Math.sqrt(.589 ** 2 - (GRIP - .166) ** 2), LINE = .085;
export const sumoDeadlift = {
  ...deadlift,
  views: { front: { yaw: .62, y: .84, d: 5.2 }, back: { yaw: Math.PI - .62, y: .84, d: 5.2 } },
  pose(t) {
    const k = up.at(t), pitch = 47 * (1 - k ** 1.35), hips = [mix(.520, .826, 1 - (1 - k) ** 1.15), mix(-.235, -.004, k ** .9)];
    const [y, z] = shoulderAt(hips, pitch), front = mix(LINE, .118, k ** 2);
    return {
      body: { at: [0, ...hips], pitch },
      neck: -pitch * .35,
      arm: { world: { at: [0, y - Math.sqrt(HANG ** 2 - (z - front) ** 2), front], width: GRIP, tip: 180 - Math.atan2(front - z, HANG) / DEG, pole: [.8, 0, -1] } },
      girdle: [mix(.002, -.006, k), -.006, mix(.006, -.006, k)],
      thigh: 1 - k,
      foot: { ...SUMO, z: -.02 },
      breath: air.at(t),
      heat: effort.at(t),
    };
  },
};

// Inside a hexagonal bar, with the hands at the sides: the trunk is more upright and the knees bend more.
const HANDLE = .325, SIDE = Math.sqrt(.588 ** 2 - (HANDLE - .166) ** 2);
export const trapDeadlift = {
  ...deadlift,
  views: { front: { yaw: .80, y: .84, d: 5.1 }, back: { yaw: Math.PI - .75, y: .84, d: 5.1 } },
  gear: (fig) => trapBar(fig, { x: HANDLE }),
  pose(t) {
    const k = up.at(t), pitch = 47 * (1 - k ** 1.35), hips = [mix(.500, .884, 1 - (1 - k) ** 1.1), mix(-.255, -.010, k ** .9)];
    const [y, z] = shoulderAt(hips, pitch), at = mix(.055, .012, k);
    return {
      body: { at: [0, ...hips], pitch },
      neck: -pitch * .4,
      arm: { world: { at: [0, y - Math.sqrt(SIDE ** 2 - (z - at) ** 2), at], width: HANDLE, tip: 180 - Math.atan2(at - z, SIDE) / DEG, spin: 90, pole: [.6, 0, -1] } },
      girdle: [mix(.004, -.004, k), -.008, mix(.006, -.004, k)],
      thigh: 1 - k,
      foot: { x: .130, z: -.004, toes: 10, knees: 12 },
      breath: air.at(t),
      heat: effort.at(t),
    };
  },
};

// Between two low pulleys, with a handle in each hand.
const LOW_PULLEYS = [.66, .10, .02];
export const cableDeadlift = {
  ...trapDeadlift,
  gear: (fig) => together(...[0, 1].flatMap((side) => { const x = side ? -LOW_PULLEYS[0] : LOW_PULLEYS[0]; return [lowPulley(fig, { at: [x, LOW_PULLEYS[1], LOW_PULLEYS[2]], facing: side ? 90 : -90 }), cableHandle(fig, { pulley: [x, .12, LOW_PULLEYS[2]], side })]; })),
};

// The bar behind the legs, on straight arms.
const BEHIND = .245, FULL = Math.sqrt(.586 ** 2 - (BEHIND - .166) ** 2);
export const barbellHack = {
  ...deadlift,
  views: { front: { yaw: .95, y: .84, d: 5.1 }, back: { yaw: Math.PI - .85, y: .84, d: 5.1 } },
  gear: (fig) => barbell(fig),
  pose(t) {
    const k = 1 - up.at(t), swell = Math.sin(Math.PI * k), pitch = mix(0, 27, k), hips = [mix(.884, .490, k), mix(-.006, -.205, k) + .030 * swell];
    const [y, z] = shoulderAt(hips, pitch), back = mix(-.158, -.200, k) - .045 * swell;
    return {
      body: { at: [0, ...hips], pitch },
      neck: -pitch * .5,
      arm: { world: { at: [0, y - Math.sqrt(FULL ** 2 - (z - back) ** 2), back], width: BEHIND, tip: 180 - Math.atan2(back - z, FULL) / DEG, pole: [.9, 0, -1] } },
      girdle: [0, -.004, -.010],
      thigh: k,
      foot: { x: .115, z: -.004, toes: 10, knees: 12 },
      breath: air.at(t),
      heat: effort.at(t),
    };
  },
};
