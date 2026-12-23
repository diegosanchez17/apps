// Exercises with rubber bands only: held by their handles, round the neck or round the legs.
import { Vector3 } from 'three';
import { bandHandle, bands, bench, bodyPoint, floorWeight, handPoint, looped, post, pullUpBar, roundBoth, together } from '../gear.js';
import { aimed, ON_HIP } from './aim.js';
import { press } from './bench-press.js';
import { cableReverseFly, crossover, externalRotation } from './cable-shoulders.js';
import { freeCalf } from './calf-raise.js';
import { DECLINED } from './decline.js';
import { arc } from './fly.js';
import { floorBridge } from './glute-bridge.js';
import { goodMorning, hingeWith } from './hinge.js';
import { kickback } from './kickback.js';
import { lateralRaise } from './lateral-raise.js';
import { hipAdduction } from './leg-work.js';
import { kneeOf, legTo } from './legs.js';
import { pullUp } from './pull-up.js';
import { lyingExtension, overhead } from './skull-crusher.js';
import { squatWith } from './squat.js';
import { DEG, mix, track } from './timing.js';
import { uprightRow } from './upright-row.js';

const BOTH = [0, 1], out = (side) => (side ? -1 : 1), v = (...at) => new Vector3(...at);
// Up, a second there, and slowly back.
const pull = track([[1.2, 1, .95], [.95, 1], [1.7, 0, 1.05], [.45, 0]]);
const effort = track([[.85, .85], [.35, 1], [.95, 1], [1.7, .35], [.45, .25]]), air = track([[1.2, 0], [.85, 0], [1.75, 1], [.5, .9]]);
const life = (t) => ({ breath: air.at(t), heat: effort.at(t) });

// The band under the feet, with a handle in each hand.
const underfoot = (fig, { x, z, round = null, rest = 1.0 }) => together(
  ...BOTH.map((side) => bandHandle(fig, { side, rest, round: round && ((...told) => round(side, ...told)), from: () => v(out(side) * x, .010, z) })),
  bands(fig, { count: 1, rest: 2 * x, lines: () => [[v(-x, .009, z), v(x, .009, z)]] }),
);
const ankleOf = (fig, side) => { const along = fig.knees[side].clone().sub(fig.ankles[side]).normalize(); return { along, middle: fig.ankles[side].clone().addScaledVector(along, .055) }; };
// Round one ankle, from a post.
const roundAnkle = (fig, from, side = 0) => bands(fig, { count: 1, points: 8, rest: 1.5, lines: () => { const { along, middle } = ankleOf(fig, side); return [looped(v(...from), middle, along, .047)]; } });

export const bandAdduction = (() => {
  const POST = [1.10, .06];
  return { ...hipAdduction, gear: (fig) => together(post(fig, { at: [0, .64], height: 1.40, bar: { y: 1.12, z: .46 } }), post(fig, { at: POST, height: 1.10 }), roundAnkle(fig, [POST[0] - .026, .13, POST[1]])) };
})();

