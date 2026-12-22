import { barbell, bench, dumbbells, raisedBench, together, zBar } from '../gear.js';
import { DEG, mix, settle, track } from './timing.js';
import { fromHips } from './trunk.js';

const lift = track([[1.25, 1, .86], [.35, 1], [2.05, 0, 1.12], [.55, 0]]);
const effort = track([[.35, .75], [.75, 1], [.5, 1], [2.05, .12], [.55, 0]]);
const air = track([[1.45, 0], [.2, 0], [1.9, 1], [.65, .85]]);

// `palm`: how far the palms turn towards the body.
const withDumbbells = (palm) => ({
  total: lift.total,
  views: { front: { yaw: .9, y: 1.22, d: 3.1 }, back: { yaw: .9 + Math.PI * .92, y: 1.22, d: 3.1 } },
  gear: dumbbells,
  pose(t) {
    const k = lift.at(t), late = lift.at(t - .10), early = lift.at(t + .07), go = effort.at(t);
    const push = Math.max(0, early - lift.at(t - .2)); // Only while the weight is on its way up.
    const stop = settle(t, lift.total, 3.6), sway = Math.sin(t * 2 * Math.PI / lift.total) * .35;
    return {
      arm: { elbow: mix(12, 124, k) - stop * 1.6, raise: mix(0, 7, late) - push * 2.5, out: mix(5, 3, late), wrist: mix(-7, 9, early), twist: palm },
      bulge: Math.max(late, go * .35),
      girdle: [mix(0, -.002, late), mix(0, .006, late) + push * .003, mix(-.002, .003, late)],
      spine: -push * 3.2 + sway * .4 + stop * .3,
      neck: push * 2 - sway * .3 + mix(2, 0, late),
      tilt: sway * .3,
      breath: air.at(t),
      heat: go,
    };
  },
});

export const curl = withDumbbells(0);
export const hammerCurl = withDumbbells(86);

// Where the elbows stay, and from there to the middle of the hand.
const ELBOW = [1.112, .004], FOREARM = .322;

// `forearm`: what is left of it seen from the side, when the hands go in or out from the elbows.
const barCurl = ({ width = .225, spin = 180, bend = [21, 136], forearm = FOREARM, pole = [.10, -.8, -.9], lean, raised = 0, gear = (fig) => barbell(fig) } = {}) => ({
  total: lift.total,
  views: { front: { yaw: .38, y: 1.10, d: 4.5 }, back: { yaw: Math.PI - .42, y: 1.10, d: 4.5 } },
  gear,
  pose(t) {
    const k = lift.at(t), go = effort.at(t), push = Math.max(0, lift.at(t + .07) - lift.at(t - .2));
    const angle = mix(...bend, k), at = [0, ELBOW[0] + raised - forearm * Math.cos(angle * DEG), ELBOW[1] + forearm * Math.sin(angle * DEG)];
    return {
      move: [0, -.008, 0],
      spine: -push * 1.5,
      arm: { world: { at, width, tip: 180 - angle + mix(4, -8, k), spin, pole, ...(lean ? { lean } : {}) } },
      bulge: Math.max(k, go * .35),
      foot: { x: .12, z: 0, toes: 9, knees: 8 },
      breath: air.at(t),
      heat: go,
    };
  },
});
export const barbellCurl = barCurl();
export const zBarCurl = barCurl({ width: .170, spin: 160, gear: (fig) => zBar(fig, { under: true, wide: true }) });
export const reverseCurl = barCurl({ width: .195, spin: 0, bend: [20, 128] });
export const wideCurl = barCurl({ width: .285, forearm: .308, lean: 10, bend: [30, 136], pole: [.10, -.8, -.9] });
export const closeCurl = barCurl({ width: .070, forearm: .298, bend: [20, 142], lean: -18, pole: [.10, -.8, -.9] });

// Lying back on a raised bench: the arms hang straight down, behind the trunk.
const BACK = -42, SEAT = .43, HIPS = [SEAT + .098, 0];
const onBench = (at) => { const [y, z] = fromHips(at, BACK); return [HIPS[0] + y, HIPS[1] + z]; };
const HUNG = onBench([1.392, -.006]), BEND = [HUNG[0] - .268, HUNG[1] + .012];
export const inclineCurl = {
  total: lift.total,
  views: { front: { yaw: .92, y: .70, d: 4.5, up: .5, z: -.04 } },
  ground: [1.0, 1.4, -.05],
  gear: (fig) => together(raisedBench(fig, { lean: -BACK, middle: onBench([1.26, -.146]), length: .74, seat: { top: SEAT, from: -.10, to: .27 } }), dumbbells(fig)),
  pose(t) {
    const k = lift.at(t), go = effort.at(t), angle = mix(22, 150, k);
    return {
      body: { at: [0, ...HIPS], pitch: BACK },
      neck: 8,
      arm: { world: { at: [0, BEND[0] - FOREARM * Math.cos(angle * DEG), BEND[1] + FOREARM * Math.sin(angle * DEG)], width: .235, tip: 180 - angle + mix(-2, -6, k), lean: -10, spin: 180, pole: [.10, -.8, -.9] } },
      girdle: [0, -.004, -.006],
      bulge: Math.max(k, go * .35),
      foot: { x: .20, z: .43, toes: 14, knees: 12 },
      breath: air.at(t),
      heat: go,
    };
  },
};

