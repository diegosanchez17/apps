import { dipBelt, pullUpBar, together, vGrip } from '../gear.js';
import { mix, track } from './timing.js';
import { fromHips } from './trunk.js';

const lift = track([[1.35, 1, .95], [.6, 1], [1.95, 0, 1.08], [.6, 0]]);
// The shoulder blades go down before the elbows bend, and are the last to let go.
const blades = track([[.7, 1], [2.2, 1], [1.2, 0], [.4, 0]]);
const effort = track([[.5, .8], [.75, 1], [.75, 1], [1.9, .25], [.6, .15]]);
const air = track([[1.4, 0], [.5, 0], [2, 1], [.6, .9]]);

const BAR = [0, 2.2, 0];
// The trunk stays 30° back all the way, arched at the waist.
const HIPS = -20, WAIST = -10;
const SHOULDER = fromHips([1.398, 0], HIPS, WAIST), CHEST = fromHips([1.345, .143], HIPS, WAIST);
// Hips when the arms are straight and when the upper chest reaches the bar.
const HANG = [1.645 - SHOULDER[0], -.075 - SHOULDER[1]], UP = [BAR[1] - CHEST[0], BAR[2] - CHEST[1]];

export const pullUp = {
  total: lift.total,
  views: { front: { yaw: .55, y: 1.5, d: 5.15 }, back: { yaw: Math.PI - .5, y: 1.5, d: 5.15 } },
  ground: null,
  gear: (fig) => pullUpBar(fig, { at: BAR }),
  pose(t) {
    const k = lift.at(t), set = blades.at(t), late = lift.at(t - .12);
    return {
      body: { at: [0, mix(HANG[0], UP[0], k), mix(HANG[1], UP[1], k)], pitch: HIPS },
      spine: WAIST,
      neck: mix(-4, 4, k),
      arm: { world: { at: BAR, width: .39, tip: 0, pole: [mix(1, .55, k), mix(-.4, -1, k), mix(.35, .05, k)] } },
      girdle: [mix(.004, -.008, set), mix(.034, -.012, set), mix(.004, -.014, set)],
      leg: { hip: -12 + (k - late) * 14, knee: 78 + (k - late) * 10, ankle: 30, out: 2 },
      bulge: k * .8,
      breath: air.at(t),
      heat: effort.at(t),
    };
  },
};

// Hands as wide as the shoulders and a plate hanging from the waist.
const pullTo = ({ hang, up, hands, poles: [from, to], gear }) => ({
  ...pullUp,
  views: { front: { yaw: .55, y: 1.40, d: 5.4 }, back: { yaw: Math.PI - .5, y: 1.46, d: 5.3 } },
  gear,
  pose(t) {
    const k = lift.at(t), pose = pullUp.pose(t);
    return { ...pose, body: { at: [0, mix(hang[0], up[0], k), mix(hang[1], up[1], k)], pitch: HIPS }, arm: { world: { ...hands, pole: from.map((v, i) => mix(v, to[i], k)) } } };
  },
});
export const weightedPullUp = pullTo({
  hang: [1.593 - SHOULDER[0], -.060 - SHOULDER[1]], up: [BAR[1] - .010 - CHEST[0], -.012 - CHEST[1]], hands: { at: BAR, width: .235, tip: 0 }, poles: [[1, -.5, .6], [.45, -1, .10]],
  gear: (fig) => together(pullUpBar(fig, { at: BAR }), dipBelt(fig)),
});
// On a V hooked over the bar, palms facing each other.
const GRIP = [0, 2.045, 0];
export const vPullUp = { ...pullTo({
  hang: [1.437 - SHOULDER[0], -.050 - SHOULDER[1]], up: [GRIP[1] - .035 - CHEST[0], -.045 - CHEST[1]], hands: { at: GRIP, width: .052, tip: 0, spin: 90 }, poles: [[.6, -.5, 1], [.40, -1, .25]],
  gear: (fig) => together(pullUpBar(fig, { at: BAR }), vGrip(fig, { at: GRIP, half: .052, bar: BAR[1] })),
}), views: { front: { yaw: .55, y: 1.33, d: 5.7 }, back: { yaw: Math.PI - .5, y: 1.33, d: 5.7 } } };