// Short steps ahead and back on half-bent legs, always with the feet as wide as the hips.
const STEP = .200;
const GAIT = .52, REST = .26;
// Where each foot is after each step: left, right, left; and back the same way.
const LAPS = [[0, -STEP], [0, STEP], [STEP, STEP], null, [STEP, 0], [-STEP, 0], [-STEP, -STEP], null], timed = (values) => track(values.map((value, i) => [LAPS[i] ? GAIT : REST, value, 1]));
const filled = LAPS.map((lap, i) => lap ?? LAPS[i - 1]), feet = BOTH.map((side) => timed(filled.map((lap) => lap[side]))), centre = timed(filled.map(([a, b]) => (a + b) / 2));
const moving = (side, t) => Math.abs(feet[side].at(t + .02) - feet[side].at(t - .02)) / .04;
export const monsterWalk = {
  total: centre.total,
  views: { front: { yaw: .62, y: .80, d: 5.2 }, back: { yaw: Math.PI - .62, y: .80, d: 5.2 } },
  ground: [.9, 1.2, 0],
  gear: (fig) => together(
    bands(fig, { count: 1, points: 11, rest: .7, radius: .0105, lines: () => { const [a, b] = BOTH.map((side) => ankleOf(fig, side).middle); return [roundBoth(a, b, .048)]; } }),
    bands(fig, { count: 1, points: 11, rest: .8, radius: .0105, lines: () => { const [a, b] = BOTH.map((side) => fig.knees[side].clone().lerp(fig.ankles[side], .22)); return [roundBoth(a, b, .066)]; } }),
  ),
  pose(t) {
    const lifts = BOTH.map((side) => Math.min(1, moving(side, t) / .75)), aside = .030 * (lifts[1] - lifts[0]);
    return {
      body: { at: [aside, .785, centre.at(t) - .075], pitch: 17 },
      neck: -12,
      arm: ON_HIP,
      foot: BOTH.map((side) => ({ x: .190, z: feet[side].at(t), y: .045 * lifts[side], toes: 6, knees: 13 })),
      thigh: .5,
      breath: .5 + .5 * Math.sin(2 * Math.PI * t / centre.total * 2),
      heat: .72 + .2 * Math.max(...lifts),
    };
  },
};

// Handles beside the face or the shoulders, palms to the front.
const RACKED = (width, y = 1.470, z = .070) => ({ bar: { at: [0, y, z], width, tip: -3, pole: [.55, -1, .12] } });
export const bandCalf = { ...freeCalf({ block: 0, low: 0, gear: (fig) => underfoot(fig, { x: .150, z: .012 }), arm: RACKED(.330), girdle: [0, .004, 0] }) };

const shared = squatWith({ depth: .455, lean: 30, stance: { x: .165, toes: 15 }, knees: [25, 30], rest: .014 });
export const bandSquat = { ...shared, gear: (fig) => underfoot(fig, { x: .225, z: .010 }), pose: (t) => ({ ...shared.pose(t), arm: RACKED(.330, 1.500, .085), girdle: [0, .004, 0] }) };

// Its back to the post: past the sides, the bands lie on the outside of the arms.
const overArm = (fig, side, ring, far) => {
  const edge = bodyPoint(fig, 'chest', [out(side) * .224, 1.335, -.010]), point = far.clone().lerp(ring, Math.min(1, Math.max(0, (far.z - edge.z) / (far.z - ring.z))));
  return point.lerp(edge, Math.min(1, Math.max(0, (.36 - point.x * out(side)) / .13)));
};
export const bandCrossover = {
  ...crossover,
  views: { front: { yaw: .42, y: .98, d: 5.2, up: .25, z: -.05 } },
  gear: (fig) => together(post(fig, { at: [0, -1.25], height: 1.60 }), ...BOTH.map((side) => bandHandle(fig, { side, rest: 1.0, from: () => v(out(side) * .026, 1.34, -1.22), round: (ring, far) => overArm(fig, side, ring, far) }))),
};

const BENCH = .43, HIPS = BENCH + .106;
const slow = press({ top: [1.115, -.500, .195], chest: [HIPS + .285, -.415, .400], pole: [.80, -.40, -1], tip: -6, gear: (fig) => together(...BOTH.map((side) => bandHandle(fig, { side, from: () => v(out(side) * .205, .030, -.80) })), bands(fig, { count: 1, rest: .45, lines: () => [[v(-.205, .030, -.80), v(.205, .030, -.80)]] })) });
export const bandBenchPress = slow;

