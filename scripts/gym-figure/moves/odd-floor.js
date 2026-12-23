// Sit-ups, crunches and push-ups that are done some other way.
import { Euler, Quaternion, Vector3 } from 'three';
import { barbell, bench, heldPlate, looseBar, lowPulley, pullUpBar, together } from '../gear.js';
import { fitball, FLY_BAR, footStraps, handStraps, medicineBall, rollingBars, shoulderCable, UPRIGHT, uprightDumbbell } from '../gear-more.js';
import { smithRails } from '../machines.js';
import { FOLDED } from './ball.js';
import { DECLINED } from './decline.js';
import { crunch, ELBOW, PLANK_FEET, pushUp, pushUpWith, sitUp, straightBody } from './floor.js';
import { asOne, bothWays, handAt, keyed, trunkPoint } from './keys.js';
import { legTo, onAnkles, onBall } from './legs.js';
import { DEG, mix, track } from './timing.js';
import { fromHips } from './trunk.js';

const nothing = () => ({ show() {} });
const lift = track([[1.15, 1, .96], [.8, 1], [1.5, 0, 1.03], [.45, 0]]), effort = track([[.8, .85], [.35, 1], [.8, 1], [1.5, .35], [.45, .25]]), air = track([[1.15, 0], [.7, 0], [1.6, 1], [.45, .9]]);
const life = (t) => ({ breath: air.at(t), heat: effort.at(t) });
const from = ([y, z], pitch, spine, point) => { const [a, b] = fromHips(point, pitch, spine); return { at: [0, y - a, z - b], pitch }; };

// The trunk comes up off a bench that goes down, and the bar goes from the chest to overhead.
const [, HIP, BACK] = DECLINED.lying.body.at;
export const pressSitUp = {
  total: lift.total, views: { front: { yaw: .95, y: .92, d: 5.6, up: .70, z: -.05 } }, ground: [1.1, 1.7, -.10], gear: (fig) => together(DECLINED.bench(fig), barbell(fig)),
  pose(t) {
    const k = lift.at(t), pitch = mix(DECLINED.lying.body.pitch, -30, k), own = { body: { at: [0, HIP + .010 * k, BACK], pitch }, spine: 10 * k, girdle: [0, .012 * k, .004] };
    const [y, z] = fromHips([1.270, .185], pitch, own.spine), [top, deep] = fromHips([1.398, 0], pitch, own.spine), hands = [HIP + mix(y, top + .565, k), BACK + mix(z, deep + .030, k)];
    return { ...own, neck: mix(4, 2, k), arm: handAt(own, 0, { at: [mix(.260, .240, k), ...hands], pole: [mix(.45, .8, k), mix(-1, -.4, k), .2], spin: 0 }), leg: { ...DECLINED.lying.leg, hip: DECLINED.lying.leg.hip + pitch - DECLINED.lying.body.pitch }, ...life(t) };
  },
};

// Kneeling on a bench with the bar on the floor ahead: it rolls away on straight arms.
const HIGH = .43, PLATE = .225, rollAway = track([[1.9, 1, 1], [.6, 1], [1.5, 0, 1], [.55, 0]]);
export const benchRollOut = {
  total: rollAway.total, views: { front: { yaw: 1.05, y: .52, d: 6.4, up: .50, z: .24 }, back: { yaw: Math.PI - .95, y: .52, d: 6.4, up: 1.0, z: .20 } }, ground: [1.0, 2.2, .35], gear: (fig) => together(bench(fig, { top: HIGH, from: -.98, to: .14 }), barbell(fig)),
  pose(t) {
    const k = rollAway.at(t), thigh = mix(-4, -50, k), pitch = mix(109, 99, k), hips = [HIGH + .055 + .423 * Math.cos(thigh * DEG), -.030 - .423 * Math.sin(thigh * DEG)], [y, z] = fromHips([1.398, 0], pitch), shoulder = [hips[0] + y, hips[1] + z];
    const drop = shoulder[0] - PLATE, on = shoulder[1] + Math.sqrt(.578 ** 2 - drop ** 2);
    return { body: { at: [0, ...hips], pitch }, neck: mix(-4, -16, k), arm: { world: { at: [0, PLATE, on], width: .195, tip: 180 - Math.atan2(on - shoulder[1], drop) / DEG, pole: [1, mix(-.3, -.5, k), mix(-.6, -.3, k)] } }, leg: { hip: thigh + pitch, knee: thigh + 90, ankle: 58, out: 1 }, breath: .5 + .5 * k, heat: mix(.45, 1, k) };
  },
};

