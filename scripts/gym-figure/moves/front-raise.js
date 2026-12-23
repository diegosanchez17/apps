import { cableHandle, dumbbells, heldPlate, lowPulley, raisedBench, together as all } from '../gear.js';
import { aimed, oneSide } from './aim.js';
import { fromHips } from './trunk.js';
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
export const together = (gear, armAt) => ({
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

// One arm, with its back to a low pulley: the cable passes beside the leg.
const BEHIND = [.27, .10, -.80];
export const cableFrontRaise = oneSide(together(null, (k) => { const { bar } = arm(k); return { bar: { ...bar, width: .235 } }; }), {
  gear: (fig) => all(lowPulley(fig, { at: BEHIND, facing: 0 }), cableHandle(fig, { pulley: BEHIND })),
  views: { front: { yaw: .95, y: .90, d: 5.2, z: -.10 } },
});

// Straight arms 30° ahead of the sides, thumbs up, until they are level.
const lifted = (k, high) => { const angle = mix(8, high, k) * DEG; return [Math.sin(angle) * Math.cos(38 * DEG) + .06 * (1 - k), -Math.cos(angle), Math.sin(angle) * Math.sin(38 * DEG)]; };
export const scaption = {
  ...together(dumbbells, (k) => ({ bar: aimed([.166, SHOULDER[0] + .010 * k, .002], lifted(k, 97), REACH, { spin: mix(90, 98, k), pole: [mix(.4, .3, k), mix(0, -1, k), -1] }) })),
  views: { front: { yaw: .55, y: .92, d: 4.9, z: .06 } },
};

// Lying back on a bench raised 45°: from over the thighs to a little above the shoulders.
const BACK = -45, SEAT = .43, HIPS = [SEAT + .100, 0], onBench = (at) => { const [y, z] = fromHips(at, BACK); return [HIPS[0] + y, HIPS[1] + z]; }, JOINT = onBench([1.392, -.004]);
export const inclineFrontRaise = {
  ...doubleFrontRaise,
  views: { front: { yaw: .95, y: .74, d: 4.8, up: .5, z: -.02 } },
  ground: [1.0, 1.5, -.05],
  gear: (fig) => all(raisedBench(fig, { lean: -BACK, middle: onBench([1.26, -.146]), length: .74, seat: { top: SEAT, from: -.10, to: .27 } }), dumbbells(fig)),
  pose(t) {
    const k = both.at(t), angle = mix(70, 114, k) * DEG;
    return {
      body: { at: [0, ...HIPS], pitch: BACK },
      neck: 8,
      arm: { world: { at: [0, JOINT[0] - REACH * Math.cos(angle), JOINT[1] + REACH * Math.sin(angle)], width: .175, tip: 180 - angle / DEG, spin: 8, pole: [1, -.4, -.3] } },
      girdle: [0, .004 * k, .006 * k],
      foot: { x: .20, z: .43, toes: 14, knees: 12 },
      breath: bothAir.at(t),
      heat: bothEffort.at(t),
    };
  },
};
