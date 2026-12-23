// Lifts whose load changes along the way: a bar with rubber bands or with chains at its ends.
import { bands, barbell, chain, chainHandle, floorWeight, onBar, together, zBar } from '../gear.js';
import { Vector3 } from 'three';
import { benchPress, floorPress, press } from './bench-press.js';
import { closeZBarCurl } from './curl.js';
import { deadlift, rackPull, sumoDeadlift } from './deadlift.js';
import { lyingExtension } from './skull-crusher.js';
import { BAR, boxSquatWith, onBack, squatWith } from './squat.js';
import { track } from './timing.js';

const ENDS = [-1, 1], AT = .560;
// `at`: where the bar is when it rests on the back, instead of in the hands.
// Held down by something heavy at each side.
const heldDown = (fig, { at = null, z = 0, rest = .55 } = {}) => together(
  ...ENDS.map((end) => floorWeight(fig, { at: [end * AT, z], size: [.10, .09, .26] })),
  bands(fig, { count: 2, rest, radius: .0105, lines: (pose) => ENDS.map((end) => [onBar(fig, end * AT, at)(pose), new Vector3(end * AT, .10, z)]) }),
);
// Hanging from the top of the rack, out of the picture.
const heldUp = (fig, { at = null, z = 0, top = 2.9 } = {}) => bands(fig, { count: 2, rest: 1.6, radius: .0105, lines: (pose) => ENDS.map((end) => [onBar(fig, end * AT, at)(pose), new Vector3(end * AT, top, z)]) });
// Laid over the bar by the middle: two ends hang at each side.
const chained = (fig, { at = null, length }) => together(...ENDS.flatMap((end) => [.530, .568].map((x, i) => chain(fig, { from: onBar(fig, end * x, at), length: length + i * .05, thick: .0072 }))));
const also = (move, extra, own = {}) => ({ ...move, ...own, gear: (fig) => together(move.gear(fig), extra(fig)) });

const LINE = .10;
export const deadliftBands = also(deadlift, (fig) => heldDown(fig, { z: LINE, rest: .30 }));
export const deadliftChains = also(deadlift, (fig) => chained(fig, { length: .98 }));
export const deadliftReverse = also(deadlift, (fig) => heldUp(fig, { z: LINE }), { views: { front: { yaw: .95, y: .95, d: 5.3 }, back: { yaw: Math.PI - .85, y: .95, d: 5.3 } } });
const wideView = { views: { front: { yaw: .62, y: .95, d: 5.4 }, back: { yaw: Math.PI - .62, y: .95, d: 5.4 } } };
export const sumoBands = also(sumoDeadlift, (fig) => heldDown(fig, { z: LINE, rest: .30 }));
export const sumoChains = also(sumoDeadlift, (fig) => chained(fig, { length: .92 }));
export const sumoReverse = also(sumoDeadlift, (fig) => heldUp(fig, { z: LINE }), wideView);
export const rackPullBands = also(rackPull, (fig) => heldDown(fig, { z: LINE, rest: .45 }));

const POWER = { depth: .440, lean: 43, stance: { x: .280, toes: 30 }, knees: [34, 41], rest: .046, sit: -.045 }, WIDER = { depth: .470, lean: 35, stance: { x: .200, toes: 20 }, knees: [28, 34], rest: .022 };
const back = { at: BAR, z: .03 }, tall = { views: { front: { yaw: .8, y: .98, d: 5.4 }, back: { yaw: .8 + Math.PI * .92, y: .98, d: 5.4 } } };
export const squatBands = also(squatWith(WIDER), (fig) => heldDown(fig, { ...back, rest: 1.0 }));
export const squatChains = also(squatWith(WIDER), (fig) => chained(fig, { at: BAR, length: 1.56 }));
export const powerSquatReverse = also(squatWith(POWER), (fig) => heldUp(fig, { ...back, top: 3.2 }), tall);
export const boxSquatBands = boxSquatWith({ gear: (fig) => together(onBack(fig), heldDown(fig, { ...back, rest: 1.0 })) });
export const boxSquatChains = boxSquatWith({ gear: (fig) => together(onBack(fig), chained(fig, { at: BAR, length: 1.54 })) });
export const boxSquatReverse = { ...boxSquatWith({ gear: (fig) => together(onBack(fig), heldUp(fig, { ...back, top: 3.2 })) }), ...tall };
// Down under control, hardly a stop, and up as fast as it goes.
const fast = { down: track([[1.45, 1, 1.03], [.40, 1], [.62, 0, .88], [.75, 0]]), effort: track([[1.2, .6], [.6, .9], [.25, 1], [.37, .8], [.45, .1], [.35, .1]]), air: track([[1.75, 1], [.25, .8], [.60, 0], [.62, 1]]) };
export const speedBoxSquat = boxSquatWith({ times: fast, gear: (fig) => together(onBack(fig), heldDown(fig, { ...back, rest: 1.0 })) });

export const benchChains = also(benchPress, (fig) => chained(fig, { length: 1.20 }));
export const benchReverse = also(benchPress, (fig) => heldUp(fig, { z: -.44, top: 2.9 }), { views: { front: { yaw: .82, y: .72, d: 4.7, up: 1.9, z: -.24 } } });
export const floorChains = also(floorPress, (fig) => chained(fig, { length: .84 }));

const BENCH = .43, HIPS = BENCH + .106, handles = (length) => (fig) => together(...[0, 1].map((side) => chainHandle(fig, { side, length })));
// Down until the elbows are at 90°, with part of the chain already on the floor.
export const chainPress = press({ top: [1.110, -.500, .245], chest: [HIPS + .285, -.415, .400], pole: [.80, -.40, -1], tip: -6, gear: handles(1.12) });
export const chainExtension = lyingExtension({ gear: handles(1.10), width: .175, spin: 0, bend: [6, 100] });

// The band goes from one end of the bar to the other under the feet.
export const curlBand = {
  ...closeZBarCurl,
  views: { front: { yaw: .55, y: .90, d: 5.2 }, back: { yaw: Math.PI - .50, y: .90, d: 5.2 } },
  gear: (fig) => together(zBar(fig, { under: true }), bands(fig, { count: 1, points: 4, rest: 1.5, lines: (pose) => { const y = pose.arm.world.at; return [[new Vector3(-.340, y[1], y[2]), new Vector3(-.165, .010, .030), new Vector3(.165, .010, .030), new Vector3(.340, y[1], y[2])]]; } })),
};
