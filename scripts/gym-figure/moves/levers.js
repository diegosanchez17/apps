// Machines with levers, and presses against two cables.
import { cableHandle, raisedBench, together } from '../gear.js';
import { pressArms } from '../machines.js';
import { crossover } from './cable-shoulders.js';
import { INCLINED } from './incline-press.js';
import { CHAIR, machinePress, seatedPress } from './seated-press.js';
import { mix, track } from './timing.js';
import { fromHips } from './trunk.js';

const out = track([[1.2, 1, .92], [.45, 1], [1.9, 0, 1.02], [.35, 0]]);
const effort = track([[.75, 1], [.45, .7], [.45, .6], [1.6, .6], [.65, .8]]);
const air = track([[1.2, 0], [.4, 0], [1.9, 1], [.4, 1]]);

// An arc from one point to another [height, depth]; its centre is `off` metres to one side of the line between them.
export function swing(near, far, off) {
  const d = [far[0] - near[0], far[1] - near[1]], size = Math.hypot(...d);
  const pivot = [(near[0] + far[0]) / 2 - d[1] / size * off, (near[1] + far[1]) / 2 + d[0] / size * off], radius = Math.hypot(near[0] - pivot[0], near[1] - pivot[1]);
  const angle = (p) => Math.atan2(p[1] - pivot[1], p[0] - pivot[0]), from = angle(near);
  let turn = angle(far) - from;
  if (Math.abs(turn) > Math.PI) turn -= Math.sign(turn) * 2 * Math.PI;
  return { pivot, at: (k) => [pivot[0] + radius * Math.cos(from + turn * k), pivot[1] + radius * Math.sin(from + turn * k)] };
}

const { SHOULDER, SEAT, PITCH, point } = CHAIR, from = ([y, z]) => [SHOULDER[0] + y, SHOULDER[1] + z];
const leverPress = ({ near, far, off, wide, width, tips, poles, view, spin = 0 }) => {
  const path = swing(from(near), from(far), off);
  return {
    ...seatedPress,
    total: out.total,
    views: { front: { yaw: .80, y: .90, d: 5.4, up: .25, z: .08, ...view } },
    gear: (fig) => pressArms(fig, { seat: SEAT, back: { middle: point([1.20, -.112]), facing: 90 + PITCH, length: .66 }, pivot: [wide, ...path.pivot], out: .075 }),
    pose(t) {
      const k = out.at(t);
      return {
        ...seatedPress.pose(t), neck: 4,
        arm: { world: { at: [0, ...path.at(k)], width: mix(...width, k), tip: mix(...tips, k), spin, pole: poles[0].map((v, i) => mix(v, poles[1][i], k)) } },
        girdle: [-.006, -.004, mix(-.012, .004, k)],
        breath: air.at(t), heat: effort.at(t),
      };
    },
  };
};
export const inclineLeverPress = leverPress({ near: [.005, .195], far: [.340, .455], off: -.80, wide: .36, width: [.300, .215], tips: [38, 54], poles: [[1, -.75, -.4], [1, -.9, 0]] });
export const declineLeverPress = leverPress({ near: [-.165, .190], far: [-.330, .470], off: .80, wide: .34, width: [.295, .220], tips: [98, 124], poles: [[1, -.25, -.7], [1, -.5, -.2]] });
export const leverShoulderPress = machinePress;
// Handles beside the hips, straight down with the elbows close.
export const dipMachine = leverPress({ near: [-.400, .120], far: [-.560, .100], off: .62, wide: .255, width: [.255, .255], tips: [172, 180], spin: 90, poles: [[.12, 0, -1], [.15, 0, -1]] });

