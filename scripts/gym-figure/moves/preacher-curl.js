import { cableBar, dumbbells, lowPulley, together, zBar } from '../gear.js';
import { curlLever, preacherBench } from '../machines.js';
import { oneSide } from './aim.js';
import { DEG, mix, track } from './timing.js';
import { fromHips } from './trunk.js';

// Starts at the top, as on the sheet: down slowly, and back up.
const down = track([[1.9, 1, 1.02], [.3, 1], [1.2, 0, .95], [.9, 0]]);
const effort = track([[1.6, .5], [.6, .8], [.9, 1], [1.2, .95]]);
const air = track([[1.9, 1], [.35, 1], [1.15, 0], [.9, 0]]);
const SEAT = .47, HIPS = [SEAT + .092, -.09], PITCH = 14, ARM = 46, FOREARM = .322, UPPER = .272;
const [up, ahead] = fromHips([1.398, 0], PITCH), SHOULDER = [HIPS[0] + up - .012, HIPS[1] + ahead + .020];
export const slope = (from, along, off) => [from[0] - along * Math.cos(ARM * DEG) - off * Math.sin(ARM * DEG), from[1] + along * Math.sin(ARM * DEG) - off * Math.cos(ARM * DEG)];
const ELBOW = slope(SHOULDER, UPPER, 0);

const stand = (fig) => preacherBench(fig, { seat: SEAT, at: HIPS[1], pad: { middle: slope(SHOULDER, .245, .052), facing: 90 - ARM, length: .33 } });

// `late`: seconds into the lap where it starts.
export const preacher = ({ gear, width = .115, spin = 160, lean = -12, bend: [most, least] = [129, 21], late = 0 }) => ({
  total: down.total,
  views: { front: { yaw: .88, y: .74, d: 4.5, up: .35, z: .12 } },
  ground: [.9, 1.1, .1],
  gear: (fig) => together(stand(fig), gear(fig)),
  pose(time) {
    const t = time + late, k = down.at(t), bend = mix(most, least, k), angle = (ARM + bend) * DEG;
    return {
      body: { at: [0, ...HIPS], pitch: PITCH },
      neck: mix(2, 6, k),
      arm: { world: { at: [0, ELBOW[0] - FOREARM * Math.cos(angle), ELBOW[1] + FOREARM * Math.sin(angle)], width, tip: 180 - angle / DEG + mix(-3, 6, k), lean, spin, pole: [.12, -1, .35] } },
      girdle: [-.010, -.012, .020],
      bulge: 1 - k,
      foot: { x: .20, z: .20, toes: 14, knees: 14 },
      breath: air.at(t),
      heat: effort.at(t),
    };
  },
});
export const preacherCurl = preacher({ gear: (fig) => zBar(fig, { under: true }) });
export const preacherDumbbells = preacher({ gear: dumbbells, width: .160, spin: 180 });
export const preacherHammer = preacher({ gear: dumbbells, width: .160, spin: 90, lean: 0 });
// Palms down, from straight arms.
export const reversePreacher = preacher({ gear: (fig) => zBar(fig, { wide: true }), width: .170, spin: 20, lean: 0, bend: [126, 21], late: 2.05 });

// One arm; the other one lies across the pad.
const [ASIDE, FRONT] = slope(SHOULDER, .335, -.045);
export const oneArmPreacher = oneSide(preacherDumbbells, {
  gear: (fig) => together(stand(fig), dumbbells(fig, { sides: [0] })),
  other: { world: { at: [0, ASIDE, FRONT], width: .020, tip: 110, lean: -62, spin: 10, pole: [1, -.7, .2] } },
});
// On the machine, from straight arms.
export const machinePreacher = preacher({ gear: (fig) => curlLever(fig, { pivot: ELBOW }), width: .165, spin: 180, lean: 0, late: 2.05 });

// From a low pulley ahead of the pad.
const PULLEY = [0, .10, 1.00];
export const cablePreacher = { ...preacher({ gear: (fig) => together(lowPulley(fig, { at: PULLEY }), cableBar(fig, { pulley: PULLEY, half: .27 })), width: .165, spin: 180, lean: 0, late: 2.05 }), views: { front: { yaw: .88, y: .74, d: 5.0, up: .4, z: .28 } } };

// The same machine the other way: the arms straighten against the lever.
const push = track([[1.15, 1, .97], [.8, 1], [1.7, 0, 1.03], [.4, 0]]);
const pushEffort = track([[.8, .85], [.35, 1], [.8, 1], [1.7, .35], [.4, .3]]), pushAir = track([[1.15, 0], [.75, 0], [1.75, 1], [.4, .9]]);
export const machineExtension = {
  ...machinePreacher,
  total: push.total,
  pose(t) {
    const k = push.at(t), bend = mix(116, 13, k), angle = (ARM + bend) * DEG, pose = machinePreacher.pose(0);
    return {
      ...pose,
      neck: 3,
      arm: { world: { ...pose.arm.world, at: [0, ELBOW[0] - FOREARM * Math.cos(angle), ELBOW[1] + FOREARM * Math.sin(angle)], tip: 180 - angle / DEG + mix(4, -4, k), spin: 8 } },
      bulge: 0,
      breath: pushAir.at(t),
      heat: pushEffort.at(t),
    };
  },
};