// Straight arms and the feet in the straps: the knees come to the chest and the back rounds.
const PALM = (width, z = .520) => ({ world: { at: [0, -.010, z], width, tip: 90, spin: 4, pole: [.4, -.4, -1] } }), ANCHOR = [2.45, -.62];
const strapped = (pitch, spine, ankle, own) => ({ body: from([.512, .505], pitch, spine, [1.398, 0]), spine, legs: [0, 1].map(() => ({ y: ankle[0], z: ankle[1], sole: ankle[2], out: 2, toe: 0 })), ...own });
const plankOut = strapped(85, 0, [.420, -.812, 80], { neck: -12, heat: .4, breath: 1 }), plankIn = strapped(110, 34, [.445, -.225, 70], { neck: 6, heat: 1, breath: 0 });
export const strapReverseCrunch = keyed([[1.15, plankIn], [.80, plankIn], [1.45, plankOut], [.45, plankOut]], {
  base: { foot: null, arm: { at: [.175, .056, .470], pole: [.5, -.4, -1] } }, finish: (pose) => ({ ...onAnkles(pose), arm: PALM(.175), open: true }), views: { front: { yaw: 1.10, y: .62, d: 5.2, up: .40, z: -.10 } }, ground: [.9, 2.0, -.10], gear: (fig) => footStraps(fig, { from: [[.10, ...ANCHOR], [-.10, ...ANCHOR]] }),
});

// Leaning on the straps with straight arms: the body goes further down as the arms go overhead.
const lean = track([[1.8, 1, 1], [.6, 1], [1.5, 0, 1], [.5, 0]]), TOED = (z, heel) => onBall(z, heel);
const strapLine = (feet, heel, pitch) => { const hips = [feet[0] + .8155 * Math.cos(pitch * DEG), feet[1] + .8155 * Math.sin(pitch * DEG)]; return { body: { at: [0, ...hips], pitch }, leg: { ...legTo(hips, pitch, feet, heel), toe: heel, out: 1 } }; };
export const strapFallout = {
  total: lean.total, views: { front: { yaw: 1.10, y: .98, d: 6.4, z: .82 }, back: { yaw: Math.PI - .95, y: .98, d: 6.4, z: .82 } }, ground: [.9, 1.9, .70], gear: (fig) => handStraps(fig, { from: [[.14, 3.0, 1.42], [-.14, 3.0, 1.42]] }),
  pose(t) {
    const k = lean.at(t), pitch = mix(33, 59, k), heel = mix(24, 44, k), own = { ...strapLine(TOED(-.10, heel), heel, pitch), girdle: [0, .016 * k, .010] };
    return { ...own, neck: mix(-4, -14, k), arm: handAt(own, 0, { far: .580, up: mix(58, 108, k), out: 2, spin: 0, pole: [.9, -.4, -.4] }), breath: .5 + .5 * k, heat: mix(.45, 1, k) };
  },
};

// Palms down on handles that hang near the floor.
const HANDLE = .270;
export const strapPushUp = (() => {
  const move = pushUpWith({ width: .270, top: HANDLE + .565, low: HANDLE + .170, pole: [.75, -.6, -.7], feet: TOED(-.92, 48), heel: 48, hand: [HANDLE, .400], neck: -8, gear: (fig) => handStraps(fig, { from: [[.27, 2.7, .46], [-.27, 2.7, .46]] }), views: { front: { yaw: .95, y: .60, d: 5.4, up: .55, z: -.14 }, back: { yaw: Math.PI - .95, y: .60, d: 5.4, up: .85, z: -.14 } } });
  return { ...move, pose(t) { const pose = move.pose(t); return { ...pose, open: false, arm: { world: { ...pose.arm.world, tip: 165, lean: 4 } } }; } };
})();

