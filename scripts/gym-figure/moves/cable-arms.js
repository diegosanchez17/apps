import { cableBar, cableHandle, cableRope, lowPulley, together } from '../gear.js';
import { oneSide } from './aim.js';
import { DEG, mix, track } from './timing.js';
import { fromHips } from './trunk.js';

// Standing at a pulley with the upper arms still: only the forearms move.
const FOREARM = .322, HIPS = [.884, -.012];
const elbowAt = (pitch, forward) => { const [y, z] = fromHips([1.398, 0], pitch); return [HIPS[0] + y - .277, HIPS[1] + z + forward]; };
const handAt = ([y, z], bend) => [0, y - FOREARM * Math.cos(bend * DEG), z + FOREARM * Math.sin(bend * DEG)];
const FEET = { x: .11, z: 0, toes: 9, knees: 8 };

const press = track([[1.05, 1, .95], [1, 1], [1.7, 0, 1.05], [.45, 0]]);
const pressEffort = track([[.8, .85], [.25, 1], [1, 1], [1.7, .3], [.45, .2]]);
const pressAir = track([[1.1, 0], [.9, 0], [1.75, 1], [.45, .9]]);
const TALL = 6, UPPER = elbowAt(TALL, .004), HIGH = [0, 2.35, .36];
// `late`: seconds into the lap where it starts.
const pushdown = ({ spin, width: [from, to], bend: [most, least], gear, late = 0 }) => ({
  total: press.total,
  views: { front: { yaw: 1.0, y: 1.14, d: 4.0, z: .08 }, back: { yaw: Math.PI - .95, y: 1.14, d: 4.0, z: .06 } },
  gear,
  pose(time) {
    const t = time + late, k = press.at(t), bend = mix(most, least, k);
    return {
      body: { at: [0, ...HIPS], pitch: TALL },
      neck: 4,
      arm: { world: { at: handAt(UPPER, bend), width: mix(from, to, k), tip: 180 - bend + mix(4, -6, k), spin, pole: [.10, -.8, -.9] } },
      girdle: [0, mix(0, -.006, k), 0],
      foot: FEET,
      breath: pressAir.at(t),
      heat: pressEffort.at(t),
    };
  },
});
export const barPushdown = pushdown({ spin: 0, width: [.185, .185], bend: [104, 17], gear: (fig) => cableBar(fig, { pulley: HIGH, half: .25 }) });
// The ends of the rope come apart at the bottom, beside the thighs.
export const ropePushdown = pushdown({ spin: 90, width: [.070, .205], bend: [116, 21], gear: (fig) => cableRope(fig, { pulley: HIGH, length: .23 }) });

const lift = track([[1.15, 1, .9], [1, 1], [1.85, 0, 1.08], [.45, 0]]);
const liftEffort = track([[.35, .7], [.75, 1], [1.05, 1], [1.85, .2], [.45, .1]]);
const liftAir = track([[1.2, 0], [.9, 0], [1.9, 1], [.45, .9]]);
const LOW = [0, .10, .72], STILL = elbowAt(0, .006);

export const reversePushdown = pushdown({ spin: 180, width: [.185, .185], bend: [106, 19], late: 1.30, gear: (fig) => cableBar(fig, { pulley: HIGH, half: .25 }) });
// The two arms of the V go down and out from the hook.
export const vPushdown = pushdown({ spin: 42, width: [.120, .120], bend: [108, 19], gear: (fig) => cableRope(fig, { pulley: HIGH, rigid: true, length: .17 }) });

const cableCurlWith = ({ spin = 180, width = .215, bend: [least, most] = [18, 134], gear }) => ({
  total: lift.total,
  views: { front: { yaw: .72, y: .84, d: 4.9, z: .16 }, back: { yaw: Math.PI - .62, y: .84, d: 4.9, z: .16 } },
  ground: [.8, .8, .05],
  gear: (fig) => together(lowPulley(fig, { at: LOW }), gear(fig)),
  pose(t) {
    const k = lift.at(t), bend = mix(least, most, k);
    return {
      body: { at: [0, ...HIPS], pitch: 0 },
      arm: { world: { at: handAt(STILL, bend), width, tip: 180 - bend + mix(4, -8, k), spin, pole: [.10, -.8, -.9] } },
      bulge: Math.max(k, liftEffort.at(t) * .35),
      foot: FEET,
      breath: liftAir.at(t),
      heat: liftEffort.at(t),
    };
  },
});
const curlBar = (fig) => cableBar(fig, { pulley: LOW, half: .27 });
export const cableCurl = cableCurlWith({ gear: curlBar });
export const reverseCableCurl = cableCurlWith({ spin: 0, width: .190, bend: [18, 126], gear: curlBar });
export const ropeCurl = cableCurlWith({ spin: 90, width: .105, bend: [18, 134], gear: (fig) => cableRope(fig, { pulley: LOW, length: .23 }) });

export const oneArmCableCurl = oneSide(cableCurl, { gear: (fig) => together(lowPulley(fig, { at: [.215, .10, .72] }), cableHandle(fig, { pulley: [.215, .12, .72] })) });
export const oneArmPushdown = oneSide(pushdown({ spin: 180, width: [.205, .215], bend: [114, 17], gear: null }), { gear: (fig) => cableHandle(fig, { pulley: [.21, 2.35, .36] }) });

// Between two high pulleys: arms level with the shoulders, palms up, and the hands come to the head.
export const overheadCableCurl = {
  total: lift.total,
  views: { front: { yaw: .30, y: 1.18, d: 5.4 }, back: { yaw: Math.PI - .30, y: 1.18, d: 5.4 } },
  gear: (fig) => together(...[0, 1].map((side) => cableHandle(fig, { pulley: [side ? -1.75 : 1.75, 1.92, .02], side }))),
  pose(t) {
    const k = lift.at(t);
    return {
      body: { at: [0, ...HIPS], pitch: 0 },
      arm: { elbow: mix(12, 128, k), raise: 82, out: mix(88, 90, k), wrist: mix(-6, 8, k), twist: 0 },
      girdle: [-.002, .010, 0],
      bulge: Math.max(k, liftEffort.at(t) * .35),
      foot: { ...FEET, x: .13 },
      breath: liftAir.at(t),
      heat: liftEffort.at(t),
    };
  },
};