// A cable in each hand, coming from behind: the hands meet ahead.
const cablePush = ({ body, near, far, tips, pulley, gear = () => [], views, ground, extra }) => ({
  total: out.total,
  views,
  ground,
  gear: (fig) => together(...gear(fig), ...[0, 1].map((side) => cableHandle(fig, { pulley: [side ? -pulley[0] : pulley[0], pulley[1], pulley[2]], side }))),
  pose(t) {
    const k = out.at(t), [y, z] = fromHips([1.398, 0], body.pitch), at = (i) => [body.at[1] + y, body.at[2] + z][i] + mix(near[i], far[i], k);
    return {
      body,
      arm: { world: { at: [0, at(0), at(1)], width: mix(.360, .062, k ** 1.15), tip: mix(...tips, k), lean: mix(4, -14, k), pole: [1, mix(-.45, -.7, k), mix(-.6, 0, k)] } },
      girdle: [-.006, -.004, mix(-.012, .008, k)],
      ...extra,
      breath: air.at(t), heat: effort.at(t),
    };
  },
});
const seat = (fig) => raisedBench(fig, { lean: -PITCH, middle: point([1.22, -.146]), length: .66, seat: { top: SEAT, from: -.12, to: .27 } });
export const seatedCablePush = cablePush({
  body: { at: [0, ...CHAIR.HIPS], pitch: PITCH }, near: [-.085, .165], far: [-.075, .572], tips: [84, 92], pulley: [1.55, 1.22, -.95],
  gear: (fig) => [seat(fig)], views: { front: { yaw: .62, y: .88, d: 5.0, up: .35, z: .12 } }, ground: seatedPress.ground,
  extra: { neck: 5, foot: { x: .20, z: .42, toes: 14, knees: 12 } },
});
export const standingCablePush = cablePush({
  body: { at: [0, .868, -.012], pitch: 7 }, near: [-.085, .165], far: [-.070, .574], tips: [84, 92], pulley: [1.55, 1.36, -1.10],
  views: { front: { yaw: .55, y: .98, d: 5.0, up: .25, z: .1 } },
  extra: { neck: -4, foot: crossover.pose(0).foot },
});
// Across the trunk, leaning back on a raised bench, from low pulleys.
export const inclineCablePush = cablePush({
  body: { at: [0, ...INCLINED.HIPS], pitch: INCLINED.PITCH }, near: [.075, .150], far: [.430, .386], tips: [30, 42], pulley: [1.40, .25, -.85],
  gear: (fig) => [INCLINED.bench(fig)], views: { front: { yaw: .72, y: .72, d: 4.8, up: 1.7, z: -.04 } }, ground: [1.2, 1.5, -.05],
  extra: { neck: 4, foot: { x: .215, z: .43, toes: 14, knees: 12 } },
});

// Rows with the chest on a pad. The handles hang from an axis ahead.
const pull = track([[1.15, 1, .95], [1, 1], [1.75, 0, 1.05], [.5, 0]]), blades = track([[.8, 1], [2.1, 1], [1.2, 0], [.3, 0]]);
const pullEffort = track([[.8, .85], [.35, 1], [1, 1], [1.75, .3], [.5, .2]]), pullAir = track([[1.15, 0], [.9, 0], [1.85, 1], [.5, .9]]);
const UP = 3, SITS = [SEAT + .092, 0], onPad = (at) => { const [y, z] = fromHips(at, UP); return [SITS[0] + y, SITS[1] + z]; };
const leverRow = ({ start, end, off, wide, width, tips, spin, poles, views, high = 1.235 }) => {
  const pad = onPad([high, .150]), [y, z] = onPad([1.398, 0]), path = swing([y + start[0], z + start[1]], onPad(end), off);
  return {
    total: pull.total,
    views,
    ground: [1.0, 1.3, .12],
    gear: (fig) => pressArms(fig, { seat: SEAT, back: { middle: pad, facing: -90 + UP, length: .34, width: .22 }, pivot: [wide, ...path.pivot], out: .080, column: pad[1] + .62 }),
    pose(t) {
      const k = pull.at(t), set = blades.at(t);
      return {
        body: { at: [0, ...SITS], pitch: UP },
        neck: -2,
        arm: { world: { at: [0, ...path.at(k)], width: mix(...width, k), tip: mix(...tips, k), spin, pole: poles[0].map((v, i) => mix(v, poles[1][i], k)) } },
        girdle: [mix(.004, -.010, set), mix(start[0] > 0 ? .024 : 0, -.008, set), mix(.018, -.018, set)],
        foot: { x: .27, z: .24, toes: 24, knees: 34 },
        bulge: k * .7,
        breath: pullAir.at(t), heat: pullEffort.at(t),
      };
    },
  };
};
export const isoRow = leverRow({
  start: [-.090, .584], end: [1.215, .095], off: -.95, wide: .34, width: [.225, .245], tips: [100, 92], spin: 90, poles: [[.4, -1, -.3], [.12, -.6, -1]],
  views: { back: { yaw: Math.PI - .85, y: .92, d: 5.5, up: .5, z: .22 }, front: { yaw: 1.05, y: .92, d: 5.6, up: .4, z: .22 } },
});
export const highRow = leverRow({
  start: [.420, .400], end: [1.290, .120], off: -.85, wide: .36, width: [.300, .300], tips: [36, 62], spin: 0, poles: [[.8, -1, .1], [.45, -1, -.45]], high: 1.170,
  views: { back: { yaw: Math.PI - .80, y: 1.05, d: 5.9, up: .5, z: .20 }, front: { yaw: 1.0, y: 1.05, d: 5.9, up: .4, z: .20 } },
});