// Facing the post, the straight leg goes back.
export const bandHipExtension = {
  ...kickback,
  total: pull.total,
  gear: (fig) => together(post(fig, { at: [0, .68], height: 1.45, bar: { y: 1.16, z: .50 } }), roundAnkle(fig, [0, .13, .655])),
  pose(t) {
    const k = pull.at(t), pose = kickback.pose(0), pitch = mix(5, 17, k), swing = Math.sin(Math.PI * k);
    return {
      ...pose, body: { at: [mix(-.030, -.038, k), .882, mix(-.030, -.058, k)], pitch, roll: -3 }, neck: -pitch * .5,
      leg: [{ hip: mix(20, -24, k) + pitch * .35, knee: mix(7, 6, k) + swing * 7, ankle: mix(2, 14, k), out: mix(2, 4, k) }, null], ...life(t), thigh: 0,
    };
  },
};
// With its back to the post, the knee goes up to the front and waits there.
export const bandHipFlexion = {
  total: pull.total, only: 'left',
  views: { front: { yaw: .95, y: .86, d: 5.1, z: -.22 }, back: { yaw: Math.PI - .85, y: .86, d: 5.1, z: -.22 } },
  ground: [.8, 1.3, -.25],
  gear: (fig) => together(post(fig, { at: [.080, -.98], height: 1.10 }), roundAnkle(fig, [.080, .13, -.955])),
  pose(t) {
    const k = pull.at(t), swing = Math.sin(Math.PI * k);
    return {
      body: { at: [-.034, .884, -.012], pitch: mix(1, -2, k), roll: -2 }, neck: 2,
      arm: ON_HIP, foot: [null, { x: .072, z: -.004, toes: 6, knees: 5 }],
      leg: [{ hip: mix(-7, 90, k), knee: mix(12, 92, k) + 6 * swing, ankle: mix(4, 6, k), out: 1 }, null], thigh: [k * .8, 0], ...life(t),
    };
  },
};

// Lying down, the band crosses over the hips from one weight to the other.
export const bandHipLift = {
  ...floorBridge,
  gear: (fig) => {
    const over = (x, dz = 0) => bodyPoint(fig, 'root', [x, .925, .118 + dz]), at = [.56, -.02];
    return together(...BOTH.map((side) => floorWeight(fig, { at: [out(side) * at[0], at[1]], size: [.16, .12, .24] })), bands(fig, { count: 1, points: 7, rest: 1.25, radius: .0115, lines: () => [[v(-at[0], .12, at[1]), over(-.150, -.035), over(-.095, -.004), over(0, .004), over(.095, -.004), over(.150, -.035), v(at[0], .12, at[1])]] }));
  },
};

// Behind the neck, over both shoulders and down the front, held at the chest.
const CHEST = [.105, 1.285, .185];
const collar = (fig) => [[CHEST[0], CHEST[1], CHEST[2]], [.098, 1.440, .085], [.080, 1.492, .010], [.045, 1.500, -.062], [0, 1.500, -.076], [-.045, 1.500, -.062], [-.080, 1.492, .010], [-.098, 1.440, .085], [-CHEST[0], CHEST[1], CHEST[2]]].map((at) => bodyPoint(fig, 'chest', at));
const HOLDS = { bar: { at: [0, CHEST[1], CHEST[2]], width: CHEST[0], tip: 52, spin: 90, pole: [.55, -1, -.35] } };
const bowing = hingeWith({ knees: [9, 20], lean: 82 });
const bowed = (feet) => (t) => ({ ...goodMorning.pose(t), ...(({ body, spine, neck }) => ({ body, spine, neck }))(bowing.pose(t)), arm: HOLDS, girdle: [0, 0, .004], foot: feet });
export const bandGoodMorning = {
  ...goodMorning,
  gear: (fig) => bands(fig, { count: 1, points: 11, rest: 2.4, radius: .0105, lines: () => [[v(.125, .010, .095), ...collar(fig), v(-.125, .010, .095)]] }),
  pose: bowed({ x: .125, z: -.004, toes: 8, knees: 8 }),
};
// The band comes from behind, between the legs.
export const bandPullThrough = {
  ...goodMorning,
  views: { front: { yaw: 1.0, y: .84, d: 5.4, z: -.26 }, back: { yaw: Math.PI - .80, y: .84, d: 5.4, z: -.26 } },
  ground: [.9, 1.5, -.34],
  gear: (fig) => {
    const low = (x) => [[x, .780, -.010], [x * 1.3, .850, .115], [x * 1.9, 1.020, .145]].map((at) => bodyPoint(fig, 'root', at));
    return together(post(fig, { at: [0, -1.24], height: 1.10 }), bands(fig, { count: 1, points: 17, rest: 3.2, radius: .0105, lines: () => [[v(.020, .24, -1.215), ...low(.030), ...collar(fig), ...low(-.030).reverse(), v(-.020, .24, -1.215)]] }));
  },
  pose: bowed({ x: .200, z: -.004, toes: 14, knees: 14 }),
};