// Hanging palms to the face: up to the bar while the knees come to the chest.
const BAR = 2.2, chin = ([y, z], pitch, spine, own) => ({ body: from([y, z], pitch, spine, [1.398, 0]), spine, arm: { at: [.235, BAR, 0], spin: 180, pole: own.pole }, ...own, pole: 0 });
const hangs = chin([1.630, -.030], -4, 0, { pole: [.35, -.5, 1], neck: -4, leg: { hip: 2, knee: 88, ankle: 30, out: 2 }, girdle: [.004, .034, .004], heat: .3, breath: 1 }), curledUp = chin([BAR - .150, -.215], -20, 22, { pole: [.30, -1, .30], neck: 2, leg: { hip: 112, knee: 104, ankle: 26, out: 3 }, girdle: [-.008, -.012, -.010], heat: 1, breath: 0 });
export const gorillaChin = keyed([[1.25, curledUp], [.60, curledUp], [1.65, hangs], [.45, hangs]], { base: { foot: null }, finish: asOne, views: { front: { yaw: .85, y: 1.52, d: 5.4 }, back: { yaw: Math.PI - .60, y: 1.52, d: 5.4 } }, ground: null, gear: (fig) => pullUpBar(fig, { at: [0, BAR, 0] }) });

// Lying on a bench with the soles under a bar on rails: the pelvis rolls up off the bench.
const LAID = [.46 + .106, 0], RAIL = .045;
export const smithHipRaise = {
  total: lift.total, views: { front: { yaw: 1.05, y: .92, d: 6.2, up: .40, z: -.12 } }, ground: [1.1, 1.7, -.20], gear: (fig) => together(bench(fig, { top: .46, from: -.86, to: .14 }), looseBar(fig), smithRails(fig, { z: RAIL - .045, height: 1.95, follow: (pose) => pose.sled[0] })),
  pose(t) {
    const k = lift.at(t), curl = 21 * k, waist = fromHips([1.06, -.035], -90 - curl), rest = fromHips([1.06, -.035], -90), hips = [LAID[0] + rest[0] - waist[0] + .010 * k, LAID[1] + rest[1] - waist[1]], ankle = hips[0] + .796;
    return { open: false, body: { at: [0, ...hips], pitch: -90 - curl }, spine: curl, neck: 4, arm: { world: { at: [0, .440, -.050], width: .185, tip: 122, spin: 90, pole: [1, .1, -.4] } }, leg: { ...legTo(hips, -90 - curl, [ankle, RAIL], -180), out: 4 }, sled: [ankle + .101, RAIL - .045], ...life(t) };
  },
};

// Low over the floor, one knee goes out to its elbow and then the other one.
const crawl = track([[.95, 1, 1], [.35, 1], [.95, 0, 1], [2.25, 0]]);
export const spiderCrawl = {
  ...pushUp, total: crawl.total,
  pose(t) {
    const pose = pushUp.pose(1.3), legs = [crawl.at(t), crawl.at(t + crawl.total / 2)], { hip, knee, ankle } = pose.leg;
    return { ...pose, leg: legs.map((k) => ({ hip: mix(hip, 62, k), knee: mix(knee, 104, k), ankle: mix(ankle, 34, k), out: mix(1, 58, k), toe: mix(66, 20, k) })), breath: .5 - .5 * Math.cos(4 * Math.PI * t / crawl.total), heat: .7 + .3 * Math.max(...legs) };
  },
};

