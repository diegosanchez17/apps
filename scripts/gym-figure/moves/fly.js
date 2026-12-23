import { bench, cableHandle, dumbbells, raisedBench, together } from '../gear.js';
import { pecDeck } from '../machines.js';
import { oneSide } from './aim.js';
import { DEG, mix, track } from './timing.js';
import { fromHips } from './trunk.js';

// Arms ahead of the chest that open to the sides in a wide arc: `open` degrees out, the elbows always as bent.
const SHOULDER = [.166, 1.392, .002];
// `rise`: how far they lean towards the head. `girdle`: where the shoulder has moved to, so the elbow keeps its bend.
export const arc = (open, { reach, low = 0, girdle, spin = 90, rise = 0 }) => ({
  bar: {
    at: [0, SHOULDER[1] + girdle[1] - low + reach * Math.cos(open * DEG) * Math.sin(rise * DEG), SHOULDER[2] + girdle[2] + reach * Math.cos(open * DEG) * Math.cos(rise * DEG)],
    width: SHOULDER[0] + girdle[0] + reach * Math.sin(open * DEG),
    tip: 90 - rise, lean: open, spin,
    pole: [Math.cos(open * DEG), -.25, -Math.sin(open * DEG)],
  },
});

export const wide = track([[2, 1, 1], [.3, 1], [1.4, 0, .95], [1, 0]]);
const wideEffort = track([[1.7, .5], [.5, 1], [.9, 1], [.6, .8], [1, .55]]);
const wideAir = track([[2, 1], [.35, 1], [1.35, 0], [1, 0]]);
const BENCH = .43, HIPS = BENCH + .106;

export const fly = {
  total: wide.total,
  views: { front: { yaw: .82, y: .60, d: 4.3, up: 2.1, z: -.24 } },
  ground: [1.0, 1.7, -.2],
  gear: (fig) => together(bench(fig, { top: BENCH, from: -.96, to: .14 }), dumbbells(fig)),
  pose(t) {
    const k = wide.at(t), girdle = [-.004, -.006, mix(.006, -.008, k)];
    return {
      body: { at: [0, HIPS, 0], pitch: -90 },
      arm: arc(mix(-5, 84, k), { reach: .574, low: .03, girdle }),
      girdle,
      foot: { x: .215, z: .375, toes: 14, knees: 12 },
      breath: wideAir.at(t),
      heat: wideEffort.at(t),
    };
  },
};

// The same arc between two low pulleys, starting open.
const handles = (fig, z) => together(...[0, 1].map((side) => cableHandle(fig, { pulley: [side ? -1.5 : 1.5, .14, z], side })));
export const cableFly = {
  ...fly,
  gear: (fig) => together(bench(fig, { top: BENCH, from: -.96, to: .14 }), handles(fig, -.46)),
  pose: (t) => fly.pose(t + 2.15),
};

// On a bench 30° up from the floor. The palms look at the face with the little fingers together, and at the ceiling when open.
const SEAT = .43, SITS = [SEAT + .102, 0];
const inclineFlyWith = (SLOPE, rise, weights) => {
  const onSlope = (at) => { const [y, z] = fromHips(at, SLOPE); return [SITS[0] + y, SITS[1] + z]; };
  return {
  ...fly,
  views: { front: { yaw: .78, y: .66, d: 4.5, up: 2.0, z: -.14 } },
  ground: [1.0, 1.6, -.1],
  gear: (fig) => together(raisedBench(fig, { lean: -SLOPE, middle: onSlope([1.30, -.146]), length: .72, seat: { top: SEAT, from: -.10, to: .27 } }), weights(fig)),
  pose(t) {
    const k = wide.at(t), girdle = [-.004, -.006, mix(.006, -.008, k)];
    return {
      ...fly.pose(t),
      body: { at: [0, ...SITS], pitch: SLOPE },
      neck: 4,
      arm: arc(mix(-6, 80, k), { reach: .574, low: .02, girdle, spin: mix(152, 90, k), rise }),
      girdle,
      foot: { x: .215, z: .43, toes: 14, knees: 12 },
    };
  },
  };
};
export const inclineFly = inclineFlyWith(-60, 27, dumbbells);
export const inclineCableFly = inclineFlyWith(-45, 40, (fig) => handles(fig, -.30));

const raise = track([[1.2, 1, .95], [.6, 1], [1.7, 0, 1.05], [.4, 0]]);
const raiseEffort = track([[.9, .85], [.3, 1], [.6, 1], [1.7, .25], [.4, .1]]);
const raiseAir = track([[1.25, 0], [.5, 0], [1.75, 1], [.4, .9]]);
// Face down on a bench raised 40°, on the tips of the toes.
const PITCH = 50, LOW = [.62, .16];
const point = (at) => { const [y, z] = fromHips(at, PITCH); return [LOW[0] + y, LOW[1] + z]; };

