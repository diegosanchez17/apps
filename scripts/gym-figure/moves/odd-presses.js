// Presses, raises and rotations with less usual equipment.
import { barbell, bench, cableHandle, dumbbells, post, rackBar, raisedBench, together } from '../gear.js';
import { chestBoards, freePlate, ropeThrough, towel, turnedBar } from '../gear-more.js';
import { calfStand, landmine, smithRails } from '../machines.js';
import { oneSide } from './aim.js';
import { press } from './bench-press.js';
import { DECLINED } from './decline.js';
import { seatedReverseFly } from './fly.js';
import { INCLINED } from './incline-press.js';
import { asOne, handAt, keyed } from './keys.js';
import { bradfordPress, CHAIR } from './seated-press.js';
import { dumbbellShrug } from './shrug.js';
import { overhead } from './skull-crusher.js';
import { DEG, mix, track } from './timing.js';
import { fromHips } from './trunk.js';
import { smithUprightRow } from './upright-row.js';
import { Vector3 } from 'three';

const BENCH = .43, HIPS = BENCH + .106, flatBench = (fig) => bench(fig, { top: BENCH, from: -.96, to: .14 });
const v = (...at) => new Vector3(...at);

// Down to two boards on the chest, which stop the bar earlier.
export const boardPress = press({ top: [1.095, -.492, .345], chest: [HIPS + .243, -.385, .345], pole: [.62, -.55, -1], gear: (fig) => together(barbell(fig), chestBoards(fig, { at: [1.278, .152] })) });

// One hand holds the middle of a bar that points along the body.
const FLOOR = .106, resting = { elbow: 8, raise: 0, out: 24, twist: 0, wrist: 0 };
const alongPress = (y, z, x, own) => ({ arm: [{ at: [x, y, z], spin: 90, pole: [.8, -.8, -.7] }, resting], free: { at: [x, y, z], along: [0, 0, 1] }, girdle: [[-.004, -.006, .002], [0, 0, -.006]], ...own });
export const oneArmBarFloor = keyed([[1.9, alongPress(FLOOR + .262, -.340, .330, { heat: .6, breath: 1 })], [.40, alongPress(FLOOR + .262, -.340, .330, { heat: 1, breath: 1 })], [1.15, alongPress(FLOOR + .585, -.480, .185, { heat: .9, breath: .1 })], [.80, alongPress(FLOOR + .585, -.480, .185, { heat: .4, breath: .1 })]], {
  base: { body: { at: [0, FLOOR, 0], pitch: -90 }, foot: { x: .098, z: .40, toes: 3, knees: 3 } }, only: 'left', views: { front: { yaw: .82, y: .42, d: 4.9, up: 1.6, z: -.22 } }, ground: [1.0, 1.7, -.2], gear: turnedBar,
});

// Down to the chest and up; down to the forehead and up.
const [UP, BACK] = DECLINED.shoulder, CLOSE = .145;
const low = (y, z, pole, own) => ({ arm: { at: [CLOSE, y, z], pole, cock: 10 }, girdle: [-.006, -.004, 0], ...own }), TUCKED = [.16, -1, -.8], HIGH = [.16, 0, 1];
export const pressToCrusher = keyed([
  [1.45, low(DECLINED.shoulder[0] + .160, BACK + .135, TUCKED, { heat: .8, breath: 1 })], [.15, low(DECLINED.shoulder[0] + .160, BACK + .135, TUCKED, { heat: 1, breath: 1 })], [1.0, low(UP + .570, BACK + .02, TUCKED, { heat: .7, breath: .1 })],
  [.50, low(UP + .570, BACK + .02, HIGH, { heat: .5, breath: .2 })], [1.45, low(UP + .165, BACK - .305, HIGH, { heat: .9, breath: 1 })], [.15, low(UP + .165, BACK - .305, HIGH, { heat: 1, breath: 1 })], [1.0, low(UP + .570, BACK + .02, HIGH, { heat: .7, breath: .1 })], [.50, low(UP + .570, BACK + .02, TUCKED, { heat: .4, breath: .2 })],
], { base: { foot: null, ...DECLINED.lying }, finish: asOne, views: { front: { yaw: .95, y: .70, d: 5.3, up: 1.5, z: -.26 } }, ground: [1.0, 1.7, -.2], gear: (fig) => together(DECLINED.bench(fig), barbell(fig)) });

