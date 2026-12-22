import { cableHandle, cableRope, lowPulley, post, together } from '../gear.js';
import { DEG, mix, track } from './timing.js';
import { fromHips } from './trunk.js';

const HIPS = [.868, -.012];

// Cable crossover: the hands start together in front, open in a wide arc and come back.
const open = track([[1.9, 1, 1], [.25, 1], [1.35, 0, .95], [1, 0]]);
const openEffort = track([[1.6, .45], [.5, .9], [.9, 1], [1, 1], [.5, .8]]);
const openAir = track([[1.9, 1], [.3, 1], [1.3, 0], [1, 0]]);
const REACH = .572, SHOULDER = [.166, 1.392, .002];

export const crossover = {
  total: open.total,
  views: { front: { yaw: .42, y: 1.02, d: 5.2, up: .25, z: .1 } },
  gear: (fig) => together(...[0, 1].map((side) => cableHandle(fig, { pulley: [side ? -1.55 : 1.55, 2.30, -.30], side }))),
  pose(t) {
    const k = open.at(t), angle = mix(-14, 74, k), low = mix(.27, .07, k), ahead = Math.sqrt(REACH ** 2 - low ** 2);
    const girdle = [mix(-.008, .002, k), mix(-.010, 0, k), mix(.014, -.010, k)];
    return {
      body: { at: [0, ...HIPS], pitch: 13 },
      neck: -8,
      arm: {
        bar: {
          at: [0, SHOULDER[1] + girdle[1] - low, SHOULDER[2] + girdle[2] + ahead * Math.cos(angle * DEG)],
          width: SHOULDER[0] + girdle[0] + ahead * Math.sin(angle * DEG),
          tip: mix(118, 98, k), lean: angle * .9, spin: 80,
          pole: [Math.cos(angle * DEG), -.15, -Math.sin(angle * DEG)],
        },
      },
      girdle,
      // One foot a step ahead.
      foot: [{ x: .10, z: .20, toes: 6, knees: 6 }, { x: .11, z: -.24, toes: 12, knees: 8, heel: 14 }],
      breath: openAir.at(t),
      heat: openEffort.at(t),
    };
  },
};

// Face pull: from straight arms to the hands beside the face, with the elbows out and level with the shoulders.
const pull = track([[1.1, 1, .95], [.7, 1], [1.6, 0, 1.05], [.45, 0]]);
const blades = track([[.8, 1], [1.7, 1], [1.05, 0], [.3, 0]]);
const pullEffort = track([[.8, .85], [.3, 1], [.7, 1], [1.6, .3], [.45, .2]]);
const pullAir = track([[1.1, 0], [.6, 0], [1.7, 1], [.45, .9]]);
const TOP = [0, 1.98, 1.55];

export const facePull = {
  total: pull.total,
  views: { front: { yaw: 1.05, y: .93, d: 5.1, z: .18 }, back: { yaw: Math.PI - .60, y: .93, d: 5.1, z: .10 } },
  gear: (fig) => cableRope(fig, { pulley: TOP, length: .27 }),
  pose(t) {
    const k = pull.at(t), set = blades.at(t), out = Math.sin(Math.PI * k) * .02;
    return {
      body: { at: [0, ...HIPS], pitch: -4 },
      neck: 4,
      arm: { world: { at: [0, mix(1.465, 1.572, k), mix(.545, .130, k)], width: mix(.065, .285, k) + out, tip: mix(82, 32, k), lean: mix(0, -22, k), spin: mix(90, 62, k), pole: [1, mix(-.45, -.16, k), mix(.1, -.30, k)] } },
      girdle: [mix(.002, -.012, set), 0, mix(.012, -.020, set)],
      foot: [{ x: .11, z: .12, toes: 8, knees: 6 }, { x: .11, z: -.14, toes: 10, knees: 8 }],
      breath: pullAir.at(t),
      heat: pullEffort.at(t),
    };
  },
};

// Lateral raise: the left hand starts across the body, at the low pulley on the right; the right one holds the post.
const raise = track([[1.25, 1, .95], [1, 1], [1.75, 0, 1.05], [.4, 0]]);
const raiseEffort = track([[.9, .85], [.35, 1], [1, 1], [1.75, .4], [.4, .35]]);
const raiseAir = track([[1.3, 0], [.9, 0], [1.8, 1], [.4, .9]]);
const SIDE = -.62;

export const cableRaise = {
  total: raise.total,
  only: 'left',
  views: { front: { yaw: .30, y: .92, d: 5.1, x: .04 }, back: { yaw: Math.PI - .35, y: .92, d: 5.1, x: .04 } },
  ground: [1.2, .6, .04],
  gear: (fig) => together(post(fig, { at: [SIDE, .02], height: 1.32 }), lowPulley(fig, { at: [SIDE + .10, .10, .12], facing: 90 }), cableHandle(fig, { pulley: [SIDE + .13, .13, .12] })),
  pose(t) {
    const k = raise.at(t), late = raise.at(t - .06);
    return {
      body: { at: [0, .884, -.012], pitch: 0 },
      arm: [
        { elbow: mix(16, 14, k), out: mix(-17, 80, k), raise: mix(24, 10, k), twist: mix(72, 98, late), wrist: 2 },
        { world: { at: [0, 1.12, .02], width: -SIDE - .012, tip: 90, lean: 62, spin: 90, pole: [.2, -1, -.4] } },
      ],
      girdle: [[0, mix(0, .012, late), 0], [0, 0, 0]],
      foot: { x: .13, z: 0, toes: 9, knees: 8 },
      breath: raiseAir.at(t),
      heat: raiseEffort.at(t),
    };
  },
};
