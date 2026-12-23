// Pullovers: the arms swing from over the chest to behind the head, keeping the same bend.
import { barbell, bench, heavyDumbbell, together } from '../gear.js';
import { DEG, mix, track } from './timing.js';
import { fromHips } from './trunk.js';

const back = track([[1.9, 1, 1], [.3, 1], [1.45, 0, .98], [1, 0]]);
const effort = track([[1.6, .6], [.5, 1], [1.1, 1], [.8, .7], [.65, .5]]);
const air = track([[1.9, 1], [.35, 1], [1.4, 0], [1, 0]]);
const BENCH = .43;

// `reach`: from the shoulder to the hands; `fold`: how far the forearms turn from that line.
export const pullover = ({ hips, pitch, width, reach, fold, arc, spin = 0, foot, gear, views, neck, ground = [1.0, 1.8, -.15] }) => {
  const [y, z] = fromHips([1.392, .004], pitch), shoulder = [hips[0] + y, hips[1] + z], flat = Math.sqrt(reach ** 2 - (width - .166) ** 2);
  return {
    total: back.total,
    views,
    ground,
    gear,
    pose(t) {
      const k = back.at(t), long = flat + .020 * k, angle = mix(...arc, k), tilt = (angle + 90 + pitch) * DEG;
      return {
        body: { at: [0, ...hips], pitch },
        neck,
        arm: { world: { at: [0, shoulder[0] + long * Math.cos(angle * DEG), shoulder[1] - long * Math.sin(angle * DEG)], width, tip: -(angle + fold), spin, pole: [.55, -Math.cos(tilt), Math.sin(tilt)] } },
        girdle: [0, mix(-.002, .022, k), mix(.008, 0, k)],
        foot,
        breath: air.at(t),
        heat: effort.at(t),
      };
    },
  };
};

const ALONG = { front: { yaw: .95, y: .62, d: 5.6, up: 1.1, z: -.42 } };
export const barbellPullover = pullover({
  hips: [BENCH + .106, 0], pitch: -90, width: .205, reach: .527, fold: 20, arc: [-6, 96], neck: 3, views: ALONG, foot: { x: .215, z: .375, toes: 14, knees: 12 },
  gear: (fig) => together(bench(fig, { top: BENCH, from: -.96, to: .14 }), barbell(fig)),
});

// Only the shoulders on the bench, across it, with the hips low.
const ACROSS = { hips: [.425, .470], pitch: -77, width: .042, spin: 90, neck: 2, foot: { x: .17, z: .885, toes: 10, knees: 9 }, ground: [1.0, 1.9, .20], views: { front: { yaw: 1.0, y: .60, d: 5.1, up: .95, z: .12 } }, gear: (fig) => together(bench(fig, { top: BENCH, from: -.55, to: .55, across: -.02 }), heavyDumbbell(fig)) };
export const straightPullover = pullover({ ...ACROSS, reach: .594, fold: 3, arc: [-4, 88] });
export const bentPullover = pullover({ ...ACROSS, reach: .520, fold: 18, arc: [-4, 94] });