// Turning away from a low pulley with the rope over the shoulder, and down.
const PULLEY = [-1.15, .13, .02], grips = (x, y, z, own = {}) => ({ arm: [{ at: [x + .030, y, z], spin: 70, pole: [.7, -1, -.4] }, { at: [-x + .030, y, z], spin: 70, pole: [.7, -1, -.4] }], ...own });
const pivot = (k) => [{ x: .270, z: .010, toes: 24, knees: 20, heel: 0 }, { x: .270, z: 0, toes: mix(10, -46, k), knees: mix(10, -34, k), heel: 34 * k }];
const ready = { body: { at: [-.090, .800, -.030], pitch: 16, turn: -34 }, twist: -20, look: 0, neck: 0, ...grips(-.340, .960, .330), over: 0, foot: pivot(0), heat: .3, breath: 1 };
const loaded = { body: { at: [.010, .815, -.030], pitch: 6, turn: 26 }, twist: 6, look: 0, neck: 2, ...grips(-.010, 1.400, .330), over: 1, foot: pivot(.6), heat: .8, breath: .6 };
const thrown = { body: { at: [.080, .770, -.080], pitch: 46, turn: 42 }, twist: 10, spine: 24, look: 0, neck: 12, ...grips(.250, .860, .420), over: 1, foot: pivot(1), heat: 1, breath: 0 };
export const judoFlip = keyed([[.75, loaded], [.70, thrown], [.50, thrown], [.95, { ...loaded, heat: .5 }], [.90, ready], [.45, ready]], { finish: (pose, { over }) => ({ ...pose, over }), views: { front: { yaw: .30, y: .92, d: 5.6, x: -.22 }, back: { yaw: Math.PI - .30, y: .92, d: 5.6, x: -.22 } }, ground: [1.6, .9, .10], gear: (fig) => together(lowPulley(fig, { at: PULLEY, facing: 90 }), shoulderCable(fig, { pulley: PULLEY })) });

// Lying on one side, trunk and legs come up together.
const laid = { body: { at: [0, .150, 0], pitch: 0, roll: 88 }, bend: 0, arm: [{ at: [.430, .055, .420], spin: 0, pole: [.2, -.2, -1] }, { bar: { at: [0, 1.600, -.040], width: .105, tip: -20, lean: -42, spin: 84, pole: [1, .1, -.1] } }], leg: [{ hip: 4, knee: 3, ankle: 40, out: 0 }, { hip: 2, knee: 3, ankle: 40, out: -4 }], heat: .3, breath: 1 };
const shut = { ...laid, body: { at: [0, .150, 0], pitch: 0, roll: 82 }, bend: -30, leg: [{ hip: 8, knee: 3, ankle: 40, out: -22 }, { hip: 8, knee: 3, ankle: 40, out: 24 }], heat: 1, breath: 0 };
export const sideJackknife = keyed([[1.05, shut], [.75, shut], [1.40, laid], [.45, laid]], { base: { foot: null }, finish: (pose) => ({ ...pose, open: true }), views: { front: { yaw: .30, y: .34, d: 4.7, up: .55, x: -.10 }, back: { yaw: Math.PI - .30, y: .34, d: 4.7, up: .55, x: -.10 } }, ground: [1.9, .9, .10], gear: nothing });

// A plate from the chest to overhead while the trunk comes up.
export const otisUp = {
  ...sitUp, total: lift.total, views: { front: { yaw: 1.0, y: .52, d: 4.9, up: .55, z: -.02 } }, gear: (fig) => heldPlate(fig, { radius: .125 }),
  pose(t) {
    const k = lift.at(t), early = lift.at(t + .14);
    const own = { body: { at: [0, mix(.106, .098, k), 0], pitch: mix(-86, -20, k) }, spine: 12 * early, bend: 0, twist: 0, girdle: [0, .018 * k, .004] }, hand = trunkPoint(own, [.130, mix(1.285, 1.935, k), mix(.182, .055, k)]);
    return { ...own, neck: mix(3, 4, early), arm: handAt(own, 0, { at: hand.toArray(), spin: 88, pole: [1, mix(-.7, -.2, k), mix(-.5, .3, k)], from: -10, cock: 24 }), foot: { x: .095, z: .40, toes: 3, knees: 3 }, ...life(t) };
  },
};

