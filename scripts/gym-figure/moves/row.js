import { barbell, dumbbells } from '../gear.js';
import { DEG, mix, track } from './timing.js';
import { fromHips } from './trunk.js';

const pull = track([[1.05, 1, .95], [.45, 1], [1.6, 0, 1.05], [.6, 0]]);
const effort = track([[.7, .85], [.35, 1], [.45, 1], [1.6, .35], [.6, .3]]);
const air = track([[1.1, 0], [.4, 0], [1.6, 1], [.6, .9]]);

const HIPS = [.822, -.275], PITCH = 72, WAIST = -2;
const point = (at) => { const [y, z] = fromHips(at, PITCH, WAIST); return [HIPS[0] + y, HIPS[1] + z]; };
const SHOULDER = point([1.398, 0]);
// Hanging straight below the shoulders, and against the top of the belly.
const LOW = [SHOULDER[0] - .594, SHOULDER[1]], BELLY = point([1.115, .150]);

export const row = {
  total: pull.total,
  views: { front: { yaw: .95, y: .72, d: 4.6, z: 0 }, back: { yaw: Math.PI - .95, y: .72, d: 4.6, up: .55, z: 0 } },
  gear: (fig) => barbell(fig),
  pose(t) {
    const k = pull.at(t), blades = pull.at(t + .08);
    return {
      body: { at: [0, ...HIPS], pitch: PITCH },
      spine: WAIST,
      neck: -26,
      arm: { world: { at: [0, mix(LOW[0], BELLY[0], k), mix(LOW[1], BELLY[1], k ** 1.2)], width: .235, tip: mix(180, 172, k), pole: [mix(.4, .02, k), -.25, -1] } },
      girdle: [mix(.002, -.012, blades), 0, mix(.012, -.020, blades)],
      foot: { x: .13, z: 0, toes: 10, knees: 8 },
      breath: air.at(t),
      heat: effort.at(t),
    };
  },
};

// Palms to the trunk, from hanging below the shoulders to the sides of the waist.
const SIDE = point([1.135, .030]);
export const dumbbellRow = {
  ...row,
  gear: dumbbells,
  pose(t) {
    const k = pull.at(t);
    return { ...row.pose(t), arm: { world: { at: [0, mix(LOW[0] - .003, SIDE[0], k), mix(LOW[1], SIDE[1], k ** 1.15)], width: mix(.190, .225, k), tip: mix(180, 176, k), spin: 90, pole: [mix(.4, .10, k), -.1, -1] } } };
  },
};

// Palms up: the bar goes to the waist, with the elbows against the trunk.
const WAISTLINE = point([1.065, .150]);
export const reverseRow = {
  ...row,
  pose(t) {
    const k = pull.at(t);
    return { ...row.pose(t), arm: { world: { at: [0, mix(LOW[0] - .006, WAISTLINE[0], k), mix(LOW[1], WAISTLINE[1], k)], width: .185, tip: mix(180, 168, k), spin: 180, pole: [mix(.30, .12, k), -1, -.7] } } };
  },
};

// The upper arms stay along the trunk and only the forearms go back.
const extend = track([[1.05, 1, .95], [.6, 1], [1.5, 0, 1.05], [.45, 0]]);
const extendEffort = track([[.75, .85], [.3, 1], [.6, 1], [1.5, .35], [.45, .3]]);
const extendAir = track([[1.1, 0], [.5, 0], [1.55, 1], [.45, .9]]);
const ALONG = point([1.398 - .279, -.012]);
export const tricepsKickback = {
  ...row,
  total: extend.total,
  gear: dumbbells,
  pose(t) {
    const k = extend.at(t), angle = mix(-26, 66, k);
    return {
      ...row.pose(0),
      arm: { world: { at: [0, ALONG[0] - .314 * Math.cos(angle * DEG), ALONG[1] - .314 * Math.sin(angle * DEG)], width: .195, tip: 180 + angle, spin: 90, pole: [.15, -1, -.9] } },
      girdle: [-.004, 0, -.010],
      breath: extendAir.at(t),
      heat: extendEffort.at(t),
    };
  },
};
