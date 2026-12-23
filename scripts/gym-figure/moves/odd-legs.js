// Squats, lunges and calf raises that jump, stand on something or hold the bar in an odd place.
import { barbell, bench, dipBelt, platform, rackBar, together } from '../gear.js';
import { balanceBoard, barStraps, floorDumbbell, floorPlate, footStraps, hangingRope, ROLLER, turnedBar } from '../gear-more.js';
import { rackPins, smithRails } from '../machines.js';
import { frontSquat } from './front-squat.js';
import { goodMorning } from './hinge.js';
import { bothWays, keyed } from './keys.js';
import { onAnkles } from './legs.js';
import { DEG, mix, track } from './timing.js';
import { fromHips } from './trunk.js';

const BAR = [0, 1.427, -.106], onBack = (fig) => barbell(fig, { parent: fig.chest, at: BAR });
const HELD = { arm: { bar: { at: BAR, width: .34, tip: -8, pole: [.35, -1, -.40] } }, girdle: [-.006, .010, -.010] };
const FOLDED = { arm: [.010, -.022].map((high) => ({ bar: { at: [0, 1.318 + high, .165], width: -.085, tip: 30, lean: -62, spin: 20, pole: [.8, -1, .3] } })), girdle: [0, 0, .012] };
const VIEWS = { front: { yaw: .80, y: .95, d: 5.6 }, back: { yaw: Math.PI - .75, y: .95, d: 5.6 } };
// Hips that leave a bar on the back over a depth, for a height and a lean.
const under = (y, pitch, over = .020) => ({ at: [0, y, over - (.534 * Math.sin(pitch * DEG) - .105 * Math.cos(pitch * DEG))], pitch });

// The bar stays on the front of the shoulders on its own, with the arms straight ahead.
export const frankenstein = {
  ...frontSquat,
  pose(t) {
    const pose = frontSquat.pose(t);
    return { ...pose, open: true, arm: { elbow: 5, raise: 92 + pose.tilt + pose.spine, out: -5, twist: 160 }, girdle: [-.006, .010, .018] };
  },
};

const flat = { x: .185, z: -.004, y: 0, toes: 16, knees: 18, heel: 0 };
const jumping = (hold, steps, gear) => keyed(steps, { base: { ...hold, foot: flat }, views: VIEWS, ground: [.9, .9, 0], gear });
const leap = (over) => [
  [.24, { body: under(.985, 2, over), foot: { ...flat, heel: 40, knees: 8 }, thigh: 1, heat: 1, breath: .3 }],
  [.20, { body: under(1.110, 1, over), foot: { ...flat, y: .165, heel: 44, knees: 8 }, thigh: .4, heat: .6, breath: .1 }],
  [.20, { body: under(.955, 3, over), foot: { ...flat, heel: 26, knees: 10 }, thigh: .4, heat: .5, breath: .1 }],
];
const quarter = { body: under(.660, 24), neck: -14, thigh: 1, heat: .9, breath: 1 }, softly = { body: under(.740, 19), neck: -10, thigh: .8, heat: .8, breath: .5 }, risen = { body: under(.880, 3), neck: -2, heat: .3, breath: .6 };
export const barJump = jumping(HELD, [[.60, quarter], ...leap(.020), [.26, softly], [.50, risen], [.45, risen]], onBack);
const sunk = { body: { at: [0, .500, -.155], pitch: 27 }, neck: -14, thigh: 1, heat: .9, breath: 1 }, free = (steps) => steps.map(([seconds, own]) => [seconds, { ...own, body: { ...own.body, at: [0, own.body.at[1], -.004] } }]);
export const freeJump = jumping(FOLDED, [...free(leap()), [.42, sunk], [.08, sunk]], () => ({ show() {} }));