// Straight arms over the shoulders: only the shoulder blades go round the ribs.
const slope = { body: { at: [0, ...INCLINED.HIPS], pitch: INCLINED.PITCH }, neck: 4, foot: { x: .215, z: .43, toes: 14, knees: 12 } };
const bladePush = ({ gear, out, back, arm, only = asOne }) => keyed([[1.05, { ...arm(1), girdle: out, heat: .95, breath: 0 }], [.80, { ...arm(1), girdle: out, heat: 1, breath: 0 }], [1.35, { ...arm(0), girdle: back, heat: .4, breath: 1 }], [.45, { ...arm(0), girdle: back, heat: .3, breath: .9 }]], {
  base: slope, finish: only, views: { front: { yaw: .85, y: .78, d: 4.9, up: 1.5, z: -.08 } }, ground: [1.0, 1.5, -.05], gear: (fig) => together(INCLINED.bench(fig), gear(fig)),
});
const OUT = [-.012, .010, .048], IN = [.002, -.008, -.012];
const straight = (width, own) => () => ({ arm: { rel: [width, .570, .030], pole: [.75, -.75, -.7], cock: 6, ...own } });
export const barBladePush = bladePush({ gear: barbell, out: OUT, back: IN, arm: straight(.095) });
export const dumbbellBladePush = bladePush({ gear: dumbbells, out: OUT, back: IN, arm: straight(.030) });
// The bar on rails starts with the elbows a little bent.
const [SY, SZ] = INCLINED.SHOULDER, RAIL = SZ + .030;
export const smithBladePush = bladePush({ gear: (fig) => together(barbell(fig), smithRails(fig, { z: RAIL, height: 1.95 })), out: OUT, back: IN, arm: (k) => ({ arm: { at: [.200, SY + (k ? .614 : .505), RAIL], pole: [.75, -.75, -.7], cock: 6 } }) });

// Seated, in front of the head and behind it.
const SITS = -3, seatAt = [CHAIR.SEAT + .092, 0], onSeat = (at) => { const [y, z] = fromHips(at, SITS); return [seatAt[0] + y, seatAt[1] + z]; }, SHOULDERS = onSeat([1.398, 0]);
export const seatedBradford = {
  ...bradfordPress,
  views: { front: { yaw: .62, y: .92, d: 5.6, up: .25, z: .08 }, back: { yaw: Math.PI - .60, y: .92, d: 5.6, up: .25, z: .08 } }, ground: [.9, 1.1, .12],
  gear: (fig) => together(raisedBench(fig, { lean: -SITS, middle: onSeat([1.13, -.146]), length: .42, seat: { top: CHAIR.SEAT, from: -.12, to: .27 } }), barbell(fig)),
  pose(t) {
    const pose = bradfordPress.pose(t), { world } = pose.arm, [, y, z] = world.at;
    return { ...pose, move: undefined, body: { at: [0, ...seatAt], pitch: SITS }, arm: { world: { ...world, at: [0, y + SHOULDERS[0] - 1.388, z + SHOULDERS[1]] } }, foot: { x: .20, z: .42, toes: 14, knees: 12 } };
  },
};

