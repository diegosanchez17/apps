// Chins, ropes, rings and straps.
import { Vector3 } from 'three';
import { bench, cableHandle, pullUpBar, rackBar, together } from '../gear.js';
import { handStraps, hangingRope, ropeThrough } from '../gear-more.js';
import { asOne, bothWays, handAt, keyed } from './keys.js';
import { legTo } from './legs.js';
import { invertedRow } from './row.js';
import { DEG, mix, track } from './timing.js';
import { fromHips } from './trunk.js';

const BAR = 2.2, v = (...at) => new Vector3(...at);
// The hips that leave a point of the trunk (the shoulders if it is not told) at a height and a depth.
const from = ([y, z], pitch, spine = 0, point = [1.398, 0], x = 0) => { const [a, b] = fromHips(point, pitch, spine); return { body: { at: [x, y - a, z - b], pitch }, spine }; };
const legs = (hip, knee = 74) => ({ hip, knee, ankle: 30, out: 2 });
const HANGS = [.004, .034, .004], SET = [-.008, -.012, -.014];
const views = (y, d, yaw = .55) => ({ front: { yaw, y, d }, back: { yaw: Math.PI - .5, y, d } });
const onBar = (width, spin, pole) => ({ at: [width, BAR, 0], spin, pole });
const upDown = (low, high, extra) => keyed([[1.35, { ...high, girdle: SET, heat: 1, breath: 0 }], [.55, { ...high, girdle: SET, heat: 1, breath: .1 }], [1.95, { ...low, girdle: HANGS, heat: .25, breath: 1 }], [.55, { ...low, girdle: HANGS, heat: .2, breath: .9 }]], extra);
const still = { base: { foot: null }, ground: null, finish: asOne };

// One hand on the bar and the other one lower, on a towel over it.
const TOWEL = [.165, 1.990];
const towelArms = (a, b) => [onBar(.150, 180, a), { at: [...TOWEL, .004], spin: 90, pole: b }];
export const towelChin = upDown({ ...from([1.612, -.060], -20, -10), neck: -4, arm: towelArms([.35, -.5, 1], [.5, -.8, .4]), leg: legs(-12, 78) }, { ...from([BAR - .012, -.014], -20, -10, [1.330, .143]), neck: 4, arm: towelArms([.22, -1, .20], [.45, -1, -.35]), leg: legs(-8, 80) }, { ...still, finish: (pose) => pose, only: 'left', views: views(1.42, 5.3), gear: (fig) => together(pullUpBar(fig, { at: [0, BAR, 0] }), hangingRope(fig, { at: [-TOWEL[0], .004], from: BAR + .016, to: 1.80, radius: .0215 })) });

// Leaning back more and more until the bottom of the chest touches the bar.
export const sternumChin = upDown({ ...from([1.618, -.090], -26, -10), neck: -12, arm: onBar(.190, 180, [.35, -.5, 1]), leg: legs(-2, 14) }, { ...from([BAR - .016, -.010], -48, -16, [1.255, .148]), neck: -22, arm: onBar(.190, 180, [.30, -1, -.10]), leg: legs(4, 12) }, { ...still, views: { front: { yaw: .95, y: 1.42, d: 6.0, z: .10 }, back: { yaw: Math.PI - .85, y: 1.42, d: 6.0, z: .10 } }, gear: (fig) => pullUpBar(fig, { at: [0, BAR, 0] }) });

// First to the chest and then to the neck.
const WIDE = .415, wideHang = { ...from([1.642, -.055], -20, -10), neck: -4, arm: onBar(WIDE, 0, [1, -.4, .35]), leg: legs(-12, 78), girdle: HANGS, heat: .3, breath: 1 }, wideUp = { ...from([BAR, 0], -20, -10, [1.345, .143]), neck: 4, arm: onBar(WIDE, 0, [.6, -1, .05]), leg: legs(-12, 78), girdle: SET, heat: 1, breath: 0 };
const upright = { ...from([1.634, .030], 8), neck: 6, arm: onBar(WIDE, 0, [1, -.4, .25]), leg: legs(-6), girdle: HANGS, heat: .3, breath: 1 }, behind = { ...from([BAR, 0], 8, 0, [1.480, -.130]), neck: 17, arm: onBar(WIDE, 0, [1, -1, -.15]), leg: legs(0), girdle: [-.008, -.006, -.014], heat: 1, breath: 0 };
export const frontAndBack = keyed([[1.25, wideUp], [.45, wideUp], [1.60, wideHang], [.45, upright], [1.25, behind], [.45, behind], [1.60, upright], [.45, wideHang]], { ...still, views: views(1.46, 5.5), gear: (fig) => pullUpBar(fig, { at: [0, BAR, 0] }) });

