import { barbell, bench, dumbbells, raisedBench, together, zBar } from '../gear.js';
import { aimed } from './aim.js';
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
const HUNG = onBench([1.392, -.006]);
export const BEND = [HUNG[0] - .268, HUNG[1] + .012];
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

export const closeZBarCurl = barCurl({ width: .115, spin: 160, forearm: .306, lean: -12, bend: [20, 140], gear: (fig) => zBar(fig, { under: true }) });

// The elbows go back and the bar climbs touching the trunk.
export const dragCurl = {
  ...barbellCurl,
  views: { front: { yaw: .85, y: 1.10, d: 4.4 }, back: { yaw: Math.PI - .60, y: 1.10, d: 4.4 } },
  pose(t) {
    const k = lift.at(t), pose = barbellCurl.pose(t);
    return { ...pose, arm: { world: { at: [0, mix(.822, 1.228, k), mix(.128, .172, k)], width: .225, tip: mix(165, 58, k), spin: 180, pole: [mix(.12, .22, k), mix(-.8, -.5, k), -1] } }, girdle: [0, -.002, mix(0, -.012, k)] };
  },
};

// Palms in, across the chest towards the other shoulder, one arm and then the other.
const HINGE = [.226, 1.117, .006];
export const crossCurl = {
  ...alternateHammerCurl,
  views: { front: { yaw: .30, y: 1.18, d: 3.5 } },
  pose: byTurns((...arms) => ({
    arm: arms.map((k) => { const up = mix(12, 130, k) * DEG, turn = mix(0, -40, k) * DEG; return { bar: aimed(HINGE, [Math.sin(up) * Math.sin(turn), -Math.cos(up), Math.sin(up) * Math.cos(turn)], FOREARM, { spin: 90, pole: [.15, -.8, -.9] }) }; }),
    girdle: arms.map((k) => [0, .004 * k, .002 * k]),
  })),
};

// Seated and leaning over, with the arm against the inside of the thigh.
const LOW_SEAT = .46, SITS = [LOW_SEAT + .092, 0], LEAN = 42, ROUND = 16, over = fromHips([1.392, .002], LEAN, ROUND), REST = [.176, SITS[0] + over[0] - .274, SITS[1] + over[1] + .028];
export const concentrationCurl = {
  total: lift.total,
  only: 'left',
  views: { front: { yaw: -.42, y: .62, d: 4.0, up: .25, z: .22 } },
  ground: [1.0, 1.2, .1],
  gear: (fig) => together(bench(fig, { top: LOW_SEAT, from: -.42, to: .42, across: -.02 }), dumbbells(fig, { sides: [0] })),
  pose(t) {
    const k = lift.at(t), go = effort.at(t), up = mix(12, 128, k) * DEG, turn = mix(-20, -52, k) * DEG;
    return {
      body: { at: [0, ...SITS], pitch: LEAN },
      spine: ROUND,
      neck: -6,
      arm: [
        { world: aimed(REST, [Math.sin(up) * Math.sin(turn), -Math.cos(up), Math.sin(up) * Math.cos(turn)], FOREARM, { spin: 180, pole: [.10, -.9, -.6] }) },
        { world: { at: [0, .575, .385], width: .265, tip: 118, lean: 10, pole: [1, 0, -.3] } },
      ],
      girdle: [[-.004, 0, .010], [0, 0, .010]],
      bulge: [Math.max(k, go * .35), 0],
      foot: { x: .335, z: .335, toes: 28, knees: 38 },
      breath: air.at(t),
      heat: go,
    };
  },
};