// One palm to the front and the other one to the face.
const MIXED = { hang: [1.592 - SHOULDER[0], -.060 - SHOULDER[1]], up: [BAR[1] - .010 - CHEST[0], -.012 - CHEST[1]] };
export const mixedPullUp = {
  ...pullTo({ ...MIXED, hands: {}, poles: [[0, 0, 0], [0, 0, 0]], gear: (fig) => pullUpBar(fig, { at: BAR }) }),
  pose(t) {
    const k = lift.at(t), pose = pullUp.pose(t), hand = (spin, from, to) => ({ world: { at: BAR, width: .245, tip: 0, spin, pole: from.map((v, i) => mix(v, to[i], k)) } });
    return { ...pose, body: { at: [0, mix(MIXED.hang[0], MIXED.up[0], k), mix(MIXED.hang[1], MIXED.up[1], k)], pitch: HIPS }, arm: [hand(0, [1, -.5, .6], [.50, -1, .10]), hand(180, [.35, -.5, 1], [.22, -1, .20])] };
  },
};

// The trunk leans a little forward and the bar comes down behind the head.
const AHEAD = 8, NAPE = fromHips([1.480, -.130], AHEAD), TOP = fromHips([1.398, 0], AHEAD), WIDE = .430, STRAIGHT = Math.sqrt(.566 ** 2 - (WIDE - .170) ** 2);
export const rearPullUp = {
  ...pullUp,
  views: { front: { yaw: .55, y: 1.46, d: 5.4 }, back: { yaw: Math.PI - .5, y: 1.46, d: 5.4 } },
  pose(t) {
    const k = lift.at(t), set = blades.at(t), forward = mix(.045, 0, k);
    return {
      ...pullUp.pose(t),
      body: { at: [0, mix(BAR[1] - .034 - STRAIGHT - TOP[0], BAR[1] - NAPE[0], k), mix(forward - TOP[1], -NAPE[1], k)], pitch: AHEAD },
      spine: 0,
      neck: mix(6, 17, k),
      arm: { world: { at: BAR, width: WIDE, tip: mix(-4, 6, k), pole: [1, mix(-.4, -1, k), mix(.25, -.15, k)] } },
      girdle: [mix(.004, -.008, set), mix(.034, -.006, set), mix(.004, -.014, set)],
      leg: { hip: mix(-6, 0, k), knee: 74, ankle: 30, out: 2 },
    };
  },
};

// Straight arms all the time: the shoulder blades go down and the body rises a few centimetres.
const slide = track([[.95, 1, .95], [.9, 1], [1.4, 0, 1.05], [.6, 0]]);
const slideEffort = track([[.7, .85], [.3, 1], [.85, 1], [1.4, .3], [.6, .2]]), slideAir = track([[.95, 0], [.8, 0], [1.5, 1], [.6, .9]]);
const TRAVEL = .056;
export const scapularPullUp = {
  ...pullUp,
  total: slide.total,
  views: { front: { yaw: .55, y: 1.36, d: 5.7 }, back: { yaw: Math.PI - .5, y: 1.36, d: 5.7 } },
  pose(t) {
    const k = slide.at(t);
    return {
      body: { at: [0, HANG[0] + TRAVEL * k, HANG[1]], pitch: HIPS },
      spine: WAIST,
      neck: mix(-4, -2, k),
      arm: { world: { at: BAR, width: .39, tip: 0, pole: [1, -.4, .35] } },
      girdle: [mix(.004, -.008, k), .034 - TRAVEL * k, mix(.002, -.010, k)],
      leg: { hip: -12, knee: 78, ankle: 30, out: 2 },
      breath: slideAir.at(t),
      heat: slideEffort.at(t),
    };
  },
};