// Towards one hand and then towards the other.
const aside = { ...from([BAR - .070, -.020], -20, -10, [1.345, .143], .185), neck: 2, arm: [onBar(WIDE, 0, [.7, -1, .05]), onBar(WIDE, 0, [1, -1, .05])], leg: legs(-10, 78), girdle: SET, heat: 1, breath: 0 };
aside.body.roll = 5;
export const sideChins = keyed(bothWays([[1.25, aside], [.50, aside], [1.60, { ...wideHang, arm: [wideHang.arm, wideHang.arm] }], [.45, { ...wideHang, arm: [wideHang.arm, wideHang.arm] }]]), { ...still, finish: (pose) => pose, views: views(1.42, 5.5, .35), gear: (fig) => pullUpBar(fig, { at: [0, BAR, 0] }) });

// Under the bar face up, with the legs between the arms and over it.
const above = (hips, pitch, spine, to) => { const { hip, ...rest } = legTo(hips, pitch + spine * 0, to); return { ...rest, hip: hip < -90 ? hip + 360 : hip, ankle: 20, out: 1 }; };
const slung = (shoulder, pitch, spine, to, own) => { const placed = from(shoulder, pitch, spine), hips = placed.body.at.slice(1); return { ...placed, leg: above(hips, pitch, spine, [hips[0] + to[0], hips[1] + to[1]]), arm: onBar(.300, 0, own.pole), neck: 6, ...own.rest }; };
const slungLow = slung([BAR - .555, -.120], -106, 14, [.660, -.420], { pole: [.8, -.4, -1], rest: { girdle: [.002, 0, .012], heat: .3, breath: 1 } }), slungHigh = slung([BAR - .270, -.120], -106, 14, [.590, -.540], { pole: [.7, -.45, -1], rest: { girdle: [-.012, 0, -.018], heat: 1, breath: 0 } });
export const midRow = keyed([[1.15, slungHigh], [.60, slungHigh], [1.70, slungLow], [.45, slungLow]], { ...still, views: { front: { yaw: 1.15, y: 1.86, d: 5.0, up: .1, z: .05 }, back: { yaw: Math.PI - .95, y: 1.80, d: 5.0, up: -.5, z: .05 } }, gear: (fig) => pullUpBar(fig, { at: [0, BAR, 0] }) });

// Climbing: the picture goes up with the body. Knees up, feet on the rope, stand and take it higher.
const ROPE = .215, HIP = 1.55, feet = (down, ahead, knees) => { const heel = 40 * DEG; return { x: .048, z: ahead - .17 - .075 * Math.sin(heel) + .17 * Math.cos(heel), y: HIP - down - .075 * Math.cos(heel) - .17 * Math.sin(heel), toes: -4, knees, heel: 40 }; };
const grips = (a, b, lift = 0) => [{ at: [.012, HIP + .505 + a, ROPE - lift], spin: 60, pole: [.8, -1, -.1] }, { at: [-.012 + .024, HIP + .505 + b, ROPE], spin: 60, pole: [.8, -1, -.1] }];
const climb = (arm, foot, own) => ({ body: { at: [0, HIP, 0], pitch: 3 }, neck: -14, arm, foot, girdle: [[0, .012, .006], [0, .012, .006]], ...own });
const LONG = feet(.780, .190, 4), SHORT = feet(.440, .215, 26);
export const ropeClimb = keyed([
  [.75, climb(grips(.520, .390), SHORT, { spine: 6, heat: .8, breath: .3, thigh: .6 })], [.15, climb(grips(.520, .390), SHORT, { spine: 6, heat: .8, breath: .4, thigh: .6 })],
  [.95, climb(grips(.130, .010), LONG, { spine: 0, heat: 1, breath: 0, thigh: .5 })], [.42, climb(grips(.520, .010), LONG, { spine: 0, heat: .7, breath: .6 })], [.42, climb(grips(.520, .390), LONG, { spine: 0, heat: .5, breath: 1 })], [.20, climb(grips(.520, .390), LONG, { spine: 0, heat: .5, breath: 1 })],
], { ground: null, finish: (pose) => pose, views: { front: { yaw: .80, y: 1.52, d: 5.8, z: .10 }, back: { yaw: Math.PI - .65, y: 1.52, d: 5.8, z: .10 } }, gear: (fig) => hangingRope(fig, { at: [0, ROPE], from: 4.2, to: -.6, radius: .020 }) });

