// Pulling a loaded sled. The picture goes along with the body: it is the floor that moves.
import { sled } from '../gear-more.js';
import { asOne, bothWays, keyed } from './keys.js';

const FAR = 1.90, VIEWS = { front: { yaw: 1.05, y: .82, d: 6.6, z: .90 }, back: { yaw: Math.PI - .70, y: .86, d: 6.3, z: .72 } }, GROUND = [.9, 2.0, .85];
const facing = (fig) => sled(fig, { at: ({ load }) => load });
const FOOT = { x: .160, z: 0, y: 0, toes: 10, knees: 10, heel: 0 }, stand = (left, right) => [{ ...FOOT, ...left }, { ...FOOT, ...right }];
// Pull, hold, and then two short steps that stretch the rope again. `way`: 1 backwards, −1 ahead.
const pullAndStep = ({ low, high, travel, way = 1, mids = [] }) => {
  const near = FAR * way - travel * way, half = travel / 2 * way;
  return [
    ...mids.map(([seconds, own, k]) => [seconds, { ...own, foot: stand({}, {}), load: FAR * way - travel * way * k }]),
    [.60, { ...high, foot: stand({}, {}), load: near }], [.55, { ...high, foot: stand({}, {}), load: near }],
    [.26, { ...high, foot: stand({ z: half * .5, heel: 4 }, { z: -half * .6, y: .055, heel: 14 }), load: near + half * .5, heat: .6 }], [.24, { ...low, foot: stand({ z: half, heel: 12 }, { z: -half }), load: near + half, heat: .4 }],
    [.26, { ...low, foot: stand({ z: half * .3, y: .055, heel: 14 }, { z: -half * .5 }), load: near + half * 1.5, heat: .3 }], [.24, { ...low, foot: stand({}, {}), load: FAR * way, heat: .3 }], [.35, { ...low, foot: stand({}, {}), load: FAR * way, heat: .3 }],
  ];
};
const half = { at: [0, .790, -.120], pitch: 14 };
const rowArm = (at, pole) => ({ at, spin: 90, pole });
export const sledRow = keyed(pullAndStep({
  low: { arm: rowArm([.155, 1.060, .485], [.7, -1, -.6]), girdle: [.002, 0, .016], heat: .4, breath: 1 }, high: { arm: rowArm([.235, 1.060, .110], [.30, -.6, -1]), girdle: [-.012, -.002, -.020], heat: 1, breath: 0 }, travel: .375,
}), { base: { body: half, neck: -8 }, finish: asOne, views: VIEWS, ground: GROUND, gear: facing });
export const sledReverseFly = keyed(pullAndStep({
  low: { arm: { at: [.115, 1.010, .470], palm: [-1, 0, 0], pole: [.8, -.5, -.6] }, girdle: [.002, 0, .016], heat: .4, breath: 1 }, high: { arm: { far: .578, up: 92, out: 74, palm: [0, -.25, 1], pole: [.2, -.5, -1] }, girdle: [-.012, .006, -.022], heat: 1, breath: 0 }, travel: .32,
}), { base: { body: half, neck: -8 }, finish: asOne, views: VIEWS, ground: GROUND, gear: facing });

// Back to the sled: only the forearms move, from behind the head to straight up.
const LEANS = { at: [0, .838, .030], pitch: 13 }, SHOULDER = [1.330, .150], ELBOW = [SHOULDER[0] + .275, SHOULDER[1] + .085];
const fold = (angle) => ({ at: [.056, ELBOW[0] + .322 * Math.cos(angle * Math.PI / 180), ELBOW[1] - .322 * Math.sin(angle * Math.PI / 180)], spin: 90, pole: [.42, .15, 1] }), shrugged = { girdle: [-.012, .022, .004] };
export const sledOverheadExtension = keyed(pullAndStep({
  low: { arm: fold(112), ...shrugged, heat: .5, breath: 1 }, high: { arm: fold(2), ...shrugged, heat: 1, breath: 0 }, mids: [[.55, { arm: fold(62), ...shrugged, heat: .9, breath: .5 }, .55]], travel: .30, way: -1,
}), { base: { body: LEANS, neck: -4 }, finish: asOne, views: { front: { yaw: 1.05, y: .98, d: 6.6, z: -.75 }, back: { yaw: Math.PI - .85, y: .98, d: 6.6, z: -.75 } }, ground: [.9, 2.0, -.85], gear: (fig) => sled(fig, { at: ({ load }) => load, near: -1 }) });

// Walking backwards with straight arms overhead.
const STRIDE = .20, overhead = { arm: { at: [.200, 1.914, .105], spin: 0, pole: [1, -.6, .4] }, girdle: [-.004, .022, .004] };
export const sledBackwardWalk = keyed(bothWays([
  [.30, { body: { at: [.012, .838, -.070], pitch: 4 }, foot: stand({ z: 0, x: .100 }, { z: -.02, x: .100, y: .070, heel: 16 }), thigh: [.8, .3] }], [.30, { body: { at: [0, .820, -.070], pitch: 4 }, foot: stand({ z: STRIDE, x: .100, heel: 0 }, { z: -STRIDE, x: .100, heel: 10 }), thigh: [.5, .5] }],
]), {
  base: { ...overhead, neck: -4, load: FAR + .10, heat: .8, breath: .5 }, finish: asOne, views: { front: { yaw: 1.05, y: .98, d: 7.0, z: .95 }, back: { yaw: Math.PI - .70, y: .98, d: 6.4, z: .70 } }, ground: GROUND, gear: facing,
});
