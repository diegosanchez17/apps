// The Olympic lifts and their parts: the bar is thrown up by the legs and the body goes under it.
import { barbell, dumbbells, platform, together } from '../gear.js';
import { smithRails } from '../machines.js';
import { keyed, trunkPoint } from './keys.js';
import { DEG } from './timing.js';

const FRONT = { yaw: .80, y: .98, d: 5.8 }, BACK = { yaw: Math.PI - .75, y: .98, d: 5.8 };
const HIGH = { front: { ...FRONT, y: 1.06, d: 6.6 }, back: { ...BACK, y: 1.06, d: 6.6 } }, LOW = { front: { ...FRONT, y: .88, d: 5.2 }, back: { ...BACK, y: .88, d: 5.2 } };
const ARM = .586, SHOULDER = .1659;
const body = (y, z, pitch) => ({ at: [0, y, z], pitch });

// Both hands keep their place on the bar all along, wherever the shoulders go.
// The wrists give a little when the hands are far apart, and that takes some of the reach.
const reachOf = (grip) => (grip > .4 ? .579 : ARM);
const onBar = (grip) => (pose, posture) => {
  const { world } = pose.arm[0], [, y, z] = trunkPoint(posture, [SHOULDER, 1.3984 + posture.girdle[1], -.0006 + posture.girdle[2]]).toArray(), aside = grip - SHOULDER - posture.girdle[0];
  const way = [world.at[1] - y, world.at[2] - z], far = Math.hypot(...way), most = Math.sqrt(reachOf(grip) ** 2 - aside ** 2), k = Math.min(1, most / far);
  return { ...pose, arm: { world: { ...world, at: [0, y + way[0] * k, z + way[1] * k], width: grip, lean: world.lean * .72 } } };
};
const at = (y, z, extra) => ({ at: [.166, y, z], ...extra });
const PULL = { pole: [.8, 0, -1] }, straight = (up) => ({ far: ARM, up, out: 0, ...PULL });

const stood = { x: .125, z: -.004, y: 0, toes: 12, knees: 11, heel: 0 }, landed = { x: .180, z: -.004, y: 0, toes: 22, knees: 30, heel: 0 };
const onToes = { ...stood, heel: 24 }, hop = { ...landed, x: .155, y: .030, heel: 12, toes: 17, knees: 20 };
const ahead = { ...stood, z: .340, toes: 4, knees: 3 }, behind = { ...stood, z: -.410, heel: 42, toes: 4, knees: 4 };
const apart = (k, y = 0) => [{ ...ahead, z: ahead.z * k, y }, { ...behind, z: behind.z * k, y, heel: behind.heel * k }], both = [stood, stood];

