// The body hangs from the hands or rests on them.
import { pullUpBar } from '../gear.js';
import { captainChair, dipBars } from '../machines.js';
import { mix, track } from './timing.js';
import { fromHips } from './trunk.js';

const down = track([[1.6, 1, 1.02], [.2, 1], [1.15, 0, .95], [.5, 0]]);
const effort = track([[1.3, .6], [.45, 1], [.85, 1], [.45, .45], [.4, .35]]);
const air = track([[1.6, 1], [.2, 1], [1.15, 0], [.5, .1]]);
const BARS = { x: .265, y: 1.22 };

const dipWith = ({ lean, ahead, low, high = .592, pole, hold = { tip: 180, lean: 42 } }) => ({
  total: down.total,
  views: { front: { yaw: .60, y: .98, d: 5.7, up: .25 }, back: { yaw: Math.PI - .60, y: .98, d: 5.7, up: .35 } },
  ground: [.9, 1.1, 0],
  gear: (fig) => dipBars(fig, BARS),
  pose(t) {
    const k = down.at(t), late = down.at(t - .12), pitch = mix(...lean, k), away = fromHips([1.398, 0], pitch);
    // The shoulders go down and a little ahead of the hands.
    const shoulders = [mix(BARS.y + high, BARS.y + low, k), mix(...ahead, k)];
    return {
      body: { at: [0, shoulders[0] - away[0], shoulders[1] - away[1]], pitch },
      neck: -pitch * .5,
      arm: { world: { at: [0, BARS.y + .004, 0], width: BARS.x, ...hold, spin: 90, pole } },
      girdle: [0, mix(-.010, .012, k), mix(0, .006, k)],
      leg: { hip: mix(6, 14, k), knee: 74 + (k - late) * 14, ankle: 32, out: 1 },
      bulge: 0,
      breath: air.at(t),
      heat: effort.at(t),
    };
  },
});
export const dip = dipWith({ lean: [5, 17], ahead: [.020, .125], low: .262, pole: [.35, -.2, -1] });
// Leaning forward, with the elbows a little out.
export const chestDip = dipWith({ lean: [20, 31], ahead: [.045, .185], low: .278, high: .584, pole: [.75, -.1, -1], hold: { tip: 195, lean: -10 } });

const raise = track([[1.3, 1, .98], [1, 1], [1.7, 0, 1.02], [.5, 0]]);
const strain = track([[.9, .85], [.4, 1], [1, 1], [1.7, .35], [.5, .25]]);
const raiseAir = track([[1.3, 0], [.9, 0], [1.8, 1], [.5, .9]]);
const BAR = [0, 2.2, 0];

export const legRaise = {
  total: raise.total,
  views: { front: { yaw: .85, y: 1.24, d: 6.0, z: .16 } },
  ground: null,
  gear: (fig) => pullUpBar(fig, { at: BAR, half: .56 }),
  pose(t) {
    const k = raise.at(t), late = raise.at(t - .1);
    // The trunk leans back a little to balance the legs, and the pelvis rolls up under it.
    const pitch = mix(-3, -13, k), spine = mix(3, 13, k), away = fromHips([1.398, 0], pitch, spine);
    return {
      body: { at: [0, 1.598 - away[0], mix(0, -.050, k) - away[1]], pitch },
      spine,
      neck: mix(0, 6, k),
      arm: { world: { at: BAR, width: .30, tip: 0, pole: [1, -.4, .1] } },
      girdle: [.004, .034, .002],
      leg: { hip: mix(1, 89, k), knee: 5, ankle: 26 + (k - late) * 10, out: 0 },
      breath: raiseAir.at(t),
      heat: strain.at(t),
    };
  },
};

// Upright trunk and elbows along the body, down to a right angle.
export const tricepsDip = dipWith({ lean: [2, 7], ahead: [.010, .070], low: .384, pole: [.18, -.2, -1] });

// Forearms on the pads and the back against its own: straight legs, up to level.
const HELD = 1.16, STANDS = -2, off = fromHips([1.398, 0], STANDS), CREASE = [HELD + off[0] - .268, off[1] + .012];
export const chairLegRaise = {
  total: raise.total,
  views: { front: { yaw: .80, y: 1.06, d: 5.2, up: .15, z: .16 } },
  ground: [.9, 1.0, .05],
  gear: (fig) => { const [y, z] = fromHips([1.20, -.112], STANDS); return captainChair(fig, { back: { middle: [HELD + y, z], facing: 90 + STANDS, length: .62 }, elbow: [CREASE[0] - .078, CREASE[1]], hand: [CREASE[0] + .030, CREASE[1] + .322], x: .222 }); },
  pose(t) {
    const k = raise.at(t), late = raise.at(t - .1);
    return {
      body: { at: [0, HELD, 0], pitch: STANDS },
      neck: mix(2, 6, k),
      arm: { world: { at: [0, CREASE[0] + .030, CREASE[1] + .322], width: .222, tip: 90, spin: 90, pole: [.10, -1, -.3] } },
      girdle: [0, .010, 0],
      leg: { hip: mix(0, 88, k), knee: 5, ankle: 26 + (k - late) * 10, out: 0 },
      breath: raiseAir.at(t),
      heat: strain.at(t),
    };
  },
};

// Knees at a right angle in front; the legs stretch upwards until the shins almost touch the bar.
export const hangingPike = {
  ...legRaise,
  views: { front: { yaw: 1.0, y: 1.42, d: 5.9, z: .14 } },
  pose(t) {
    const k = raise.at(t), pitch = mix(-12, -52, k), spine = mix(12, 22, k), away = fromHips([1.398, 0], pitch, spine);
    return {
      ...legRaise.pose(t),
      body: { at: [0, 1.598 - away[0], mix(-.045, -.085, k) - away[1]], pitch },
      spine,
      neck: mix(4, 12, k),
      leg: { hip: mix(82, 116, k), knee: mix(90, 7, k), ankle: mix(16, 24, k), out: 0 },
    };
  },
};
