// Kettlebell presses, standing and sitting on the floor, and the ones that go round the head.
import { kettlebells, RESTS, sharedBell } from '../gear.js';
import { bothWays, keyed } from './keys.js';
import { MID, RACK, TOP } from './kettle-lifts.js';

const VIEWS = { front: { yaw: .60, y: 1.08, d: 5.7 }, back: { yaw: Math.PI - .60, y: 1.08, d: 5.7 } };
const OFF = { elbow: 24, raise: 6, out: 24, twist: 55, wrist: 0 };
const base = { foot: { x: .165, z: -.004, toes: 12, knees: 11 }, bell: RESTS };
const both = { base, views: VIEWS, gear: (fig) => kettlebells(fig) }, one = { ...both, only: 'left', gear: (fig) => kettlebells(fig, { sides: [0] }) };
const UP = [0, .022, -.002], REST = [0, .002, 0], LOW = { heat: .5, breath: .9 }, HARD = { heat: 1, breath: .3 }, HIGH = { heat: .6, breath: .1 };

// `low`, `mid` and `top`: the hand at the shoulder, on its way and with the arm locked.
const pressed = ({ low = RACK, mid = MID, top = TOP, look = 0, neck = 0 } = {}, settings = one) => {
  const arm = (own) => (settings.only ? [own, OFF] : own), girdle = (own) => (settings.only ? [own, REST] : own);
  return keyed([
    [.55, { arm: arm(mid), girdle: girdle([0, .010, 0]), ...HARD, look, neck: neck * .5 }], [.60, { arm: arm(top), girdle: girdle(UP), ...HIGH, look, neck }], [.55, { arm: arm(top), girdle: girdle(UP), ...HIGH, look, neck }],
    [.95, { arm: arm(mid), girdle: girdle([0, .010, 0]), ...LOW, breath: .6, look, neck: neck * .5 }], [.85, { arm: arm(low), girdle: girdle(REST), ...LOW, look, neck: 0 }], [.40, { arm: arm(low), girdle: girdle(REST), ...LOW, look, neck: 0 }],
  ], settings);
};
export const militaryPress = pressed({}, both);
// Out to the side with the palm to the front, or with the palm to the head and the eyes on the bell.
const ASIDE = { ...TOP, out: 9 };
export const paraPress = pressed({ low: { rel: [.095, .000, .060], pole: [1, -1, -.15], spin: 8 }, mid: { rel: [.185, .245, .055], pole: [1, -1, .05], spin: 6 }, top: { ...ASIDE, spin: 4 } });
export const sidePress = pressed({ low: { ...RACK, spin: 92 }, mid: { rel: [.130, .230, .100], pole: [.9, -1, .10], spin: 88 }, top: { ...ASIDE, spin: 84 }, look: 24, neck: -9 });
// Starts with the palm to the face and turns on the way up.
export const oneArnold = pressed({ low: { rel: [-.020, -.020, .200], pole: [.20, -1, .10], spin: 176 }, mid: { rel: [.055, .190, .130], pole: [.85, -1, .10], spin: 86 }, top: { ...TOP, spin: 6 } });

// One at a time while the other one waits at the shoulder, or each one passing the other.
const pair = (left, right, own) => ({ arm: [left, right], girdle: [left, right].map((arm) => (arm === TOP ? UP : arm === MID ? [0, .010, 0] : REST)), ...own });
export const alternateKettlePress = keyed(bothWays([
  [.55, pair(MID, RACK, HARD)], [.55, pair(TOP, RACK, HIGH)], [.40, pair(TOP, RACK, HIGH)], [.70, pair(MID, RACK, LOW)], [.65, pair(RACK, RACK, LOW)], [.20, pair(RACK, RACK, LOW)],
]), both);
const TILT = { bend: -5 };
export const kettleSeeSaw = keyed(bothWays([[.75, { ...pair(MID, MID, HARD), bend: 0 }], [.80, { ...pair(TOP, RACK, HIGH), ...TILT }], [.25, { ...pair(TOP, RACK, HIGH), ...TILT }]]), both);