export const bandLateralRaise = {
  ...lateralRaise,
  total: pull.total,
  gear: (fig) => underfoot(fig, { x: .175, z: .020 }),
  pose(t) {
    const k = pull.at(t), late = pull.at(t - .06);
    // A little past level, with the hand tipped as if pouring water.
    return { ...lateralRaise.pose(0), arm: { elbow: mix(12, 15, k), out: mix(5, 90, k), raise: mix(4, 9, k), twist: mix(60, 100, late), wrist: 2 }, girdle: [0, mix(0, .016, late), 0], ...life(t) };
  },
};

// The bands go up behind the shoulders.
const rise = track([[1.2, 1, .92], [.45, 1], [1.9, 0, 1.02], [.35, 0]]), riseEffort = track([[.75, 1], [.45, .6], [.45, .5], [1.6, .6], [.65, .8]]), riseAir = track([[1.2, 0], [.4, 0], [1.9, 1], [.4, 1]]);
export const bandShoulderPress = {
  total: rise.total,
  views: { front: { yaw: .50, y: 1.05, d: 5.7 }, back: { yaw: Math.PI - .50, y: 1.05, d: 5.7 } },
  gear: (fig) => underfoot(fig, { x: .170, z: -.075, rest: 1.3, round: (side, ring, far) => { const share = Math.min(1, 1.36 / Math.max(1.36, ring.y)), point = far.clone().lerp(ring, share * .96); return v(point.x, point.y, Math.min(point.z, mix(point.z, -.150, Math.min(1, Math.max(0, (.40 - Math.abs(ring.x)) / .14))))); } }),
  pose(t) {
    const k = rise.at(t);
    return {
      move: [0, -.008, 0], neck: 2,
      arm: { world: { at: [0, mix(1.475, 1.988, k), mix(.050, .025, k)], width: mix(.385, .185, k ** 1.25), tip: -3, pole: [mix(.75, 1, k), -1, mix(.22, .30, k)] } },
      girdle: [mix(0, -.004, k), mix(.002, .024, k), 0], foot: { x: .14, z: 0, toes: 9, knees: 8 },
      breath: riseAir.at(t), heat: riseEffort.at(t),
    };
  },
};

// Straight arms that open until the band touches the chest.
const FRONT = { foot: { x: .13, z: 0, toes: 9, knees: 8 }, body: { at: [0, .884, -.012], pitch: 0 } };
const opening = (k, [from, to], low) => { const girdle = [mix(.002, -.012, k), 0, mix(.012, -.018, k)]; return { arm: arc(mix(from, to, k), { reach: .578, low, girdle, spin: 0 }), girdle }; };
export const pullApart = {
  ...cableReverseFly,
  total: pull.total,
  views: { back: { yaw: Math.PI - .50, y: 1.10, d: 4.8, up: .3 }, front: { yaw: .50, y: 1.10, d: 4.8, up: .3 } },
  gear: (fig) => bands(fig, { count: 1, points: 4, rest: .42, radius: .0115, lines: () => [[handPoint(fig, 0, .055), handPoint(fig, 0), handPoint(fig, 1), handPoint(fig, 1, .055)]] }),
  pose: (t) => ({ ...FRONT, ...opening(pull.at(t), [1, 76], .03), ...life(t) }),
};
export const bandReverseFly = {
  ...cableReverseFly,
  views: { back: { yaw: Math.PI - .55, y: 1.02, d: 5.3, up: .3, z: .22 }, front: { yaw: .55, y: 1.02, d: 5.3, up: .3, z: .22 } },
  ground: [1.1, 1.2, .35],
  gear: (fig) => together(post(fig, { at: [0, 1.30], height: 1.60 }), ...BOTH.map((side) => bandHandle(fig, { side, from: () => v(out(side) * .026, 1.36, 1.27) }))),
  pose(t) { const pose = cableReverseFly.pose(t), k = pose.arm.bar.lean; return { ...pose, arm: arc(mix(0, 88, Math.max(0, (k + 17) / 105)), { reach: .576, low: .02, girdle: pose.girdle }) }; },
};

