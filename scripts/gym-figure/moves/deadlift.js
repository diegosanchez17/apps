import { barbell } from '../gear.js';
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
function legsAt(k) {
  const left = 1 - k, shin = 14 * left ** 2.2, knee = 4 + 78 * left ** 1.5;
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
const tooFar = (legs, pitch, height) => { const [y, z] = shoulderAt(legs.hips, pitch); return Math.hypot(y - height, z - against(legs, height)) > STRAIGHT; };
// The trunk leans just enough for straight arms to reach the bar on the floor.
const START = legsAt(0), BENT = solve(30, 88, (pitch) => tooFar(START, pitch, FLOOR));

export const deadlift = {
  total: up.total,
  views: { front: { yaw: .95, y: .86, d: 4.9 }, back: { yaw: Math.PI - .85, y: .86, d: 4.9 } },
  gear: (fig) => barbell(fig),
  pose(t) {
    const k = up.at(t), legs = legsAt(k), { hips } = legs;
    // The trunk rises after the knees, and the bar hangs from it as low as straight arms let it.
    const pitch = BENT * (1 - k ** 1.45), shoulder = shoulderAt(hips, pitch);
    const height = solve(.1, shoulder[0], (at) => tooFar(legs, pitch, at)), front = against(legs, height);
    return {
      body: { at: [0, ...hips], pitch },
      neck: -pitch * .32,
      arm: { world: { at: [0, height, front], width: WIDTH, tip: Math.atan2(front - shoulder[1], height - shoulder[0]) / DEG, pole: [.8, 0, -1] } },
      girdle: [mix(.002, -.006, k), -.006, mix(.006, -.006, k)],
      foot: { x: .115, z: ANKLE[1], toes: 9, knees: 8 },
      breath: air.at(t),
      heat: effort.at(t),
    };
  },
};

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
