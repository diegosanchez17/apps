import { barbell, bench, platform, together } from '../gear.js';
import { smithRails } from '../machines.js';
import { DEG, mix, settle, track } from './timing.js';
import { fromHips } from './trunk.js';

const down = track([[1.75, 1, 1.05], [.22, 1], [1.35, 0, 1.08], [.78, 0]]);
const effort = track([[1.4, .55], [.5, 1], [.75, 1], [.72, .1], [.73, 0]]);
const air = track([[2.75, 1], [.55, 0], [.62, 1], [.18, 1]]);
const usual = { down, effort, air };
// Where the bar rests on the back, on the standing figure.
export const BAR = [0, 1.427, -.106];

export const onBack = (fig) => barbell(fig, { parent: fig.chest, at: BAR });
export const squatWith = ({ depth = .43, lean: most = 35, stance = { x: .155, toes: 14 }, knees = [24, 28], rest = .012, sit = 0, gear = onBack, times: { down, effort, air } = usual } = {}) => ({
  total: down.total,
  views: { front: { yaw: .8, y: .85, d: 4.9 }, back: { yaw: .8 + Math.PI * .92, y: .85, d: 4.9 } },
  gear,
  pose(t) {
    const k = down.at(t), hips = down.at(t + .09), head = down.at(t - .08), go = effort.at(t);
    const stop = settle(t, down.total, 3.3), rising = Math.max(0, down.at(t - .12) - down.at(t + .12));
    const tilt = mix(6, most, hips) + rising * 7, lean = tilt * DEG;
    const up = BAR[1] - .893, back = BAR[2] + .001;
    return {
      // The bar travels in a straight line over the middle of the foot.
      move: [Math.sin(t * 2 * Math.PI / down.total) * .0025, mix(-rest, -depth, k) + stop * .003, .045 + sit * k - (up * Math.sin(lean) + back * Math.cos(lean))],
      tilt,
      spine: mix(-2, -4, k) + rising * 2,
      neck: mix(-3, -21, head) - rising * 3,
      thigh: Math.max(k, go * .8),
      arm: { bar: { at: BAR, width: .34, tip: -8, pole: [.35, -1, mix(-.42, -.30, k)] } },
      girdle: [-.006, .010, -.010],
      foot: { x: stance.x, z: -.004, toes: stance.toes, knees: mix(...knees, k) - rising * 3 },
      breath: air.at(t),
      heat: go,
    };
  },
});
export const squat = squatWith();
export const fullSquat = squatWith({ depth: .555, lean: 36, stance: { x: .170, toes: 20 }, knees: [28, 34], rest: .022 });
export const wideSquat = squatWith({ depth: .475, lean: 33, stance: { x: .290, toes: 30 }, knees: [34, 40], rest: .050 });
export const narrowSquat = squatWith({ depth: .430, lean: 38, stance: { x: .090, toes: 8 }, knees: [8, 11] });
export const smithSquat = squatWith({ depth: .470, lean: 34, gear: (fig) => together(onBack(fig), smithRails(fig, { z: .045 })) });
// As deep as it goes, with the trunk upright.
export const olympicSquat = squatWith({ depth: .555, lean: 22, stance: { x: .180, toes: 24 }, knees: [30, 38], rest: .024 });
// Down until the glutes touch the bench behind.
const TOP = .40;
export const squatToBench = squatWith({ depth: .893 - TOP - .098, lean: 36, gear: (fig) => together(onBack(fig), bench(fig, { top: TOP, from: -.45, to: .45, across: -.350 })) });
// Wide stance, sitting back on the box over upright shins, with a pause there.
const paused = { down: track([[1.75, 1, 1.05], [.85, 1], [1.25, 0, 1.05], [.75, 0]]), effort: track([[1.4, .6], [.5, .85], [.6, 1], [.85, 1], [.60, .1], [.65, 0]]), air: track([[2.6, 1], [.9, .3], [.7, 0], [.4, 1]]) };
export const boxSquatWith = ({ gear = onBack, times = paused } = {}) => squatWith({ depth: .893 - .40 - .098, lean: 51, stance: { x: .270, toes: 28 }, knees: [36, 44], rest: .034, sit: -.075, times, gear: (fig) => together(gear(fig), platform(fig, { top: .40, from: -.62, to: -.22, width: .44 })) });
export const boxSquat = boxSquatWith();

// The bar overhead on straight arms with a very wide grip, always over the middle of the foot.
const GRIP = .500, REACH = Math.sqrt(.588 ** 2 - (GRIP - .166) ** 2);
export const overheadSquat = {
  ...squat,
  views: { front: { yaw: .70, y: 1.05, d: 6.0 }, back: { yaw: .8 + Math.PI * .92, y: 1.05, d: 6.0 } },
  gear: (fig) => barbell(fig),
  pose(t) {
    const k = down.at(t), tilt = mix(2, 27, down.at(t + .09)), hips = [.893 - mix(.030, .455, k), .030 - .500 * Math.sin(tilt * DEG)];
    const [y, z] = fromHips([1.398, 0], tilt), shoulder = [hips[0] + y + .022 * Math.cos(tilt * DEG), hips[1] + z + .022 * Math.sin(tilt * DEG)], over = .012;
    return {
      body: { at: [0, ...hips], pitch: tilt },
      neck: mix(4, -10, k),
      thigh: k,
      arm: { world: { at: [0, shoulder[0] + Math.sqrt(REACH ** 2 - (over - shoulder[1]) ** 2), over], width: GRIP, tip: 0, lean: 22, pole: [.3, -1, -.6] } },
      girdle: [-.004, .022, -.006],
      foot: { x: .215, z: -.004, toes: 22, knees: mix(30, 36, k) },
      breath: air.at(t),
      heat: effort.at(t),
    };
  },
};

// Feet very wide apart: the hips go down over the left foot while the other leg stays almost straight.
const APART = .410;
export const sideSplitSquat = {
  ...squat,
  only: 'left',
  views: { front: { yaw: .32, y: .85, d: 5.6, x: .06 }, back: { yaw: Math.PI - .32, y: .85, d: 5.6, x: .06 } },
  ground: [1.4, .9, 0],
  pose(t) {
    const k = down.at(t), pitch = mix(4, 25, k), turn = pitch * DEG, up = BAR[1] - .893, back = BAR[2] + .001;
    return {
      body: { at: [mix(0, .275, k), mix(.798, .556, k), .035 - .030 * k - (up * Math.sin(turn) + back * Math.cos(turn))], pitch },
      neck: -pitch * .6,
      thigh: [Math.max(k, .2), 0],
      arm: { bar: { at: BAR, width: .34, tip: -8, pole: [.35, -1, -.38] } },
      girdle: [-.006, .010, -.010],
      foot: [{ x: APART, z: -.004, toes: 34, knees: 36 }, { x: APART, z: -.004, toes: 8, knees: 8 }],
      breath: air.at(t),
      heat: effort.at(t),
    };
  },
};
