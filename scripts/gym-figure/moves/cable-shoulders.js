import { cableHandle, cableRope, lowPulley, post, together } from '../gear.js';
import { aimed, ON_HIP } from './aim.js';
import { arc } from './fly.js';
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

// From low pulleys: the hands go up and in, palms up, until they meet in front of the chest.
const scoop = track([[1.35, 1, .95], [.9, 1], [1.75, 0, 1.05], [.45, 0]]);
const scoopEffort = track([[1, .85], [.35, 1], [.9, 1], [1.75, .35], [.45, .3]]);
const scoopAir = track([[1.35, 0], [.8, 0], [1.85, 1], [.45, .9]]);
export const lowCrossover = {
  ...crossover,
  total: scoop.total,
  views: { front: { yaw: .42, y: .92, d: 5.0, up: .25, z: .1 } },
  gear: (fig) => together(...[0, 1].flatMap((side) => [lowPulley(fig, { at: [side ? -1.15 : 1.15, .10, -.42], facing: side ? 90 : -90 }), cableHandle(fig, { pulley: [side ? -1.15 : 1.15, .13, -.42], side })])),
  pose(t) {
    const k = scoop.at(t), up = mix(30, 92, k) * DEG, turn = mix(62, -13, k) * DEG, girdle = [mix(0, -.008, k), mix(-.006, .004, k), mix(-.008, .014, k)];
    return {
      body: { at: [0, ...HIPS], pitch: 6 },
      neck: -4,
      arm: { bar: aimed([SHOULDER[0] + girdle[0], SHOULDER[1] + girdle[1], SHOULDER[2] + girdle[2]], [Math.sin(up) * Math.sin(turn), -Math.cos(up), Math.sin(up) * Math.cos(turn)], .570, { spin: 180, pole: [mix(.5, .9, k), mix(-.2, -1, k), mix(-1, -.2, k)] }) },
      girdle,
      foot: crossover.pose(0).foot,
      breath: scoopAir.at(t),
      heat: scoopEffort.at(t),
    };
  },
};

// Each hand holds the pulley of the other side: from crossed in front to open at the sides, on straight arms.
export const cableReverseFly = {
  total: scoop.total,
  views: { back: { yaw: Math.PI - .45, y: 1.12, d: 5.0, up: .2 }, front: { yaw: .45, y: 1.12, d: 5.0, up: .2 } },
  gear: (fig) => together(...[0, 1].map((side) => cableHandle(fig, { pulley: [side ? 1.55 : -1.55, 2.25, .55], side }))),
  pose(t) {
    const k = scoop.at(t), girdle = [mix(.002, -.012, k), 0, mix(.012, -.020, k)];
    return {
      body: { at: [0, .884, -.012], pitch: 0 },
      arm: arc(mix(-17, 88, k), { reach: .576, low: .02, girdle, rise: 0 }),
      girdle,
      foot: { x: .13, z: 0, toes: 9, knees: 8 },
      breath: scoopAir.at(t),
      heat: scoopEffort.at(t),
    };
  },
};

// The forearm swings out from across the body, with the elbow still against the side.
const JOINT = [.212, 1.119, .004];
export const externalRotation = {
  total: scoop.total,
  only: 'left',
  views: { front: { yaw: .35, y: 1.08, d: 4.2, x: -.10 }, back: { yaw: Math.PI - .45, y: 1.12, d: 4.0, x: -.06 } },
  ground: [1.2, .6, 0],
  gear: (fig) => together(post(fig, { at: [-.86, .20], height: 1.45 }), cableHandle(fig, { pulley: [-.84, 1.13, .22] })),
  pose(t) {
    const k = scoop.at(t), turn = mix(-46, 48, k) * DEG;
    return {
      body: { at: [0, .884, -.012], pitch: 0 },
      neck: 2,
      arm: [{ bar: aimed([JOINT[0] - .024 * Math.cos(turn), JOINT[1], JOINT[2] + .024 * Math.sin(turn)], [Math.sin(turn), .12, Math.cos(turn)], .322, { spin: 90, pole: [.18, -1, 0] }) }, ON_HIP],
      girdle: [[0, 0, mix(.004, -.008, k)], [0, 0, 0]],
      foot: { x: .13, z: 0, toes: 9, knees: 8 },
      breath: scoopAir.at(t),
      heat: scoopEffort.at(t),
    };
  },
};

// Side on to the pulley: the arms stretch ahead and the trunk does not let the cable turn it.
const reachOut = track([[1.1, 1, 1], [2.6, 1], [1.2, 0, 1], [.6, 0]]);
const brace = track([[.9, .85], [.5, 1], [2.3, 1], [1.2, .55], [.6, .5]]);
const braceAir = track([[1.1, 0], [.6, .2], [.9, .55], [1.1, .3], [1.2, 1], [.6, .9]]);
export const pallof = {
  total: reachOut.total,
  views: { front: { yaw: .55, y: .98, d: 5.0, x: -.12, z: .12 } },
  ground: [1.2, .7, .05],
  gear: (fig) => together(post(fig, { at: [-.98, .12], height: 1.62 }), cableHandle(fig, { pulley: [-.96, 1.29, .14], side: 1 })),
  pose(t) {
    const k = reachOut.at(t);
    return {
      body: { at: [0, .872, -.012], pitch: 0 },
      arm: { bar: { at: [0, mix(1.268, 1.300, k), mix(.215, .560, k)], width: .040, tip: mix(80, 92, k), lean: mix(-26, -10, k), spin: 90, pole: [mix(.9, .7, k), -1, mix(-.3, -.1, k)] } },
      girdle: [mix(0, -.006, k), 0, mix(-.004, .012, k)],
      foot: { x: .135, z: 0, toes: 8, knees: 8 },
      breath: braceAir.at(t),
      heat: brace.at(t),
    };
  },
};

// One arm opens while the other one waits ahead, and then the other way round.
export const oneArmCrossover = {
  ...crossover,
  total: crossover.total * 2,
  pose(t) {
    const half = crossover.total, late = t >= half ? t - half : t, moving = crossover.pose(late), waiting = crossover.pose(0), pair = (key) => (t % (half * 2) >= half ? [moving[key], waiting[key]] : [waiting[key], moving[key]]);
    return { ...moving, arm: pair('arm'), girdle: pair('girdle') };
  },
};
