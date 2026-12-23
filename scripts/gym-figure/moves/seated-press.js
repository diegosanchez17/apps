import { barbell, cableHandle, dumbbells, lowPulley, raisedBench, together } from '../gear.js';
import { pressArms, smithRails } from '../machines.js';
import { oneSide } from './aim.js';
import { mix, track } from './timing.js';
import { fromHips } from './trunk.js';

const up = track([[1.2, 1, .92], [.45, 1], [1.9, 0, 1.02], [.35, 0]]);
const effort = track([[.75, 1], [.45, .6], [.45, .5], [1.6, .6], [.65, .8]]);
const air = track([[1.2, 0], [.4, 0], [1.9, 1], [.4, 1]]);

const PITCH = -9, SEAT = .46, HIPS = [SEAT + .092, 0];
const point = (at) => { const [y, z] = fromHips(at, PITCH); return [HIPS[0] + y, HIPS[1] + z]; };
const SHOULDER = point([1.398, 0]);
export const CHAIR = { SEAT, HIPS, PITCH, SHOULDER, point };

export const seatedPress = {
  total: up.total,
  views: { front: { yaw: .62, y: .86, d: 5.0, up: .25, z: .10 } },
  ground: [.9, 1.1, .12],
  gear: (fig) => together(raisedBench(fig, { lean: -PITCH, middle: point([1.22, -.146]), length: .66, seat: { top: SEAT, from: -.12, to: .27 } }), dumbbells(fig)),
  pose(t) {
    const k = up.at(t);
    return {
      body: { at: [0, ...HIPS], pitch: PITCH },
      neck: 7,
      // From beside the shoulders until the dumbbells touch.
      arm: { world: { at: [0, mix(SHOULDER[0] + .085, SHOULDER[0] + .607, k), mix(SHOULDER[1] + .055, SHOULDER[1] + .03, k)], width: mix(.375, .125, k ** 1.25), tip: -3, pole: [mix(.75, 1, k), -1, mix(.28, .35, k)] } },
      girdle: [mix(0, -.004, k), mix(.002, .024, k), 0],
      foot: { x: .20, z: .42, toes: 14, knees: 12 },
      breath: air.at(t),
      heat: effort.at(t),
    };
  },
};

// Starts like the top of a curl, palms to the face, and turns them on the way up.
export const arnoldPress = {
  ...seatedPress,
  pose(t) {
    const k = up.at(t), turned = Math.min(1, k * 1.15), wide = Math.sin(Math.PI * k);
    return {
      ...seatedPress.pose(t),
      arm: { world: { at: [0, mix(SHOULDER[0] + .040, SHOULDER[0] + .612, k), mix(SHOULDER[1] + .235, SHOULDER[1] + .03, k ** .8)], width: mix(.120, .130, k) + .16 * wide, tip: mix(20, -3, turned), lean: -28 * (1 - turned), spin: 180 * (1 - turned), pole: [mix(.25, 1, turned), -1, mix(.45, .35, k)] } },
    };
  },
};

// With a bar: starts with the arms locked, down to the collarbones round the face.
const lower = track([[1.8, 1, 1], [.25, 1], [1.2, 0, .92], [.85, 0]]);
const lowerEffort = track([[1.5, .5], [.5, 1], [.8, 1], [.55, .45], [.75, .45]]);
const lowerAir = track([[1.8, 1], [.35, 1], [1.1, 0], [.85, 0]]);
export const seatedBarbellPress = {
  ...seatedPress,
  total: lower.total,
  views: { front: { yaw: .62, y: .90, d: 5.5, up: .25, z: .10 } },
  gear: (fig) => together(raisedBench(fig, { lean: -PITCH, middle: point([1.22, -.146]), length: .66, seat: { top: SEAT, from: -.12, to: .27 } }), barbell(fig)),
  pose(t) {
    const k = lower.at(t), pass = Math.sin(Math.PI * k);
    return {
      ...seatedPress.pose(0),
      neck: 7 - pass * 6,
      arm: { world: { at: [0, mix(SHOULDER[0] + .585, SHOULDER[0] + .058, k), mix(SHOULDER[1] + .07, SHOULDER[1] + .125, k) + pass * .055], width: .315, tip: mix(-6, -20, k), pole: [mix(.8, .40, k), -1, mix(.4, .22, k)] } },
      girdle: [mix(-.004, 0, k), mix(.024, .002, k), 0],
      breath: lowerAir.at(t),
      heat: lowerEffort.at(t),
    };
  },
};

