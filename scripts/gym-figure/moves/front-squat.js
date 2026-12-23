import { barbell, bench, together } from '../gear.js';
import { DEG, mix, track } from './timing.js';

const down = track([[1.85, 1, 1.05], [.22, 1], [1.45, 0, 1.08], [.78, 0]]);
const effort = track([[1.5, .55], [.5, 1], [.8, 1], [.75, .1], [.75, 0]]);
const air = track([[2.85, 1], [.6, 0], [.65, 1], [.2, 1]]);
// On the front of the shoulders, against the collarbones.
const BAR = [0, 1.446, .064];

const frontWith = ({ depth = .525 } = {}) => ({
  total: down.total,
  views: { front: { yaw: .8, y: .85, d: 4.9 }, back: { yaw: .8 + Math.PI * .92, y: .85, d: 4.9 } },
  gear: (fig) => barbell(fig, { parent: fig.chest, at: BAR }),
  pose(t) {
    const k = down.at(t), hips = down.at(t + .09), head = down.at(t - .08), go = effort.at(t);
    const tilt = mix(1, 24, hips), lean = tilt * DEG, up = BAR[1] - .893, front = BAR[2] + .001;
    return {
      // Sits between the legs, with the bar in a straight line over the middle of the foot.
      move: [0, mix(-.012, -depth, k), .050 - (up * Math.sin(lean) + front * Math.cos(lean))],
      tilt,
      spine: mix(-1, -3, k),
      neck: mix(0, -16, head),
      thigh: Math.max(k, go * .8),
      // High elbows, with the bar on the fingers.
      arm: { bar: { at: BAR, width: .268, tip: -78, pole: [.05, -.38, 1] } },
      girdle: [-.004, .012, .010],
      foot: { x: .165, z: -.004, toes: 20, knees: mix(28, 32, k) },
      breath: air.at(t),
      heat: go,
    };
  },
});
export const frontSquat = frontWith();

// Arms crossed over the bar, each hand on the other shoulder.
const crossed = (squat) => ({
  ...squat,
  pose(t) {
    const pose = squat.pose(t), hand = (high, front) => ({ bar: { at: [0, BAR[1] + high, BAR[2] + front], width: -.115, tip: -40, lean: -48, spin: 20, pole: [.50, -.10, 1] } });
    return { ...pose, arm: [hand(.004, .010), hand(.004, .010)] };
  },
});
export const crossedSquat = crossed(frontSquat);
// Down until the glutes touch the bench behind.
const TOP = .40, onto = crossed(frontWith({ depth: .893 - TOP - .098 }));
export const frontSquatToBench = { ...onto, gear: (fig) => together(onto.gear(fig), bench(fig, { top: TOP, from: -.45, to: .45, across: -.315 })) };

// In the crook of the elbows, with the hands clasped ahead of the chest.
const CROOK = [0, 1.212, .222];
export const zercherSquat = {
  ...frontSquat,
  gear: (fig) => barbell(fig, { parent: fig.chest, at: CROOK }),
  pose(t) {
    const k = down.at(t), tilt = mix(0, 27, down.at(t + .09)), lean = tilt * DEG, above = CROOK[1] - .893, front = CROOK[2] + .001;
    return {
      ...frontSquat.pose(t),
      move: [0, mix(-.012, -.485, k), mix(.170, .062, k) - (above * Math.sin(lean) + front * Math.cos(lean))],
      tilt,
      neck: mix(0, -18, k),
      arm: { bar: { at: [0, 1.392, .378], width: .032, tip: 46, lean: -24, spin: 90, pole: [.12, -1, -.1] } },
      girdle: [-.006, -.002, .010],
      foot: { x: .175, z: -.004, toes: 22, knees: mix(30, 34, k) },
    };
  },
};