// Arms folded and a very slow way up.
const slow = track([[3.6, 1, 1], [.5, 1], [2.4, 0, 1], [.5, 0]]), folded = { open: false, arm: FOLDED, girdle: [0, 0, .012] };
export const jandaSitUp = { ...sitUp, total: slow.total, pose(t) { const k = slow.at(t), early = slow.at(t + .3); return { ...folded, body: { at: [0, mix(.106, .098, k), 0], pitch: mix(-90, -36, k) }, spine: 16 * early, neck: mix(3, 8, early), foot: { x: .095, z: .40, toes: 3, knees: 3 }, breath: 1 - k, heat: mix(.45, 1, k) }; } };
// Soles together and the knees out on the floor.
export const frogSitUp = { ...crunch, total: lift.total, views: { front: { yaw: .80, y: .28, d: 4.1, up: 1.15, z: -.10 } }, pose(t) { const k = lift.at(t); return { ...folded, body: { at: [0, .106, 0], pitch: mix(-90, -84, k) }, spine: 24 * k, neck: mix(4, 9, k), leg: { hip: 4 + 6 * k, knee: 117, ankle: 24, out: 51, roll: 78 }, ...life(t) }; } };

// Up with the ball and all the body behind it down to the floor; it bounces back to the hand.
const STEP = [{ x: .120, z: -.230, toes: 14, knees: 10, heel: 20 }, { x: .130, z: .170, toes: 8, knees: 8, heel: 0 }], RISE = [{ ...STEP[0], heel: 40 }, { ...STEP[1], heel: 14 }], SIZE = .115;
const throwing = (hand, own) => ({ arm: [hand, { far: .480, up: own.other ?? 40, out: 14, pole: [.6, -1, -.5], spin: 60 }], ...own, other: 0 });
const holds = throwing({ at: [.230, .960, .360], pole: [.5, -1, -.6], spin: 160 }, { body: { at: [0, .815, -.020], pitch: 14 }, foot: STEP, away: 0, high: .30, heat: .4, breath: .8 }), overhead = throwing({ at: [.215, 1.975, -.010], pole: [.8, -.4, .5], spin: 20 }, { body: { at: [0, .885, .010], pitch: -5 }, spine: -4, twist: -8, girdle: [[0, .020, 0], [0, 0, 0]], neck: -4, foot: RISE, away: 0, high: .30, other: 70, heat: .8, breath: 1 });
const lets = throwing({ at: [.200, 1.150, .560], pole: [.6, -.8, -.3], spin: 0 }, { body: { at: [0, .800, -.070], pitch: 34 }, spine: 14, twist: 14, neck: 6, foot: STEP, away: 0, high: .62, other: 0, heat: 1, breath: .2 }), low = throwing({ at: [.200, .700, .430], pole: [.6, -.8, -.5], spin: 40 }, { body: { at: [0, .760, -.110], pitch: 50 }, spine: 18, twist: 14, neck: 6, foot: STEP, away: 1, high: SIZE, other: -20, heat: 1, breath: 0 });
const catches = throwing({ at: [.220, .800, .480], pole: [.5, -.9, -.6], spin: 150 }, { body: { at: [0, .775, -.080], pitch: 36 }, spine: 10, twist: 6, neck: -2, foot: STEP, away: 0, high: .70, other: 10, heat: .6, breath: .4 });
const one = { spine: 0, twist: 0, girdle: [[0, 0, 0], [0, 0, 0]] }, all = (own) => ({ ...one, ...own });
export const ballSlam = keyed([[.70, all(overhead)], [.15, all(overhead)], [.32, all(lets)], [.17, all(low)], [.40, all(catches)], [.60, all(holds)], [.40, all(holds)]], {
  only: 'left', views: { front: { yaw: .80, y: 1.10, d: 5.8, z: .10 }, back: { yaw: Math.PI - .70, y: 1.10, d: 5.8, z: .10 } }, ground: [1.0, 1.2, .15], gear: (fig) => medicineBall(fig, { radius: SIZE }),
  finish(pose, { away, high }) {
    const { at, width, tip, lean, spin } = pose.arm[0].world, up = new Vector3(Math.sin(lean * DEG), Math.cos(lean * DEG) * Math.cos(tip * DEG), Math.cos(lean * DEG) * Math.sin(tip * DEG)), along = new Vector3(-1, 0, 0).addScaledVector(up, up.x).normalize().applyAxisAngle(up, -spin * DEG);
    // In the palm, or on its way to the floor and back.
    const held = new Vector3(width, at[1], at[2]).addScaledVector(up, .045).addScaledVector(along.clone().cross(up), SIZE - .010), fly = new Vector3(.180, high, .620);
    return { ...pose, open: true, ball: held.lerp(fly, away).toArray() };
  },
});