// From sitting on the heels to standing on the feet; back down one knee at a time.
const KNEE = -.25, shinned = { y: .060, z: KNEE - .395, sole: 152, out: 3, toe: 0 }, planted = { y: .075, z: .060, sole: 0, out: 5, toe: 0 };
const folded = (angle, pitch) => ({ at: [0, .055 + .423 * Math.sin(angle * DEG), KNEE - .423 * Math.cos(angle * DEG)], pitch });
const upright = { body: folded(90, 4), neck: 0, legs: [shinned, shinned], heat: .4, breath: .5, thigh: .2 }, standing = { body: { at: [0, .872, .075], pitch: 4 }, neck: 0, legs: [planted, planted], heat: .3, breath: .4, thigh: .2 };
export const kneelingJump = keyed([
  [.95, { ...upright, body: folded(28, 38), neck: -20, heat: .6, breath: 1 }], [.12, { ...upright, body: folded(28, 38), neck: -20, heat: .8, breath: 1 }],
  [.30, { ...upright, body: folded(84, 8), heat: 1, breath: .6, thigh: 1 }], [.20, { body: { at: [0, .625, -.130], pitch: 17 }, neck: -8, legs: [{ ...shinned, y: .165, z: -.300, sole: 62 }, { ...shinned, y: .165, z: -.300, sole: 62 }], heat: 1, breath: .4, thigh: .8 }],
  [.22, { body: { at: [0, .500, -.090], pitch: 29 }, neck: -14, legs: [planted, planted], heat: .9, breath: .6, thigh: 1 }], [.12, { body: { at: [0, .490, -.095], pitch: 29 }, neck: -14, legs: [planted, planted], heat: 1, breath: .7, thigh: 1 }],
  [.85, standing], [.45, standing],
  [.50, { body: { at: [0, .780, -.030], pitch: 7 }, neck: -3, legs: [{ ...shinned, y: .135, z: -.440, sole: 50, toe: 40 }, planted], heat: .5, breath: .7, thigh: .6 }],
  [.55, { body: { at: [0, .482, KNEE + .01], pitch: 5 }, neck: -2, legs: [{ ...shinned, y: .100, sole: 116, toe: 40 }, planted], heat: .5, breath: .9, thigh: .6 }],
  [.35, { body: { at: [0, .480, KNEE + .005], pitch: 5 }, neck: -2, legs: [shinned, { ...shinned, y: .165, z: -.260, sole: 62 }], heat: .4, breath: .8, thigh: .4 }],
  [.35, upright], [.30, upright],
], { base: { ...HELD, foot: null }, finish: onAnkles, views: { front: { yaw: .95, y: .88, d: 5.6, z: -.18 }, back: { yaw: Math.PI - .85, y: .88, d: 5.6, z: -.18 } }, ground: [.9, 1.4, -.18], gear: onBack });

// Wide, one foot on a plate; then a step across, and the other foot takes the plate.
const DISC = .038, WIDE = .46, on = { x: 0, z: -.004, y: DISC, toes: 26, knees: 30, heel: 0 }, off = { ...on, x: WIDE, y: 0 };
const atSide = (x, y, pitch) => { const body = under(y, pitch); return { ...body, at: [x, y, body.at[2]] }; };
const SIDE = -WIDE / 2, wideUp = { body: atSide(SIDE, .860, 5), neck: -2, foot: [on, off], thigh: .2, heat: .3, breath: .5 }, wideDown = { ...wideUp, body: atSide(SIDE, .455, 32), neck: -18, thigh: 1, heat: 1, breath: 1 };
export const plateMovers = keyed(bothWays([
  [1.45, wideDown], [.12, wideDown], [1.15, { ...wideUp, heat: .6, breath: .1 }],
  [.34, { ...wideUp, body: atSide(SIDE + .05, .845, 5), foot: [{ ...on, x: .24, y: .11, heel: 12 }, off] }], [.32, { ...wideUp, body: atSide(0, .780, 6), foot: [off, off] }],
  [.34, { ...wideUp, body: atSide(-SIDE - .05, .845, 5), foot: [off, { ...on, x: .24, y: .12, heel: 12 }] }], [.32, { ...wideUp, body: atSide(-SIDE, .860, 5), foot: [off, on] }],
]), { base: HELD, views: { front: { yaw: .30, y: .92, d: 6.0 }, back: { yaw: Math.PI - .30, y: .92, d: 6.0 } }, ground: [1.5, .8, 0], gear: (fig) => together(onBack(fig), floorPlate(fig, { at: [0, .055] })) });