// A short dip of the knees throws it up.
const legs = (y, z, pitch) => ({ body: { at: [0, y, z], pitch } });
const pushed = (settings) => {
  const arm = (own) => (settings.only ? [own, OFF] : own), girdle = (own) => (settings.only ? [own, REST] : own), low = { arm: arm(RACK), girdle: girdle(REST) }, top = { arm: arm(TOP), girdle: girdle(UP) };
  return keyed([
    [.45, { ...low, ...legs(.785, -.020, 3), thigh: .8, heat: .7, breath: .9 }], [.32, { arm: arm(MID), girdle: girdle([0, .010, 0]), ...legs(.876, 0, 0), thigh: .6, heat: 1, breath: .4 }], [.36, { ...top, heat: .9, breath: .1 }], [.70, { ...top, ...HIGH }],
    [.75, { arm: arm(MID), girdle: girdle([0, .010, 0]), ...LOW }], [.50, { ...low, ...legs(.842, -.014, 2), thigh: .4, ...LOW }], [.40, { ...low, ...LOW }], [.35, { ...low, ...LOW }],
  ], settings);
};
export const pushTwo = pushed(both), pushOne = pushed(one);

// Sitting on the floor with the legs apart.
export const floorSeatPress = {
  ...pressed({ mid: { ...MID, rel: [.060, .200, .120] }, top: { ...TOP, out: 6 } }, {
    ...one, base: { ...base, body: { at: [0, .100, 0], pitch: 2 }, foot: null, leg: { hip: 93, knee: 9, out: 27, ankle: -8 } },
    views: { front: { yaw: .75, y: .62, d: 5.0, up: .55, z: .20 }, back: { yaw: Math.PI - .60, y: .62, d: 5.0, up: .65, z: .20 } }, ground: [1.3, 1.5, .35],
  }),
};

// Leaning away until the free hand touches the floor: the arm stays upright and straightens on its own.
const OPEN = { foot: [{ x: .235, z: -.03, toes: -12, knees: -8 }, { x: .235, z: .03, toes: 38, knees: 34 }] }, HANGS = { far: .586, up: 6, out: -4, pole: [1, 0, -.6], spin: 60 };
export const bentPress = keyed([
  [.90, { body: { at: [.070, .855, -.045], pitch: 34, turn: -26 }, twist: 26, neck: -14, look: 30, arm: [{ rel: [-.010, .150, .120], pole: [.6, -1, -.3], spin: 70 }, HANGS], girdle: REST, heat: .9, breath: .6 }],
  [1.0, { body: { at: [.110, .780, -.100], pitch: 84, turn: -40 }, twist: 50, spine: 14, neck: -14, look: 48, arm: [{ ...TOP, spin: 60 }, { ...HANGS, at: [.295, .070, .200] }], girdle: [0, .016, 0], heat: 1, breath: .2 }],
  [.50, { body: { at: [.110, .780, -.100], pitch: 84, turn: -40 }, twist: 50, spine: 14, neck: -14, look: 48, arm: [{ ...TOP, spin: 60 }, { ...HANGS, at: [.295, .070, .200] }], girdle: [0, .016, 0], heat: 1, breath: .2 }],
  [1.5, { body: { at: [0, .862, -.006], pitch: 0, turn: 0 }, arm: [TOP, HANGS], girdle: UP, heat: .7, breath: .4 }], [.45, { body: { at: [0, .862, -.006], pitch: 0, turn: 0 }, arm: [TOP, HANGS], girdle: UP, heat: .6, breath: .4 }],
  [.70, { body: { at: [0, .862, -.006], pitch: 0, turn: 0 }, arm: [MID, HANGS], girdle: [0, .010, 0], ...LOW }], [.60, { body: { at: [0, .862, -.006], pitch: 0, turn: 0 }, arm: [RACK, HANGS], girdle: REST, ...LOW }], [.40, { body: { at: [0, .862, -.006], pitch: 0, turn: 0 }, arm: [RACK, HANGS], girdle: REST, ...LOW }],
].map(([seconds, own]) => [seconds, { twist: 0, spine: 0, look: 0, neck: 0, ...own }]), { ...one, base: { ...base, ...OPEN }, views: { front: { yaw: .35, y: 1.04, d: 6.0 }, back: { yaw: Math.PI - .35, y: 1.04, d: 6.0 } }, ground: [1.2, .9, 0] });

