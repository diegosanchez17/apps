import { bench, dumbbells, heavyDumbbell, kettlebell, together } from '../gear.js';
import { DEG, mix, track } from './timing.js';

// Squats without a bar on the back: straight down between the legs.
const squatTo = ({ times: [low, wait, high, rest], depth, lean: [from, to], balance: [up, ahead], stance, views, extra, unlocked = .010 }) => {
  const down = track([[low, 1, 1.05], [wait, 1], [high, 0, 1.05], [rest, 0]]);
  const effort = track([[low * .8, .55], [low * .2 + wait, 1], [high * .55, 1], [high * .45, .15], [rest, .05]]);
  const air = track([[low, 1], [wait, 1], [high, 0], [rest, .15]]);
  return {
    total: down.total,
    views,
    pose(t) {
      const k = down.at(t), tilt = mix(from, to, down.at(t + .09)), turn = tilt * DEG, go = effort.at(t);
      return {
        // What has to stay over the middle of the foot, from the hips: [height, depth].
        move: [0, mix(-unlocked, -depth, k), .046 - (up * Math.sin(turn) + ahead * Math.cos(turn))],
        tilt,
        spine: mix(-1, -3, k),
        neck: mix(0, -to * .6, down.at(t - .08)),
        thigh: Math.max(k, go * .8),
        foot: { z: -.004, ...stance, knees: mix(...stance.knees, k) },
        breath: air.at(t),
        heat: go,
        ...extra(k),
      };
    },
  };
};
const VIEWS = { front: { yaw: .8, y: .85, d: 4.9 }, back: { yaw: .8 + Math.PI * .92, y: .85, d: 4.9 } };

// The bell hangs from its handle, held by the sides against the chest.
const HANDLE = [0, 1.318, .212];
export const gobletSquat = {
  ...squatTo({
    times: [1.9, .45, 1.45, .75], depth: .545, lean: [1, 22], balance: [.44, .055], stance: { x: .175, toes: 24, knees: [30, 36] }, views: VIEWS,
    extra: () => ({ arm: { bar: { at: HANDLE, width: .058, tip: 70, lean: -36, spin: 90, pole: [.30, -1, .10] } }, girdle: [-.006, -.004, .006] }),
  }),
  gear: (fig) => kettlebell(fig, { parent: fig.chest, at: HANDLE }),
};

// Hands behind the head.
export const airSquat = {
  ...squatTo({
    times: [1.5, .12, 1.05, .6], depth: .500, lean: [1, 30], balance: [.42, .0], stance: { x: .155, toes: 16, knees: [24, 30] }, views: VIEWS,
    extra: () => ({ open: true, arm: { bar: { at: [0, 1.575, .010], width: .122, tip: -22, lean: -34, spin: 92, pole: [1, .05, .15] } }, girdle: [0, .012, -.004] }),
  }),
  gear: () => ({ show() {} }),
};

// Dumbbells hanging outside the thighs, whatever the trunk leans.
export const dumbbellSquat = {
  ...squatTo({
    times: [1.75, .2, 1.35, .7], depth: .430, lean: [1, 27], balance: [.42, .0], stance: { x: .125, toes: 10, knees: [12, 15] }, views: VIEWS,
    extra: (k) => ({ arm: { elbow: 6, raise: mix(3, 25, k), out: mix(9, 14, k), twist: 86 } }),
  }),
  gear: dumbbells,
};

// Wide, turned out, with the trunk upright and one dumbbell between the legs.
export const plieSquat = {
  ...squatTo({
    times: [1.8, .3, 1.35, .7], depth: .385, lean: [1, 9], balance: [.40, .02], stance: { x: .330, toes: 42, knees: [46, 52] }, unlocked: .058,
    views: { front: { yaw: .45, y: .84, d: 4.9 }, back: { yaw: Math.PI - .5, y: .84, d: 4.9 } },
    extra: (k) => ({ arm: { bar: { at: [0, .824, mix(.150, .110, k)], width: .040, tip: 180, spin: 90, pole: [.8, 0, -1] } }, girdle: [-.012, -.010, .010], hang: 0 }),
  }),
  gear: (fig) => heavyDumbbell(fig),
};

// Down until the glutes touch the bench behind.
export const dumbbellSquatToBench = {
  ...squatTo({
    times: [1.75, .3, 1.35, .7], depth: .395, lean: [1, 31], balance: [.42, .0], stance: { x: .125, toes: 10, knees: [12, 15] }, views: VIEWS,
    extra: (k) => ({ arm: { elbow: 6, raise: mix(3, 29, k), out: mix(9, 14, k), twist: 86 } }),
  }),
  gear: (fig) => together(dumbbells(fig), bench(fig, { top: .40, from: -.45, to: .45, across: -.325 })),
};