// Astride the bar: one hand ahead and the other one behind.
const ASTRIDE = { x: .235, z: -.004, y: 0, toes: 30, knees: 34, heel: 0 }, handsAt = (y, z) => [[y, z - .165], [y, z + .165]].map(([h, d]) => ({ at: [0, h, d], palm: [-1, 0, 0], pole: [.9, .2, -.5] }));
const jefferson = (body, y, z, own) => ({ body, arm: handsAt(y, z), girdle: [-.010, -.022, 0], lift: { y, z }, ...own });
const JUP = jefferson({ at: [0, .845, -.030], pitch: 15 }, .775, .100, { neck: -8, heat: .4, breath: .4, thigh: .2 }), JLOW = jefferson({ at: [0, .480, -.130], pitch: 20 }, .402, .050, { neck: -12, heat: 1, breath: 1, thigh: 1 });
const lifted = (along) => (pose, { lift }) => ({ ...pose, free: { at: [lift.x ?? 0, lift.y, lift.z], along } });
export const jeffersonSquat = keyed([[1.75, JLOW], [.15, JLOW], [1.35, { ...JUP, heat: .7 }], [.70, JUP]], { base: { foot: ASTRIDE }, finish: lifted([0, 0, 1]), views: { front: { yaw: .55, y: .86, d: 5.4, z: .05 }, back: { yaw: Math.PI - .55, y: .86, d: 5.4, z: .05 } }, ground: [.9, 1.1, .05], gear: turnedBar });
// Beside the bar, held like a suitcase.
const LOW = .212, case_ = (x, y, z, up) => [{ at: [x, y, z], spin: 90, pole: [.8, 0, -1] }, { elbow: 16, raise: 4 + up, out: 12, twist: 80 }];
const suitcase = (body, x, y, z, up, own) => ({ body, arm: case_(x, y, z, up), lift: { x, y, z }, ...own });
const SUP = suitcase({ at: [0, .876, -.010], pitch: 2, roll: 1 }, .262, .801, .030, 0, { neck: 0, heat: .4, breath: .3, thigh: .2 }), SLOW = suitcase({ at: [0, .478, -.245], pitch: 50, roll: 7 }, .335, LOW, .110, 40, { neck: -20, heat: .8, breath: 1, thigh: 1 });
export const sideDeadlift = keyed([[1.30, { ...SUP, heat: 1 }], [.70, SUP], [1.65, SLOW], [.45, SLOW]], { base: { foot: { x: .125, z: -.004, y: 0, toes: 9, knees: 9, heel: 0 } }, only: 'left', finish: lifted([0, 0, 1]), views: { front: { yaw: .62, y: .84, d: 5.2, x: .08, z: .05 }, back: { yaw: Math.PI - .62, y: .84, d: 5.2, x: .08, z: .05 } }, ground: [.9, 1.1, .05], gear: turnedBar });