// Upside down by the sides of the handle, once round the head each way.
const SIDES = .050, horns = (gear) => ({ ...both, base: { foot: base.foot, spine: 0 }, views: { front: { yaw: .55, y: 1.16, d: 4.7 }, back: { yaw: Math.PI - .55, y: 1.16, d: 4.7 } }, gear });
const upright = horns((fig) => sharedBell(fig, { size: .85, up: .050, inline: true }));
// `x`, `y`, `z`: between the hands; `angle`: of the line from one to the other.
const around = (x, y, z, angle, poles, own = {}) => {
  const c = Math.cos(angle * Math.PI / 180) * SIDES, s = Math.sin(angle * Math.PI / 180) * SIDES;
  return { arm: [{ at: [x + c, y, z - s], spin: 90, pole: poles[0] }, { at: [c - x, y, z + s], spin: 90, pole: poles[1] }], girdle: [0, .012, 0], ...own };
};
const CHEST = around(0, 1.300, .245, 0, [[.45, -1, .15], [.45, -1, .15]], { heat: .4, breath: .8, girdle: [0, 0, 0] });
const FACE = around(0, 1.545, .225, 0, [[.75, -.80, .60], [.75, -.80, .60]], { heat: .7, breath: .5 });
const EAR = around(.185, 1.600, .020, 38, [[1, .10, -.10], [.35, .25, 1]], { heat: 1, breath: .3, neck: 3, bend: 2 });
const NAPE = around(0, 1.560, -.165, 0, [[.55, .80, 1], [.55, .80, 1]], { heat: .9, breath: .5, neck: 7 });
const flipped = (posture) => ({ ...posture, arm: [posture.arm[1], posture.arm[0]], bend: -(posture.bend ?? 0) });
const life = ([seconds, own]) => [seconds, { bend: 0, neck: 0, ...own }];
const circle = (between) => [[.42, FACE], [.42, EAR], [.45, NAPE], ...between, [.45, flipped(EAR)], [.42, FACE], [.45, CHEST], [.20, CHEST]];
const twice = (steps) => [...steps, ...steps.map(([seconds, own]) => [seconds, flipped(own)])].map(life);
export const halo = keyed(twice(circle([])), upright);
const OVERHEAD = around(0, 1.965, .020, 0, [[.45, .10, 1], [.45, .10, 1]], { heat: .8, breath: .1, girdle: [0, .024, 0], neck: 4 });
export const haloExtension = keyed(circle([[.35, NAPE], [.85, OVERHEAD], [.35, OVERHEAD], [.95, NAPE]]).map(life), { ...upright, views: VIEWS });

// Hanging behind the hands, over the head: only the forearms move.
const HANDLE = .036, GIRDLE = [0, .022, 0], ELBOWS = [.30, .10, 1];
const stretched = { arm: { at: [HANDLE, 1.975, .010], spin: 20, pole: ELBOWS }, ball: [0, -.55, -.85], girdle: GIRDLE, neck: 5, heat: .6, breath: .2 };
const folded = { arm: { at: [HANDLE, 1.585, -.175], spin: 20, pole: [.30, .95, .70] }, ball: [0, -.96, -.30], girdle: GIRDLE, neck: 8, heat: .8, breath: 1 };
const halfway = { arm: { at: [HANDLE, 1.800, -.165], spin: 20, pole: [.30, .55, 1] }, ball: [0, -.80, -.62], girdle: GIRDLE, neck: 6, heat: 1, breath: .6 };
export const kettleOverhead = keyed([[.85, { ...halfway, heat: .6 }], [.80, folded], [.20, folded], [.60, halfway], [.60, stretched], [.60, stretched]], { ...both, base: { foot: base.foot }, gear: (fig) => sharedBell(fig, { size: .95 }) });
