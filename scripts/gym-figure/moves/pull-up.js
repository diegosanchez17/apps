import { pullUpBar } from '../gear.js';
import { mix, track } from './timing.js';
import { fromHips } from './trunk.js';

const lift = track([[1.35, 1, .95], [.6, 1], [1.95, 0, 1.08], [.6, 0]]);
// The shoulder blades go down before the elbows bend, and are the last to let go.
const blades = track([[.7, 1], [2.2, 1], [1.2, 0], [.4, 0]]);
const effort = track([[.5, .8], [.75, 1], [.75, 1], [1.9, .25], [.6, .15]]);
const air = track([[1.4, 0], [.5, 0], [2, 1], [.6, .9]]);

const BAR = [0, 2.2, 0];
// The trunk stays 30° back all the way, arched at the waist.
const HIPS = -20, WAIST = -10;
const SHOULDER = fromHips([1.398, 0], HIPS, WAIST), CHEST = fromHips([1.345, .143], HIPS, WAIST);
// Hips when the arms are straight and when the upper chest reaches the bar.
const HANG = [1.645 - SHOULDER[0], -.075 - SHOULDER[1]], UP = [BAR[1] - CHEST[0], BAR[2] - CHEST[1]];

export const pullUp = {
  total: lift.total,
  views: { front: { yaw: .55, y: 1.5, d: 5.15 }, back: { yaw: Math.PI - .5, y: 1.5, d: 5.15 } },
  ground: null,
  gear: (fig) => pullUpBar(fig, { at: BAR }),
  pose(t) {
    const k = lift.at(t), set = blades.at(t), late = lift.at(t - .12);
    return {
      body: { at: [0, mix(HANG[0], UP[0], k), mix(HANG[1], UP[1], k)], pitch: HIPS },
      spine: WAIST,
      neck: mix(-4, 4, k),
      arm: { world: { at: BAR, width: .39, tip: 0, pole: [mix(1, .55, k), mix(-.4, -1, k), mix(.35, .05, k)] } },
      girdle: [mix(.004, -.008, set), mix(.034, -.012, set), mix(.004, -.014, set)],
      leg: { hip: -12 + (k - late) * 14, knee: 78 + (k - late) * 10, ankle: 30, out: 2 },
      bulge: k * .8,
      breath: air.at(t),
      heat: effort.at(t),
    };
  },
};