// Standing. `arm`: the hands, for how far up they are.
export const standing = ({ gear, arm, views, neck = () => 0 }) => ({
  total: up.total,
  views: views ?? { front: { yaw: .55, y: 1.08, d: 5.6 }, back: { yaw: Math.PI - .55, y: 1.08, d: 5.6 } },
  gear,
  pose(t) {
    const k = up.at(t);
    return {
      move: [0, -.010, 0],
      neck: neck(k),
      arm: { world: arm(k) },
      girdle: [mix(0, -.004, k), mix(.002, .024, k), 0],
      foot: { x: .15, z: 0, toes: 10, knees: 10 },
      breath: air.at(t),
      heat: effort.at(t),
    };
  },
});
export const standingPress = standing({ gear: dumbbells, arm: (k) => ({ at: [0, mix(1.530, 1.999, k), mix(.040, .020, k)], width: mix(.395, .165, k ** 1.25), tip: -2, pole: [mix(.95, 1, k), -1, mix(.20, .35, k)] }) });
// Palms facing each other and the elbows ahead of the trunk.
export const palmsInPress = standing({ gear: dumbbells, arm: (k) => ({ at: [0, mix(1.500, 1.993, k), mix(.190, .030, k)], width: mix(.215, .180, k), tip: mix(4, -2, k), spin: 90, pole: [.35, -1, mix(.9, .6, k)] }) });
// From behind the neck: the head goes a little forward to let the bar through.
// The bar only comes forward once it is above the head.
const over = (k) => { const t = Math.max(0, (k - .5) / .5); return t * t * (3 - 2 * t); };
export const pressBehindNeck = standing({
  gear: (fig) => barbell(fig),
  neck: (k) => mix(9, 2, k),
  arm: (k) => ({ at: [0, mix(1.462, 1.946, k), mix(-.118, -.010, over(k)) - .030 * Math.sin(Math.PI * Math.min(1, k * 1.25))], width: .375, tip: mix(6, 0, k), pole: [.8, -1, mix(-.10, .10, k)] }),
});

// On rails, down to the chin in front of the face.
const RAIL = SHOULDER[1] + .150;
export const smithOverheadPress = {
  ...seatedBarbellPress,
  gear: (fig) => together(raisedBench(fig, { lean: -PITCH, middle: point([1.22, -.146]), length: .66, seat: { top: SEAT, from: -.12, to: .27 } }), barbell(fig), smithRails(fig, { z: RAIL, height: 1.95 })),
  pose(t) {
    const k = lower.at(t);
    return { ...seatedBarbellPress.pose(t), neck: 0, arm: { world: { at: [0, mix(SHOULDER[0] + .562, SHOULDER[0] + .150, k), RAIL], width: .315, tip: mix(4, -10, k), pole: [mix(.8, .45, k), -1, mix(.4, .30, k)] } } };
  },
};

// The handles turn about an axis behind the shoulders.
const AXIS = [.34, 1.34, -.62], LOW = [SHOULDER[0] + .040, SHOULDER[1] + .085], ARC = Math.hypot(LOW[0] - AXIS[1], LOW[1] - AXIS[2]);
export const machinePress = {
  ...seatedPress,
  views: { front: { yaw: .72, y: .88, d: 5.2, up: .25, z: .02 } },
  gear: (fig) => pressArms(fig, { seat: SEAT, back: { middle: point([1.20, -.112]), facing: 90 + PITCH, length: .66 }, pivot: AXIS, out: .085 }),
  pose(t) {
    const k = up.at(t), y = mix(LOW[0], SHOULDER[0] + .588, k);
    return { ...seatedPress.pose(t), arm: { world: { at: [0, y, AXIS[2] + Math.sqrt(ARC ** 2 - (y - AXIS[1]) ** 2)], width: mix(.335, .270, k), tip: -4, pole: [mix(.75, 1, k), -1, mix(.28, .35, k)] } } };
  },
};

