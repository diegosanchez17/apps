// Grip, wrists and forearms with bars, plates and dumbbells.
import { barbell, bench, dumbbells, together } from '../gear.js';
import { freePlate, rimPlate, turnedBar, wristRoller } from '../gear-more.js';
import { aimed, oneSide } from './aim.js';
import { flatReverseFly } from './fly.js';
import { handAt } from './keys.js';
import { DEG, mix, track } from './timing.js';

const lift = track([[1.2, 1, .95], [.45, 1], [1.75, 0, 1.05], [.4, 0]]), effort = track([[.8, .85], [.4, 1], [.45, 1], [1.7, .35], [.45, .2]]), air = track([[1.2, 0], [.4, 0], [1.8, 1], [.4, .9]]);
const life = (t) => ({ breath: air.at(t), heat: effort.at(t) });
const STAND = { move: [0, -.008, 0], foot: { x: .14, z: 0, toes: 9, knees: 8 } }, FOREARM = .324;
const near = { front: { yaw: .60, y: 1.04, d: 3.9, z: .08 } };

// Face down on a high bench with the chest past its end: the upper arms hang and only the forearms move.
const HIGH = .80, LIES = [HIGH + .112, -.30], SHOULDER = [LIES[0] + .004, LIES[1] + .505], CROOK = [SHOULDER[0] - .268, SHOULDER[1] + .010];
export const highBenchCurl = {
  total: lift.total,
  views: { front: { yaw: 1.0, y: .72, d: 5.2, up: .45, z: .02 } }, ground: [.9, 1.7, -.1],
  gear: (fig) => together(bench(fig, { top: HIGH, from: -1.22, to: .055 }), barbell(fig)),
  pose(t) {
    const k = lift.at(t), a = mix(10, 128, k);
    return {
      body: { at: [0, ...LIES], pitch: 90 }, neck: -16,
      arm: { world: { at: [0, CROOK[0] - FOREARM * Math.cos(a * DEG), CROOK[1] + FOREARM * Math.sin(a * DEG)], width: .195, tip: 180 - a + mix(4, -8, k), spin: 180, pole: [.10, -1, .25] } },
      girdle: [0, 0, .008], leg: { hip: -1, knee: 3, ankle: 48, out: 1 }, bulge: k, ...life(t),
    };
  },
};

// Straight arms and the bar in front of the thighs, palms ahead: it goes down to the fingers and up again.
const WRIST = [.902, .126];
export const fingerCurl = {
  total: lift.total, views: near, gear: barbell,
  pose(t) {
    const k = lift.at(t), tip = mix(196, 128, k), [c, s] = [Math.cos(tip * DEG), Math.sin(tip * DEG)], slip = .012 * (1 - k);
    return { ...STAND, arm: { world: { at: [0, WRIST[0] + .077 * c + .024 * s - slip, WRIST[1] + .077 * s - .024 * c], width: .235, tip, spin: 180, pole: [.5, 0, -1] } }, ...life(t) };
  },
};

// Forearms level and palms down: one wrist after the other rolls the bar.
const ROLL = [1.108, .352], TURN = 1.5;
export const wristRotations = {
  total: TURN * 2, views: { front: { yaw: .62, y: 1.10, d: 4.3, z: .12 } }, gear: turnedBar,
  pose(t) {
    const s = Math.sin(2 * Math.PI * t / TURN), hand = (w) => ({ world: { at: [0, ...ROLL], width: .200, tip: 82 - 27 * w, pole: [.25, -1, -.4] } });
    return { ...STAND, arm: [hand(s), hand(-s)], free: { at: [0, ...ROLL], along: [1, 0, 0] }, breath: .5 - .5 * Math.cos(2 * Math.PI * t / (TURN * 2)), heat: .7 + .3 * Math.abs(s) };
  },
};

