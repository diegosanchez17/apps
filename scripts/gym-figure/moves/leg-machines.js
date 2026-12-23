// Seated or lying in a machine, only the legs work.
import { hackSled, legCurl, legExtension, legPress } from '../machines.js';
import { kneeOf, legTo } from './legs.js';
import { DEG, mix, track } from './timing.js';
import { fromHips } from './trunk.js';

const from = (hips, pitch) => (at) => { const [y, z] = fromHips(at, pitch); return [hips[0] + y, hips[1] + z]; };

const press = track([[1.8, 1, 1], [.15, 1], [1.25, 0, .97], [.5, 0]]);
const pressEffort = track([[1.4, .6], [.5, 1], [.9, 1], [.6, .5], [.3, .4]]);
const pressAir = track([[1.8, 1], [.2, 1], [1.2, 0], [.5, .1]]);
// The sled slides along 45° rails. The plate is tilted a little towards the seat and the feet go high on it.
const RAIL = 45, PLATE = -122, PRESS = { hips: [.44, -.42], pitch: -54 };
const slide = [Math.cos(RAIL * DEG), Math.sin(RAIL * DEG)], high = [slide[1], -slide[0]];
const footAt = (reach) => [0, 1].map((i) => PRESS.hips[i] + slide[i] * reach + high[i] * .130);
const sole = [Math.cos((PLATE + 180) * DEG), Math.sin((PLATE + 180) * DEG)], toes = [-Math.sin(PLATE * DEG), Math.cos(PLATE * DEG)];
const HANDLE = [.285, .45, -.40];

export const pressLegs = {
  total: press.total,
  views: { front: { yaw: 1.02, y: .72, d: 5.5, up: .55, z: -.10 } },
  ground: [1.1, 1.9, 0],
  gear: (fig) => legPress(fig, { ...PRESS, lean: RAIL, rail: { z: -.455, length: 1.50, under: .38, plate: PLATE, handle: HANDLE } }),
  pose(t) {
    const k = press.at(t), ankle = footAt(mix(.797, .558, k));
    return {
      body: { at: [0, ...PRESS.hips], pitch: PRESS.pitch },
      neck: 14,
      arm: { world: { at: [0, HANDLE[1], HANDLE[2]], width: HANDLE[0], tip: 128, spin: 90, pole: [.8, -.3, -1] } },
      leg: { ...legTo(PRESS.hips, PRESS.pitch, ankle, PLATE), out: 7 },
      sled: [0, 1].map((i) => ankle[i] + sole[i] * .087 + toes[i] * .045),
      thigh: mix(.2, 1, k),
      breath: pressAir.at(t),
      heat: pressEffort.at(t),
    };
  },
};

const kick = track([[1.15, 1, .95], [1, 1], [1.7, 0, 1.05], [.4, 0]]);
const kickEffort = track([[.75, .85], [.4, 1], [1, 1], [1.7, .35], [.4, .3]]);
const kickAir = track([[1.15, 0], [.9, 0], [1.75, 1], [.45, .9]]);
const SEAT = .52, SIT = { hips: [SEAT + .092, 0], pitch: -10 }, onSeat = from(SIT.hips, SIT.pitch);
const THIGH = 88, GRIP = { x: .285, y: SEAT + .005, z: .02 };

export const extendLegs = {
  total: kick.total,
  views: { front: { yaw: .92, y: .74, d: 4.9, up: .35, z: .20 } },
  ground: [.8, 1.4, .15],
  gear: (fig) => legExtension(fig, { seat: SEAT, back: { middle: onSeat([1.21, -.112]), facing: 90 + SIT.pitch, length: .62 }, grips: GRIP, knee: kneeOf(SIT.hips, SIT.pitch, { hip: THIGH + SIT.pitch }) }),
  pose(t) {
    const k = kick.at(t);
    return {
      body: { at: [0, ...SIT.hips], pitch: SIT.pitch },
      neck: 7,
      arm: { world: { at: [0, GRIP.y, GRIP.z], width: GRIP.x, tip: 172, spin: 90, pole: [.4, 0, -1] } },
      leg: { hip: THIGH + SIT.pitch, knee: mix(88, 5, k), ankle: mix(4, -4, k), out: 3 },
      thigh: k,
      breath: kickAir.at(t),
      heat: kickEffort.at(t),
    };
  },
};