// Standing on a bar that does not move and leaning back with a straight body, hand under hand down a rope.
const STAGE = .60, ANKLES = [STAGE + .014 + .075, -.045], BEAM = [3.30, -.52], lean = track([[3.0, 1, 1], [.5, 1], [3.0, 0, 1], [.5, 0]]), STEPS = 5;
export const londonBridges = {
  total: lean.total,
  views: { front: { yaw: 1.10, y: 1.30, d: 6.8, z: -.38 }, back: { yaw: Math.PI - .95, y: 1.30, d: 6.8, z: -.38 } }, ground: [1.0, 1.8, -.4],
  gear: (fig) => together(rackBar(fig, { at: [0, STAGE, 0], half: .55 }), ropeThrough(fig, { count: 1, points: 12, lines: ({ rope }) => [Array.from({ length: 12 }, (_, i) => { if (i < 2) return i ? v(0, ...rope.high) : v(0, ...BEAM); const s = (i - 2) / 9; return v(0, rope.low[0] - s * rope.tail, rope.low[1] + .10 * s * (1 - s) * rope.tail); })] })),
  pose(t) {
    const k = lean.at(t), pitch = -mix(6, 66, k), a = pitch * DEG, at = (long) => [ANKLES[0] + long * Math.cos(a), ANKLES[1] + long * Math.sin(a)], hips = at(.8150), own = { body: { at: [0, ...hips], pitch }, girdle: [0, .010, .012] }, S = at(1.320);
    // The line from the beam past the front of the body; the hands take turns on it.
    const way = [BEAM[0] - S[0], BEAM[1] - S[1]], size = Math.hypot(...way), up = [way[0] / size, way[1] / size], out = [Math.cos(a + Math.PI / 2), Math.sin(a + Math.PI / 2)];
    const s = Math.sin(2 * Math.PI * STEPS / 2 * k) * Math.min(1, 8 * Math.min(k, 1 - k)), along = (h, off) => [0, 1].map((i) => S[i] + up[i] * h + out[i] * off), middle = mix(.215, .400, k), off = mix(.235, .010, k);
    const hand = (side) => { const h = middle + (side ? -1 : 1) * (.030 + .095 * s), [y, z] = along(h, off); return handAt(own, side, { at: [.010, y, z], spin: 70, pole: [.8, -1, -.2] }); };
    const low = along(middle - .19, off);
    return { ...own, neck: mix(-2, 6, k), arm: [hand(0), hand(1)], leg: { ...legTo(hips, pitch, ANKLES, pitch * .55), out: 1 }, rope: { high: along(middle + .16, off), low, tail: Math.max(.3, low[0] - .05) }, breath: .5 - .5 * Math.cos(2 * Math.PI * t / lean.total * 2), heat: mix(.45, 1, k) };
  },
};