// Both feet on a low platform; one steps back down to the floor until its knee touches it.
const STEP = .11, still = { x: .100, z: -.004, y: STEP, toes: 6, knees: 5, heel: 0 }, back = (z, y, heel) => ({ ...still, z, y, heel });
const ready = { body: { at: [0, .882 + STEP, .060], pitch: 4 }, neck: -2, foot: [still, still], thigh: [.2, .2], heat: .3, breath: .5 };
const kneeled = { body: { at: [0, .505, -.400], pitch: 11 }, neck: -6, foot: [still, back(-.748, 0, 58)], thigh: [1, .4], heat: 1, breath: 1 }, reached = { ...kneeled, body: { at: [0, .790, -.215], pitch: 9 }, foot: [still, back(-.735, 0, 44)], thigh: [.7, .3], heat: .7 }, floating = { ...ready, body: { at: [0, .945, -.030], pitch: 7 }, foot: [still, back(-.370, STEP + .06, 26)], thigh: [.5, .2], heat: .5 };
export const elevatedLunge = keyed(bothWays([[.45, floating], [.36, reached], [.85, kneeled], [.55, kneeled], [.75, reached], [.38, { ...floating, heat: .8, breath: .2 }], [.42, ready], [.35, ready]]), {
  base: HELD, views: { front: { yaw: .95, y: .94, d: 5.7, z: -.24 }, back: { yaw: Math.PI - .80, y: .94, d: 5.7, z: -.24 } }, ground: [.8, 1.3, -.28], gear: (fig) => together(platform(fig, { top: STEP, from: -.13, to: .25, width: .62 }), onBack(fig)),
});

// On rails: down on one leg ahead, a jump, and the feet change places in the air.
const lead = { x: .095, z: .300, y: 0, toes: 5, knees: 5, heel: 0 }, trail = { ...lead, z: -.400, heel: 56 }, railed = (y) => ({ body: under(y, 4, 0) });
export const lungeSprint = keyed(bothWays([
  [.32, { ...railed(.835), neck: -2, foot: [{ ...lead, heel: 16 }, { ...trail, heel: 62 }], thigh: [1, .4], heat: 1, breath: .3 }], [.20, { ...railed(.965), neck: -2, foot: [{ ...lead, z: -.05, y: .110, heel: 34 }, { ...lead, z: -.05, y: .110, heel: 34 }], thigh: [.3, .3], heat: .6, breath: .1 }],
  [.20, { ...railed(.800), neck: -2, foot: [{ ...trail, heel: 48 }, lead], thigh: [.3, .6], heat: .6, breath: .2 }], [.42, { ...railed(.520), neck: -2, foot: [trail, lead], thigh: [.4, 1], heat: .9, breath: 1 }], [.10, { ...railed(.520), neck: -2, foot: [trail, lead], thigh: [.4, 1], heat: 1, breath: 1 }],
]), { base: HELD, views: { front: { yaw: .95, y: .96, d: 5.8, z: -.04 }, back: { yaw: Math.PI - .85, y: .96, d: 5.8, z: -.04 } }, ground: [.9, 1.2, -.05], gear: (fig) => together(onBack(fig), smithRails(fig, { z: 0 })) });

// One leg, with the foot ahead of the bar and the other leg stretched in the air.
const oneLeg = (y, pitch, hip, own) => ({ body: { ...under(y, pitch, 0), at: [.050, y, under(y, pitch, 0).at[2]] }, leg: [null, { hip, knee: 6, ankle: 0, out: -2 }], neck: -pitch * .6, ...own });
const pistolUp = oneLeg(.862, 3, 34, { heat: .4, breath: .3, thigh: [.2, .2] }), pistolDown = oneLeg(.430, 15, 101, { heat: 1, breath: 1, thigh: [1, .3] });
export const smithPistol = keyed([[1.80, pistolDown], [.25, pistolDown], [1.45, { ...pistolUp, heat: .8 }], [.60, pistolUp]], { base: { ...HELD, foot: [{ x: .070, z: .230, toes: 6, knees: 7 }, null] }, only: 'left', views: { front: { yaw: 1.0, y: .94, d: 5.6, z: .14 }, back: { yaw: Math.PI - .85, y: .94, d: 5.6, z: .14 } }, ground: [.8, 1.2, .18], gear: (fig) => together(onBack(fig), smithRails(fig, { z: 0 })) });