const curl = track([[1.2, 1, .95], [1, 1], [1.75, 0, 1.05], [.4, 0]]);
const curlEffort = track([[.8, .85], [.4, 1], [1, 1], [1.75, .35], [.4, .3]]);
const curlAir = track([[1.2, 0], [.9, 0], [1.8, 1], [.45, .9]]);
// Highest at the hips: the trunk goes down towards the head and the thighs towards the knees.
const LIE = { hips: [.76, .02], pitch: 101 }, SLOPE = -81, lying = from(LIE.hips, LIE.pitch);
const LEG = { hip: SLOPE + LIE.pitch }, KNEE = kneeOf(LIE.hips, LIE.pitch, LEG);
const CHEST = lying([1.165, .132]), THIGHS = [0, 1].map((i) => mix(LIE.hips[i], KNEE[i], .46) + [-Math.cos((SLOPE + 90) * DEG), Math.sin((SLOPE + 90) * DEG)][i] * .092);
const HOLD = { x: .245, y: .285, z: lying([1.398, 0])[1] + .10 };

export const curlLegs = {
  total: curl.total,
  views: { back: { yaw: Math.PI - 1.0, y: .66, d: 4.9, up: 1.0, z: -.03 }, front: { yaw: 1.15, y: .66, d: 4.9, up: .7, z: -.03 } },
  ground: [.9, 1.9, 0],
  gear: (fig) => legCurl(fig, { chest: { middle: CHEST, facing: 90 - LIE.pitch + 22, length: .56 }, thighs: { middle: THIGHS, facing: SLOPE + 90 - 18, length: .42 }, knee: KNEE, grips: HOLD }),
  pose(t) {
    const k = curl.at(t);
    return {
      body: { at: [0, ...LIE.hips], pitch: LIE.pitch },
      neck: -30,
      arm: { world: { at: [0, HOLD.y, HOLD.z], width: HOLD.x, tip: 172, spin: 90, pole: [1, -.5, -.6] } },
      leg: { ...LEG, knee: mix(4, 116, k), ankle: 2, out: 1 },
      breath: curlAir.at(t),
      heat: curlEffort.at(t),
    };
  },
};

export const narrowPress = {
  ...pressLegs,
  pose: (t) => { const pose = pressLegs.pose(t); return { ...pose, leg: { ...pose.leg, out: -1 } }; },
};

// The legs stay almost straight and only the ankles move, with the balls of the feet on the lower edge of the plate.
const calf = track([[1.05, 1, .95], [1, 1], [1.5, 0, 1.05], [.45, 0]]);
const calfEffort = track([[.7, .85], [.35, 1], [1, 1], [1.5, .4], [.45, .3]]);
const calfAir = track([[1.05, 0], [.9, 0], [1.55, 1], [.5, .9]]);
const CALF_ANKLE = [0, 1].map((i) => PRESS.hips[i] + slide[i] * .8124 + high[i] * -.110);
const axes = (angle) => ({ down: [Math.cos((angle + 180) * DEG), Math.sin((angle + 180) * DEG)], ahead: [-Math.sin(angle * DEG), Math.cos(angle * DEG)] });
export const pressCalves = {
  ...pressLegs,
  total: calf.total,
  views: { front: { yaw: 1.15, y: .80, d: 5.4, up: .45, z: -.04 }, back: { yaw: Math.PI - 1.05, y: .80, d: 5.4, up: .9, z: -.04 } },
  pose(t) {
    const heel = mix(-16, 34, calf.at(t)), flat = axes(PLATE), turned = axes(PLATE + heel);
    // The ball of the foot, and the plate slid along its rails until it touches it.
    const ball = [0, 1].map((i) => CALF_ANKLE[i] + turned.down[i] * .055 + turned.ahead[i] * .112 + flat.down[i] * .020);
    const rest = [0, 1].map((i) => PRESS.hips[i] + slide[i] * .86 + high[i] * .06);
    const gap = [0, 1].reduce((sum, i) => sum + (ball[i] + flat.down[i] * .012 - rest[i]) * flat.down[i], 0) / [0, 1].reduce((sum, i) => sum + slide[i] * flat.down[i], 0);
    return {
      ...pressLegs.pose(0),
      leg: { ...legTo(PRESS.hips, PRESS.pitch, CALF_ANKLE, PLATE + heel), toe: Math.max(0, heel), out: 6 },
      sled: [0, 1].map((i) => rest[i] + slide[i] * gap),
      thigh: .2,
      breath: calfAir.at(t),
      heat: calfEffort.at(t),
    };
  },
};

