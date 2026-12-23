// Kettlebells with the body near the floor: rows, presses on the back, push-ups and getting up.
import { kettlebell, kettlebells, RESTS } from '../gear.js';
import { ON_HIP } from './aim.js';
import { onBall, legTo } from './legs.js';
import { straightBody } from './floor.js';
import { bothWays, keyed } from './keys.js';
import { STANDS, TOP } from './kettle-lifts.js';

const SIZE = .85, REST = [0, 0, 0], BACK = [-.012, 0, -.018];

// Trunk almost level, from the floor to the ribs.
const BENT = { body: { at: [0, .650, -.290], pitch: 70 }, neck: -26, foot: { x: .165, z: -.004, toes: 12, knees: 11 }, bell: 0, plumb: 1, thigh: .4 };
const LOW = { at: [.185, STANDS, .230], pole: [.45, 0, -1], spin: 20 }, HIGH = { rel: [.080, -.185, -.120], pole: [.42, -.10, -1], spin: 78 }, HANG = { at: [.185, .330, .215], pole: [.45, 0, -1], spin: 30 };
const rowViews = { front: { yaw: .95, y: .62, d: 4.7 }, back: { yaw: Math.PI - .80, y: .66, d: 4.7, up: .55 } };
const rowing = (arms, settings) => keyed([[.95, { arm: arms(HIGH), girdle: settings.pair(BACK), heat: 1, breath: .1 }], [.45, { arm: arms(HIGH), girdle: settings.pair(BACK), heat: 1, breath: .1 }], [1.45, { arm: arms(LOW), girdle: settings.pair([.004, 0, .010]), heat: .5, breath: 1 }], [.40, { arm: arms(LOW), girdle: settings.pair([.004, 0, .010]), heat: .5, breath: 1 }]], { base: BENT, views: rowViews, ground: [1.0, 1.0, 0], ...settings });
export const twoKettleRow = rowing((arm) => arm, { pair: (own) => own, gear: (fig) => kettlebells(fig, { size: SIZE }) });
export const oneKettleRow = rowing((arm) => [arm, ON_HIP], { pair: (own) => [own, REST], only: 'left', gear: (fig) => kettlebells(fig, { sides: [0], size: SIZE }) });
const turnRow = (left, right, girdle, own) => ({ arm: [left, right], girdle, ...own });
export const alternateKettleRow = keyed(bothWays([[.80, turnRow(HIGH, HANG, [BACK, REST], { heat: 1, breath: .1 })], [.35, turnRow(HIGH, HANG, [BACK, REST], { heat: 1, breath: .1 })], [1.0, turnRow(HANG, HANG, [REST, REST], { heat: .5, breath: 1 })], [.20, turnRow(HANG, HANG, [REST, REST], { heat: .5, breath: 1 })]]), { base: BENT, views: rowViews, ground: [1.0, 1.0, 0], gear: (fig) => kettlebells(fig, { size: SIZE }) });

// Straight body on the two handles: one pushes the floor while the other one rows.
const TOES = onBall(-.92, 66), PLANK = straightBody(TOES, STANDS + .574), HANDS = PLANK.hips[1] + .505 * Math.sin(PLANK.pitch * Math.PI / 180) + .010;
const FIXED = { at: [.190, STANDS, HANDS], pole: [.6, 0, -1], spin: 84 }, ROWED = { at: [.215, .560, HANDS - .235], pole: [.30, .10, -1], spin: 84 };
const prone = (posture) => ({ body: { at: [posture.shift ?? 0, ...PLANK.hips], pitch: PLANK.pitch }, neck: -10, leg: { ...legTo(PLANK.hips, PLANK.pitch, TOES, 66), toe: 66, out: 9 }, foot: null, ...posture });
export const renegadeRow = keyed(bothWays([[.85, prone({ arm: [ROWED, FIXED], girdle: [BACK, REST], heat: 1, breath: .1 })], [.35, prone({ arm: [ROWED, FIXED], girdle: [BACK, REST], heat: 1, breath: .1 })], [1.05, prone({ arm: [FIXED, FIXED], girdle: [REST, REST], heat: .6, breath: 1 })], [.35, prone({ arm: [FIXED, FIXED], girdle: [REST, REST], heat: .6, breath: 1 })]].map(([seconds, { shift, ...own }]) => [seconds, own])), {
  base: { bell: 0, plumb: 1 }, views: { front: { yaw: .85, y: .36, d: 4.8, up: .75, z: -.08 }, back: { yaw: Math.PI - .85, y: .36, d: 4.8, up: 1.3, z: -.08 } }, ground: [1.2, 2.1, -.10], gear: (fig) => kettlebells(fig, { size: SIZE }),
});