// `wide`: with the hands far apart, as in the snatch.
const pulls = (wide) => ({
  floor: { body: wide ? body(.503, -.247, 64) : body(.509, -.260, 57), neck: -24, arm: straight(wide ? -12 : -9), foot: stood, thigh: .9, heat: .6, breath: .9 },
  knee: { body: wide ? body(.690, -.262, 56) : body(.690, -.268, 50), neck: -20, arm: straight(wide ? -8 : -5), foot: stood, thigh: .7, heat: .8, breath: .9 },
  hang: { body: wide ? body(.800, -.180, 36) : body(.805, -.180, 34), neck: -12, arm: straight(wide ? 3 : 4), foot: stood, thigh: .6, heat: .8, breath: .8 },
  jump: { body: body(.955, .020, -5), neck: 0, girdle: [0, .030, 0], arm: straight(14), foot: onToes, thigh: .9, heat: 1, breath: .2 },
  high: { body: body(wide ? .930 : .925, .005, -2), neck: 0, girdle: [0, .034, 0], arm: { far: wide ? .30 : .335, up: wide ? 66 : 42, out: 0, pole: [1, .28, -.25] }, foot: onToes, thigh: .4, heat: 1, breath: .1 },
  still: { body: body(.882, -.012, 1), neck: 0, arm: straight(10), foot: stood, heat: .3, breath: .6 },
});
const SHELF = { rel: [.0, .036, .052], pole: [.05, -.30, 1], cock: 28, from: 0 }, RAISED = [-.004, .012, .010];
const TURN = { far: .235, up: 82, out: 0, pole: [.9, -.7, -.35] };
const racks = {
  under: { body: body(.850, -.030, 3), neck: -2, girdle: [0, .020, 0], arm: TURN, foot: hop, heat: 1, breath: .1, thigh: .4 },
  half: { body: body(.735, -.092, 9), neck: -6, girdle: RAISED, arm: SHELF, foot: landed, heat: .9, breath: .3, thigh: .8 },
  deep: { body: body(.385, -.228, 23), neck: -15, girdle: RAISED, arm: SHELF, foot: landed, heat: 1, breath: .8, thigh: 1 },
  middle: { body: body(.640, -.148, 15), neck: -10, girdle: RAISED, arm: SHELF, foot: landed, heat: 1, breath: .4, thigh: 1 },
  rack: { body: body(.872, -.030, 1), neck: 0, girdle: RAISED, arm: SHELF, foot: landed, heat: .4, breath: .5, thigh: .2 },
};
const down = (p, from) => [[.45, { ...racks.under, body: body(.868, -.030, 2), foot: landed, heat: .4, breath: .6 }], [.45, { ...p.still, heat: .3 }], ...(from === 'hang' ? [[.60, { ...p.hang, heat: .5 }], [.30, { ...p.hang, heat: .5 }]] : [[.50, { ...p.hang, heat: .5 }], ...(from === 'knee' ? [] : [[.42, { ...p.knee, heat: .5 }]]), [.42, p[from]], [.35, p[from]]])];
const up = (p, from) => [...(from === 'floor' ? [[.55, p.knee]] : []), ...(from === 'hang' ? [] : [[.30, p.hang]]), [.24, p.jump], [.18, p.high]];
const CLEAN = .245, SNATCH = .455;
const C = pulls(false), W = pulls(true);
// The same posture with the hands that far apart.
const spread = (grip, posture) => {
  const { arm } = posture, aside = grip - SHOULDER - (posture.girdle?.[0] ?? 0), far = arm.far && Math.min(arm.far, reachOf(grip));
  return { ...posture, arm: arm.rel ? { ...arm, rel: [aside, arm.rel[1], arm.rel[2]] } : arm.at ? { ...arm, at: [grip, arm.at[1], arm.at[2]] } : { ...arm, far, out: Math.asin(aside / far) / DEG } };
};
const lift = (grip, steps, extra = {}) => keyed(steps.map(([seconds, posture]) => [seconds, spread(grip, posture)]), { finish: onBar(grip), views: LOW, ground: [1.1, .9, 0], gear: (fig) => barbell(fig), ...extra });

const squatted = [[.22, racks.under], [.26, racks.half], [.34, racks.deep], [.16, racks.deep], [.60, racks.middle], [.50, racks.rack], [.60, racks.rack]];
const caught = [[.22, racks.under], [.24, racks.half], [.18, racks.half], [.42, racks.rack], [.60, racks.rack]];
export const clean = lift(CLEAN, [...up(C, 'floor'), ...squatted, ...down(C, 'floor')]);
export const powerClean = lift(CLEAN, [...up(C, 'floor'), ...caught, ...down(C, 'floor')]);
export const hangCleanHigh = lift(CLEAN, [...up(C, 'hang'), ...squatted, ...down(C, 'hang')]);
export const hangCleanLow = lift(CLEAN, [...up(C, 'knee'), ...squatted, ...down(C, 'knee')]);
// The plates start and end on two boxes.
const BOX = .205, blocks = (top) => (fig) => together(barbell(fig), ...[-1, 1].map((side) => sideBlock(fig, side, top)));
function sideBlock(fig, side, top) {
  const room = Object.create(fig, { room: { value: fig.room } }), block = platform(room, { top, from: -.17, to: .33, width: .20 });
  fig.room.children.at(-1).position.x = side * .675;
  return block;
}
const heightAt = (grip, posture) => keyed([[1, spread(grip, posture)]], { finish: onBar(grip) }).pose(0).arm.world.at[1] - BOX;
export const cleanFromBlocks = lift(CLEAN, [...up(C, 'knee'), ...squatted, ...down(C, 'knee')], { gear: blocks(heightAt(CLEAN, C.knee)) });
export const powerCleanFromBlocks = lift(CLEAN, [...up(C, 'knee'), ...caught, ...down(C, 'knee')], { gear: blocks(heightAt(CLEAN, C.knee)) });