// Nearer than on the machine for both legs, so that the hands reach.
const NEARER = { ...GRIP, y: GRIP.y + .017 }, held = { world: { at: [0, NEARER.y, NEARER.z], width: NEARER.x, tip: 172, spin: 90, pole: [.4, 0, -1] } };
// The left leg on its own.
export const extendOneLeg = {
  ...extendLegs,
  only: 'left',
  gear: (fig) => legExtension(fig, { seat: SEAT, back: { middle: onSeat([1.21, -.112]), facing: 90 + SIT.pitch, length: .62 }, grips: NEARER, knee: kneeOf(SIT.hips, SIT.pitch, { hip: THIGH + SIT.pitch }) }),
  pose(t) { const pose = extendLegs.pose(t); return { ...pose, arm: held, leg: [pose.leg, { ...pose.leg, knee: 88, ankle: 4 }], thigh: [pose.thigh, 0] }; },
};

// Seated, from straight legs to the heels under the seat.
const SEATED_KNEE = kneeOf(SIT.hips, SIT.pitch, { hip: THIGH + SIT.pitch + 4 });
export const curlSeated = {
  ...extendLegs,
  total: curl.total,
  views: { front: { yaw: 1.10, y: .70, d: 5.2, up: .35, z: .28 }, back: { yaw: Math.PI - 1.0, y: .70, d: 5.2, up: .45, z: .26 } },
  ground: [.8, 1.7, .25],
  gear: (fig) => legExtension(fig, { seat: SEAT, back: { middle: onSeat([1.21, -.112]), facing: 90 + SIT.pitch, length: .62 }, grips: NEARER, knee: SEATED_KNEE, curl: true }),
  pose(t) {
    const k = curl.at(t);
    return { ...extendLegs.pose(0), arm: held, leg: { hip: THIGH + SIT.pitch + 4, knee: mix(6, 108, k), ankle: mix(-2, 2, k), out: 3 }, thigh: 0, breath: curlAir.at(t), heat: curlEffort.at(t) };
  },
};

// Hack squat: the back slides on its pad and the feet stay ahead, on the plate.
const HACK = { pitch: -34, sole: -24, ankle: [.36, .34] }, axis = [Math.cos(HACK.pitch * DEG), Math.sin(HACK.pitch * DEG)], facing = [-axis[1], axis[0]];
const hipsAt = (along) => [0, 1].map((i) => HACK.ankle[i] + axis[i] * along - facing[i] * .185);
export const hackSquat = {
  total: press.total,
  views: { front: { yaw: 1.0, y: .92, d: 5.8, up: .45, z: -.10 } },
  ground: [1.0, 1.7, -.10],
  gear: (fig) => hackSled(fig, { ...HACK, hips: hipsAt(.785) }),
  pose(t) {
    const k = press.at(t), hips = hipsAt(mix(.785, .425, k));
    return {
      body: { at: [0, ...hips], pitch: HACK.pitch },
      neck: 8,
      arm: { bar: { at: [0, 1.440, .150], width: .262, tip: 20, lean: 16, spin: 35, pole: [.55, -1, .15] } },
      girdle: [0, .004, .004],
      leg: { ...legTo(hips, HACK.pitch, HACK.ankle, HACK.sole), out: 6 },
      sled: hips,
      thigh: mix(.2, 1, k),
      breath: pressAir.at(t),
      heat: pressEffort.at(t),
    };
  },
};

// Feet and knees together.
export const narrowHackSquat = { ...hackSquat, pose(t) { const pose = hackSquat.pose(t); return { ...pose, leg: { ...pose.leg, out: 0 } }; } };
