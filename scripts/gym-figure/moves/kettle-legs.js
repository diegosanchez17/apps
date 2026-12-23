// Kettlebells for the legs and the trunk: squats, windmills and the ones that go from hand to hand.
import { freeBell, kettlebell, kettlebells, RESTS, sharedBell, together } from '../gear.js';
import { bothWays, keyed, STANDING, trunkPoint } from './keys.js';
import { STANDS, TOP } from './kettle-lifts.js';
import { mix } from './timing.js';

const SIZE = .85, REST = [0, 0, 0], UP = [0, .020, 0], body = (y, z, pitch, more = {}) => ({ at: [0, y, z], pitch, ...more });

// Trunk to the side and round, over turned feet, with one arm always upright; the other one goes down the leg.
const TURNED = [{ x: .270, z: -.050, toes: -34, knees: -26 }, { x: .270, z: .050, toes: 46, knees: 42 }];
const windmillOf = ({ reach, rest = { far: .586, up: 4, out: 6, pole: [1, 0, -.6], spin: 80 }, low = {}, gear }) => {
  const top = { body: body(.848, -.006, 0, { turn: 0 }), twist: 0, spine: 0, look: 22, neck: -7, arm: [{ ...TOP, spin: 60 }, rest], girdle: [UP, REST], heat: .5, breath: .6 };
  const down = { body: { at: [.100, .780, -.100], pitch: 84, turn: -40 }, twist: 50, spine: 14, look: 50, neck: -12, arm: [{ ...TOP, spin: 66 }, reach], girdle: [[0, .014, 0], REST], heat: .8, breath: 1, ...low };
  return keyed([[1.75, down], [.30, down], [1.45, { ...top, heat: .9, breath: .2 }], [.65, top]], {
    base: { foot: TURNED, bell: [RESTS, 0], plumb: [0, 1] }, only: null, ground: [1.2, .9, 0], gear,
    views: { front: { yaw: .30, y: 1.02, d: 6.0 }, back: { yaw: Math.PI - .30, y: 1.02, d: 6.0 } },
  });
};
const TO_FLOOR = { at: [.295, .070, .200], pole: [1, 0, -.6], spin: 80 };
export const windmill = windmillOf({ reach: TO_FLOOR, gear: (fig) => kettlebells(fig, { sides: [0], size: SIZE }) });
// The other hand waits at the small of the back.
const TUCKED = { bar: { at: [0, 1.075, -.150], width: .045, tip: 178, lean: -72, spin: 175, pole: [1, 0, -.9] } };
export const advancedWindmill = windmillOf({ reach: TUCKED, rest: TUCKED, low: { body: { at: [.095, .808, -.090], pitch: 70, turn: -40 } }, gear: (fig) => kettlebells(fig, { sides: [0], size: SIZE }) });
// And here it goes for a second one.
const WAITING = [.285, STANDS, .235];
export const doubleWindmill = windmillOf({ reach: { at: WAITING, pole: [1, 0, -.6], spin: 80 }, low: { body: { at: [.100, .800, -.100], pitch: 76, turn: -40 }, twist: 54, spine: 10 }, gear: (fig) => together(kettlebells(fig, { sides: [0], size: SIZE }), kettlebell(fig, { at: [-WAITING[0], WAITING[1] - .050 * SIZE, WAITING[2]], size: SIZE, turn: 62 })) });

// Round one leg and then round the other: it always goes back between them, to the hand that waits behind.
const lap = { seconds: 3.2, feet: { x: .310, z: -.004, toes: 28, knees: 27 } };
const passing = ({ wide, deep, y, rise, swell }) => ({
  total: lap.seconds,
  views: { front: { yaw: .42, y: .72, d: 4.9 }, back: { yaw: Math.PI - .60, y: .72, d: 4.9 } },
  ground: [1.4, 1.0, 0],
  gear: (fig) => freeBell(fig, { size: SIZE }),
  pose(t) {
    const a = t * 2 * Math.PI / lap.seconds, x = Math.sin(a), side = x >= 0 ? 0 : 1, lift = rise * x * x;
    const bell = [wide * x, y + lift, .030 - deep * Math.sin(2 * a)], free = [-wide * x, y + lift * .6 + .02 * Math.sin(a) ** 2, .030 + deep * Math.sin(2 * a)];
    const spread = Math.sin(a) ** 2, posture = { ...STANDING, body: { at: [x * .035, .660 + swell * spread, -.250 + swell * .6 * spread], pitch: 63 - swell * 60 * spread }, twist: x * 13, bend: 0, spine: 0 };
    const hands = side ? [free, bell] : [bell, free];
    const arm = hands.map(([px, py, pz], i) => {
      const sign = i ? -1 : 1, shoulder = trunkPoint(posture, [sign * .166, 1.398, -.0006]), way = [sign * px - sign * shoulder.x, py - shoulder.y, pz - shoulder.z], far = Math.hypot(...way), k = Math.min(1, .586 / far);
      const at = way.map((v, j) => v * k + [sign * shoulder.x, shoulder.y, shoulder.z][j]);
      return { world: { at: [0, at[1], at[2]], width: at[0], tip: Math.atan2(way[2], way[1]) * 180 / Math.PI, lean: Math.asin(way[0] / far) * 180 / Math.PI, spin: mix(8, 74, Math.min(1, Math.abs(px) / wide)), pole: [1, 0, -.75] } };
    });
    const held = arm[side].world, sign = side ? -1 : 1;
    return { ...posture, arm, neck: -20, foot: lap.feet, thigh: .5 + .3 * spread, breath: .5 + .5 * Math.sin(2 * a), heat: .75 + .25 * Math.cos(2 * a), free: { at: [sign * held.width, held.at[1], held.at[2]], down: [sign * .10 * x * sign, -1, 0], along: [Math.cos(x * .5), 0, -Math.sin(x * .5) * .6] } };
  },
});
export const figureEight = passing({ wide: .455, deep: .205, y: .395, rise: .010, swell: .02 });
export const betweenLegs = passing({ wide: .440, deep: .185, y: .390, rise: .150, swell: .12 });

