// Rows on a pad, from a bench and with one hand, and shrugs that are not with a bar.
import { barbell, bench, cableHandle, dumbbells, lowPulley, raisedBench, together } from '../gear.js';
import { chestPad, landmine, leverArms } from '../machines.js';
import { ON_HIP, oneSide } from './aim.js';
import { flatReverseFly } from './fly.js';
import { inclineRow, row } from './row.js';
import { kneelingRow, ROW, rowBench, seatedRow } from './seated-row.js';
import { dumbbellShrug } from './shrug.js';
import { DEG, mix, track } from './timing.js';
import { fromHips } from './trunk.js';

// A second with the weight up.
const pull = track([[1.05, 1, .95], [1, 1], [1.6, 0, 1.05], [.5, 0]]), blades = track([[.75, 1], [1.95, 1], [1.1, 0], [.35, 0]]);
const effort = track([[.7, .85], [.35, 1], [1, 1], [1.6, .35], [.5, .3]]), air = track([[1.05, 0], [.9, 0], [1.7, 1], [.5, .9]]);
const life = (t) => ({ breath: air.at(t), heat: effort.at(t) });
const squeezed = (set, z = [.012, -.020]) => [mix(.002, -.012, set), 0, mix(...z, set)];

// Lying on a raised bench with straight arms: only the shoulder blades come together.
const { at: STAND, pitch: SLOPE } = inclineRow.pose(0).body, hang = fromHips([1.398, 0], SLOPE), HUNG = [STAND[1] + hang[0] - .588, STAND[2] + hang[1]];
export const bladeSqueeze = {
  ...inclineRow,
  total: pull.total,
  views: { back: { yaw: Math.PI - .55, y: .70, d: 4.4, up: 1.2, z: .10 }, front: { ...inclineRow.views.front, d: 4.7 } },
  pose(t) {
    const k = pull.at(t), z = mix(.022, -.026, k), a = SLOPE * DEG;
    return { ...inclineRow.pose(0), arm: { world: { at: [0, HUNG[0] - z * Math.sin(a) + .001, HUNG[1] + z * Math.cos(a)], width: .195, tip: 180, spin: 90, pole: [.4, -.2, -1] } }, girdle: [mix(.004, -.016, k), 0, z], ...life(t) };
  },
};

// Chest on the pad of a T-bar machine.
const LEANS = 56, STEP = .10, HIPS = [.900, -.245], on = (at) => { const [y, z] = fromHips(at, LEANS); return [HIPS[0] + y, HIPS[1] + z]; }, JOINT = on([1.398, 0]), PIVOT = [.06, -1.28];
const FAR = [JOINT[0] - .580, JOINT[1] + .050], LONG = Math.hypot(FAR[0] - PIVOT[0], FAR[1] - PIVOT[1]);
export const lyingTBarRow = {
  total: pull.total,
  views: { back: { yaw: Math.PI - .75, y: .78, d: 5.6, up: .9, z: -.16 }, front: { yaw: .90, y: .78, d: 5.6, up: .5, z: -.10 } },
  ground: [1.0, 1.9, -.25],
  gear: (fig) => together(chestPad(fig, { pad: { middle: on([1.215, .140]), facing: LEANS - 90, length: .42 }, step: { top: STEP, from: -.36, to: -.02 } }), landmine(fig, { pivot: PIVOT, ahead: .30 })),
  pose(t) {
    const k = pull.at(t), y = mix(FAR[0], JOINT[0] - .318, k);
    return {
      body: { at: [0, ...HIPS], pitch: LEANS }, neck: -18,
      arm: { world: { at: [0, y, PIVOT[1] + Math.sqrt(LONG ** 2 - (y - PIVOT[0]) ** 2)], width: mix(.200, .200, k), tip: mix(176, 172, k), spin: 90, pole: [mix(.6, .45, k), -.2, -1] } },
      girdle: squeezed(blades.at(t)),
      foot: { x: .20, z: -.20, y: STEP, toes: 9, knees: 9 },
      ...life(t),
    };
  },
};

// Standing on a bench, the bar hangs past its end.
const HIGH = .40;
export const benchTopRow = {
  ...row,
  views: { front: { yaw: .95, y: .98, d: 5.4, up: .15, z: .02 }, back: { yaw: Math.PI - .95, y: .98, d: 5.4, up: .5, z: -.02 } },
  gear: (fig) => together(bench(fig, { top: HIGH, from: -.92, to: .130 }), barbell(fig)),
  pose(t) {
    const pose = row.pose(t), up = ([x, y, z]) => [x, y + HIGH, z];
    return { ...pose, body: { ...pose.body, at: up(pose.body.at) }, arm: { world: { ...pose.arm.world, at: up(pose.arm.world.at) } }, foot: { x: .085, z: 0, y: HIGH, toes: 6, knees: 5 } };
  },
};

