import { barbell, bench, dumbbells, together } from '../gear.js';
import { smithRails } from '../machines.js';
import { ON_HIP } from './aim.js';
import { mix, track } from './timing.js';
import { fromHips } from './trunk.js';

// Arms hanging at the sides, wherever the shoulders are.
const WIDTH = .245, HANG = Math.sqrt(.586 ** 2 - (WIDTH - .166) ** 2);
export function hanging(hips, pitch) {
  const [y, z] = fromHips([1.392, .004], pitch), low = .012;
  return { world: { at: [0, hips[0] + y - Math.sqrt(HANG ** 2 - low ** 2), hips[1] + z + low], width: WIDTH, tip: 180, spin: 88, pole: [.6, 0, -1] } };
}

// A step of the right leg and back again: the foot leaves the floor before the body goes down.
const stride = track([[.80, 1, 1], [1.45, 1], [.95, 0, 1], [.50, 0]]);
const down = track([[.45, 0], [1.10, 1, 1], [.25, 1], [1.30, 0, 1], [.60, 0]]);
const effort = track([[.6, .15], [.9, .7], [.35, 1], [.6, 1], [.65, .2], [.6, .1]]);
const air = track([[1.55, 1], [.30, 1], [1.25, 0], [.60, .2]]);
const STEP = .74;

export const lunge = {
  total: down.total,
  views: { front: { yaw: -.95, y: .84, d: 5.0, z: .24 }, back: { yaw: Math.PI + .80, y: .84, d: 5.0, z: .24 } },
  ground: [.8, 1.3, .30],
  gear: dumbbells,
  pose(t) {
    const s = stride.at(t), k = down.at(t), pitch = mix(1, 4, k), hips = [mix(mix(.884, .765, s), .540, k), mix(mix(-.004, .360, s), .325, k)];
    const flat = { toes: 6, knees: 4 };
    return {
      body: { at: [0, ...hips], pitch },
      neck: -pitch * .6,
      arm: hanging(hips, pitch),
      // Left foot in place, on its toes; right foot in the air on the way there and back.
      foot: [{ ...flat, x: .085, z: -.004, heel: mix(36 * s, 56, k) }, { ...flat, x: .085, z: STEP * s - .004, y: .085 * Math.sin(Math.PI * s) ** 1.5, heel: -10 * Math.sin(Math.PI * s) }],
      thigh: [k * .5, Math.max(k, .2)],
      breath: air.at(t),
      heat: effort.at(t),
    };
  },
};

const dip = track([[1.6, 1, 1.02], [.25, 1], [1.2, 0, 1], [.55, 0]]);
const dipEffort = track([[1.3, .6], [.45, 1], [.8, 1], [.5, .3], [.55, .2]]);
const dipAir = track([[1.7, 1], [.2, 1], [1.2, 0], [.5, .2]]);
const TOP = .40, FRONT = .36;

export const splitSquat = {
  total: dip.total,
  views: { front: { yaw: -1.0, y: .82, d: 5.0, z: -.06 }, back: { yaw: Math.PI + .85, y: .82, d: 5.0, z: -.06 } },
  ground: [.8, 1.4, 0],
  gear: (fig) => together(bench(fig, { top: TOP, from: -.42, to: .42, across: -.62 }), dumbbells(fig)),
  pose(t) {
    const k = dip.at(t), pitch = mix(5, 12, k), hips = [mix(.800, .535, k), mix(.035, -.045, k)];
    return {
      body: { at: [0, ...hips], pitch },
      neck: -pitch * .6,
      arm: hanging(hips, pitch),
      // Instep of the left foot on the bench.
      foot: [{ x: .10, z: -.80, y: TOP + .004, toes: 0, knees: 0, heel: 158 }, { x: .10, z: FRONT, toes: 6, knees: 5 }],
      thigh: [0, Math.max(k, .2)],
      breath: dipAir.at(t),
      heat: dipEffort.at(t),
    };
  },
};

const BAR = [0, 1.427, -.106];
export const barbellLunge = {
  ...lunge,
  gear: (fig) => barbell(fig, { parent: fig.chest, at: BAR }),
  pose: (t) => ({ ...lunge.pose(t), arm: { bar: { at: BAR, width: .34, tip: -8, pole: [.35, -1, -.38] } }, girdle: [-.006, .010, -.010] }),
};