// Two bars that roll apart under straight arms.
const apart = track([[1.6, 1, 1], [.2, 1], [1.2, 0, .95], [.55, 0]]);
export const rollingFly = {
  ...pushUp, total: apart.total, views: { front: { yaw: .80, y: .32, d: 5.0, up: .90, z: .05 }, back: { yaw: Math.PI - .85, y: .32, d: 5.0, up: 1.5, z: -.05 } }, gear: (fig) => rollingBars(fig, { z: .42 }),
  pose(t) {
    const k = apart.at(t), feet = onBall(-.92, 66), x = mix(.170, .470, k), top = FLY_BAR + Math.sqrt(.574 ** 2 - (x - .166) ** 2) - .004, { pitch, hips } = straightBody(feet, top);
    return { body: { at: [0, ...hips], pitch }, neck: -9, arm: { world: { at: [0, FLY_BAR, .455], width: x, tip: 180, lean: mix(0, 24, k), spin: 90, pole: [1, .1, -.8] } }, roll: x, girdle: [0, 0, mix(.012, -.010, k)], leg: { ...legTo(hips, pitch, feet, 66), toe: 66, out: 1 }, breath: k, heat: mix(.5, 1, k) };
  },
};

// A push-up with the hands wide and another one with them close: the hands step from one place to the other.
const TOES = onBall(-.92, 66), pressUp = (shoulders, x, own = {}) => { const { pitch, hips } = straightBody(TOES, shoulders); return { body: { at: [0, ...hips], pitch }, neck: -9, legs: [0, 1].map(() => ({ y: TOES[0], z: TOES[1], sole: 66, toe: 66, out: 1 })), hands: [[x, 0], [x, 0]], poleX: .8, poleY: -.6, girdle: [0, 0, .006], heat: .5, breath: .3, ...own }; };
const wideTop = pressUp(.440, .430, { poleX: 1, poleY: -.35 }), wideLow = pressUp(.180, .430, { poleX: 1, poleY: -.35, heat: 1, breath: 1 }), closeTop = pressUp(.500, .130, { poleX: .35, poleY: -1 }), closeLow = pressUp(.185, .130, { poleX: .35, poleY: -1, heat: 1, breath: 1 });
const step = (left, right, own) => pressUp(.440, .430, { poleX: .7, poleY: -.6, hands: [left, right], ...own });
export const wideAndClose = keyed([[1.2, wideLow], [.15, wideLow], [.95, wideTop], [.35, wideTop], [.18, step([.280, .045], [.430, 0])], [.18, step([.130, 0], [.430, 0])], [.18, step([.130, 0], [.280, .045])], [.18, { ...closeTop, body: wideTop.body }], [.25, closeTop], [1.2, closeLow], [.15, closeLow], [.95, closeTop], [.40, { ...closeTop, body: wideTop.body }], [.18, step([.280, .045], [.130, 0])], [.18, step([.430, 0], [.130, 0])], [.18, step([.430, 0], [.280, .045])], [.18, wideTop], [.30, wideTop]], {
  base: { foot: null, arm: { elbow: 0 } }, views: pushUp.views, ground: pushUp.ground, gear: nothing,
  finish: (pose) => ({ ...onAnkles(pose), open: true, arm: pose.hands.map(([x, y]) => ({ world: { at: [0, y - .010, .520], width: x, tip: 90, spin: 4, lean: 6, pole: [pose.poleX, pose.poleY, -.7] } })) }),
});

const SWISS = onBall(-.900, 80, .490);
export const ballFeetPushUp = pushUpWith({ width: .430, top: .440, low: .176, pole: [.9, -.45, -.7], feet: SWISS, heel: 80, hand: [-.010, .530], neck: -14, gear: (fig) => fitball(fig, { radius: .245, at: [0, .245, -.800] }), views: { front: { yaw: .95, y: .40, d: 5.3, up: .70, z: -.20 }, back: { yaw: Math.PI - .95, y: .40, d: 5.3, up: 1.2, z: -.20 } } });