const inSplit = (posture, y, k = 1, lift = 0) => ({ ...posture, body: body(y, -.020, 2), neck: -2, foot: apart(k, lift) });
const paired = (steps) => steps.map(([seconds, posture]) => [seconds, Array.isArray(posture.foot) ? posture : { ...posture, foot: [posture.foot, posture.foot] }]);
const together_ = (posture) => ({ ...posture, body: body(.882, -.030, 1), foot: both });
export const splitClean = lift(CLEAN, paired([...up(C, 'floor'), [.22, { ...inSplit(racks.under, .830, .5, .030) }], [.26, inSplit(racks.half, .690)], [.40, inSplit(racks.half, .690)], [.36, inSplit(racks.rack, .835, .45, .010)], [.36, together_(racks.rack)], [.55, together_(racks.rack)], [.45, { ...racks.under, body: body(.876, -.030, 2), foot: stood, heat: .4 }], ...down(C, 'floor').slice(1)]), { views: { front: { ...LOW.front, d: 5.4 }, back: { ...LOW.back, d: 5.4 } } });

// Only the pull: a shrug at the top on straight arms, and down again.
const pullOnly = (p) => [[.55, p.knee], [.32, p.hang], [.26, p.jump], [.22, p.jump], [.40, { ...p.still, heat: .4 }], [.55, { ...p.hang, heat: .5 }], [.42, { ...p.knee, heat: .5 }], [.42, p.floor], [.45, p.floor]];
export const cleanPull = lift(CLEAN, pullOnly(C));
export const snatchPull = lift(SNATCH, pullOnly(W));
const shrugged = (p) => { const low = { ...p.hang, body: body(.868, -.075, 14), neck: -5, arm: straight(4), heat: .3, breath: .9 }, high = { ...low, girdle: [0, .056, 0], heat: 1, breath: 0 }; return [[.40, high], [.45, high], [.85, low], [.45, low]]; };
const near = { front: { yaw: .55, y: 1.08, d: 4.7 }, back: { yaw: Math.PI - .5, y: 1.08, d: 4.7 } };
export const cleanShrug = lift(CLEAN, shrugged(C), { views: near });
export const snatchShrug = lift(SNATCH, shrugged(W), { views: near });