// The right leg steps back and the left one does the work, over an upright shin.
const BEHIND = .74;
export const rearLunge = {
  ...lunge,
  views: { front: { yaw: .95, y: .84, d: 5.0, z: -.26 }, back: { yaw: Math.PI - .80, y: .84, d: 5.0, z: -.26 } },
  ground: [.8, 1.3, -.30],
  pose(t) {
    const s = stride.at(t), k = down.at(t), pitch = mix(1, 9, k), hips = [mix(mix(.884, .790, s), .512, k), mix(mix(-.004, -.225, s), -.418, k ** .75)];
    const flat = { toes: 6, knees: 4 }, air = Math.sin(Math.PI * s) ** 1.5;
    return {
      ...lunge.pose(t),
      body: { at: [0, ...hips], pitch },
      neck: -pitch * .6,
      arm: hanging(hips, pitch),
      foot: [{ ...flat, x: .085, z: -.004 }, { ...flat, x: .085, z: -BEHIND * s - .004, y: .07 * air, heel: mix(40 * s, 56, k) }],
      thigh: [Math.max(k, .2), k * .4],
    };
  },
};

// Walking: the back foot goes past the other one to the next step. The camera goes along, so it is the floor that moves back.
const HALF = 2.5, FORWARD = .411, LEG = .813, smooth = (x) => { const v = Math.min(1, Math.max(0, x)); return v * v * (3 - 2 * v); };
const height = track([[.80, .872, 1], [.28, .872], [.42, .775], [.85, .540, 1], [.15, .540]]), walkEffort = track([[.35, 1], [.45, .6], [.70, .25], [.80, .8], [.20, 1]]), walkAir = track([[.80, 0], [.60, .2], [.95, 1], [.15, 1]]);
const walking = (hold) => ({
  total: HALF * 2,
  views: { front: { yaw: .95, y: .86, d: 5.2, z: .04 }, back: { yaw: Math.PI - .80, y: .86, d: 5.2, z: .04 } },
  ground: [.8, 1.4, .04],
  pose(time) {
    const second = time % (HALF * 2) >= HALF, t = time % HALF, far = smooth((t - .08) / 1.40), step = smooth((t - .40) / 1.08), low = smooth((t - 1.48) / .85);
    const planted = FORWARD - STEP * far, moving = FORWARD - STEP - STEP * far + 2 * STEP * step, swing = Math.sin(Math.PI * step), pitch = mix(4, 1, Math.sin(Math.PI * t / HALF));
    // Never higher than the leg on the floor can reach.
    const top = .076 + Math.sqrt(LEG ** 2 - (Math.abs(planted) - (planted < 0 ? .05 * smooth((t - .9) / .5) : 0)) ** 2), flat = { x: .085, toes: 6, knees: 4 };
    const stays = { ...flat, z: planted, heel: mix(34 * smooth((t - .90) / .55), 56, low) }, goes = { ...flat, z: moving, y: .085 * swing ** 1.5, heel: mix(56, 0, Math.min(1, step * 1.6)) - 10 * swing * step };
    return {
      body: { at: [0, Math.min(height.at(t), top), 0], pitch },
      neck: -pitch * .6,
      ...hold,
      foot: second ? [goes, stays] : [stays, goes],
      thigh: second ? [.2, .7] : [.7, .2],
      breath: walkAir.at(t),
      heat: walkEffort.at(t),
    };
  },
});
export const walkingLunge = { ...walking({ arm: { bar: { at: BAR, width: .34, tip: -8, pole: [.35, -1, -.38] } }, girdle: [-.006, .010, -.010] }), gear: (fig) => barbell(fig, { parent: fig.chest, at: BAR }) };
export const bodyLunge = { ...walking({ arm: ON_HIP }), gear: () => ({ show() {} }) };

// One foot on a bench behind, with the bar on rails: it only goes up and down.
const RAIL = -.024;
export const smithSplitSquat = {
  ...splitSquat,
  views: { front: { ...splitSquat.views.front, y: .92, d: 5.5 }, back: { ...splitSquat.views.back, y: .92, d: 5.5 } },
  gear: (fig) => together(bench(fig, { top: TOP, from: -.42, to: .42, across: -.62 }), barbell(fig, { parent: fig.chest, at: BAR }), smithRails(fig, { z: RAIL })),
  pose(t) {
    const pose = splitSquat.pose(t), { at, pitch } = pose.body, [, z] = fromHips([BAR[1], BAR[2]], pitch);
    return { ...pose, body: { at: [0, at[1], RAIL - z], pitch }, arm: { bar: { at: BAR, width: .34, tip: -8, pole: [.35, -1, -.38] } }, girdle: [-.006, .010, -.010] };
  },
};