// The whole body as one piece, turned about the upright axis: the hands told on the chest.
const flat = (shoulders) => { const { pitch, hips } = straightBody(TOES, shoulders), { hip, knee, ankle } = legTo(hips, pitch, TOES, 66); return { pitch, hips, leg: { hip, knee, ankle, toe: 66, out: 1 } }; };
const clocked = (shoulders, x, turn, own = {}) => { const { pitch, hips, leg } = flat(shoulders), a = turn * DEG, up = own.up ?? 0; return { body: { at: [x + Math.sin(a) * hips[1], hips[0] + up, Math.cos(a) * hips[1]], pitch, turn }, leg, arm: { elbow: 0 }, floor: [hips[0], hips[1], pitch], neck: -9, heat: .5, breath: .3, ...own, up: 0 }; };
export const clockPushUp = keyed([
  [1.15, clocked(.175, -.18, -14, { heat: 1, breath: 1 })], [.10, clocked(.175, -.18, -14, { heat: 1, breath: 1 })], [.42, clocked(.478, -.10, -8, { up: .010, heat: 1, breath: 0 })], [.17, clocked(.490, 0, 0, { up: .085, heat: .8 })], [.20, clocked(.470, .18, 14, { heat: .6 })], [.35, clocked(.478, .18, 14)],
  [1.15, clocked(.175, .18, 14, { heat: 1, breath: 1 })], [.10, clocked(.175, .18, 14, { heat: 1, breath: 1 })], [.42, clocked(.478, .10, 8, { up: .010, heat: 1, breath: 0 })], [.17, clocked(.490, 0, 0, { up: .085, heat: .8 })], [.20, clocked(.470, -.18, -14, { heat: .6 })], [.35, clocked(.478, -.18, -14)],
], {
  base: { foot: null }, views: { front: { yaw: .85, y: .30, d: 5.0, up: .95, z: -.10 }, back: { yaw: Math.PI - .85, y: .30, d: 5.0, up: 1.5, z: -.10 } }, ground: [1.4, 2.1, -.10], gear: nothing,
  finish(pose) {
    const [y, z, pitch] = pose.floor, a = pitch * DEG, dy = -.010 - y, dz = .520 - z, c = Math.cos(a), s = Math.sin(a);
    return { ...pose, open: true, arm: { bar: { at: [0, .893 + dy * c + dz * s, -.001 - dy * s + dz * c], width: .290, tip: 90 - pitch, spin: 4, lean: 5, pole: [.8, -.6, -.7] } } };
  },
});

// One hand under its shoulder, the other one behind the back, and the feet further apart.
const BEHIND = { bar: { at: [0, 1.100, -.128], width: .020, tip: 178, lean: -72, spin: 175, pole: [1, 0, -.9] } };
export const oneArmPushUp = (() => { const move = pushUpWith({ width: .125, top: .535, low: .185, pole: [.55, -1, -.6], hand: [-.010, .505] }); return { ...move, only: 'left', pose(t) { const pose = move.pose(t); return { ...pose, arm: [pose.arm, BEHIND], girdle: [pose.girdle, [0, 0, -.006]], leg: { ...pose.leg, out: 14 } }; } }; })();