// Face down on a raised bench, on the tips of the toes.
const PRONE = 50, LOW = [.62, .16], onPad = (at) => { const [y, z] = fromHips(at, PRONE); return [LOW[0] + y, LOW[1] + z]; };
const prone = { base: { body: { at: [0, ...LOW], pitch: PRONE }, neck: -14, foot: { x: .13, z: -.625, toes: 4, knees: 4, heel: 46 } }, finish: asOne, views: { back: { yaw: Math.PI - .95, y: .78, d: 6.4, up: 1.0, z: .48 }, front: { yaw: 1.05, y: .78, d: 6.3, up: .5, z: .42 } }, ground: [1.0, 1.7, .15], gear: (fig) => together(raisedBench(fig, { lean: -PRONE, middle: onPad([1.13, .178]), length: .54 }), barbell(fig)) };
const ahead = (y, z, blades, own) => ({ arm: { rel: [.110, y, z], pole: [1, .15, -.75], cock: 6 }, girdle: [mix(.002, -.010, blades), mix(.010, -.004, blades), mix(.006, -.018, blades)], ...own });
export const antiGravityPress = keyed([[1.15, ahead(.045, .560, .4, { heat: .9, breath: .1 })], [.60, ahead(.045, .560, .4, { heat: 1, breath: .1 })], [1.50, ahead(.010, .245, 1, { heat: .7, breath: 1 })], [.40, ahead(.010, .245, 1, { heat: .7, breath: 1 })]], prone);
const swung = (up, blades, own) => ({ arm: { far: .580, up, out: 10, pole: [1, .15, -.75], cock: 6 }, girdle: [mix(.002, -.010, blades), mix(.002, .012, blades), mix(.012, -.012, blades)], ...own });
export const proneStraightRaise = keyed([[1.35, swung(104, 1, { heat: .95, breath: .1 })], [.55, swung(104, 1, { heat: 1, breath: .1 })], [1.60, swung(8, 0, { heat: .3, breath: 1 })], [.45, swung(8, 0, { heat: .2, breath: .9 })]], prone);

// Lying down: half a circle from the thighs to behind the head.
const round = (up, own) => ({ arm: { far: .578, up, out: 3.4, pole: [.8, -.2, -.6], cock: 4 }, ...own });
export const raiseAndPullover = keyed([[1.05, round(180, { girdle: [0, 0, .008], heat: .7, breath: .5 })], [1.05, round(262, { girdle: [0, .024, 0], heat: .9, breath: 1 })], [.35, round(262, { girdle: [0, .024, 0], heat: 1, breath: 1 })], [1.0, round(180, { girdle: [0, 0, .008], heat: .8, breath: .5 })], [1.0, round(99, { girdle: [0, -.004, 0], heat: .5, breath: 0 })], [.40, round(99, { girdle: [0, -.004, 0], heat: .4, breath: .1 })]], {
  base: { body: { at: [0, HIPS, 0], pitch: -90 }, neck: 3, foot: { x: .215, z: .375, toes: 14, knees: 12 } }, finish: asOne, views: { front: { yaw: .95, y: .68, d: 5.8, up: 1.2, z: -.32 } }, ground: [1.0, 1.8, -.15], gear: (fig) => together(flatBench(fig), barbell(fig)),
});

// A plate held at three and nine o'clock, turned like a steering wheel.
const wheel = track([[1.25, 1], [.18, 1], [2.1, -1], [.18, -1], [1.25, 0]]), WHEEL = [1.335, .520], RIM = .152;
export const carDrivers = {
  total: wheel.total,
  views: { front: { yaw: .55, y: 1.12, d: 4.4, z: .12 } },
  gear: (fig) => freePlate(fig, { radius: .150 }),
  pose(t) {
    const a = 78 * wheel.at(t) * DEG, own = { body: { at: [0, .872, -.010], pitch: -1 }, spine: -1, neck: 2, girdle: [-.006, 0, .014], foot: { x: .155, z: -.004, toes: 11, knees: 10 } };
    const hand = (side) => { const s = side ? -1 : 1; return handAt(own, side, { at: [RIM * Math.cos(a), WHEEL[0] + s * RIM * Math.sin(a), WHEEL[1]], palm: [-Math.cos(a), -s * Math.sin(a), 0], pole: [.6, -1, -.3] }); };
    return { ...own, arm: [hand(0), hand(1)], disc: { at: [0, WHEEL[0], WHEEL[1] + .004], facing: [0, .05, 1] }, breath: .5 + .5 * Math.cos(2 * Math.PI * t / wheel.total * 2), heat: .55 + .45 * Math.abs(wheel.at(t)) };
  },
};

