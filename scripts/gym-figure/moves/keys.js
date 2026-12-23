// Movements written as a few postures to go through: everything in between is worked out, without jerks.
import { Quaternion, Vector3 } from 'three';
import { DEG } from './timing.js';

const X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1);
const turn = (axis, degrees) => new Quaternion().setFromAxisAngle(axis, (degrees ?? 0) * DEG);
const HIPS = new Vector3(0, .893, -.001), WAIST = new Vector3(0, 1.06, -.035);
const SHOULDER = [.1659, 1.3984, -.0006];
// From the shoulder to the elbow, from there to what the hand holds, and all of it on a straight arm.
const UPPER = .280, FORE = .324;
export const REACH = .588;

// How the trunk is turned, and where a point of the resting trunk ends up. The same sums as in the rig.
export const trunkTurn = ({ body, spine, bend, twist }) => turn(Y, body.turn).multiply(turn(X, body.pitch)).multiply(turn(Z, -(body.roll ?? 0)))
  .multiply(turn(X, spine)).multiply(turn(Z, -(bend ?? 0))).multiply(turn(Y, twist));
export function trunkPoint({ body, spine, bend, twist }, at) {
  const own = turn(X, spine).multiply(turn(Z, -(bend ?? 0))).multiply(turn(Y, twist)), whole = turn(Y, body.turn).multiply(turn(X, body.pitch)).multiply(turn(Z, -(body.roll ?? 0)));
  return new Vector3(...at).sub(WAIST).applyQuaternion(own).add(WAIST).sub(HIPS).applyQuaternion(whole).add(new Vector3(...body.at));
}

// Through all the values, stopping where they stop, and never past them.
function smooth(times, values, total) {
  const n = values.length, gap = (i) => ((times[(i + 1) % n] - times[i] + total) % total) || total, rise = (i) => (values[(i + 1) % n] - values[i]) / gap(i);
  const slopes = values.map((_, i) => {
    const before = (i + n - 1) % n, a = rise(before), b = rise(i), p = gap(before), q = gap(i);
    return a * b <= 0 ? 0 : (3 * (p + q)) / ((2 * q + p) / a + (q + 2 * p) / b);
  });
  return (t) => {
    let i = n - 1;
    for (let j = 0; j < n; j++) if (t >= times[j]) i = j;
    if (t < times[0]) i = n - 1;
    const h = gap(i), s = ((t - times[i] + total) % total) / h, next = (i + 1) % n;
    return values[i] * (1 + 2 * s) * (1 - s) ** 2 + slopes[i] * h * s * (1 - s) ** 2 + values[next] * s * s * (3 - 2 * s) + slopes[next] * h * s * s * (s - 1);
  };
}
// The same for a whole posture: numbers move, the rest stays as in the first one.
function blend(times, all, total) {
  const [first] = all;
  if (typeof first === 'number') { const at = smooth(times, all, total); return all.every((v) => v === first) ? () => first : at; }
  if (Array.isArray(first)) { const parts = first.map((_, i) => blend(times, all.map((v) => v[i]), total)); return (t) => parts.map((part) => part(t)); }
  if (first && typeof first === 'object') { const parts = Object.keys(first).map((key) => [key, blend(times, all.map((v) => v[key]), total)]); return (t) => Object.fromEntries(parts.map(([key, part]) => [key, part(t)])); }
  return () => first;
}

// A hand may be told as `far` (metres from the shoulder), `up` (0 hanging, 90 ahead, 180 overhead) and `out` (aside), as
// a point of the room (`at`) or as a way from the shoulder (`rel`), always as if it were the left one.
const told = (arm) => arm.elbow !== undefined || arm.bar || arm.world;
function polar(arm, shoulder, name) {
  if (told(arm)) return arm;
  const { at, rel, ...rest } = arm;
  if (at || rel) {
    const way = at ? new Vector3(...at).sub(shoulder) : new Vector3(...rel), far = way.length(), out = Math.asin(way.x / far) / DEG;
    let up = Math.atan2(way.z, -way.y) / DEG;
    if (up < (arm.from ?? -100)) up += 360;
    if (far > REACH + .001) throw new Error(`${name}: the hand is ${((far - REACH) * 1000).toFixed(0)} mm too far`);
    return { spin: 0, pole: [.5, -1, -.4], cock: 0, ...rest, far: Math.min(far, REACH), up, out };
  }
  return { spin: 0, pole: [.5, -1, -.4], cock: 0, out: 0, ...rest };
}
const shoulderOf = (posture, side) => {
  const [x, y, z] = SHOULDER, girdle = Array.isArray(posture.girdle[0]) ? posture.girdle[side] : posture.girdle, sign = side ? -1 : 1;
  const point = trunkPoint(posture, [sign * (x + girdle[0]), y + girdle[1], z + girdle[2]]);
  point.x *= sign;
  return point;
};