// Hammer grip on the same bench, with the feet together.
export const inclineHammerCurl = {
  ...inclineCurl,
  pose(t) {
    const pose = inclineCurl.pose(t);
    return { ...pose, arm: { world: { ...pose.arm.world, lean: 0, spin: 90 } }, foot: { x: .085, z: .43, toes: 6, knees: 5 } };
  },
};

// One arm and then the other: the right one starts.
const single = track([[1.1, 1, .9], [.45, 1], [1.45, 0, 1.08], [3.0, 0]]);
const singleEffort = track([[.4, .8], [.6, 1], [.55, 1], [1.45, .55], [.4, .8], [.6, 1], [.55, 1], [1.45, .4]]);
const singleAir = track([[1.2, 0], [.3, 0], [1.5, 1], [1.2, 0], [.3, 0], [1.5, 1]]);
const byTurns = (make) => (t) => {
  const right = single.at(t), left = single.at(t + single.total / 2);
  return { ...make(left, right), bulge: [left, right], breath: singleAir.at(t), heat: singleEffort.at(t) };
};
const alternating = (twist) => ({
  ...withDumbbells(0),
  total: single.total,
  views: { front: { yaw: .55, y: 1.18, d: 3.5 }, back: { yaw: Math.PI - .55, y: 1.18, d: 3.5 } },
  pose: byTurns((...arms) => ({
    arm: arms.map((k) => ({ elbow: mix(12, 124, k), raise: mix(0, 6, k), out: mix(5, 3, k), wrist: mix(-7, 9, k), twist: twist(k) })),
    girdle: arms.map((k) => [0, .005 * k, .002 * k]),
  })),
});
// The palm turns up on the way.
const turning = (k) => mix(86, 0, Math.min(1, k * 1.5));
export const alternateCurl = alternating(turning);
export const alternateHammerCurl = alternating(() => 86);
export const alternateInclineCurl = {
  ...inclineCurl,
  total: single.total,
  pose: byTurns((...arms) => ({
    body: { at: [0, ...HIPS], pitch: BACK },
    neck: 8,
    arm: arms.map((k) => {
      const angle = mix(22, 150, k), up = Math.min(1, k * 1.6);
      return { world: { at: [0, BEND[0] - FOREARM * Math.cos(angle * DEG), BEND[1] + FOREARM * Math.sin(angle * DEG)], width: .235, tip: 180 - angle + mix(-2, -6, k), lean: -10 * up, spin: mix(90, 180, up), pole: [.10, -.8, -.9] } };
    }),
    girdle: [0, -.004, -.006],
    foot: { x: .20, z: .43, toes: 14, knees: 12 },
  })),
};

export const reverseDumbbellCurl = {
  ...withDumbbells(0),
  pose(t) {
    const pose = curl.pose(t), k = lift.at(t);
    return { ...pose, arm: { ...pose.arm, elbow: mix(12, 118, k), twist: mix(168, 160, k), wrist: mix(4, -6, k), out: mix(7, 5, k) } };
  },
};

// Up with the palms up, a turn at the top, and down with the palms down.
const zottman = track([[1.25, 1, .9], [1.15, 1], [1.95, 0, 1.08], [.5, 0]]);
const zottmanPalm = track([[.15, 86], [.65, 0], [.75, 0], [.80, 165, 1], [1.55, 165], [.75, 86], [.20, 86]]);
const zottmanEffort = track([[.4, .75], [.7, 1], [1.2, .9], [2.0, .8], [.55, .1]]);
const zottmanAir = track([[1.3, 0], [.6, 0], [2.4, 1], [.55, .85]]);
export const zottmanCurl = {
  ...withDumbbells(0),
  total: zottman.total,
  pose(t) {
    const k = zottman.at(t);
    return {
      arm: { elbow: mix(12, 120, k), raise: mix(0, 6, k), out: 5, wrist: mix(-4, 2, k), twist: zottmanPalm.at(t) },
      bulge: k, girdle: [0, .005 * k, 0], breath: zottmanAir.at(t), heat: zottmanEffort.at(t),
    };
  },
};

const FLAT = .46;
export const seatedCurl = {
  ...curl,
  views: { front: { yaw: .75, y: .84, d: 4.6, up: .2, z: .10 } },
  ground: [.9, 1.3, -.1],
  gear: (fig) => together(bench(fig, { top: FLAT, from: -.90, to: .14, width: .26 }), dumbbells(fig)),
  pose(t) {
    const pose = curl.pose(t), k = lift.at(t);
    return { ...pose, tilt: 0, body: { at: [0, FLAT + .092, 0], pitch: 0 }, arm: { ...pose.arm, out: mix(9, 6, k), twist: turning(k) }, foot: { x: .15, z: .40, toes: 10, knees: 8 } };
  },
};