// Good mornings that start from the bottom, where the bar rests.
const BOTTOM = 2.08, bent = goodMorning.pose(BOTTOM), RESTS = (() => { const [y, z] = fromHips([BAR[1], BAR[2]], bent.body.pitch, bent.spine); return [bent.body.at[1] + y, bent.body.at[2] + z]; })();
const fromBottom = (gear, views) => ({ ...goodMorning, views, gear: (fig) => together(onBack(fig), gear(fig)), pose: (t) => goodMorning.pose((t + BOTTOM) % goodMorning.total) });
const tallViews = { front: { yaw: .95, y: .98, d: 5.8, z: .12 }, back: { yaw: Math.PI - .85, y: .98, d: 5.8, z: .12 } };
export const pinGoodMorning = fromBottom((fig) => rackPins(fig, { y: RESTS[0], z: RESTS[1] }), tallViews);
export const hangingGoodMorning = fromBottom((fig) => barStraps(fig, { at: BAR }), tallViews);

// On two benches, with the weight hanging from the waist between them.
const TOP = .43, apart = { x: .260, z: -.004, y: TOP, toes: 14, knees: 16, heel: 0 };
const sides = (raise) => ({ elbow: 10, raise, out: 13, twist: 80 });
const beltUp = { body: { at: [0, .872 + TOP, -.006], pitch: 1 }, neck: 0, arm: sides(2), heat: .3, breath: .4, thigh: .1 }, beltDown = { body: { at: [0, .470 + TOP, -.185], pitch: 27 }, neck: -14, arm: sides(26), heat: 1, breath: 1, thigh: 1 };
export const beltSquat = keyed([[1.75, beltDown], [.15, beltDown], [1.35, { ...beltUp, heat: .8 }], [.70, beltUp]], { base: { foot: apart }, views: { front: { yaw: .70, y: 1.12, d: 6.0 }, back: { yaw: Math.PI - .65, y: 1.12, d: 6.0 } }, ground: [1.1, 1.2, 0], gear: (fig) => together(...[-1, 1].map((side) => bench(fig, { top: TOP, from: -.55, to: .55, x: side * .275 })), dipBelt(fig)) });

// The back foot in a strap.
const HUNG = { x: .090, z: -.640, y: .400, toes: 0, knees: 0, heel: 150 }, FRONT = { x: .090, z: .200, y: 0, toes: 5, knees: 5, heel: 0 }, hips = { arm: { bar: { at: [0, 1.045, .030], width: .205, tip: 128, lean: -58, spin: 40, pole: [1, -.1, -.45] } } };
const strapUp = { body: { at: [0, .835, .075], pitch: 5 }, neck: -2, heat: .3, breath: .3, thigh: [.2, 0] }, strapDown = { body: { at: [0, .470, -.095], pitch: 14 }, neck: -8, heat: 1, breath: 1, thigh: [1, .2] };
export const strapSplitSquat = keyed([[1.65, strapDown], [.15, strapDown], [1.25, { ...strapUp, heat: .8 }], [.60, strapUp]], { base: { ...hips, foot: [FRONT, HUNG] }, only: 'left', views: { front: { yaw: .95, y: .90, d: 5.4, z: -.14 }, back: { yaw: Math.PI - .85, y: .90, d: 5.4, z: -.14 } }, ground: [.8, 1.3, -.10], gear: (fig) => footStraps(fig, { from: [[.09, 2.9, -.80], [-.09, 2.9, -.80]], sides: [1] }) });

