import { cableBar, cableRope } from '../gear.js';
import { DEG, mix, track } from './timing.js';
import { fromHips } from './trunk.js';

const pull = track([[1.2, 1, .95], [.7, 1], [1.75, 0, 1.05], [.5, 0]]);
const effort = track([[.8, .85], [.4, 1], [.7, 1], [1.75, .35], [.5, .3]]);
const air = track([[1.25, 0], [.65, 0], [1.8, 1], [.45, .9]]);
const HIPS = [.868, -.150], PITCH = 30, REACH = .572, WIDTH = .270;
const [up, ahead] = fromHips([1.398, 0], PITCH), SHOULDER = [HIPS[0] + up, HIPS[1] + ahead];

export const straightArmPulldown = {
  total: pull.total,
  views: { front: { yaw: .95, y: .98, d: 5.2, z: .24 }, back: { yaw: Math.PI - .85, y: .98, d: 5.2, z: .24 } },
  ground: [.9, 1.2, .1],
  gear: (fig) => cableBar(fig, { pulley: [0, 2.35, 1.02], half: .42 }),
  pose(t) {
    const k = pull.at(t), blades = pull.at(t + .08), angle = mix(108, 4, k) * DEG;
    return {
      body: { at: [0, ...HIPS], pitch: PITCH },
      neck: -12,
      arm: { world: { at: [0, SHOULDER[0] - REACH * Math.cos(angle), SHOULDER[1] + REACH * Math.sin(angle)], width: WIDTH, tip: 180 - angle / DEG, pole: [1, mix(-.35, 0, k), mix(-.1, -.9, k)] } },
      girdle: [0, mix(.010, -.010, blades), mix(.008, -.006, blades)],
      foot: { x: .11, z: -.02, toes: 9, knees: 8 },
      breath: air.at(t),
      heat: effort.at(t),
    };
  },
};

// With a rope, one foot ahead of the other; its ends come apart beside the thighs.
export const ropeStraightArm = {
  ...straightArmPulldown,
  gear: (fig) => cableRope(fig, { pulley: [0, 2.35, 1.02], length: .24 }),
  pose(t) {
    const k = pull.at(t), pose = straightArmPulldown.pose(t), angle = mix(112, 6, k) * DEG, width = mix(.085, .215, k);
    return {
      ...pose,
      arm: { world: { ...pose.arm.world, at: [0, SHOULDER[0] - .584 * Math.cos(angle), SHOULDER[1] + .584 * Math.sin(angle)], width, tip: 180 - angle / DEG, spin: 90 } },
      foot: [{ x: .105, z: .10, toes: 6, knees: 5 }, { x: .105, z: -.20, toes: 10, knees: 6 }],
    };
  },
};