export const oneArmDumbbellPress = oneSide(standingPress, { gear: (fig) => dumbbells(fig, { sides: [0] }) });

// The right arm goes first and the left one follows.
const turn = track([[1.1, 1, .92], [.45, 1], [1.45, 0, 1.02], [3.0, 0]]), turnEffort = track([[.7, 1], [.8, .6], [1.5, .45], [.7, 1], [.8, .6], [1.5, .45]]), turnAir = track([[1.1, 0], [.4, 0], [1.5, 1], [1.1, 0], [.4, 0], [1.5, 1]]);
export const alternatePress = {
  ...standingPress,
  total: turn.total,
  pose(t) {
    const arms = [turn.at(t + turn.total / 2), turn.at(t)], hands = arms.map((k) => ({ world: { at: [0, mix(1.530, 1.999, k), mix(.040, .020, k)], width: mix(.395, .185, k ** 1.25), tip: -2, pole: [mix(.95, 1, k), -1, mix(.20, .35, k)] } }));
    return { ...standingPress.pose(0), arm: hands, girdle: arms.map((k) => [mix(0, -.004, k), mix(.002, .024, k), 0]), breath: turnAir.at(t), heat: turnEffort.at(t) };
  },
};

// Between two low pulleys.
const PULLEYS = [0, 1].map((side) => [side ? -.62 : .62, .10, -.10]);
export const cablePress = {
  ...standingPress,
  ground: [1.4, .8, 0],
  gear: (fig) => together(...PULLEYS.flatMap((pulley, side) => [lowPulley(fig, { at: pulley, facing: side ? 90 : -90 }), cableHandle(fig, { pulley, side })])),
};

// A short dip of the knees throws the bar up; the legs also catch it on the way down.
const dip = track([[.42, 1, 1], [.34, 0, .95], [1.55, 0], [.75, .55, 1], [.55, 0, 1], [.55, 0]]), throwUp = track([[.60, 0], [.62, 1, .85], [.95, 1], [1.05, 0, 1.0], [.94, 0]]);
const pushEffort = track([[.40, .6], [.35, 1], [.45, 1], [.90, .5], [1.0, .6], [.50, .5], [.56, .25]]), pushAir = track([[.42, 1], [.80, 0], [.85, 0], [1.2, 1], [.89, 1]]);
export const pushPress = {
  total: dip.total,
  views: { front: { yaw: .62, y: 1.06, d: 6.2 }, back: { yaw: Math.PI - .55, y: 1.00, d: 6.3 } },
  gear: (fig) => barbell(fig),
  pose(t) {
    const k = throwUp.at(t), low = dip.at(t), pass = Math.sin(Math.PI * k), sink = -.012 - .105 * low;
    return {
      move: [0, sink, -.022 * low],
      tilt: 1.5 * low,
      spine: -pass * 2.5,
      neck: -pass * 7,
      thigh: low,
      arm: { world: { at: [0, mix(1.452 + sink + .012, 1.985, k), mix(.098 - .010 * low, .05, k) + pass * .058], width: .30, tip: mix(-22, -6, k), pole: [mix(.32, .8, k), -1, mix(.30, .4, k)] } },
      girdle: [mix(0, -.004, k), mix(.004, .026, k), 0],
      foot: { x: .125, z: 0, toes: 9, knees: mix(8, 12, low) },
      breath: pushAir.at(t),
      heat: pushEffort.at(t),
    };
  },
};

// Straight ahead from the middle of the chest, with the shoulder blades back.
const NEAR = [SHOULDER[0] - .085, SHOULDER[1] + .215], OVER = [.34, 1.78, .34], SWING = Math.hypot(NEAR[0] - OVER[1], NEAR[1] - OVER[2]);
export const machineChestPress = {
  ...seatedPress,
  views: { front: { yaw: .80, y: .88, d: 5.2, up: .25, z: .10 } },
  gear: (fig) => pressArms(fig, { seat: SEAT, back: { middle: point([1.20, -.112]), facing: 90 + PITCH, length: .66 }, pivot: OVER, out: .075 }),
  pose(t) {
    const k = up.at(t), z = mix(NEAR[1], SHOULDER[1] + .574, k);
    return { ...seatedPress.pose(t), neck: 4, arm: { world: { at: [0, OVER[1] - Math.sqrt(SWING ** 2 - (z - OVER[2]) ** 2), z], width: mix(.290, .215, k), tip: mix(78, 88, k), pole: [1, mix(-.45, -.7, k), mix(-.6, 0, k)] } }, girdle: [-.006, -.004, mix(-.012, .004, k)] };
  },
};