// On the floor: the upper arm stops on it, with the forearm upright.
const GROUND = .106, LYING = { body: { at: [0, GROUND, 0], pitch: -90 }, neck: 2, bell: RESTS, foot: null, leg: { hip: 0, knee: 3, ankle: 24, out: 8 } };
const DOWN = { at: [.375, .372, -.375], pole: [.8, -1, -.6], spin: 78 }, HALF = { at: [.290, .550, -.440], pole: [.8, -1, -.6], spin: 50 }, LOCKED = { at: [.180, GROUND + .580, -.488], pole: [.8, -1, -.6], spin: 22 };
const ALONG = { elbow: 10, raise: 3, out: 26, twist: 100, wrist: 0 };
const floorViews = { front: { yaw: .78, y: .36, d: 4.6, up: 1.75, z: -.02 } }, floorOf = (keys, { arms = (arm) => [arm, ALONG], ...settings } = {}) => keyed([[.75, { arm: arms(keys[1]), girdle: REST, heat: 1, breath: .4 }], [.50, { arm: arms(keys[2]), girdle: [-.004, 0, .010], heat: .7, breath: .1 }], [.50, { arm: arms(keys[2]), girdle: [-.004, 0, .010], heat: .5, breath: .2 }], [.85, { arm: arms(keys[1]), girdle: REST, heat: .5, breath: .8 }], [.70, { arm: arms(keys[0]), girdle: [-.004, 0, -.008], heat: .5, breath: 1 }], [.35, { arm: arms(keys[0]), girdle: [-.004, 0, -.008], heat: .5, breath: 1 }]], { base: LYING, only: 'left', views: floorViews, ground: [1.1, 2.0, 0], gear: (fig) => kettlebells(fig, { sides: [0], size: SIZE }), ...settings });
const STAGES = [DOWN, HALF, LOCKED];
export const kettleFloorPress = floorOf(STAGES, { base: { ...LYING, leg: null, foot: { x: .100, z: .40, toes: 3, knees: 3 } } });
// The knee of that side comes across the body, and the arm goes in over it.
export const longFloorPress = floorOf([DOWN, HALF, { at: [.085, GROUND + .572, -.470], pole: [.8, -1, -.6], spin: 22 }], { base: { ...LYING, body: { at: [0, GROUND + .012, 0], pitch: -90, roll: 0 }, leg: [{ hip: 82, knee: 88, ankle: 6, out: -24 }, { hip: 0, knee: 3, ankle: 24, out: 8 }] } });
// That leg crossed over the other one, and the free arm stretched to the side.
export const legOverPress = floorOf(STAGES, { arms: (arm) => [arm, { elbow: 5, raise: 0, out: 82, twist: 6, wrist: 0 }], base: { ...LYING, leg: [{ hip: 34, knee: 38, ankle: 20, out: -26 }, { hip: 0, knee: 3, ankle: 24, out: 4 }] } });
// Both up; one goes down and comes back while the other one waits.
const G = [-.004, 0, .004], both = (left, right, own) => ({ arm: [left, right], girdle: G, ...own });
export const alternateFloorPress = keyed(bothWays([[.75, both(HALF, LOCKED, { heat: .6, breath: .7 })], [.60, both(DOWN, LOCKED, { heat: .7, breath: 1 })], [.15, both(DOWN, LOCKED, { heat: .9, breath: 1 })], [.50, both(HALF, LOCKED, { heat: 1, breath: .5 })], [.50, both(LOCKED, LOCKED, { heat: .6, breath: .1 })], [.20, both(LOCKED, LOCKED, { heat: .5, breath: .1 })]]), { base: { ...LYING, leg: null, foot: { x: .100, z: .40, toes: 3, knees: 3 } }, views: floorViews, ground: [1.1, 2.0, 0], gear: (fig) => kettlebells(fig, { size: SIZE }) });