// Straight body on the heels, hanging from two straps.
const HEELS = [.075, 0], GRIP = [1.185, -.545], line = (pitch, own) => { const at = (long) => [HEELS[0] + long * Math.cos(pitch * DEG), HEELS[1] + long * Math.sin(pitch * DEG)], hips = at(.8155); return { body: { at: [0, ...hips], pitch }, leg: { ...legTo(hips, pitch, HEELS, pitch * .6), out: 1 }, ...own }; };
export const strapRow = keyed([[1.15, line(-29, { arm: { at: [.262, ...GRIP], spin: 90, pole: [.45, -.8, -1] }, girdle: [-.012, 0, -.020], heat: 1, breath: 0 })], [.60, line(-29, { arm: { at: [.262, ...GRIP], spin: 90, pole: [.45, -.8, -1] }, girdle: [-.012, 0, -.020], heat: 1, breath: 0 })], [1.75, line(-51, { arm: { at: [.165, GRIP[0] + .030, GRIP[1] + .010], spin: 90, pole: [.7, -.8, -1] }, girdle: [.002, 0, .012], heat: .35, breath: 1 })], [.45, line(-51, { arm: { at: [.165, GRIP[0] + .030, GRIP[1] + .010], spin: 90, pole: [.7, -.8, -1] }, girdle: [.002, 0, .012], heat: .3, breath: 1 })]], {
  ...still, base: { foot: null, neck: 2 }, views: { front: { yaw: 1.0, y: .92, d: 5.6, z: -.45 }, back: { yaw: Math.PI - .95, y: .92, d: 5.6, z: -.45 } }, ground: [.9, 1.6, -.45], gear: (fig) => handStraps(fig, { from: [[.06, 2.9, .10], [-.06, 2.9, .10]] }),
});
const LOW_BAR = invertedRow.pose(0).arm.world.at;
const HANDLES = [0, LOW_BAR[1] - .022, LOW_BAR[2] - .004];
export const strapInvertedRow = {
  ...invertedRow,
  views: { front: { ...invertedRow.views.front, y: .80, d: 5.6 }, back: { ...invertedRow.views.back, y: .76, d: 5.6 } },
  gear: (fig) => together(rackBar(fig, { at: [0, 1.62, LOW_BAR[2]], half: .58 }), handStraps(fig, { from: [0, 1].map((side) => [side ? -.27 : .27, 1.62, LOW_BAR[2]]) })),
  pose(t) { const pose = invertedRow.pose(t); return { ...pose, arm: { world: { ...pose.arm.world, at: HANDLES, spin: 80 } } }; },
};