// Chest on a bench raised 45°, arms hanging straight down in front of it.
const FACE = 47, TIPS = [.66, .13], onPad = (at) => { const [y, z] = fromHips(at, FACE); return [TIPS[0] + y, TIPS[1] + z]; };
const DROP = onPad([1.392, .012]), CROOK = [DROP[0] - .274, DROP[1] + .012];
export const spiderCurl = {
  total: lift.total,
  views: { front: { yaw: .95, y: .70, d: 5.2, up: .45, z: .22 } },
  ground: [1.0, 1.6, .05],
  gear: (fig) => together(raisedBench(fig, { lean: -FACE, middle: onPad([1.17, .178]), length: .60 }), barbell(fig)),
  pose(t) {
    const k = lift.at(t), go = effort.at(t), angle = mix(14, 132, k);
    return {
      body: { at: [0, ...TIPS], pitch: FACE },
      neck: -12,
      arm: { world: { at: [0, CROOK[0] - FOREARM * Math.cos(angle * DEG), CROOK[1] + FOREARM * Math.sin(angle * DEG)], width: .205, tip: 180 - angle + mix(4, -8, k), spin: 180, pole: [.10, -.8, -.9] } },
      girdle: [0, 0, .010],
      bulge: Math.max(k, go * .35),
      foot: { x: .13, z: -.660, toes: 4, knees: 4, heel: 44 },
      breath: air.at(t),
      heat: go,
    };
  },
};

// Forearms on the thighs with the hands past the knees: only the wrists bend.
const flex = track([[1.1, 1, 1], [.25, 1], [1.0, 0, .95], [1, 0]]), flexEffort = track([[.9, .45], [.45, .8], [.8, 1], [1, 1], [.2, .7]]), flexAir = track([[1.1, 1], [.25, 1], [1.0, 0], [1, 0]]);
const FOLD = 50, BEND_OVER = 17, WRIST = [.578, .485];
const wristCurl = ({ spin, tips, lean = 0, out = .35, width = .190, gear = (fig) => barbell(fig) }) => ({
  total: flex.total,
  views: { front: { yaw: .55, y: .62, d: 4.5, up: .55, z: .22 } },
  ground: [1.0, 1.2, .1],
  gear: (fig) => together(bench(fig, { top: LOW_SEAT, from: -.42, to: .42, across: -.02 }), gear(fig)),
  pose(t) {
    // The hand turns about the wrist: along the fingers and off the palm.
    const k = flex.at(t), tip = mix(...tips, k), [c, s] = [Math.cos(tip * DEG), Math.sin(tip * DEG)], palm = spin ? .024 : -.024;
    return {
      body: { at: [0, ...SITS], pitch: FOLD },
      spine: BEND_OVER,
      neck: -14,
      arm: { world: { at: [0, WRIST[0] + .077 * c + palm * s, WRIST[1] + .077 * s - palm * c], width, tip, lean, spin, pole: [out, -.5, -1] } },
      girdle: [0, 0, .010],
      foot: { x: .185, z: .400, toes: 14, knees: 12 },
      breath: flexAir.at(t),
      heat: flexEffort.at(t),
    };
  },
});
export const wristCurlUp = wristCurl({ spin: 180, tips: [58, 122], lean: -20, out: 0 });
export const wristCurlDown = wristCurl({ spin: 0, tips: [66, 124] });
export const dumbbellWristUp = wristCurl({ spin: 180, tips: [58, 122], lean: -20, out: 0, gear: dumbbells });
export const dumbbellWristDown = wristCurl({ spin: 0, tips: [66, 124], gear: dumbbells });

// Two dumbbells on the same bench.
export const proneCurl = { ...spiderCurl, gear: (fig) => together(raisedBench(fig, { lean: -FACE, middle: onPad([1.17, .178]), length: .60 }), dumbbells(fig)) };

// Standing with straight arms and the bar behind the glutes, palms back: only the wrists bend.
const REAR = [.900, -.132];
export const wristCurlBehind = {
  ...wristCurlUp,
  views: { back: { yaw: Math.PI - .85, y: .92, d: 4.6, up: .1 }, front: { yaw: .95, y: .92, d: 4.8 } },
  ground: undefined,
  gear: (fig) => barbell(fig),
  pose(t) {
    const pose = wristCurlUp.pose(t), k = flex.at(t), tip = mix(236, 176, k), [c, s] = [Math.cos(tip * DEG), Math.sin(tip * DEG)];
    return {
      move: [0, -.008, 0],
      arm: { world: { at: [0, REAR[0] + .077 * c - .024 * s, REAR[1] + .077 * s + .024 * c], width: .245, tip, pole: [.9, 0, -1] } },
      foot: { x: .14, z: 0, toes: 9, knees: 8 },
      breath: pose.breath,
      heat: pose.heat,
    };
  },
};