// The end of a bar whose other end turns on the floor ahead. On that arc, for a height.
const PIVOT = [.05, 1.78], onArc = (y, x = 0, [near, z] = [1.36, .235]) => PIVOT[1] - Math.sqrt(Math.hypot(near - PIVOT[0], z - PIVOT[1]) ** 2 - (y - PIVOT[0]) ** 2 - x ** 2);
const jam = (x, y, own, pole = [.45, -1, -.2]) => ({ at: [x, y, onArc(y)], palm: [-1, 0, 0], pole, cock: 4, ...own });
const wideFeet = { x: .235, z: -.004, y: 0, toes: 18, knees: 18, heel: 0 }, jamViews = { front: { yaw: 1.0, y: .98, d: 6.3, z: .62 }, back: { yaw: Math.PI - .75, y: .98, d: 6.3, z: .55 } }, jamGround = [.9, 1.7, .55];
const AWAY = { elbow: 34, raise: 4, out: 30, twist: 70, wrist: 0 };
const oneJam = (body, y, own) => ({ body, arm: [jam(.150, y), AWAY], ...own });
export const oneArmJammer = keyed([
  [.50, oneJam({ at: [0, .775, -.070], pitch: 14 }, 1.255, { twist: -8, neck: -8, thigh: .7, heat: .7, breath: 1 })], [.42, oneJam({ at: [0, .905, .060], pitch: 13 }, 1.722, { twist: 12, neck: -8, girdle: [[0, .020, .020], [0, 0, 0]], foot: { ...wideFeet, heel: 16 }, thigh: .6, heat: 1, breath: 0 })],
  [.75, oneJam({ at: [0, .872, .060], pitch: 14 }, 1.722, { twist: 12, neck: -8, girdle: [[0, .020, .020], [0, 0, 0]], heat: .8, breath: .1 })], [1.25, oneJam({ at: [0, .850, -.020], pitch: 7 }, 1.360, { neck: -4, heat: .5, breath: .8 })], [.45, oneJam({ at: [0, .850, -.020], pitch: 7 }, 1.360, { neck: -4, heat: .4, breath: .8 })],
], { base: { foot: wideFeet, girdle: [[0, 0, 0], [0, 0, 0]] }, only: 'left', views: jamViews, ground: jamGround, gear: (fig) => landmine(fig, { pivot: PIVOT, ahead: -.20, hands: [0] }) });
const twoJam = (body, y, own) => ({ body, arm: jam(.135, y, {}, [.30, -1, -.2]), ...own });
export const squatJammer = keyed([
  [1.25, twoJam({ at: [0, .545, -.262], pitch: 15 }, 1.030, { neck: -8, thigh: 1, heat: .8, breath: 1 })], [.12, twoJam({ at: [0, .545, -.262], pitch: 15 }, 1.030, { neck: -8, thigh: 1, heat: .9, breath: 1 })],
  [.62, twoJam({ at: [0, .915, .065], pitch: 14 }, 1.722, { neck: -10, girdle: [0, .018, .018], foot: { ...wideFeet, heel: 18 }, thigh: .5, heat: 1, breath: 0 })], [.55, twoJam({ at: [0, .872, .055], pitch: 14 }, 1.722, { neck: -10, girdle: [0, .018, .018], heat: .8, breath: .1 })],
  [1.05, twoJam({ at: [0, .855, -.020], pitch: 7 }, 1.360, { neck: -4, heat: .4, breath: .7 })], [.40, twoJam({ at: [0, .855, -.020], pitch: 7 }, 1.360, { neck: -4, heat: .4, breath: .7 })],
], { base: { foot: wideFeet }, views: jamViews, ground: jamGround, gear: (fig) => landmine(fig, { pivot: PIVOT, ahead: -.18 }) });