// The body as one piece, turned about its own length by `about` degrees with one arm under it.
const euler = (pitch, about) => { const e = new Euler().setFromQuaternion(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), pitch * DEG).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), about * DEG)), 'YXZ'); return { pitch: e.x / DEG, turn: e.y / DEG, roll: -e.z / DEG }; };
// `aside`: how far the shoulders go to one side, over a hand that stays; the feet stay too.
const leans = (pitch, [y, z], about, aside) => { const turned = euler(pitch, about); return { ...turned, at: [aside * .618, y, z], turn: turned.turn + aside * 43 }; };
const press2 = track([[1.15, 1, 1], [.15, 1], [.95, 0, .95], [2.60, 0]]), open = track([[2.0, 0], [.95, 1, 1], [.70, 1], [.90, 0, 1], [.30, 0]]), HALF = press2.total;
export const toSidePlank = {
  total: HALF * 2, views: { front: { yaw: .95, y: .52, d: 5.2, up: .55, z: -.10 }, back: { yaw: Math.PI - .95, y: .52, d: 5.2, up: .85, z: -.10 } }, ground: [1.2, 2.1, -.10], gear: nothing,
  pose(time) {
    const second = time % (HALF * 2) >= HALF, t = time % HALF, down = press2.at(t), k = open.at(t), sign = second ? -1 : 1, feet = [mix(TOES[0], .128, k), TOES[1] + .02 * k], height = mix(mix(.478, .172, down), .676, k), { pitch, hips } = straightBody(feet, height);
    const own = { body: leans(pitch, hips, -sign * 84 * k, sign * .285 * k), girdle: [0, 0, mix(.012, -.014, down) * (1 - k)] };
    // The hand on the floor stays; the other one goes up to the ceiling.
    const under = { world: { at: [0, -.010, .520], width: .300, tip: 90, spin: 4, lean: 6, pole: [.8, mix(-.55, -.3, k), -.7] } };
    const legs = legTo(hips, pitch, feet, 66), leg = { ...legs, ankle: mix(legs.ankle, 6, k), toe: mix(66, 0, k), out: 1 };
    const free = { bar: { at: [0, 1.398, mix(.560, .02, k)], width: mix(.300, .748, k), tip: mix(90 - pitch, 0, k), lean: mix(5, 84, k), spin: mix(4, 0, k), pole: [.8, -.6, -.7] } };
    const hand = k < .001 ? under : free;
    return { ...own, open: true, neck: mix(-9, 0, k), arm: second ? [hand, under] : [under, hand], leg, breath: mix(down, .5, k), heat: Math.max(down, .6 + .4 * k) };
  },
};

// Low from one side to the other: the elbow of that side bends and the other one stretches.
const wiping = { ...pressUp(.250, .360), hands: [[.360, 0], [.360, 0]] }, toSide = { ...wiping, body: { ...wiping.body, at: [.185, wiping.body.at[1] - .010, wiping.body.at[2]], roll: 0, turn: 7 }, heat: 1, breath: 1 };
export const wipers = keyed(bothWays([[1.05, toSide], [.35, toSide], [.75, { ...wiping, body: { ...wiping.body, turn: 0, roll: 0 }, heat: .7, breath: 0 }]]), {
  base: { foot: null, arm: [{ elbow: 0 }, { elbow: 0 }] }, views: { front: { yaw: .55, y: .26, d: 4.9, up: .80, z: -.10 }, back: { yaw: Math.PI - .55, y: .26, d: 4.9, up: 1.5, z: -.10 } }, ground: [1.3, 2.1, -.10], gear: nothing,
  finish: (pose) => ({ ...onAnkles(pose), open: true, arm: pose.hands.map(([x]) => ({ world: { at: [0, -.010, .520], width: x, tip: 90, spin: 4, lean: 6, pole: [.8, -.4, -.7] } })) }),
});

// From the forearms up to the palms, and down again.
export const bodyUp = pushUpWith({ width: .165, top: .505, low: .330, pole: [.25, -1, -1], feet: PLANK_FEET, heel: 68, hand: [-.004, ELBOW + .265], neck: -7, views: { front: { yaw: 1.08, y: .26, d: 4.7, up: .45, z: .0 }, back: { yaw: Math.PI - 1.0, y: .26, d: 4.7, up: 1.3, z: .0 } } });

// Both hands on the end of a dumbbell that stands on the floor.
export const dumbbellPushUp = pushUpWith({ width: .052, top: UPRIGHT + .530, low: UPRIGHT + .185, pole: [.25, -1, -.5], feet: TOED(-.92, 48), heel: 48, hand: [UPRIGHT - .012, .400], neck: -8, gear: (fig) => uprightDumbbell(fig, { z: .455 }), views: { front: { yaw: .95, y: .50, d: 5.0, up: .55, z: -.14 }, back: { yaw: Math.PI - .95, y: .50, d: 5.0, up: .85, z: -.14 } } });