// Low pulleys at both sides of the bench.
const beside = [0, 1].map((side) => [side ? -.72 : .72, .10, -.06]);
export const seatedCablePress = {
  ...seatedPress,
  ground: [1.4, 1.1, .12],
  gear: (fig) => together(raisedBench(fig, { lean: -PITCH, middle: point([1.22, -.146]), length: .66, seat: { top: SEAT, from: -.12, to: .27 } }), ...beside.flatMap((pulley, side) => [lowPulley(fig, { at: pulley, facing: side ? 90 : -90 }), cableHandle(fig, { pulley, side })])),
};
export const alternateCablePress = { ...alternatePress, ground: cablePress.ground, gear: cablePress.gear };

// Over the head without locking the elbows: down in front, up, down behind the neck and up again.
const cross = track([[1.35, 1, 1], [.15, 1], [1.05, 2, .95], [.25, 2], [1.35, 3, 1], [.15, 3], [1.05, 4, .95], [.25, 4], [0, 0]]);
const crossEffort = track([[1.2, .5], [.5, 1], [.6, 1], [.5, .45], [1.2, .5], [.5, 1], [.6, 1], [.5, .45]]), crossAir = track([[1.35, 1], [.3, 1], [.95, 0], [.2, 0], [1.35, 1], [.3, 1], [.95, 0], [.2, 0]]);
export const bradfordPress = {
  total: cross.total,
  views: { front: { yaw: .62, y: 1.08, d: 5.8 }, back: { yaw: Math.PI - .55, y: 1.08, d: 5.8 } },
  gear: (fig) => barbell(fig),
  pose(t) {
    // 0 and 2: over the head; 1: on the front of the shoulders; 3: behind the neck.
    const s = cross.at(t), behind = s > 2, k = 1 - Math.abs((behind ? s - 2 : s) - 1), up = 1 - k, pass = Math.sin(Math.PI * k);
    const front = { y: mix(1.452, 1.916, up), z: mix(.098, -.005, up) + pass * .062, tip: mix(-22, 0, up), pole: [mix(.35, .8, up), -1, mix(.22, .30, up)] };
    const back = { y: mix(1.490, 1.916, up), z: mix(-.120, -.005, over(up)) - .024 * Math.sin(Math.PI * Math.min(1, up * 1.25)), tip: mix(6, 0, up), pole: [.8, -1, mix(-.10, .30, up)] };
    const { y, z, tip, pole } = behind ? back : front;
    return {
      move: [0, -.010, 0],
      spine: behind ? 0 : -pass * 2.5,
      neck: behind ? 10 * (1 - over(up)) : -pass * 8,
      arm: { world: { at: [0, y, z], width: .335, tip, pole } },
      girdle: [mix(0, -.004, up), mix(.002, .020, up), 0],
      foot: { x: .15, z: 0, toes: 10, knees: 10 },
      breath: crossAir.at(t),
      heat: crossEffort.at(t),
    };
  },
};

// The same throw of the legs, from the back of the shoulders.
export const pushPressBehind = {
  ...pushPress,
  pose(t) {
    const k = throwUp.at(t), low = dip.at(t), sink = -.012 - .105 * low;
    return {
      ...pushPress.pose(t),
      spine: 0,
      neck: mix(8, 0, over(k)),
      arm: { world: { at: [0, mix(1.462 + sink + .012, 1.946, k), mix(-.118 - .012 * low, -.010, over(k)) - .030 * Math.sin(Math.PI * Math.min(1, k * 1.25))], width: .375, tip: mix(6, 0, k), pole: [.8, -1, mix(-.10, .10, k)] } },
      girdle: [mix(-.004, -.004, k), mix(.004, .024, k), mix(-.008, 0, k)],
    };
  },
};