// One hand on the bell and the other one on the floor; the push carries the body over it, to change hands.
const FAR = .400, ON_BELL = STANDS + .008, feet = onBall(-.90, 66), palmAt = (x, y, pole) => ({ world: { at: [0, y, .520], width: x, tip: 90, spin: 4, lean: 6, pole } });
const across = (x, height, left, right, own) => { const { pitch, hips } = straightBody(feet, height); return { body: { at: [x, ...hips], pitch }, neck: -9, leg: { ...legTo(hips, pitch, feet, 66), toe: 66, out: 3 }, foot: null, arm: [left, right], ...own }; };
const FLAT = [.8, -.55, -.7], ON_FLOOR = palmAt(FAR, -.010, FLAT), HANDLE = palmAt(.012, ON_BELL, [.8, -.55, -.7]);
export const plyoPushUp = keyed(bothWays([
  [1.05, across(.205, .235, ON_FLOOR, HANDLE, { heat: .8, breath: 1, girdle: [0, 0, -.010] })], [.12, across(.205, .235, ON_FLOOR, HANDLE, { heat: 1, breath: 1, girdle: [0, 0, -.010] })],
  [.42, across(.120, .520, palmAt(.250, .120, FLAT), HANDLE, { heat: 1, breath: .3, girdle: [0, 0, .010] })],
  [.20, across(0, .600, palmAt(.060, .270, FLAT), palmAt(.060, .270, FLAT), { heat: .8, breath: .1, girdle: [0, 0, .010] })],
  [.24, across(-.140, .520, HANDLE, palmAt(.330, .060, FLAT), { heat: .5, breath: .1, girdle: [0, 0, .010] })],
  [.34, across(-.205, .470, HANDLE, ON_FLOOR, { heat: .5, breath: .3, girdle: [0, 0, .010] })], [.35, across(-.205, .470, HANDLE, ON_FLOOR, { heat: .4, breath: .4, girdle: [0, 0, .010] })],
]), {
  views: { front: { yaw: .70, y: .26, d: 4.9, up: .95, z: -.08 }, back: { yaw: Math.PI - .85, y: .26, d: 4.9, up: 1.5, z: -.08 } }, ground: [1.5, 2.1, -.10], gear: (fig) => kettlebell(fig, { at: [0, STANDS - .050 * SIZE, .520], size: SIZE }),
  finish: (pose) => ({ ...pose, open: true }),
});

