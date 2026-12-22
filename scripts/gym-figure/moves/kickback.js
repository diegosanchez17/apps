import { ankleCuff, lowPulley, post, together } from '../gear.js';
import { mix, track } from './timing.js';

const kick = track([[1.3, 1, .98], [1, 1], [1.75, 0, 1.05], [.35, 0]]);
const effort = track([[.9, .8], [.4, 1], [1, 1], [1.75, .3], [.35, .2]]);
const air = track([[1.3, 0], [.9, 0], [1.8, 1], [.4, .9]]);
const PULLEY = [0, .10, .60], BAR = { y: 1.16, z: .50 };

export const kickback = {
  total: kick.total,
  only: 'left',
  views: { front: { yaw: 1.15, y: .84, d: 5.0, z: -.04 }, back: { yaw: Math.PI - .85, y: .84, d: 5.0, z: -.04 } },
  ground: [.7, 1.1, 0],
  gear: (fig) => together(post(fig, { at: [0, .68], height: 1.45, bar: BAR }), lowPulley(fig, { at: PULLEY }), ankleCuff(fig, { pulley: PULLEY })),
  pose(t) {
    const k = kick.at(t), pitch = mix(13, 25, k), swing = Math.sin(Math.PI * k);
    return {
      body: { at: [mix(-.02, -.03, k), .879, mix(-.050, -.075, k)], pitch },
      neck: -pitch * .55,
      arm: { world: { at: [0, BAR.y, BAR.z], width: .17, tip: 78, pole: [.45, -1, -.2] } },
      foot: [null, { x: .075, z: -.015, toes: 6, knees: 5 }],
      leg: [{ hip: mix(37, -15, k), knee: mix(30, 17, k) + swing * 4, ankle: mix(0, 14, k), out: mix(1, 4, k) }, null],
      breath: air.at(t),
      heat: effort.at(t),
    };
  },
};