// Both hands on the end of the bar, over from one side to the other with the arms long.
const over = track([[.95, 1, 1.05], [.10, 1], [1.9, -1, 1], [.10, -1], [.95, 0, .95]]), OVER = [1.40, .498];
export const landmineTurns = {
  total: over.total,
  views: { front: { yaw: .55, y: .92, d: 6.0, z: .35 }, back: { yaw: Math.PI - .55, y: .92, d: 6.0, z: .25 } },
  ground: [1.2, 1.6, .45],
  gear: (fig) => landmine(fig, { pivot: PIVOT, ahead: -.24, hands: [0, 1] }),
  pose(t) {
    const s = over.at(t), a = 74 * s * DEG, y = 1.40 - .70 * (1 - Math.cos(a)), x = .485 * Math.sin(a), z = onArc(y, x, OVER), away = v(x, y - PIVOT[0], z - PIVOT[1]).normalize();
    const side = Math.abs(s), own = { body: { at: [.03 * s, mix(.850, .800, side), -.030], pitch: mix(5, 14, side), turn: 24 * s }, twist: 32 * s, spine: 2, neck: -6, look: -14 * s, girdle: [-.006, .002, .024] };
    const hand = (i) => { const at = v(x, y, z).addScaledVector(away, i ? -.052 : .052); return handAt(own, i, { at: [i ? -at.x : at.x, at.y, at.z], palm: [-1, 0, 0], pole: [.7, -1, -.2] }); };
    const turned = (sign) => Math.max(0, -sign * s);
    return { ...own, arm: [hand(0), hand(1)], foot: [1, -1].map((sign) => ({ x: .270, z: -.004, toes: 16, knees: 14 - 26 * turned(sign), heel: 26 * turned(sign) })), thigh: .3 * side, breath: side, heat: .5 + .5 * side };
  },
};

// Bent over with the weights hanging, and up into a cross.
const HANGS = { far: .582, up: 0, out: -4, palm: [-1, 0, 0], pole: [.8, 0, -1], cock: 12 }, CROSS = { far: .582, up: 0, out: 87, palm: [0, -1, 0], pole: [0, .1, -1], cock: 12 };
export const ironCross = keyed([
  [1.55, { body: { at: [0, .872, -.004], pitch: 0 }, neck: 0, arm: CROSS, girdle: [-.006, .008, -.008], heat: 1, breath: .1 }], [.60, { body: { at: [0, .872, -.004], pitch: 0 }, neck: 0, arm: CROSS, girdle: [-.006, .008, -.008], heat: 1, breath: .1 }],
  [1.90, { body: { at: [0, .826, -.172], pitch: 66 }, neck: -24, arm: HANGS, girdle: [0, .004, .010], heat: .4, breath: 1 }], [.40, { body: { at: [0, .826, -.172], pitch: 66 }, neck: -24, arm: HANGS, girdle: [0, .004, .010], heat: .4, breath: 1 }],
], { base: { foot: { x: .150, z: -.004, toes: 11, knees: 10 } }, views: { front: { yaw: .52, y: .98, d: 5.6 }, back: { yaw: Math.PI - .52, y: .98, d: 5.6 } }, ground: [1.1, .9, .05], gear: dumbbells });

// Bent over on the edge of a bench: each hand has the cable of the other side.
export const crossedCableRaise = {
  ...seatedReverseFly,
  views: { back: { ...seatedReverseFly.views.back, d: 5.0 }, front: { ...seatedReverseFly.views.front, d: 5.0 } },
  gear: (fig) => together(bench(fig, { top: .46, from: -.90, to: .12 }), ...[0, 1].map((side) => cableHandle(fig, { pulley: [side ? 1.30 : -1.30, .12, .36], side }))),
};
export const smithOneRow = (() => {
  const one = oneSide(smithUprightRow, { gear: (fig) => { const bar = turnedBar(fig), rails = smithRails(fig, { z: smithUprightRow.pose(0).arm.world.at[2], follow: ({ free }) => free.at[1] }); return together(bar, rails); }, other: { elbow: 10, raise: 0, out: 15, twist: 70, wrist: 0 } });
  return { ...one, pose(t) { const pose = one.pose(t); return { ...pose, free: { at: pose.arm[0].world.at, along: [1, 0, 0] } }; } };
})();
export const calfMachineShrug = {
  ...dumbbellShrug,
  views: { back: { yaw: Math.PI - .55, y: 1.02, d: 5.2, z: .12 }, front: { yaw: 1.0, y: 1.02, d: 5.2, z: .12 } }, ground: [.8, 1.1, .10],
  gear: (fig) => calfStand(fig, { block: { top: .05, edge: .24 }, column: .60 }),
  pose(t) { const pose = dumbbellShrug.pose(t); return { ...pose, arm: { ...pose.arm, elbow: 4, out: 7 }, pads: [1.398 - .008 + .034 + pose.girdle[1], -.012] }; },
};