// Straight arms ahead: the cord goes round the stick, one wrist at a time, and off it again.
const wind = track([[3.0, 1, 1], [.35, 1], [3.0, 0, 1], [.35, 0]]), CLICKS = 6;
export const wristRoll = {
  total: wind.total, views: { front: { yaw: .72, y: 1.02, d: 5.0, z: .22 } }, ground: [.8, 1.0, .20], gear: (fig) => wristRoller(fig, { length: .82 }),
  pose(t) {
    const own = { body: { at: [0, .872, -.012], pitch: -2 }, girdle: [-.004, 0, .008] }, k = wind.at(t), moving = Math.min(1, 8 * Math.min(k, 1 - k)), s = Math.sin(2 * Math.PI * CLICKS / 2 * k) * moving;
    const hand = (side) => { const { world } = handAt(own, side, { at: [.125, 1.358, .558], pole: [.8, -1, -.2] }); return { world: { ...world, tip: world.tip + (side ? -1 : 1) * 24 * s } }; };
    return { ...own, arm: [hand(0), hand(1)], wound: .56 * k, foot: { x: .14, z: 0, toes: 9, knees: 8 }, breath: .5 - .5 * Math.cos(2 * Math.PI * t / wind.total * 2), heat: .75 + .25 * Math.abs(s) };
  },
};

// Two plates pinched together at one side: nothing moves but the breath.
const squeeze = track([[.8, 1], [2.0, 1], [.8, 0], [.4, 0]]);
const SIDE = { elbow: 6, raise: 2, out: 13, twist: 86, wrist: 0 };
export const platePinch = {
  total: squeeze.total, only: 'left', views: { front: { yaw: .60, y: .92, d: 4.5, x: .06 }, back: { yaw: Math.PI - .60, y: .92, d: 4.5, x: .06 } }, gear: (fig) => rimPlate(fig, { sides: [0], two: true, radius: .165 }),
  pose(t) { const k = squeeze.at(t); return { ...STAND, arm: [SIDE, { ...SIDE, elbow: 12, out: 15 }], girdle: [[0, .003 * k, 0], [0, 0, 0]], bulge: [.3 * k, 0], breath: .5 - .5 * Math.cos(2 * Math.PI * t / squeeze.total), heat: .55 + .45 * k }; },
};
// A plate in each hand, down to the ends of the fingers and up.
export const plateSqueeze = {
  total: lift.total, views: { front: { yaw: .60, y: .92, d: 4.5 }, back: { yaw: Math.PI - .60, y: .92, d: 4.5 } }, gear: (fig) => rimPlate(fig, { radius: .165 }),
  pose(t) { const k = lift.at(t); return { ...STAND, arm: { ...SIDE, wrist: mix(-7, 9, k) }, slip: .024 * (1 - k), ...life(t) }; },
};

// A plate held at eleven and one o'clock, palms down.
const HINGE = [1.120, .010];
export const plateCurl = {
  total: lift.total, views: { front: { yaw: .70, y: 1.12, d: 4.2, z: .08 } }, gear: (fig) => freePlate(fig, { radius: .150 }),
  pose(t) {
    const k = lift.at(t), a = mix(24, 126, k), y = HINGE[0] - FOREARM * Math.cos(a * DEG), z = HINGE[1] + FOREARM * Math.sin(a * DEG), tip = 180 - a + mix(4, -4, k), [c, s] = [Math.cos(tip * DEG), Math.sin(tip * DEG)];
    return { ...STAND, arm: { world: { at: [0, y, z], width: .092, tip, lean: -14, spin: 4, pole: [.35, -.8, -.9] } }, disc: { at: [0, y + .128 * c, z + .128 * s], facing: [0, -s, c] }, bulge: k * .5, ...life(t) };
  },
};

// Face down, the upper arm out level with the bench: the forearm turns from hanging to level, ahead.
const turned = (k) => aimed([.440, 1.386, -.012], [.02, Math.sin(mix(2, 86, k) * DEG), Math.cos(mix(2, 86, k) * DEG)], .322, { spin: 0, pole: [1, 0, -.12] });
export const lyingPronation = (() => {
  const one = oneSide(flatReverseFly, { gear: (fig) => together(bench(fig, { top: .66, from: -1.12, to: .10 }), dumbbells(fig, { sides: [0] })), other: { world: { at: [0, .390, -.060], width: .044, tip: 200, spin: 88, pole: [1, -.3, -.4] } } });
  return {
    ...one, total: lift.total, views: { front: { yaw: .75, y: .62, d: 4.9, up: .7, z: -.12 }, back: { yaw: Math.PI - .75, y: .62, d: 4.9, up: 1.2, z: -.20 } },
    pose(t) { const k = lift.at(t), pose = one.pose(0); return { ...pose, arm: [{ bar: turned(k) }, pose.arm[1]], girdle: [-.010, 0, -.012], ...life(t) }; },
  };
})();