// From lying to standing with the bell always overhead, and back the same way.
const HIGH_UP = { ...TOP, out: 0, pole: [1, -.6, .5] }, PLANTED = { x: .165, z: .40, toes: 10, knees: 8 }, BLADE = [0, .012, .004];
const stage = ({ hips, pitch, sole, ankle, out = 4, foot = PLANTED, right, ...own }) => ({ body: { at: [own.x ?? 0, ...hips], pitch }, foot: [foot, null], step: { ankle, sole, out }, arm: [{ ...HIGH_UP, spin: own.spin ?? 40 }, right], girdle: [BLADE, REST], twist: own.twist ?? 0, bend: own.bend ?? 0, spine: own.spine ?? 0, neck: own.neck ?? 0, look: own.look ?? 0, heat: own.heat ?? .8, breath: own.breath ?? .5, thigh: [own.thigh ?? .2, .2] });
const SIDEWAYS = [.7, -.2, -1], HEEL = [.055, .805];
const lies = stage({ hips: [.106, 0], pitch: -90, ankle: HEEL, sole: -74, out: 12, right: { at: [.560, .055, -.180], pole: [.6, -1, 0], spin: 4 }, neck: 6, heat: .5, spin: 30 });
const props = stage({ hips: [.104, 0], pitch: -50, spine: 8, twist: -20, bend: -12, ankle: HEEL, sole: -74, out: 12, right: { at: [.430, .055, -.300], pole: SIDEWAYS, spin: 20 }, neck: 6, look: 22, heat: 1 });
const sits = stage({ hips: [.104, 0], pitch: -24, spine: 4, twist: -10, bend: -8, ankle: HEEL, sole: -74, out: 12, right: { at: [.350, .055, -.290], pole: SIDEWAYS, spin: 30 }, neck: -2, look: 20, heat: .8 });
const bridge = stage({ hips: [.285, .050], pitch: -20, twist: -14, bend: -30, ankle: [.110, .330], sole: 10, out: 6, right: { at: [.335, .055, -.145], pole: SIDEWAYS, spin: 40 }, neck: -4, look: 22, heat: 1, thigh: .8 });
const kneels = stage({ hips: [.500, .020], pitch: 4, ankle: [.085, -.380], sole: 62, out: 2, right: { elbow: 14, raise: 8, out: 26, twist: 50 }, neck: -4, heat: .7, thigh: .8 });
// A free arm does not mix with one that has a place: hanging, but told by its place.
const LOOSE = { far: .565, up: 8, out: 20, pole: [.8, 0, -1], spin: 60 };
kneels.arm[1] = LOOSE;
const leaning = stage({ hips: [.430, .000], pitch: 12, twist: -8, bend: -24, ankle: [.080, -.395], sole: 62, out: 2, right: { far: .583, up: 0, out: 6, pole: SIDEWAYS, spin: 50 }, neck: -6, look: 18, heat: 1, thigh: .9 });
const stands = stage({ hips: [.878, .392], pitch: 0, ankle: [.076, .40], sole: 0, out: 6, right: LOOSE, neck: -3, heat: .5 });
const climbs = stage({ hips: [.690, .235], pitch: 14, ankle: [.120, -.200], sole: 52, out: 3, right: LOOSE, neck: -6, heat: 1, thigh: 1 });
// The free foot goes from place to place over the floor, and the leg follows it.
const stepping = (pose, { body, step: { ankle, sole, out } }) => ({ ...pose, leg: [null, { ...legTo(body.at.slice(1), body.pitch, ankle, sole), out }] });
const settings = { finish: stepping, base: { bell: [RESTS, 0] }, only: null, gear: (fig) => kettlebells(fig, { sides: [0], size: SIZE }), views: { front: { yaw: .80, y: .98, d: 6.0, up: .35, z: .16 }, back: { yaw: Math.PI - .70, y: .98, d: 6.0, up: .45, z: .16 } }, ground: [1.3, 1.9, .10] };
export const getUpLunge = keyed([[1.0, props], [.75, sits], [.20, sits], [.75, bridge], [.75, leaning], [.70, kneels], [.20, kneels], [.70, climbs], [.60, stands], [.50, stands], [.65, climbs], [.70, kneels], [.70, leaning], [.75, bridge], [.75, sits], [.90, props], [.75, lies], [.35, lies]], settings);
// Up from a squat, with both feet flat.
const both2 = { ankle: [.076, .40], sole: 0, out: 9 };
const gathers = stage({ hips: [.104, .060], pitch: -14, twist: -10, bend: -8, ...both2, right: { at: [.320, .055, -.180], pole: SIDEWAYS, spin: 34 }, neck: -4, look: 20, heat: .8, thigh: .5 });
const crouches = stage({ hips: [.265, .185], pitch: 20, spine: 6, ...both2, right: { far: .560, up: 40, out: 24, pole: [.8, 0, -1], spin: 60 }, neck: -14, heat: 1, thigh: 1 });
const squats = stage({ hips: [.500, .215], pitch: 22, ...both2, right: { far: .565, up: 30, out: 22, pole: [.8, 0, -1], spin: 60 }, neck: -12, heat: 1, thigh: 1 });
export const getUpSquat = keyed([[1.0, props], [.75, sits], [.70, gathers], [.70, crouches], [.20, crouches], [.60, squats], [.70, stands], [.55, stands], [.80, squats], [.70, crouches], [.70, gathers], [.70, sits], [.90, props], [.75, lies], [.35, lies]], settings);