// Rings: from hanging to over them.
const RING = 2.05, ringed = { ...still, gear: (fig) => handStraps(fig, { ring: true, from: [[.25, 4.4, 0], [-.25, 4.4, 0]] }) };
const inRings = (shoulder, pitch, x, pole, own) => ({ ...from([RING + shoulder[0], shoulder[1]], pitch, own.spine ?? 0), arm: { at: [x, RING, own.z ?? 0], spin: 90, pole }, ...own, z: undefined, body: { ...from([RING + shoulder[0], shoulder[1]], pitch, own.spine ?? 0).body } });
const RV = { front: { yaw: .72, y: 1.66, d: 7.5 }, back: { yaw: Math.PI - .60, y: 1.66, d: 7.5 } };
const ringHang = inRings([-.590, -.020], -3, .200, [.7, -.4, .5], { neck: -8, leg: legs(-4, 40), girdle: HANGS, heat: .3, breath: 1 });
const ringPull = inRings([-.150, -.165], -26, .210, [.45, -1, -.1], { neck: -2, leg: legs(18, 46), girdle: SET, heat: 1, breath: .2 });
const ringTurn = inRings([.120, -.020], 12, .235, [.35, .10, -1], { neck: 2, leg: legs(34, 50), girdle: [0, .012, .010], heat: 1, breath: .2 });
const ringLow = inRings([.235, .100], 26, .235, [.40, -.05, -1], { neck: -8, leg: legs(22, 56), girdle: [0, .012, .006], heat: .9, breath: .5 });
const ringTop = inRings([.578, .030], 5, .225, [.45, -.2, -1], { neck: -2, leg: legs(4, 44), girdle: [0, -.010, 0], heat: .5, breath: .3 });
export const muscleUp = keyed([[1.05, ringPull], [.50, ringTurn], [.35, ringLow], [1.0, { ...ringTop, heat: .9 }], [.55, ringTop], [1.0, { ...ringLow, heat: .6 }], [.45, { ...ringTurn, heat: .6 }], [.55, { ...ringPull, heat: .6 }], [.90, ringHang], [.45, ringHang]], { ...ringed, views: RV });
const kick = (own, pose) => ({ ...pose, ...own });
export const kippingMuscleUp = keyed([
  [.45, inRings([-.585, .070], 14, .200, [.7, -.4, .5], { neck: -12, leg: legs(-26, 42), girdle: HANGS, heat: .4, breath: 1 })], [.45, inRings([-.545, -.140], -30, .200, [.6, -.6, .3], { neck: -6, leg: legs(62, 22), girdle: [0, .010, 0], heat: .9, breath: .5 })],
  [.42, kick({ leg: legs(58, 26) }, ringPull)], [.30, kick({ leg: legs(40, 44) }, ringTurn)], [.25, ringLow], [.60, { ...ringTop, heat: .9 }], [.50, ringTop], [.80, { ...ringLow, heat: .6 }], [.35, { ...ringTurn, heat: .6 }], [.45, { ...ringPull, heat: .5 }], [.70, ringHang],
], { ...ringed, views: RV });
const DIPS = RING - 1.22, lowered = (posture) => ({ ...posture, body: { ...posture.body, at: [0, posture.body.at[1] - DIPS, posture.body.at[2]] } });
const dipArm = (x, pole) => ({ at: [x, RING - DIPS, 0], spin: 90, pole });
const dipTop = { ...lowered(ringTop), arm: dipArm(.225, [.45, -.2, -1]) }, dipLow = { ...lowered(ringLow), arm: dipArm(.235, [.40, -.05, -1]) };
export const ringDip = keyed([[1.6, { ...dipLow, heat: .7, breath: 1 }], [.15, { ...dipLow, heat: 1, breath: 1 }], [1.15, { ...dipTop, heat: .9, breath: 0 }], [.60, dipTop]], { ...still, views: { front: { yaw: .72, y: 1.14, d: 5.9 }, back: { yaw: Math.PI - .60, y: 1.14, d: 5.9 } }, ground: [.9, 1.0, 0], gear: (fig) => handStraps(fig, { ring: true, from: [[.25, 3.4, 0], [-.25, 3.4, 0]] }) });

// Sitting between two high pulleys: the arms start crossed, palms ahead, and end beside the shoulders, palms facing.
const SEAT = .50, SITS = [SEAT + .092, 0], wideSeat = { body: { at: [0, ...SITS], pitch: -5 }, spine: -4, foot: { x: .26, z: .30, toes: 22, knees: 28 } };
const crossed = (at, spin, pole, own) => ({ arm: { at, spin, pole }, ...own });
const crossUp = crossed([-.090, SITS[0] + 1.012, .160], 0, [1, -.5, .5], { girdle: HANGS, neck: -6, heat: .3, breath: 1 }), crossHalf = crossed([.215, SITS[0] + .820, .270], 40, [1, -.6, .3], { girdle: [0, .010, 0], neck: -3, heat: .8, breath: .5 }), crossDown = crossed([.285, SITS[0] + .490, .110], 90, [.35, -1, -.5], { girdle: SET, neck: 0, heat: 1, breath: 0 });
export const crossedPulldown = keyed([[.62, crossHalf], [.62, crossDown], [.60, crossDown], [.95, { ...crossHalf, heat: .5 }], [.95, crossUp], [.45, crossUp]], {
  base: wideSeat, finish: asOne, views: { back: { yaw: Math.PI - .55, y: 1.10, d: 5.7, up: .3, z: .06 }, front: { yaw: .55, y: 1.10, d: 5.7, up: .2, z: .06 } }, ground: [1.0, 1.1, .1],
  gear: (fig) => together(bench(fig, { top: SEAT, from: -.42, to: .42, across: -.02 }), ...[0, 1].map((side) => cableHandle(fig, { pulley: [side ? .42 : -.42, 2.55, .24], side }))),
});