const JOINT = [.212, 1.119, .004];
export const bandExternal = {
  ...externalRotation,
  gear: (fig) => together(post(fig, { at: [-.92, .22], height: 1.45 }), bandHandle(fig, { from: () => v(-.892, 1.13, .22), rest: .7 })),
};
// The other way: from the outside to the belly.
export const bandInternal = {
  ...externalRotation,
  total: pull.total,
  views: { front: { yaw: .30, y: .96, d: 5.2, x: .30 }, back: { yaw: Math.PI - .40, y: .96, d: 5.2, x: .30 } },
  ground: [1.4, .6, 0],
  gear: (fig) => together(post(fig, { at: [1.16, .22], height: 1.45 }), bandHandle(fig, { from: () => v(1.132, 1.13, .22), rest: .7 })),
  pose(t) {
    const k = pull.at(t), turn = mix(56, -48, k) * DEG;
    return { ...externalRotation.pose(0), arm: [{ bar: aimed([JOINT[0] - .024 * Math.cos(turn), JOINT[1], JOINT[2] + .024 * Math.sin(turn)], [Math.sin(turn), .12, Math.cos(turn)], .322, { spin: 90, pole: [.18, -1, 0] }) }, ON_HIP], girdle: [[0, 0, mix(-.006, .006, k)], [0, 0, 0]], ...life(t) };
  },
};

export const bandUprightRow = { ...uprightRow, gear: (fig) => underfoot(fig, { x: .110, z: .095 }) };

// From the floor, up behind the back.
const ANCHOR = [0, -.46];
const behindBack = (fig, side, y) => { const hand = handPoint(fig, side), low = v(out(side) * .050, .10, ANCHOR[1]), point = low.clone().lerp(hand, (y - low.y) / (hand.y - low.y)); return v(point.x, y, Math.min(point.z, -.165)); };
export const bandOverhead = overhead({
  gear: (fig) => together(floorWeight(fig, { at: ANCHOR, size: [.34, .10, .16] }), bands(fig, { count: 1, points: 6, rest: 2.6, radius: .0105, lines: () => [[v(.050, .10, ANCHOR[1]), behindBack(fig, 0, 1.46), handPoint(fig, 0), handPoint(fig, 1), behindBack(fig, 1, 1.46), v(-.050, .10, ANCHOR[1])]] })),
  width: .115, spin: 0, shoulder: [1.416, .004], body: { move: [0, -.008, 0], foot: { x: .14, z: 0, toes: 9, knees: 8 } },
  views: { front: { yaw: .85, y: 1.05, d: 5.7, z: -.12 }, back: { yaw: Math.PI - .85, y: 1.05, d: 5.7, z: -.12 } },
});
export const bandCrusher = lyingExtension({
  gear: (fig) => bands(fig, { count: 1, points: 4, rest: 1.5, radius: .0105, lines: () => [[v(.175, .035, -.80), handPoint(fig, 0), handPoint(fig, 1), v(-.175, .035, -.80)]] }),
  width: .115, spin: 0, bend: [6, 104],
});