// Lunge: under the front thigh, from one hand to the other.
const EVEN = { x: .090, z: -.004, y: 0, toes: 6, knees: 5, heel: 0 }, HANGS = { far: .584, up: 4, out: 5, pole: [.6, 0, -1], spin: 84 }, FREE = { far: .560, up: 6, out: 9, pole: [.6, 0, -1], spin: 84 };
const stepped = (z, y, heel) => ({ ...EVEN, z, y, heel });
const under = { pole: [.6, 0, -1], spin: 30 };
const lunging = keyed(bothWays([
  [.55, { body: body(.830, .165, 3), foot: [stepped(.40, .075, -8), stepped(-.004, 0, 20)], arm: [FREE, HANGS], twist: 0, holder: 1, heat: .3, breath: .7 }],
  [.80, { body: body(.480, .300, 34), foot: [stepped(.70, 0, 0), stepped(-.004, 0, 56)], arm: [{ ...under, at: [.060, .370, .480] }, { ...under, at: [-.060, .370, .480] }], twist: 4, spine: 8, neck: -22, holder: 1, heat: .8, breath: 1, thigh: [1, .5] }],
  [.30, { body: body(.480, .300, 34), foot: [stepped(.70, 0, 0), stepped(-.004, 0, 56)], arm: [{ ...under, at: [.100, .370, .480] }, { ...under, at: [-.100, .370, .480] }], twist: -4, spine: 8, neck: -22, holder: 0, heat: .9, breath: .9, thigh: [1, .5] }],
  [.80, { body: body(.830, .165, 3), foot: [stepped(.40, .075, -8), stepped(-.004, 0, 20)], arm: [HANGS, FREE], twist: 0, holder: 0, heat: 1, breath: .2, thigh: [.6, .3] }],
  [.45, { body: body(.885, -.006, 0), foot: [EVEN, EVEN], arm: [HANGS, FREE], twist: 0, holder: 0, heat: .4, breath: .3 }], [.30, { body: body(.885, -.006, 0), foot: [EVEN, EVEN], arm: [HANGS, FREE], twist: 0, holder: 0, heat: .3, breath: .4 }],
].map(([seconds, own]) => [seconds, { neck: 0, spine: 0, thigh: [0, 0], ...own }])).map(([seconds, own], i) => [seconds, i > 5 ? { ...own, holder: 1 - own.holder } : own]), {
  views: { front: { yaw: .95, y: .84, d: 5.0, z: .26 }, back: { yaw: Math.PI - .80, y: .84, d: 5.0, z: .26 } }, ground: [.9, 1.3, .28], gear: (fig) => freeBell(fig, { size: .80 }),
  finish(pose, { holder }) {
    // Both hands are together when it changes from one to the other.
    const [left, right] = pose.arm.map(({ world }) => world), k = holder;
    const at = [mix(left.width, -right.width, k), mix(left.at[1], right.at[1], k), mix(left.at[2], right.at[2], k)];
    return { ...pose, free: { at, down: [0, -1, 0], along: [.35, 0, 1] } };
  },
});
export const lungePass = lunging;

