import { bench, dumbbells, together } from '../gear.js';
import { mix, track } from './timing.js';
import { fromHips } from './trunk.js';

const pull = track([[1.1, 1, .95], [.5, 1], [1.65, 0, 1.05], [.55, 0]]);
const effort = track([[.75, .85], [.35, 1], [.5, 1], [1.65, .3], [.55, .25]]);
const air = track([[1.1, 0], [.45, 0], [1.65, 1], [.6, .9]]);

// Right knee and right hand on the bench, left foot on the floor; the trunk level.
const TOP = .44, PITCH = 82, HIPS = [.868, -.30], X = .075;
const point = (at) => { const [y, z] = fromHips(at, PITCH); return [HIPS[0] + y, HIPS[1] + z]; };
const SHOULDER = point([1.398, 0]), SIDE = point([1.18, .135]);

export const oneArmRow = {
  total: pull.total,
  only: 'left',
  views: { front: { yaw: .92, y: .66, d: 4.4, up: .5, z: -.05 }, back: { yaw: Math.PI - .85, y: .66, d: 4.4, up: 1.0, z: -.05 } },
  ground: [.9, 1.5, -.05],
  gear(fig) {
    const weights = dumbbells(fig, { sides: [0] });
    return together(bench(fig, { top: TOP, from: -.60, to: .66, x: -.045 }), weights);
  },
  pose(t) {
    const k = pull.at(t), blade = pull.at(t + .08);
    return {
      body: { at: [X, ...HIPS], pitch: PITCH },
      neck: -20,
      arm: [
        { world: { at: [0, mix(SHOULDER[0] - .608, SIDE[0], k), mix(SHOULDER[1] + .01, SIDE[1], k)], width: X + mix(.20, .215, k), tip: 180, spin: 90, pole: [mix(.3, .06, k), -.25, -1] } },
        { world: { at: [0, TOP + .030, SHOULDER[1] + .23], width: .100, tip: 128, spin: 20, pole: [.5, -.6, -.6] } },
      ],
      girdle: [[mix(.002, -.010, blade), 0, mix(.016, -.018, blade)], [0, 0, -.004]],
      foot: [{ x: X + .155, z: -.33, toes: 12, knees: 10 }, null],
      leg: [null, { hip: PITCH - 6, knee: 82, ankle: 62 }],
      bulge: [k * .7, 0],
      breath: air.at(t),
      heat: effort.at(t),
    };
  },
};