// On a high box on one leg, the other one hanging beside it; both hands on a rope from above.
const BOX = .50, ROPE = [.110, .400], hold = (y, side) => ({ at: [side ? -ROPE[0] : ROPE[0], y, ROPE[1]], spin: 90, pole: [.7, -1, -.2] });
const boxArms = [hold(1.70, 0), hold(1.60, 1)], boxed = (y, z, pitch, own) => ({ body: { at: [.105, y + BOX, z], pitch }, neck: -pitch * .5, arm: boxArms, leg: [null, { hip: pitch + 6, knee: 12, ankle: 18, out: 6 }], ...own });
const boxUp = boxed(.876, -.006, 2, { heat: .4, breath: .3, thigh: [.2, 0] }), boxDown = boxed(.500, -.150, 25, { heat: 1, breath: 1, thigh: [1, 0] });
export const highBoxSquat = keyed([[1.60, boxDown], [.12, boxDown], [1.30, { ...boxUp, heat: .8 }], [.55, boxUp]], { base: { foot: [{ x: .185, z: -.004, y: BOX, toes: 8, knees: 9, heel: 0 }, null] }, only: 'left', views: { front: { yaw: .75, y: 1.18, d: 6.2, x: .08 }, back: { yaw: Math.PI - .75, y: 1.18, d: 6.2, x: .08 } }, ground: [.9, 1.0, .05], gear: (fig) => { const box = platform(fig, { top: BOX, from: -.18, to: .28, width: .30 }); fig.room.children.at(-1).position.x = .225; return together(box, hangingRope(fig, { at: ROPE, from: 3.4, to: 1.38, radius: .012 })); } });