// Overhead with straight arms, over the middle of the foot.
const OVER = (y, z, pitch, extra) => ({ body: body(y, z, pitch), neck: -4, girdle: [0, .022, -.004], arm: { far: ARM, up: 180 - pitch * .10, out: 0, pole: [1, -.6, .4] }, foot: landed, heat: .9, breath: .3, thigh: .8, ...extra });
const overs = {
  past: { body: body(.860, -.020, 1), neck: -8, girdle: [0, .024, 0], arm: { far: .330, up: 146, out: 0, pole: [1, -.70, -.10] }, foot: hop, heat: 1, breath: .1, thigh: .4 },
  half: OVER(.745, -.075, 11), deep: OVER(.420, -.196, 27, { heat: 1, breath: .8, thigh: 1 }), middle: OVER(.660, -.115, 17, { thigh: 1 }), top: OVER(.870, .004, 1, { heat: .5, breath: .4, thigh: .2 }),
};
const lowered = [.42, { ...W.high, body: body(.868, -.010, 0), arm: { far: .360, up: 100, out: 0, pole: [1, -.15, -.35] }, foot: landed, girdle: [0, .012, 0], heat: .4, breath: .6 }];
const downW = (from) => [[.40, { ...overs.past, body: body(.868, -.010, 0), foot: landed, heat: .5, breath: .5 }], [.36, lowered[1]], ...down(W, from).slice(1)];
const snatched = [[.22, overs.past], [.26, overs.half], [.34, overs.deep], [.20, overs.deep], [.62, overs.middle], [.52, overs.top], [.65, overs.top]];
const powered = [[.22, overs.past], [.24, overs.half], [.22, overs.half], [.45, overs.top], [.65, overs.top]];
const overhead = { views: HIGH };
export const snatch = lift(SNATCH, [...up(W, 'floor'), ...snatched, ...downW('floor')], overhead);
export const powerSnatch = lift(SNATCH, [...up(W, 'floor'), ...powered, ...downW('floor')], overhead);
export const hangSnatch = lift(SNATCH, [...up(W, 'hang'), ...snatched, ...downW('hang')], overhead);
export const hangSnatchLow = lift(SNATCH, [...up(W, 'knee'), ...snatched, ...downW('knee')], overhead);
export const snatchFromBlocks = lift(SNATCH, [...up(W, 'knee'), ...snatched, ...downW('knee')], { ...overhead, gear: blocks(heightAt(SNATCH, W.knee)) });
export const powerSnatchFromBlocks = lift(SNATCH, [...up(W, 'knee'), ...powered, ...downW('knee')], { ...overhead, gear: blocks(heightAt(SNATCH, W.knee)) });
// Without bending the knees again: the arms finish it.
const tall = { ...overs.top, body: body(.880, -.004, 0), foot: stood };
export const muscleSnatch = lift(SNATCH, [...up(W, 'hang'), [.32, { ...overs.past, body: body(.885, -.012, 0), foot: stood }], [.34, { ...tall, heat: 1 }], [.70, tall], [.42, { ...overs.past, body: body(.880, -.010, 0), foot: stood, heat: .5 }], [.36, { ...lowered[1], body: body(.880, -.010, 0), foot: stood }], ...down(W, 'hang').slice(1)], overhead);
export const barSplitSnatch = lift(SNATCH, paired([...up(W, 'floor'), [.22, inSplit(overs.past, .830, .5, .030)], [.26, inSplit(overs.half, .690)], [.42, inSplit(overs.half, .690)], [.38, inSplit(overs.top, .835, .45, .010)], [.38, tall], [.60, tall], [.42, { ...overs.past, body: body(.880, -.010, 0), foot: stood, heat: .5 }], [.36, { ...lowered[1], body: body(.880, -.010, 0), foot: stood }], ...down(W, 'floor').slice(1)]), overhead);

// From behind the neck: a short push, and down under it.
const NAPE = { rel: [0, .030, -.112], pole: [.55, -1, -.10], cock: -10, from: 0 };
const neckRack = { body: body(.866, .062, 5), neck: -3, girdle: [-.006, .010, -.010], arm: NAPE, foot: landed, heat: .3, breath: .7, thigh: .2 };
const behindUp = { ...overs.past, body: body(.880, .010, 2), arm: { far: .400, up: 183, out: 0, pole: [1, -.7, 0] }, neck: 4, foot: landed };
const balance = (feet) => [[.38, { ...neckRack, body: body(.800, .040, 7), heat: .8, breath: .9, thigh: .7 }], [.22, { ...behindUp, foot: feet, body: body(.890, .020, 1), heat: 1 }], [.24, { ...overs.half, neck: 0 }], [.32, overs.deep], [.30, overs.deep], [.62, overs.middle], [.52, overs.top], [.55, overs.top], [.60, { ...behindUp, body: body(.860, .014, 3), foot: landed, heat: .4 }], [.45, neckRack], [.40, neckRack]];
export const heavingBalance = lift(SNATCH, balance(landed), overhead);
export const snatchBalance = lift(SNATCH, balance(hop), overhead);