// Face down on a tall bench; the bar goes up to its underside.
const PRONE = flatReverseFly.pose(0), TALL = .76, LIES = [TALL + .118, 0], AHEAD = LIES[1] + .505;
export const lyingBarRow = {
  total: pull.total,
  views: { back: { yaw: Math.PI - .85, y: .66, d: 5.6, up: 1.4, z: .10 }, front: { yaw: .90, y: .66, d: 5.6, up: .6, z: .10 } },
  ground: [1.1, 1.9, 0],
  gear: (fig) => together(bench(fig, { top: TALL, from: -.52, to: .86 }), barbell(fig)),
  pose(t) {
    const k = pull.at(t);
    return {
      ...PRONE, move: undefined, body: { at: [0, ...LIES], pitch: 90 },
      arm: { world: { at: [0, mix(LIES[0] - .576, TALL - .155, k), mix(AHEAD, AHEAD - .060, k)], width: .285, tip: mix(180, 178, k), pole: [mix(.8, .75, k), -.1, -1] } },
      girdle: squeezed(blades.at(t)),
      ...life(t),
    };
  },
};

// Seated at the low pulley with one hand: the palm turns from down to facing the trunk.
const { shoulder, belly, pulley } = ROW;
export const oneArmSeatedRow = {
  ...oneSide(seatedRow, { gear: (fig) => together(rowBench(fig), cableHandle(fig, { pulley })) }),
  pose(t) {
    const k = pull.at(t), pose = seatedRow.pose(t);
    return { ...pose, arm: [{ world: { at: [0, mix(shoulder[0] - .180, belly[0] + .030, k), mix(shoulder[1] + .562, belly[1] - .080, k)], width: mix(.110, .205, k), tip: mix(106, 92, k), spin: mix(4, 88, k), pole: [mix(.5, .12, k), -1, -.3] } }, ON_HIP], girdle: [pose.girdle, [0, 0, 0]], bulge: [k * .7, 0], ...life(t) };
  },
};
oneArmSeatedRow.total = pull.total;

// Kneeling below a high pulley, one hand: the palm turns towards the body on its way to the side of the chest.
export const kneelingOneRow = {
  ...oneSide(kneelingRow, { gear: (fig) => cableHandle(fig, { pulley: [.16, 2.35, 1.25] }) }),
  total: pull.total,
  pose(t) {
    const k = pull.at(t), pose = kneelingRow.pose(0), away = fromHips([1.398, 0], pose.body.pitch), y = pose.body.at[1] + away[0], z = pose.body.at[2] + away[1];
    return { ...pose, arm: [{ world: { at: [0, mix(y + .376, y - .110, k), mix(z + .455, z + .110, k)], width: mix(.165, .235, k), tip: mix(50, 40, k), spin: mix(0, 62, k), pole: [mix(.9, .35, k), -1, mix(.1, -.4, k)] } }, ON_HIP], girdle: [[mix(.004, -.010, k), mix(.024, -.008, k), mix(.008, -.016, k)], [0, 0, 0]], bulge: [k * .7, 0], ...life(t) };
  },
};

// Long stance in front of a low pulley: the palm turns up while the elbow goes back.
const LOW = [.12, .34, 1.50], TRUNK = 20, SITS = [.795, -.130], lean = (at) => { const [y, z] = fromHips(at, TRUNK); return [SITS[0] + y, SITS[1] + z]; }, S = lean([1.398, 0]), WAIST = lean([1.130, .085]);
export const shotgunRow = {
  total: pull.total, only: 'left',
  views: { back: { yaw: Math.PI - .85, y: .84, d: 5.6, up: .3, z: .24 }, front: { yaw: .95, y: .84, d: 5.6, up: .25, z: .28 } },
  ground: [.9, 1.8, .30],
  gear: (fig) => together(lowPulley(fig, { at: LOW }), cableHandle(fig, { pulley: LOW })),
  pose(t) {
    const k = pull.at(t), set = blades.at(t);
    return {
      body: { at: [0, ...SITS], pitch: TRUNK }, neck: -10, twist: mix(-10, 4, k),
      arm: [{ world: { at: [0, mix(S[0] - .295, WAIST[0], k), mix(S[1] + .548, WAIST[1], k)], width: mix(.140, .205, k), tip: mix(122, 98, k), spin: mix(60, 172, k), pole: [mix(.4, .12, k), -.8, -.7] } }, ON_HIP],
      girdle: [[mix(.004, -.010, set), 0, mix(.022, -.018, set)], [0, 0, 0]],
      foot: [{ x: .105, z: -.52, toes: 14, knees: 8, heel: 26 }, { x: .105, z: .22, toes: 5, knees: 5 }],
      bulge: [k * .7, 0],
      ...life(t),
    };
  },
};

// Between the handles of a machine.
export const leverShrug = {
  ...dumbbellShrug,
  views: { back: { yaw: Math.PI - .55, y: .92, d: 5.8, z: -.14 }, front: { yaw: .60, y: .92, d: 5.5, z: -.08 } },
  ground: [1.0, 1.3, 0],
  gear: (fig) => leverArms(fig, { pivot: [.62, -.82], out: .345 }),
};
