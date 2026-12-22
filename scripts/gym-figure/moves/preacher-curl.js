import { dumbbells, together, zBar } from '../gear.js';
import { preacherBench } from '../machines.js';
import { DEG, mix, track } from './timing.js';
import { fromHips } from './trunk.js';

// Starts at the top, as on the sheet: down slowly, and back up.
const down = track([[1.9, 1, 1.02], [.3, 1], [1.2, 0, .95], [.9, 0]]);
const effort = track([[1.6, .5], [.6, .8], [.9, 1], [1.2, .95]]);
const air = track([[1.9, 1], [.35, 1], [1.15, 0], [.9, 0]]);
const SEAT = .47, HIPS = [SEAT + .092, -.09], PITCH = 14, ARM = 46, FOREARM = .322, UPPER = .272;
const [up, ahead] = fromHips([1.398, 0], PITCH), SHOULDER = [HIPS[0] + up - .012, HIPS[1] + ahead + .020];
const slope = (from, along, off) => [from[0] - along * Math.cos(ARM * DEG) - off * Math.sin(ARM * DEG), from[1] + along * Math.sin(ARM * DEG) - off * Math.cos(ARM * DEG)];
const ELBOW = slope(SHOULDER, UPPER, 0);

// `late`: seconds into the lap where it starts.
const preacher = ({ gear, width = .115, spin = 160, lean = -12, bend: [most, least] = [129, 21], late = 0 }) => ({
  total: down.total,
  views: { front: { yaw: .88, y: .74, d: 4.5, up: .35, z: .12 } },
  ground: [.9, 1.1, .1],
  gear: (fig) => together(preacherBench(fig, { seat: SEAT, at: HIPS[1], pad: { middle: slope(SHOULDER, .245, .052), facing: 90 - ARM, length: .33 } }), gear(fig)),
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