// The jerks: straight down, straight up, and under the bar.
const HOLD = .235;
const JERK_RACK = { ...SHELF, pole: [.30, -1, .75] };
const set = { ...racks.rack, body: body(.882, -.030, 1), arm: JERK_RACK, foot: stood, heat: .3, breath: .7 };
const dipped = { ...set, body: body(.790, -.034, 1), heat: .8, breath: .9, thigh: .9 };
const driven = { ...set, body: body(.940, -.018, 0), neck: -9, arm: { far: .210, up: 146, out: 0, pole: [.7, -1, .45] }, foot: onToes, heat: 1, breath: .3, thigh: .9 };
const passing = { ...overs.past, neck: -8, arm: { far: .400, up: 164, out: 0, pole: [.9, -1, .35] } };
const returns = [[.60, { ...passing, body: body(.880, -.014, 0), foot: stood, heat: .4, breath: .7 }], [.45, { ...set, body: body(.850, -.032, 1), heat: .5 }], [.35, set], [.45, set]];
const throws = [[.36, dipped], [.24, driven]];
const jerkTop = [[.44, tall], [.60, tall]];
const splitUp = [[.20, inSplit(passing, .840, .5, .030)], [.24, inSplit(overs.half, .735)], [.42, inSplit(overs.half, .735)], [.38, inSplit(overs.top, .835, .45, .010)], [.36, tall], [.55, tall]];
export const powerJerk = lift(HOLD, [...throws, [.18, { ...passing, foot: hop }], [.22, { ...overs.half, body: body(.775, -.055, 8) }], [.25, { ...overs.half, body: body(.775, -.055, 8) }], ...jerkTop, ...returns], overhead);
export const barSplitJerk = lift(HOLD, paired([...throws, ...splitUp, ...returns]), overhead);
export const squatJerk = lift(HOLD, [...throws, [.18, { ...passing, foot: hop }], [.24, overs.half], [.34, overs.deep], [.25, overs.deep], [.62, overs.middle], ...jerkTop, ...returns], overhead);
// Starts with the feet a little apart: the back one stays and only the front one goes on ahead.
const narrow = [{ ...stood, z: .110 }, { ...stood, z: -.250, heel: 26 }], full = [{ ...ahead, z: .400 }, { ...stood, z: -.250, heel: 40 }], onItsWay = [{ ...ahead, z: .270, y: .035 }, { ...stood, z: -.250, heel: 34 }];
const started = (posture, y, z = -.075) => ({ ...posture, body: body(y, z, 1), foot: narrow });
export const jerkBalance = lift(HOLD, [[.36, started(dipped, .775)], [.24, { ...started(driven, .885), foot: narrow }], [.20, { ...passing, body: body(.835, -.020, 1), foot: onItsWay }], [.24, { ...overs.half, body: body(.755, .055, 2), foot: full }], [.50, { ...overs.half, body: body(.755, .055, 2), foot: full }], [.42, { ...overs.top, body: body(.830, -.010, 1), foot: onItsWay }], [.36, started(overs.top, .866)], [.45, started(overs.top, .866)], [.60, { ...started(passing, .866), heat: .4 }], [.45, started(set, .862)], [.40, started(set, .862)]], overhead);
export const jerkDip = lift(HOLD, [[.55, dipped], [.12, dipped], [.50, { ...set, heat: .6, breath: .2 }], [.70, set]], { views: LOW });
export const cleanAndJerkBar = lift(CLEAN, paired([...up(C, 'floor'), [.22, racks.under], [.26, racks.half], [.34, racks.deep], [.12, racks.deep], [.60, racks.middle], [.50, { ...set, heat: .6 }], [.45, set], ...throws, ...splitUp, ...returns.slice(0, 3), [.42, { ...racks.under, body: body(.876, -.030, 2), foot: stood, heat: .4 }], ...down(C, 'floor').slice(1)]), overhead);
export const cleanAndPress = lift(CLEAN, [...up(C, 'floor'), [.22, { ...racks.under, foot: stood }], [.24, { ...racks.half, body: body(.810, -.060, 5), foot: stood }], [.38, { ...set, heat: .6 }], [.35, set], [.55, { ...passing, body: body(.880, -.022, -2), foot: stood, heat: 1 }], [.45, { ...tall, heat: .9 }], [.55, tall], ...returns.slice(0, 1), [.45, set], [.30, set], [.42, { ...racks.under, body: body(.876, -.030, 2), foot: stood, heat: .4 }], ...down(C, 'floor').slice(1)], overhead);

