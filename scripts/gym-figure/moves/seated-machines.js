// Seated with the back supported: the pec deck and the hip abduction machine.
import { abductor, pecDeck } from '../machines.js';
import { arc } from './fly.js';
import { mix, track } from './timing.js';
import { fromHips } from './trunk.js';

const from = (hips, pitch) => (at) => { const [y, z] = fromHips(at, pitch); return [hips[0] + y, hips[1] + z]; };
const SEAT = .46, HIPS = [SEAT + .092, 0];

const close = track([[1.3, 1, .97], [1, 1], [1.8, 0, 1.03], [.4, 0]]);
const closeEffort = track([[.9, .85], [.4, 1], [1, 1], [1.8, .4], [.4, .35]]);
const closeAir = track([[1.3, 0], [.9, 0], [1.85, 1], [.45, .9]]);
const UPRIGHT = -4, onSeat = from(HIPS, UPRIGHT), SHOULDER = onSeat([1.398, 0]);

export const butterfly = {
  total: close.total,
  views: { front: { yaw: .42, y: .94, d: 5.3, up: .35, z: .12 } },
  ground: [1.0, 1.2, .08],
  gear: (fig) => pecDeck(fig, { seat: SEAT, back: { middle: onSeat([1.24, -.112]), facing: 90 + UPRIGHT, length: .74, width: .26 }, pivot: [.166, 1.66, SHOULDER[1]] }),
  pose(t) {
    const k = close.at(t), girdle = [mix(-.006, -.002, k), -.004, mix(-.008, .012, k)];
    return {
      body: { at: [0, ...HIPS], pitch: UPRIGHT },
      neck: 3,
      arm: arc(mix(82, -9, k), { reach: .568, girdle }),
      girdle,
      foot: { x: .17, z: .40, toes: 12, knees: 10 },
      breath: closeAir.at(t),
      heat: closeEffort.at(t),
    };
  },
};

const open = track([[1.25, 1, .97], [1, 1], [1.7, 0, 1.03], [.4, 0]]);
const openEffort = track([[.85, .85], [.4, 1], [1, 1], [1.7, .4], [.4, .3]]);
const openAir = track([[1.25, 0], [.9, 0], [1.75, 1], [.45, .9]]);
const RECLINED = -12, leaning = from(HIPS, RECLINED), GRIP = { x: .275, y: SEAT + .035, z: -.02 };

export const abduction = {
  total: open.total,
  views: { front: { yaw: .62, y: .72, d: 5.0, up: .55, z: .14 }, back: { yaw: Math.PI - .85, y: .72, d: 5.0, up: .6, z: .14 } },
  ground: [1.0, 1.2, .14],
  gear: (fig) => abductor(fig, { seat: SEAT, back: { middle: leaning([1.23, -.112]), facing: 90 + RECLINED, length: .60, width: .26 }, grips: GRIP }),
  pose(t) {
    const k = open.at(t);
    return {
      body: { at: [0, ...HIPS], pitch: RECLINED },
      neck: 9,
      arm: { world: { at: [0, GRIP.y, GRIP.z], width: GRIP.x, tip: 170, spin: 90, pole: [.4, 0, -1] } },
      leg: { hip: 84 + RECLINED, knee: 82, ankle: 3, out: mix(3, 35, k) },
      breath: openAir.at(t),
      heat: openEffort.at(t),
    };
  },
};

export const adduction = {
  ...abduction,
  views: { front: abduction.views.front },
  gear: (fig) => abductor(fig, { seat: SEAT, back: { middle: leaning([1.23, -.112]), facing: 90 + RECLINED, length: .60, width: .26 }, grips: GRIP, inner: true }),
  pose: (t) => ({ ...abduction.pose(t), leg: { hip: 84 + RECLINED, knee: 82, ankle: 3, out: mix(35, 6, open.at(t)) } }),
};
