// Legs that bend or swing on their own: standing, kneeling or face down.
import { ankleCuff, bench, lowPulley, post, together } from '../gear.js';
import { kneelingPad, standingCurl } from '../machines.js';
import { kickback } from './kickback.js';
import { legTo } from './legs.js';
import { DEG, mix, track } from './timing.js';
import { fromHips } from './trunk.js';

const nothing = () => ({ show() {} });
const pull = track([[1.2, 1, .95], [.9, 1], [1.75, 0, 1.05], [.4, 0]]);
const effort = track([[.8, .85], [.4, 1], [.9, 1], [1.75, .35], [.4, .25]]), air = track([[1.2, 0], [.8, 0], [1.8, 1], [.45, .9]]);

// The left thigh rests on a pad and only that shin moves; the other leg stands.
const LEANT = 36, HIPS = [.862, -.075], [CHEST_Y, CHEST_Z] = fromHips([1.398, 0], LEANT), HOLD = [HIPS[0] + CHEST_Y - .400, HIPS[1] + CHEST_Z + .200], PADDED = 4;
const thighAt = (along, ahead) => [HIPS[0] - along * Math.cos(PADDED * DEG) + ahead * Math.sin(PADDED * DEG), HIPS[1] + along * Math.sin(PADDED * DEG) + ahead * Math.cos(PADDED * DEG)];
export const standingLegCurl = {
  total: pull.total,
  only: 'left',
  views: { front: { yaw: 1.15, y: .80, d: 5.0, up: .1, z: .04 }, back: { yaw: Math.PI - 1.0, y: .80, d: 5.0, up: .1, z: .04 } },
  ground: [.8, 1.1, .05],
  gear: (fig) => standingCurl(fig, { pad: { middle: thighAt(.330, .106), facing: -90 + PADDED }, knee: thighAt(.423, 0), grips: { x: .235, y: HOLD[0], z: HOLD[1] } }),
  pose(t) {
    const k = pull.at(t);
    return {
      body: { at: [-.012, ...HIPS], pitch: LEANT },
      neck: -18,
      arm: { world: { at: [0, ...HOLD], width: .235, tip: 118, spin: 90, pole: [.6, -.6, -1] } },
      foot: [null, { x: .085, z: -.030, toes: 5, knees: 4 }],
      leg: [{ hip: LEANT + PADDED, knee: mix(5, 108, k), ankle: mix(4, 14, k), out: 0 }, null],
      thigh: [k * .6, 0],
      breath: air.at(t),
      heat: effort.at(t),
    };
  },
};

// Kneeling with the ankles held: knees, hips and shoulders in one line that leans forward until the legs are almost straight.
const down = track([[2.3, 1, 1.05], [.2, 1], [1.45, 0, .95], [.6, 0]]);
const strain = track([[.8, .6], [1.2, 1], [1.1, 1], [.8, .55], [.65, .35]]), strainAir = track([[2.3, 1], [.3, 1], [1.35, 0], [.6, .1]]);
const PAD = .07, KNEE = [PAD + .054, 0];
export const nordicCurl = {
  total: down.total,
  views: { front: { yaw: 1.15, y: .66, d: 5.4, up: .3, z: .26 }, back: { yaw: Math.PI - 1.0, y: .66, d: 5.4, up: .55, z: .26 } },
  ground: [.9, 1.9, .25],
  gear: (fig) => kneelingPad(fig, { top: PAD, from: -.16, to: .16, roller: [KNEE[0] + .092, -.350] }),
  pose(t) {
    const k = down.at(t), lean = mix(2, 73, k), a = lean * DEG;
    return {
      body: { at: [0, KNEE[0] + .423 * Math.cos(a), KNEE[1] + .423 * Math.sin(a)], pitch: lean },
      neck: mix(0, -14, k),
      // Hands ready ahead of the chest.
      arm: { bar: { at: [0, 1.270, .230], width: .165, tip: 28, spin: 30, pole: [.4, -1, -.2] } },
      open: true,
      leg: { hip: 0, knee: 91 - lean, ankle: 34, out: 0 },
      breath: strainAir.at(t),
      heat: strain.at(t),
    };
  },
};

// The straight leg goes back, holding on to a post.
export const legLift = {
  ...kickback,
  gear: (fig) => post(fig, { at: [0, .68], height: 1.45, bar: { y: 1.16, z: .50 } }),
  pose(t) {
    const pose = kickback.pose(t), k = (pose.body.pitch - 13) / 12, pitch = mix(3, 14, k);
    return {
      ...pose,
      body: { at: [mix(-.012, -.024, k), .882, mix(-.018, -.046, k)], pitch },
      neck: -pitch * .55,
      arm: { world: { at: [0, 1.16, .50], width: .17, tip: 86, pole: [.45, -1, -.2] } },
      leg: [{ hip: mix(7, -17, k), knee: mix(10, 5, k), ankle: mix(3, 22, k), out: 1 }, null],
    };
  },
};

// Face down with the hips on the edge of the bench: straight legs that go up and down by turns.
const TOP = .46, beat = track([[.62, 1, 1], [.62, -1, 1]]), breaths = track([[1.24, 1], [1.24, 0]]);
export const flutterKick = {
  total: beat.total * 2,
  views: { back: { yaw: Math.PI - .95, y: .52, d: 5.3, up: 1.1, z: .04 }, front: { yaw: 1.10, y: .52, d: 5.3, up: .55, z: .08 } },
  ground: [.9, 1.9, 0],
  gear: (fig) => bench(fig, { top: TOP, from: -.02, to: 1.05 }),
  pose(t) {
    const swing = beat.at(t % beat.total);
    return {
      body: { at: [0, TOP + .098, .02], pitch: 90 },
      neck: -16,
      arm: { world: { at: [0, TOP - .024, .930], width: .150, tip: 106, lean: -14, spin: 34, pole: [1, -.1, -.2] } },
      girdle: [0, .012, .006],
      leg: [1, -1].map((sign) => ({ hip: -2 - 13 * sign * swing, knee: 3, ankle: 50, out: 1 })),
      breath: breaths.at(t),
      heat: .8 + .2 * Math.abs(swing),
    };
  },
};

// Side on to a low pulley: the leg next to it comes across, ahead of the other one.
const PULLEY = [.98, .10, .06], RAIL = { y: 1.12, z: .46 };
export const hipAdduction = {
  total: pull.total,
  only: 'left',
  views: { front: { yaw: .66, y: .84, d: 5.2, x: .16 }, back: { yaw: Math.PI - .40, y: .84, d: 5.0, x: .12 } },
  ground: [1.4, .8, .1],
  gear: (fig) => together(post(fig, { at: [0, .64], height: 1.40, bar: RAIL }), lowPulley(fig, { at: PULLEY, facing: -90 }), ankleCuff(fig, { pulley: PULLEY })),
  pose(t) {
    const k = pull.at(t);
    return {
      body: { at: [mix(-.045, -.065, k), .880, -.015], pitch: 2 },
      arm: { world: { at: [0, RAIL.y, RAIL.z], width: .19, tip: 88, pole: [.5, -1, -.2] } },
      foot: [null, { x: .085, z: -.004, toes: 6, knees: 5 }],
      leg: [{ hip: mix(9, 17, k), knee: mix(6, 8, k), ankle: 8, out: mix(30, -17, k) }, null],
      breath: air.at(t),
      heat: effort.at(t),
    };
  },
};