// From the scarecrow, with the upper arms level and the forearms hanging, the elbows go round the bar.
const SCARE = { ...set, neck: 0, girdle: [0, .014, 0], arm: { far: .300, up: 38, out: 0, pole: [1, .52, -.10] }, heat: .5, breath: .8 };
export const rackDelivery = lift(.255, [[.42, { ...set, girdle: [0, .018, 0], arm: TURN, heat: 1, breath: .4 }], [.36, { ...set, arm: SHELF, heat: .9, breath: .1 }], [.70, { ...set, arm: SHELF, heat: .6 }], [.55, { ...set, girdle: [0, .018, 0], arm: TURN, heat: .5 }], [.50, SCARE], [.60, SCARE]], { views: near });

// On rails: the bar goes straight up and the body goes round it.
const RAIL = .070, railed = (posture) => posture, smithHang = { ...C.hang, body: body(.770, -.215, 40), arm: { ...at(.592, RAIL), ...PULL } };
const onRail = (y, posture, extra = {}) => { const { rel, far, up: angle, out, at: point, ...own } = posture.arm; return railed({ ...posture, ...extra, arm: { ...own, at: [.166, y, RAIL] } }); };
export const smithHangClean = lift(.295, [
  [.30, onRail(.926, C.jump, { body: body(.950, -.012, -3), girdle: [0, .034, 0] })], [.20, onRail(1.130, C.high, { body: body(.925, -.020, 0) })], [.24, onRail(1.330, racks.under, { body: body(.852, -.050, 3) })], [.24, onRail(1.295, racks.half, { body: body(.762, -.070, 7) })], [.20, onRail(1.295, racks.half, { body: body(.762, -.070, 7) })], [.42, onRail(1.418, racks.rack, { body: body(.872, .004, 1) })], [.60, onRail(1.418, racks.rack, { body: body(.872, .004, 1) })],
  [.28, onRail(1.335, racks.under, { body: body(.856, -.044, 2), foot: landed, heat: .4 })], [.30, onRail(1.150, racks.under, { body: body(.868, -.024, 2), foot: landed, heat: .4 })], [.45, onRail(.822, C.still, { body: body(.882, -.012, 1) })], [.60, smithHang], [.35, smithHang],
], { gear: (fig) => together(barbell(fig), smithRails(fig, { z: RAIL })) });

// A dumbbell in each hand, palms facing each other.
const SIDE = { spin: 90 }, freely = (posture, arm) => ({ ...posture, arm: { ...arm, ...SIDE } });
const bent = { ...C.floor, body: body(.465, -.240, 58), foot: { ...stood, x: .130 } }, LOWEST = { at: [.250, .200, .060], pole: [.8, 0, -1] }, HANG = (up) => ({ far: ARM, up, out: 8, pole: [.8, 0, -1] });
const SHOULDERED = { rel: [.030, .030, .110], pole: [.15, -.85, 1], from: 0, cock: 0 };
export const dumbbellClean = keyed([
  [.55, freely({ ...C.hang, body: body(.770, -.150, 32) }, HANG(2))], [.24, freely(C.jump, HANG(6))], [.20, freely({ ...C.high, body: body(.925, .002, -1) }, { far: .390, up: 30, out: 6, pole: [.8, .10, -1] })], [.24, freely({ ...racks.half, body: body(.770, -.080, 8) }, SHOULDERED)], [.20, freely({ ...racks.half, body: body(.770, -.080, 8) }, SHOULDERED)], [.42, freely(racks.rack, SHOULDERED)], [.55, freely(racks.rack, SHOULDERED)],
  [.45, freely({ ...C.still, body: body(.872, -.012, 1), foot: landed }, { far: .390, up: 34, out: 6, pole: [.6, -.4, -1] })], [.40, freely(C.still, HANG(4))], [.80, freely(bent, LOWEST)], [.35, freely(bent, LOWEST)],
], { views: LOW, ground: [1.0, .8, 0], gear: dumbbells });
