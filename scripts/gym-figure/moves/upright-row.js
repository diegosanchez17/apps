import { barbell, cableBar, dumbbells, lowPulley, together } from '../gear.js';
import { smithRails } from '../machines.js';
import { oneSide } from './aim.js';
import { mix, track } from './timing.js';

const lift = track([[1.2, 1, .95], [1, 1], [1.7, 0, 1.05], [.45, 0]]);
const effort = track([[.9, .85], [.3, 1], [1, 1], [1.7, .25], [.45, .1]]);
const air = track([[1.25, 0], [.9, 0], [1.75, 1], [.45, .9]]);

export const uprightRow = {
  total: lift.total,
  views: { front: { yaw: .42, y: .92, d: 4.9 }, back: { yaw: Math.PI - .42, y: .92, d: 4.9 } },
  gear: (fig) => barbell(fig),
  pose(t) {
    const k = lift.at(t), late = lift.at(t - .05);
    return {
      move: [0, -.008, 0],
      // Close to the body, round the chest; the elbows lead, up and out.
      arm: { world: { at: [0, mix(.822, 1.352, k), .112 + .078 * k ** 1.6], width: .150, tip: mix(172, 128, k), lean: mix(0, -20, k), pole: [1, mix(-.1, .22, k), mix(-.8, -.05, k)] } },
      girdle: [0, mix(0, .030, late), 0],
      neck: mix(0, -4, k),
      foot: { x: .12, z: 0, toes: 9, knees: 8 },
      breath: air.at(t),
      heat: effort.at(t),
    };
  },
};

export const dumbbellUprightRow = {
  ...uprightRow,
  gear: dumbbells,
  pose(t) { const pose = uprightRow.pose(t); return { ...pose, arm: { world: { ...pose.arm.world, width: mix(.150, .165, lift.at(t)) } } }; },
};
const PULLEY = [0, .10, .46];
export const cableUprightRow = {
  ...uprightRow,
  views: { front: { yaw: .62, y: .90, d: 4.9, z: .10 }, back: { yaw: Math.PI - .55, y: .90, d: 4.9, z: .10 } },
  ground: [.8, .8, .05],
  gear: (fig) => together(lowPulley(fig, { at: PULLEY }), cableBar(fig, { pulley: PULLEY, half: .25 })),
};

// On rails, just ahead of the chest.
const RAIL = .168;
export const smithUprightRow = {
  ...uprightRow,
  gear: (fig) => together(barbell(fig), smithRails(fig, { z: RAIL })),
  pose(t) { const k = lift.at(t), pose = uprightRow.pose(t); return { ...pose, arm: { world: { ...pose.arm.world, at: [0, mix(.838, 1.352, k), RAIL], tip: mix(166, 126, k) } } }; },
};
export const oneArmUprightRow = oneSide(dumbbellUprightRow, { gear: (fig) => dumbbells(fig, { sides: [0] }) });
