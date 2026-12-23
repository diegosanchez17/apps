import { DEG } from './timing.js';

const THIGH = .423, SHIN = .395, BALL = [.020, .112], ANKLE = .075;

// Angles of a leg whose ankle has to be at a point of the room [height, depth], with the hips and the lean of the body.
// `sole`: how far the sole is turned from flat (90: toes down).
export function legTo(hips, pitch, [y, z], sole = null) {
  const [dy, dz] = [y - hips[0], z - hips[1]], away = Math.min(Math.hypot(dy, dz), THIGH + SHIN - .0004);
  const opening = Math.acos((THIGH ** 2 + away ** 2 - SHIN ** 2) / (2 * THIGH * away)) / DEG;
  const knee = 180 - Math.acos((THIGH ** 2 + SHIN ** 2 - away ** 2) / (2 * THIGH * SHIN)) / DEG, thigh = Math.atan2(dz, -dy) / DEG + opening;
  return { hip: thigh + pitch, knee, ankle: sole === null ? 0 : sole + thigh - knee };
}
// Where the knee ends up, with those angles.
export const kneeOf = (hips, pitch, { hip }) => [hips[0] - THIGH * Math.cos((hip - pitch) * DEG), hips[1] + THIGH * Math.sin((hip - pitch) * DEG)];

// The ankle of a foot that would stand flat at depth `z`, up on its ball by `heel` degrees over something `y` high.
export function onBall(z, heel, y = 0) {
  const c = Math.cos(heel * DEG), s = Math.sin(heel * DEG);
  return [y + BALL[0] + (ANKLE - BALL[0]) * c + BALL[1] * s, z + BALL[1] + (ANKLE - BALL[0]) * s - BALL[1] * c];
}

// For postures that tell where each ankle is, `legs`: [{ y, z, sole, out, toe }], left and right.
export const onAnkles = (pose) => (pose.legs ? { ...pose, foot: null, leg: pose.legs.map((leg) => (leg.y === undefined ? leg : { ...legTo(pose.body.at.slice(1), pose.body.pitch, [leg.y, leg.z], leg.sole), out: leg.out ?? 1, toe: leg.toe ?? 0 })) } : pose);