export const reverseFly = {
  total: raise.total,
  views: { back: { yaw: Math.PI - .60, y: .62, d: 5.0, up: 1.1, z: .06 }, front: { yaw: .80, y: .62, d: 5.0, up: .5, z: .10 } },
  ground: [1.0, 1.6, .05],
  gear: (fig) => together(raisedBench(fig, { lean: -PITCH, middle: point([1.17, .178]), length: .60 }), dumbbells(fig)),
  pose(t) {
    const k = raise.at(t), blades = raise.at(t + .06), girdle = [mix(.002, -.012, blades), 0, mix(.012, -.020, blades)];
    return {
      body: { at: [0, ...LOW], pitch: PITCH },
      neck: -14,
      arm: arc(mix(1, 86, k), { reach: .574, low: .02, girdle }),
      girdle,
      foot: { x: .13, z: -.625, toes: 4, knees: 4, heel: 46 },
      breath: raiseAir.at(t),
      heat: raiseEffort.at(t),
    };
  },
};

// On the edge of a flat bench, bent over the thighs; the dumbbells start behind the calves.
const EDGE = .46, BENT = 65;
export const seatedReverseFly = {
  total: raise.total,
  views: { back: { yaw: Math.PI - .62, y: .56, d: 4.6, up: .9, z: .12 }, front: { yaw: .72, y: .56, d: 4.6, up: .45, z: .16 } },
  ground: [1.0, 1.4, 0],
  gear: (fig) => together(bench(fig, { top: EDGE, from: -.90, to: .12 }), dumbbells(fig)),
  pose(t) {
    const k = raise.at(t), blades = raise.at(t + .06), girdle = [mix(.002, -.012, blades), 0, mix(.012, -.020, blades)];
    return {
      body: { at: [0, EDGE + .096, -.02], pitch: BENT },
      neck: -20,
      arm: arc(mix(4, 86, k), { reach: .574, low: mix(-.008, .02, k), girdle, rise: mix(-42, -4, k) }),
      girdle,
      foot: { x: .070, z: .42, toes: 4, knees: 2 },
      breath: raiseAir.at(t),
      heat: raiseEffort.at(t),
    };
  },
};

// Facing the pad of the pec deck, the arms open level with the shoulders.
const DECK = .46, UPRIGHT = 3, ON = [DECK + .092, 0], faces = (at) => { const [y, z] = fromHips(at, UPRIGHT); return [ON[0] + y, ON[1] + z]; }, PAD = faces([1.235, .150]);
export const machineReverseFly = {
  total: raise.total,
  views: { back: { yaw: Math.PI - .62, y: .92, d: 5.2, up: .5, z: .10 }, front: { yaw: .95, y: .92, d: 5.3, up: .5, z: .14 } },
  ground: [1.0, 1.2, .1],
  gear: (fig) => pecDeck(fig, { seat: DECK, back: { middle: PAD, facing: -90 + UPRIGHT, length: .40, width: .22 }, pivot: [.166, 1.66, faces([1.398, 0])[1]], column: PAD[1] + .24 }),
  pose(t) {
    const k = raise.at(t), blades = raise.at(t + .06), girdle = [mix(.002, -.012, blades), 0, mix(.012, -.020, blades)];
    return {
      body: { at: [0, ...ON], pitch: UPRIGHT },
      neck: -2,
      arm: arc(mix(4, 90, k), { reach: .570, girdle }),
      girdle,
      foot: { x: .27, z: .22, toes: 24, knees: 36 },
      breath: raiseAir.at(t),
      heat: raiseEffort.at(t),
    };
  },
};

// The left arm only; the right hand holds the edge of the bench.
export const oneArmFly = oneSide(fly, {
  gear: (fig) => together(bench(fig, { top: BENCH, from: -.96, to: .14 }), dumbbells(fig, { sides: [0] })),
  other: { world: { at: [0, BENCH - .020, -.045], width: .158, tip: 96, spin: 78, pole: [1, 0, -.9] } },
});

// Palms to the ceiling: from beside the thighs, round the sides and past the head, always as high from the floor.
export const aroundTheWorld = {
  ...fly,
  views: { front: { yaw: .82, y: .56, d: 4.9, up: 2.7, z: -.30 } },
  ground: [1.2, 1.9, -.3],
  pose(t) {
    const k = wide.at(t), aside = Math.sin(Math.PI * k), past = Math.max(0, k * 2 - 1);
    return {
      ...fly.pose(t),
      arm: { elbow: mix(16, 20, k), out: mix(12, 160, k), raise: 6 + 6 * aside, wrist: 2, twist: 0 },
      girdle: [mix(0, -.010, past), mix(0, .024, past), 0],
    };
  },
};

// Face down on a bench high enough for the arms to hang.
const HIGH = .66, FLATLY = 90, atop = [HIGH + .108, -.34];
export const flatReverseFly = {
  ...reverseFly,
  views: { back: { yaw: Math.PI - .62, y: .60, d: 5.0, up: 1.3, z: -.10 }, front: { yaw: .80, y: .60, d: 5.0, up: .6, z: -.06 } },
  ground: [1.0, 1.8, -.15],
  gear: (fig) => together(bench(fig, { top: HIGH, from: -1.12, to: .10 }), dumbbells(fig)),
  pose(t) {
    const k = raise.at(t), pose = reverseFly.pose(t);
    return { ...pose, body: { at: [0, ...atop], pitch: FLATLY }, neck: -10, foot: null, arm: arc(mix(1, 86, k), { reach: .568, low: .02, girdle: pose.girdle }), leg: { hip: 0, knee: 6, ankle: 60, out: 1 } };
  },
};