// Leaning on a bar with the body straight: the elbows bend and the head goes under it.
const TIP = .155, leaning = (angle) => { const a = angle * DEG, at = (long) => [TIP + long * Math.cos(a), long * Math.sin(a)]; return { hips: at(.818), shoulder: at(1.323) }; };
const RACK = [1.010, 1.212], leans = (angle, own) => ({ body: { at: [0, ...leaning(angle).hips], pitch: angle }, arm: { at: [.180, ...RACK], pole: [.10, -.7, .75], cock: 4 }, foot: { x: .075, z: -.135, toes: 2, knees: 2, heel: angle + 16, ball: false }, ...own });
export const bodyTricepsPress = keyed([[1.7, leans(47, { neck: -4, heat: .9, breath: 1 })], [.35, leans(47, { neck: -4, heat: 1, breath: 1 })], [1.25, leans(33, { neck: -4, heat: .9, breath: .1 })], [.55, leans(33, { neck: -4, heat: .4, breath: .2 })]], {
  finish: asOne, views: { front: { yaw: 1.05, y: .82, d: 5.6, z: .55 }, back: { yaw: Math.PI - .85, y: .82, d: 5.6, z: .55 } }, ground: [.9, 1.6, .55], gear: (fig) => rackBar(fig, { at: [0, ...RACK], half: .50 }),
});

// The towel goes down behind the back, to something that holds it.
export const towelExtension = overhead({
  gear: (fig) => together(towel(fig, { to: [0, .62, -.66] }), post(fig, { at: [0, -.70], height: .78 })), width: .034, spin: 90, shoulder: [1.416, .004], body: { move: [0, -.008, 0], foot: { x: .14, z: 0, toes: 9, knees: 8 } },
  views: { front: { yaw: .95, y: 1.02, d: 5.6, z: -.16 }, back: { yaw: Math.PI - .85, y: 1.02, d: 5.6, z: -.16 } }, ground: [.9, 1.2, -.2],
});

// Arms out in a cross between two high pulleys, and down to the sides.
const cross = (out, up, own) => ({ arm: { far: .584, up, out, palm: [-Math.cos(out * DEG), -Math.sin(out * DEG), .15], pole: [.2, .3, -1], cock: 10 }, ...own });
export const cableIronCross = keyed([[1.30, cross(9, 10, { girdle: [-.006, -.010, .004], heat: .95, breath: 0 })], [.55, cross(9, 10, { girdle: [-.006, -.010, .004], heat: 1, breath: 0 })], [1.80, cross(86, 90, { girdle: [0, .012, 0], heat: .5, breath: 1 })], [.40, cross(86, 90, { girdle: [0, .012, 0], heat: .4, breath: 1 })]], {
  base: { body: { at: [0, .872, -.006], pitch: 2 }, foot: { x: .150, z: -.004, toes: 11, knees: 10 } }, views: { front: { yaw: .30, y: 1.18, d: 5.9 }, back: { yaw: Math.PI - .30, y: 1.18, d: 5.9 } }, ground: [1.2, .8, 0], gear: (fig) => together(...[0, 1].map((side) => cableHandle(fig, { pulley: [side ? -1.35 : 1.35, 2.25, 0], side }))),
});

