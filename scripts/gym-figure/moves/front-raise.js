import { dumbbells, heldPlate } from '../gear.js';
import { DEG, mix, track } from './timing.js';

// One arm goes up while the other one comes down.
const lift = track([[1.35, 1, 1], [.8, 1], [1.35, 0, 1], [.8, 0]]);
const effort = track([[1, .9], [.35, 1], [.8, 1], [.35, 1], [1, .9], [.8, 1]]);
const air = track([[1.35, 0], [.8, 1], [1.35, 0], [.8, 1]]);
const SHOULDER = [1.398, 0], REACH = .584;

// Palm down all the way. `k`: from the thigh to a little past level.
const arm = (k) => {
  const angle = mix(11, 97, k) * DEG;
  return { bar: { at: [0, SHOULDER[0] + .010 * k - REACH * Math.cos(angle), SHOULDER[1] + REACH * Math.sin(angle)], width: mix(.180, .170, k), tip: 180 - angle / DEG + mix(4, 0, k), spin: mix(14, 6, k), pole: [1, mix(0, -.25, k), mix(-1, -.1, k)] } };
};

export const frontRaise = {
  total: lift.total,
  views: { front: { yaw: .85, y: .90, d: 4.9, z: .08 } },
  gear: dumbbells,
  pose(t) {
    const left = lift.at(t), right = lift.at(t + lift.total / 2);
    return {
      move: [0, -.008, 0],
      arm: [arm(left), arm(right)],
      girdle: [[0, .010 * left, .004 * left], [0, .010 * right, .004 * right]],
      foot: { x: .12, z: 0, toes: 9, knees: 8 },
      breath: air.at(t),
      heat: effort.at(t),
    };
  },
};

// Both arms together.
const both = track([[1.3, 1, .97], [1, 1], [1.6, 0, 1.03], [.45, 0]]);
const bothEffort = track([[.95, .85], [.35, 1], [1, 1], [1.6, .25], [.45, .15]]);
const bothAir = track([[1.3, 0], [.9, 0], [1.7, 1], [.45, .9]]);
const together = (gear, armAt) => ({
  total: both.total,
  views: { front: { yaw: .85, y: .90, d: 4.9, z: .08 } },
  gear,
  pose(t) {
    const k = both.at(t);
    return { move: [0, -.008, 0], arm: armAt(k), girdle: [0, .010 * k, .004 * k], foot: { x: .12, z: 0, toes: 9, knees: 8 }, breath: bothAir.at(t), heat: bothEffort.at(t) };
  },
});
export const doubleFrontRaise = together(dumbbells, arm);
// Hands at a quarter past nine on the plate, as on a steering wheel.
const RADIUS = .178;
export const plateRaise = together((fig) => heldPlate(fig, { radius: RADIUS }), (k) => {
  const angle = mix(18, 107, k) * DEG;
  return { world: { at: [0, SHOULDER[0] - .008 + .010 * k - .577 * Math.cos(angle), .577 * Math.sin(angle)], width: RADIUS + .006, tip: 180 - angle / DEG - 20 * (1 - k), spin: 90, pole: [1, mix(0, -.6, k), mix(-1, -.1, k)] } };
});
