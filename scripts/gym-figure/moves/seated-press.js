import { barbell, dumbbells, raisedBench, together } from '../gear.js';
import { mix, track } from './timing.js';
import { fromHips } from './trunk.js';

const up = track([[1.2, 1, .92], [.45, 1], [1.9, 0, 1.02], [.35, 0]]);
const effort = track([[.75, 1], [.45, .6], [.45, .5], [1.6, .6], [.65, .8]]);
const air = track([[1.2, 0], [.4, 0], [1.9, 1], [.4, 1]]);

const PITCH = -9, SEAT = .46, HIPS = [SEAT + .092, 0];
const point = (at) => { const [y, z] = fromHips(at, PITCH); return [HIPS[0] + y, HIPS[1] + z]; };
const SHOULDER = point([1.398, 0]);

export const seatedPress = {
  total: up.total,
  views: { front: { yaw: .62, y: .86, d: 5.0, up: .25, z: .10 } },
  ground: [.9, 1.1, .12],
  gear: (fig) => together(raisedBench(fig, { lean: -PITCH, middle: point([1.22, -.146]), length: .66, seat: { top: SEAT, from: -.12, to: .27 } }), dumbbells(fig)),
  pose(t) {
    const k = up.at(t);
    return {
      body: { at: [0, ...HIPS], pitch: PITCH },
      neck: 7,
      // From beside the shoulders until the dumbbells touch.
      arm: { world: { at: [0, mix(SHOULDER[0] + .085, SHOULDER[0] + .607, k), mix(SHOULDER[1] + .055, SHOULDER[1] + .03, k)], width: mix(.375, .125, k ** 1.25), tip: -3, pole: [mix(.75, 1, k), -1, mix(.28, .35, k)] } },
      girdle: [mix(0, -.004, k), mix(.002, .024, k), 0],
      foot: { x: .20, z: .42, toes: 14, knees: 12 },
      breath: air.at(t),
      heat: effort.at(t),
    };
  },
};

// Starts like the top of a curl, palms to the face, and turns them on the way up.
export const arnoldPress = {
  ...seatedPress,
  pose(t) {
    const k = up.at(t), turned = Math.min(1, k * 1.15), wide = Math.sin(Math.PI * k);
    return {
      ...seatedPress.pose(t),
      arm: { world: { at: [0, mix(SHOULDER[0] + .040, SHOULDER[0] + .612, k), mix(SHOULDER[1] + .235, SHOULDER[1] + .03, k ** .8)], width: mix(.120, .130, k) + .16 * wide, tip: mix(20, -3, turned), lean: -28 * (1 - turned), spin: 180 * (1 - turned), pole: [mix(.25, 1, turned), -1, mix(.45, .35, k)] } },
    };
  },
};

// With a bar: starts with the arms locked, down to the collarbones round the face.
const lower = track([[1.8, 1, 1], [.25, 1], [1.2, 0, .92], [.85, 0]]);
const lowerEffort = track([[1.5, .5], [.5, 1], [.8, 1], [.55, .45], [.75, .45]]);
const lowerAir = track([[1.8, 1], [.35, 1], [1.1, 0], [.85, 0]]);
export const seatedBarbellPress = {
  ...seatedPress,
  total: lower.total,
  views: { front: { yaw: .62, y: .90, d: 5.5, up: .25, z: .10 } },
  gear: (fig) => together(raisedBench(fig, { lean: -PITCH, middle: point([1.22, -.146]), length: .66, seat: { top: SEAT, from: -.12, to: .27 } }), barbell(fig)),
  pose(t) {
    const k = lower.at(t), pass = Math.sin(Math.PI * k);
    return {
      ...seatedPress.pose(0),
      neck: 7 - pass * 6,
      arm: { world: { at: [0, mix(SHOULDER[0] + .585, SHOULDER[0] + .058, k), mix(SHOULDER[1] + .07, SHOULDER[1] + .125, k) + pass * .055], width: .315, tip: mix(-6, -20, k), pole: [mix(.8, .40, k), -1, mix(.4, .22, k)] } },
      girdle: [mix(-.004, 0, k), mix(.024, .002, k), 0],
      breath: lowerAir.at(t),
      heat: lowerEffort.at(t),
    };
  },
};

// Standing. `arm`: the hands, for how far up they are.
const standing = ({ gear, arm, views, neck = () => 0 }) => ({
  total: up.total,
  views: views ?? { front: { yaw: .55, y: 1.08, d: 5.6 }, back: { yaw: Math.PI - .55, y: 1.08, d: 5.6 } },
  gear,
  pose(t) {
    const k = up.at(t);
    return {
      move: [0, -.010, 0],
      neck: neck(k),
      arm: { world: arm(k) },
      girdle: [mix(0, -.004, k), mix(.002, .024, k), 0],
      foot: { x: .15, z: 0, toes: 10, knees: 10 },
      breath: air.at(t),
      heat: effort.at(t),
    };
  },
});
export const standingPress = standing({ gear: dumbbells, arm: (k) => ({ at: [0, mix(1.530, 1.999, k), mix(.040, .020, k)], width: mix(.395, .165, k ** 1.25), tip: -2, pole: [mix(.95, 1, k), -1, mix(.20, .35, k)] }) });
// Palms facing each other and the elbows ahead of the trunk.
export const palmsInPress = standing({ gear: dumbbells, arm: (k) => ({ at: [0, mix(1.500, 1.993, k), mix(.190, .030, k)], width: mix(.215, .180, k), tip: mix(4, -2, k), spin: 90, pole: [.35, -1, mix(.9, .6, k)] }) });
// From behind the neck: the head goes a little forward to let the bar through.
// The bar only comes forward once it is above the head.
const over = (k) => { const t = Math.max(0, (k - .5) / .5); return t * t * (3 - 2 * t); };
export const pressBehindNeck = standing({
  gear: (fig) => barbell(fig),
  neck: (k) => mix(9, 2, k),
  arm: (k) => ({ at: [0, mix(1.462, 1.946, k), mix(-.118, -.010, over(k)) - .030 * Math.sin(Math.PI * Math.min(1, k * 1.25))], width: .375, tip: mix(6, 0, k), pole: [.8, -1, mix(-.10, .10, k)] }),
});