// From one hip to the other with straight arms: the trunk is what turns.
const spell = track([[.95, 1], [.18, 1], [1.7, -1], [.18, -1], [.75, 0]]);
export const spellCaster = {
  total: spell.total,
  views: { front: { yaw: .40, y: .96, d: 5.5 }, back: { yaw: Math.PI - .40, y: .96, d: 5.5 } },
  ground: [1.1, .9, .05],
  gear: dumbbells,
  pose(t) {
    const s = spell.at(t), side = Math.abs(s), own = { body: { at: [.045 * s, mix(.800, .775, side), -.030], pitch: 8, turn: 20 * s }, twist: 42 * s, spine: 4, neck: -6, look: -10 * s, girdle: [-.004, .002, .016] };
    const a = 74 * s * DEG, middle = [.500 * Math.sin(a), mix(.970, .850, side), .46 * Math.cos(a) - .01], across = [Math.cos(a), 0, -Math.sin(a)];
    const hand = (i) => { const w = i ? -.115 : .115, at = middle.map((m, j) => m + across[j] * w); return handAt(own, i, { at: [i ? -at[0] : at[0], at[1], at[2]], palm: [0, -1, -.4], pole: [.9, -.2, -.6], cock: 8 }); };
    const turned = (sign) => Math.max(0, -sign * s);
    return { ...own, arm: [hand(0), hand(1)], foot: [1, -1].map((sign) => ({ x: .290, z: -.004, toes: 18, knees: 16 - 24 * turned(sign), heel: 24 * turned(sign) })), breath: side, heat: .5 + .5 * side };
  },
};

// Two ends of a heavy rope: one arm up while the other one falls, and the waves run away along the floor.
const BEAT = .64, LAPS = 5, SEGMENTS = 56, ENDS = 3.6;
const wave = (t, side) => Math.sin(2 * Math.PI * (t / BEAT + side / 2));
export const battleRopes = {
  total: BEAT * LAPS,
  views: { front: { yaw: 1.0, y: .82, d: 6.0, z: .78 }, back: { yaw: Math.PI - .55, y: .90, d: 5.8, z: .55 } },
  ground: [1.0, 2.6, 1.3],
  gear: (fig) => ropeThrough(fig, {
    count: 2, points: SEGMENTS, radius: .0175,
    lines: ({ beat, arm }) => [0, 1].map((side) => {
      const s = side ? -1 : 1, [, y, z] = arm[side].world.at, x = arm[side].world.width;
      return Array.from({ length: SEGMENTS }, (_, i) => {
        const far = i / (SEGMENTS - 1), long = far * (ENDS - z), rest = .022 + (y - .022) * Math.max(0, 1 - long / 1.25) ** 2.1;
        const high = Math.max(0, Math.sin(2 * Math.PI * (beat + side / 2 - long / 1.15 - .08))) * .30 * Math.min(1, long / .55) * (1 - far) ** .8;
        return v(s * mix(x, .05, Math.min(1, far * 1.4) ** .8), Math.max(.020, i ? rest + high : y), z + long);
      });
    }),
  }),
  pose(t) {
    const own = { body: { at: [0, .715 + .014 * Math.cos(4 * Math.PI * t / BEAT), -.120], pitch: 24 }, spine: 3, neck: -14, twist: 5 * wave(t, 0), girdle: [-.002, .004, .014] };
    const hand = (side) => { const w = wave(t, side), up = (w + 1) / 2; return handAt(own, side, { at: [.225, mix(.74, 1.24, up), mix(.40, .555, Math.sin(Math.PI * Math.min(1, up * .75)))], spin: 70, pole: [.6, -1, -.5], cock: 8 }); };
    return { ...own, arm: [hand(0), hand(1)], beat: (t % (BEAT * LAPS)) / BEAT, foot: { x: .215, z: -.004, toes: 17, knees: 19 }, thigh: .6, breath: .5 + .5 * Math.sin(2 * Math.PI * t / (BEAT * LAPS / 2)), heat: .85 + .15 * Math.cos(4 * Math.PI * t / BEAT) };
  },
};