// Up on the balls of the feet, and then back on the heels with the toes up.
const LEG = .8135, SOLE = .26;
const tipToe = track([[.95, 1, .95], [.95, 1], [1.10, 0, 1.03], [3.55, 0]]), heelsOnly = track([[3.30, 0], [.85, 1, .95], [.90, 1], [.95, 0, 1.03], [.55, 0]]);
const rockEffort = track([[.8, .9], [1.0, 1], [1.2, .3], [.4, .2], [.8, .5], [.9, .5], [1.45, .1]]), rockAir = track([[.95, 0], [.85, 0], [1.3, 1], [.2, 1], [.85, 0], [.85, 0], [1.55, 1]]);
// Standing with the feet turned `heel` degrees: over the ball when positive, over the heel when negative.
const calves = ({ x = .125, y = 0, z = 0, heel, knees = 8, toes = 9, pitch = 3, over = .035 }) => {
  const up = heel >= 0, a = Math.abs(heel) * DEG, high = up ? .020 + .055 * Math.cos(a) + .112 * Math.sin(a) : .075 * Math.cos(a) + .045 * Math.sin(a), away = up ? .112 + .055 * Math.sin(a) - .112 * Math.cos(a) : -.045 + .045 * Math.cos(a) - .075 * Math.sin(a);
  const ankle = [y + high, z + away], hip = z + over;
  return { body: { at: [0, ankle[0] + Math.sqrt(LEG ** 2 - (hip - ankle[1]) ** 2 - (x - .08) ** 2), hip], pitch }, foot: up ? { x, y, z, toes, knees, heel, ball: true } : { x, y: y + SOLE * Math.sin(a) - .002, z: ankle[1] - (.17 - .17 * Math.cos(a) - .075 * Math.sin(a)) * 1 , toes, knees, heel } };
};
export const rockingCalf = {
  total: tipToe.total,
  views: { back: { yaw: Math.PI - .60, y: .94, d: 5.4 }, front: { yaw: .95, y: .94, d: 5.4 } },
  gear: onBack,
  pose: (t) => ({ ...calves({ heel: tipToe.at(t) > 0 ? 36 * tipToe.at(t) : -17 * heelsOnly.at(t) }), ...HELD, breath: rockAir.at(t), heat: rockEffort.at(t) }),
};
// Heels on a platform with the rest of the foot past its edge: the toes go up and down.
const lift = track([[1.05, 1, .95], [1, 1], [1.45, 0, 1.05], [.45, 0]]), liftEffort = track([[.7, .85], [.35, 1], [1, 1], [1.45, .4], [.45, .3]]), liftAir = track([[1.05, 0], [.9, 0], [1.55, 1], [.45, .9]]);
const STAGE = .12;
export const smithReverseCalf = {
  total: lift.total,
  views: { front: { yaw: 1.0, y: 1.0, d: 5.6 }, back: { yaw: Math.PI - .70, y: 1.0, d: 5.6 } },
  gear: (fig) => together(platform(fig, { top: STAGE, from: -.34, to: .020, width: .62 }), onBack(fig), smithRails(fig, { z: -.035 })),
  pose(t) {
    // The heel is what stays: the foot turns over it, both ways.
    const a = mix(-22, 24, lift.at(t)) * DEG, ankle = [STAGE + .075 * Math.cos(a) + .045 * Math.sin(a), -.045 + .045 * Math.cos(a) - .075 * Math.sin(a)], toe = [ankle[0] - .075 * Math.cos(a) + .17 * Math.sin(a), ankle[1] + .075 * Math.sin(a) + .17 * Math.cos(a)];
    const pitch = 2, hip = .036, high = ankle[0] + Math.sqrt(.8125 ** 2 - (hip - ankle[1]) ** 2);
    return { body: { at: [0, high, hip], pitch }, ...HELD, foot: { x: .120, y: toe[0], z: toe[1] - .17, toes: 0, knees: 5, heel: -a / DEG }, breath: liftAir.at(t), heat: liftEffort.at(t) };
  },
};
// On the handle of a dumbbell, which rolls a little under the feet.
const HANDLE = ROLLER - .004 + .0165, RAIL = [1.17, .43];
export const dumbbellRollCalf = {
  total: lift.total,
  views: { back: { yaw: Math.PI - .70, y: .94, d: 5.4, z: .12 }, front: { yaw: 1.05, y: .94, d: 5.4, z: .12 } },
  ground: [.8, .9, .15],
  gear: (fig) => together(floorDumbbell(fig, { z: .108 }), rackBar(fig, { at: [0, ...RAIL], half: .46 })),
  pose(t) {
    const k = lift.at(t), heel = mix(-16, 34, k), roll = mix(.018, -.018, k), a = heel * DEG, y = HANDLE, z = roll;
    const ankle = [y + .020 + .055 * Math.cos(a) + .112 * Math.sin(a), z + .112 + .055 * Math.sin(a) - .112 * Math.cos(a)], hip = .040;
    return { body: { at: [0, ankle[0] + Math.sqrt(.8130 ** 2 - (hip - ankle[1]) ** 2), hip], pitch: 2 }, arm: { world: { at: [0, ...RAIL], width: .200, tip: 78, pole: [.6, -1, -.5] } }, foot: { x: .090, y, z, toes: 3, knees: 4, heel, ball: true }, roll, breath: liftAir.at(t), heat: liftEffort.at(t) };
  },
};
// Knees a little bent, the board tips to one side and to the other and the body puts it right.
const SWAY = 6.4, DECK = .125, wave = (t, n, shift = 0) => Math.sin((n * t / SWAY + shift) * 2 * Math.PI);
export const balancing = {
  total: SWAY,
  views: { back: { yaw: Math.PI - .50, y: .94, d: 5.2 }, front: { yaw: .50, y: .94, d: 5.2 } },
  gear: (fig) => balanceBoard(fig, { top: DECK }),
  pose(t) {
    const tip = 3.6 * wave(t, 2) + 1.8 * wave(t, 3, .2), lean = 2.2 * wave(t, 2, -.10) + 1.1 * wave(t, 3, .1), high = Math.tan(tip * DEG) * .215;
    const arm = (side) => ({ elbow: 14, raise: 10 + 4 * wave(t, 2, side * .5 + .1), out: 44 + (side ? 1 : -1) * 3.2 * tip, twist: 40 });
    return {
      open: true, body: { at: [-.004 * lean, .800 + DECK, -.040], pitch: 9, roll: -lean }, bend: lean * 1.5, neck: -3, arm: [arm(0), arm(1)],
      foot: [{ x: .215, z: 0, y: DECK - high, toes: 10, knees: 12, heel: .01 }, { x: .215, z: 0, y: DECK + high, toes: 10, knees: 12, heel: .01 }],
      breath: .5 + .5 * wave(t, 2, .3), heat: .7 + .3 * wave(t, 3),
    };
  },
};