// On the declined bench, with the handles still at the collarbones.
const sit = track([[1.35, 1, .98], [.35, 1], [1.9, 0, 1.03], [.45, 0]]), sitEffort = track([[.8, .95], [.7, 1], [1.9, .45], [.65, .3]]), sitAir = track([[1.35, 0], [.3, 0], [1.95, 1], [.45, .9]]);
const { lying: SLOPING, bench: slope } = DECLINED, LOW = SLOPING.body.at.slice(1), HOOK = (() => {
  const knee = kneeOf(LOW, SLOPING.body.pitch, SLOPING.leg), shin = (SLOPING.leg.hip - SLOPING.body.pitch - SLOPING.leg.knee) * DEG;
  return [knee[0] - .395 * Math.cos(shin), knee[1] + .395 * Math.sin(shin)];
})();
export const bandSitUp = {
  total: sit.total,
  views: { front: { yaw: 1.0, y: .74, d: 4.9, up: .85, z: -.10 } },
  ground: [1.0, 1.7, -.1],
  gear: (fig) => together(slope(fig), ...BOTH.map((side) => bandHandle(fig, { side, rest: .7, from: () => v(out(side) * .205, .030, -.481), round: () => bodyPoint(fig, 'chest', [out(side) * .140, 1.446, -.012]) }))),
  pose(t) {
    const k = sit.at(t), pitch = mix(SLOPING.body.pitch, -7, k);
    return {
      body: { at: SLOPING.body.at, pitch }, spine: mix(0, 14, Math.sin(Math.PI * k * .5)), neck: mix(4, 6, k),
      arm: { bar: { at: [0, 1.375, .180], width: .130, tip: 24, spin: 90, pole: [.35, -1, -.10] } },
      leg: { ...legTo(LOW, pitch, HOOK), ankle: 14, out: 5 }, breath: sitAir.at(t), heat: sitEffort.at(t),
    };
  },
};

// Sitting on the end of a bench, the heels go under it.
const SEAT = .50, SIT = [SEAT + .092, -.010], LEANT = -15, AHEAD = [0, .09, 1.24];
export const bandLegCurl = {
  total: pull.total,
  views: { front: { yaw: 1.05, y: .66, d: 5.6, up: .35, z: .24 }, back: { yaw: Math.PI - 1.0, y: .66, d: 5.9, up: .45, z: .20 } },
  ground: [.8, 1.7, .32],
  gear: (fig) => together(bench(fig, { top: SEAT, from: -.90, to: .16 }), floorWeight(fig, { at: [AHEAD[0], AHEAD[2] + .04], size: [.30, .12, .18] }), bands(fig, {
    count: 1, points: 8, rest: 1.5, radius: .0105, lines: () => {
      const [a, b] = BOTH.map((side) => ankleOf(fig, side).middle), at = (point, x, z) => v(point.x + x, point.y, point.z + z);
      return [[v(...AHEAD), at(a, .046, .020), at(a, .034, -.036), at(a, 0, -.050), at(b, 0, -.050), at(b, -.034, -.036), at(b, -.046, .020), v(...AHEAD)]];
    },
  })),
  pose(t) {
    const k = pull.at(t);
    return {
      body: { at: [0, ...SIT], pitch: LEANT }, neck: 10,
      arm: { world: { at: [0, SEAT + .018, -.205], width: .172, tip: 172, spin: 62, pole: [.5, .1, -1] } }, girdle: [0, .010, 0],
      leg: { hip: 90 + LEANT, knee: mix(5, 100, k), ankle: mix(2, 6, k), out: 1 }, ...life(t),
    };
  },
};

// One bent knee in the loop that hangs from the middle of the bar.
export const bandPullUp = {
  ...pullUp,
  views: { front: { yaw: .72, y: 1.45, d: 5.5 }, back: { yaw: Math.PI - .60, y: 1.45, d: 5.5 } },
  gear: (fig) => together(pullUpBar(fig, { at: [0, 2.2, 0] }), bands(fig, { count: 1, points: 8, rest: 2.2, radius: .0115, lines: () => { const along = fig.knees[0].clone().sub(fig.ankles[0]).normalize(); return [looped(v(0, 2.19, .014), fig.knees[0].clone().addScaledVector(along, -.075), along, .062)]; } })),
  pose(t) { const pose = pullUp.pose(t); return { ...pose, leg: [{ hip: 58, knee: 96, ankle: 18, out: -2 }, { ...pose.leg, hip: -8, knee: 40 }] }; },
};