// Straight arms from one side to the other, turning the trunk, up to the height of the head.
const PAIR = .040, WIDE = { x: .290, z: -.004, toes: 26, knees: 25 };
const swung = (x, y, z, own) => ({ arm: [{ at: [x + PAIR, y, z], pole: [.9, -.3, -.6], spin: 10 }, { at: [PAIR - x, y, z], pole: [.9, -.3, -.6], spin: 10 }], ...own });
const ASIDE = { ...swung(.380, 1.560, .340, { body: { at: [.045, .838, -.006], pitch: 0, turn: 16 }, twist: 34, bend: -3, look: 10, neck: -4, ball: [.80, .28, .55], heat: 1, breath: .1 }) };
export const pirateShips = keyed(bothWays([
  [.50, swung(.230, 1.030, .420, { body: { at: [.030, .828, -.006], pitch: 2, turn: 8 }, twist: 20, bend: 0, look: 4, neck: -2, ball: [.52, -.66, .52], heat: .9, breath: .5 })],
  [.42, ASIDE], [.30, ASIDE],
  [.50, swung(.230, 1.030, .420, { body: { at: [.030, .828, -.006], pitch: 2, turn: 8 }, twist: 20, bend: 0, look: 4, neck: -2, ball: [.52, -.66, .52], heat: .4, breath: .7 })],
  [.34, swung(0, .835, .190, { body: { at: [0, .818, -.012], pitch: 4, turn: 0 }, twist: 0, bend: 0, look: 0, neck: 0, ball: [0, -1, .12], heat: .5, breath: 1 })],
]).map(([seconds, own]) => [seconds, own.arm && own.ball && own.body.at[0] < 0 ? { ...own, ball: [-own.ball[0], own.ball[1], own.ball[2]] } : own]), {
  base: { foot: WIDE }, views: { front: { yaw: .35, y: 1.02, d: 5.6 }, back: { yaw: Math.PI - .35, y: 1.02, d: 5.6 } }, ground: [1.3, .8, 0], gear: (fig) => sharedBell(fig, { size: .95 }),
});

// On the leg of the same side, with the other one going back as the trunk goes down.
const lower = { body: { at: [.052, .845, -.070], pitch: 84 }, neck: -26, arm: [{ far: .584, up: 1, out: 0, pole: [.8, 0, -1], spin: 40 }, { elbow: 14, raise: 76, out: 16, twist: 60, wrist: 0 }], leg: [null, { hip: 0, knee: 9, ankle: 22, out: 1 }], heat: .9, breath: 1, thigh: [.4, 0] };
const raised = { body: { at: [.052, .878, -.006], pitch: 1 }, neck: 0, arm: [{ far: .584, up: 5, out: 5, pole: [.8, 0, -1], spin: 80 }, { elbow: 14, raise: 4, out: 16, twist: 60, wrist: 0 }], leg: [null, { hip: 3, knee: 24, ankle: 12, out: 1 }], heat: .4, breath: .2, thigh: [0, 0] };
export const oneLegDeadlift = keyed([[1.75, lower], [.30, lower], [1.35, { ...raised, heat: .9 }], [.60, raised]], {
  base: { foot: [{ x: .080, z: -.004, toes: 5, knees: 5 }, null], bell: 0, plumb: 1 }, only: 'left', views: { front: { yaw: 1.10, y: .84, d: 5.4, z: -.12 }, back: { yaw: Math.PI - .85, y: .84, d: 5.4, z: -.12 } }, ground: [.8, 1.3, -.10], gear: (fig) => kettlebells(fig, { sides: [0], size: SIZE }),
});

// All the way down on one leg, with the other one stretched ahead and the bell against the chest.
const HOLD = { rel: [-.108, -.115, .215], pole: [.35, -1, .10], spin: 90 };
const seated = { body: { at: [.055, .310, -.165], pitch: 33 }, spine: 6, neck: -22, arm: HOLD, leg: [null, { hip: 122, knee: 6, ankle: -8, out: -3 }], heat: 1, breath: 1, thigh: [1, .3] };
const tall = { body: { at: [.050, .878, -.006], pitch: 0 }, spine: 0, neck: 0, arm: HOLD, leg: [null, { hip: 24, knee: 12, ankle: 0, out: 1 }], heat: .4, breath: .3, thigh: [.2, .2] };
export const kettlePistol = keyed([[1.85, seated], [1.0, seated], [1.55, { ...tall, heat: .9 }], [.55, tall]], {
  base: { foot: [{ x: .080, z: -.004, toes: 8, knees: 10 }, null] }, only: 'left', views: { front: { yaw: .95, y: .82, d: 5.0, z: .14 }, back: { yaw: Math.PI - .80, y: .82, d: 5.0, z: .14 } }, ground: [.8, 1.2, .16], gear: (fig) => sharedBell(fig, { size: SIZE, up: .050 }),
});

// Overhead on one arm, down for a second and up again.
const BALANCE = { elbow: 10, raise: 14, out: 66, twist: 10, wrist: 0 }, AT_TOP = { ...TOP, spin: 40 };
const sunk = { body: body(.465, -.175, 23), neck: -10, arm: [AT_TOP, { ...BALANCE, raise: 34 }], girdle: [[0, .022, -.012], REST], heat: 1, breath: 1, thigh: 1 };
const risen = { body: body(.862, -.006, 0), neck: 0, arm: [AT_TOP, BALANCE], girdle: [UP, REST], heat: .4, breath: .3, thigh: 0 };
export const oneArmOverheadSquat = keyed([[1.65, sunk], [1.0, sunk], [1.35, { ...risen, heat: .9 }], [.60, risen]], {
  base: { foot: { x: .215, z: -.004, toes: 24, knees: 30 }, bell: RESTS }, views: { front: { yaw: .70, y: 1.04, d: 5.9 }, back: { yaw: Math.PI - .65, y: 1.04, d: 5.9 } }, ground: [1.0, .9, 0], gear: (fig) => kettlebells(fig, { sides: [0], size: SIZE }),
});