// The hand at its place with the fingers in line with the forearm.
function grab(posture, side, arm) {
  if (told(arm)) return arm;
  const { far, up, out, pole, spin, palm, cock } = arm, sign = side ? -1 : 1, shoulder = shoulderOf(posture, side);
  const way = new Vector3(Math.sin(out * DEG), -Math.cos(up * DEG) * Math.cos(out * DEG), Math.sin(up * DEG) * Math.cos(out * DEG)), hand = shoulder.clone().addScaledVector(way, far);
  const aside = new Vector3(pole[0] * sign, pole[1], pole[2]).applyQuaternion(trunkTurn(posture));
  aside.x *= sign;
  aside.addScaledVector(way, -aside.dot(way)).normalize();
  const c = Math.min(1, (UPPER ** 2 + far ** 2 - FORE ** 2) / (2 * UPPER * far)), elbow = shoulder.clone().addScaledVector(way, UPPER * c).addScaledVector(aside, UPPER * Math.sqrt(1 - c * c));
  const fore = hand.clone().sub(elbow).normalize();
  // Bent back a little, as a closed fist holds; `cock` bends it further.
  fore.applyAxisAngle(aside.clone().cross(way).normalize(), (cock - 14) * DEG);
  let turned = spin;
  if (palm) {
    // The turn that leaves the palm facing that way.
    const thumb = new Vector3(-1, 0, 0).addScaledVector(fore, fore.x).normalize(), flat = fore.clone().cross(thumb), want = new Vector3(...palm).addScaledVector(fore, -fore.dot(new Vector3(...palm))).normalize();
    turned = -Math.atan2(fore.dot(flat.clone().cross(want)), flat.dot(want)) / DEG;
  }
  return { world: { at: [0, hand.y, hand.z], width: hand.x, tip: Math.atan2(fore.z, fore.y) / DEG, lean: Math.asin(fore.x) / DEG, spin: turned, pole } };
}

export const STANDING = {
  body: { at: [0, .876, -.006], pitch: 0, roll: 0, turn: 0 }, spine: 0, bend: 0, twist: 0, neck: 0, look: 0, girdle: [0, 0, 0],
  foot: { x: .170, z: -.004, toes: 14, knees: 12 }, thigh: 0, breath: .5, heat: .3,
};
// The same posture seen in a mirror.
const swap = (value) => (Array.isArray(value) ? [value[1], value[0]] : value);
export function mirrored({ arm, foot, leg, bell, plumb, girdle, thigh, bulge, body, bend, twist, look, ...own }) {
  const flip = (name, value) => (value === undefined ? {} : { [name]: -value }), pair = (name, value) => (value === undefined ? {} : { [name]: swap(value) });
  return {
    ...own, ...pair('arm', arm), ...pair('foot', foot), ...pair('leg', leg), ...pair('bell', bell), ...pair('plumb', plumb), ...pair('thigh', thigh), ...pair('bulge', bulge),
    ...(girdle ? { girdle: Array.isArray(girdle[0]) ? swap(girdle) : girdle } : {}), ...flip('bend', bend), ...flip('twist', twist), ...flip('look', look),
    ...(body ? { body: { ...body, ...(body.at ? { at: [-body.at[0], body.at[1], body.at[2]] } : {}), ...flip('roll', body.roll), ...flip('turn', body.turn) } } : {}),
  };
}
// First one way and then the other: the first half has to end as the mirror of how it starts.
export const bothWays = (steps) => [...steps, ...steps.map(([seconds, posture]) => [seconds, mirrored(posture)])];

// `steps`: [seconds, posture at the end]; each posture adds to `base`. Starts from the last one, like `track`.
export function keyed(steps, { base = {}, finish = (pose) => pose, ...rest }) {
  const total = steps.reduce((sum, [seconds]) => sum + seconds, 0);
  const all = steps.map(([, own]) => {
    const posture = { ...STANDING, ...base, ...own, body: { ...STANDING.body, ...base.body, ...own.body } };
    const pair = Array.isArray(posture.arm) ? posture.arm : [posture.arm, posture.arm];
    return { ...posture, arm: pair.map((arm, side) => polar(arm, shoulderOf(posture, side), JSON.stringify(own).slice(0, 90))) };
  });
  let time = 0;
  const times = steps.map(([seconds]) => (time += seconds) % total);
  // In order from the start of the lap: the last posture is the first moment.
  const order = [all.length - 1, ...all.keys()].slice(0, all.length), at = blend(order.map((i) => times[i]), order.map((i) => all[i]), total);
  return {
    total,
    ...rest,
    pose(t) {
      const posture = at(((t % total) + total) % total);
      return finish({ ...posture, arm: posture.arm.map((arm, side) => grab(posture, side, arm)) }, posture, t);
    },
  };
}
// One hand told in any of those ways, for a movement that works out its own posture.
export function handAt(own, side, arm) {
  const posture = { ...STANDING, ...own, body: { ...STANDING.body, ...own.body } };
  return grab(posture, side, polar(arm, shoulderOf(posture, side), 'hand'));
}
// Both hands do the same: told once, for what hangs from them.
export const asOne = (pose) => ({ ...pose, arm: pose.arm[0] });
