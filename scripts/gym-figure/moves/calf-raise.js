import { barbell, bench, dumbbells, together } from '../gear.js';
import { calfBlock, calfStand, seatedCalf, smithRails } from '../machines.js';
import { kneeOf, legTo, onBall } from './legs.js';
import { mix, track } from './timing.js';
import { fromHips } from './trunk.js';

const rise = track([[1.05, 1, .95], [1, 1], [1.5, 0, 1.05], [.45, 0]]);
const effort = track([[.7, .85], [.35, 1], [1, 1], [1.5, .4], [.45, .3]]);
const air = track([[1.05, 0], [.9, 0], [1.55, 1], [.5, .9]]);

// Balls of the feet on the block: `z` is where the foot would stand flat, and the edge is just behind the ball.
const BLOCK = .15, Z = -.10, EDGE = Z + .080, HIPS = Z + .034;

export const standingCalf = {
  total: rise.total,
  views: { back: { yaw: Math.PI - .60, y: .98, d: 5.5, z: .14 }, front: { yaw: 1.05, y: .98, d: 5.5, z: .14 } },
  ground: [.8, 1.1, .10],
  gear: (fig) => calfStand(fig, { block: { top: BLOCK, edge: EDGE }, column: .60 }),
  pose(t) {
    const k = rise.at(t), heel = mix(-17, 37, k), ankle = onBall(Z, heel, BLOCK), hips = [ankle[0] + Math.sqrt(.8145 ** 2 - (HIPS - ankle[1]) ** 2), HIPS];
    const pads = [hips[0] + 1.398 - .893 + .032, HIPS - .012];
    return {
      body: { at: [0, ...hips], pitch: 0 },
      neck: 0,
      arm: { world: { at: [0, pads[0] - .095, pads[1] + .30], width: .150, tip: 78, spin: 90, pole: [.35, -1, -.2] } },
      foot: { x: .085, z: Z, y: BLOCK, toes: 3, knees: 4, heel, ball: true },
      pads,
      breath: air.at(t),
      heat: effort.at(t),
    };
  },
};

const SEAT = .50, LOW = .11, FOOT = .33, SIT = [SEAT + .092, 0], PITCH = 3;

export const seatedCalfRaise = {
  total: rise.total,
  views: { back: { yaw: Math.PI - 1.05, y: .66, d: 4.9, up: .35, z: .24 }, front: { yaw: 1.10, y: .66, d: 4.9, up: .35, z: .24 } },
  ground: [.8, 1.4, .22],
  gear: (fig) => seatedCalf(fig, { seat: SEAT, block: { top: LOW, edge: FOOT + .080 }, column: [.70, .92] }),
  pose(t) {
    const k = rise.at(t), heel = mix(-17, 32, k), ankle = onBall(FOOT, heel, LOW), leg = legTo(SIT, PITCH, ankle, heel), knee = kneeOf(SIT, PITCH, leg);
    const pad = [knee[0] + .064, knee[1] - .055], shoulder = fromHips([1.398, 0], PITCH);
    return {
      body: { at: [0, ...SIT], pitch: PITCH },
      neck: 4,
      arm: { world: { at: [0, pad[0] + .115, pad[1] + .015], width: .135, tip: 118, pole: [.6, -1, -.6 + shoulder[1]] } },
      leg: { ...leg, toe: heel, out: 1 },
      pad,
      breath: air.at(t),
      heat: effort.at(t),
    };
  },
};

// Free standing on a block: with a bar on the back or with dumbbells.
export const freeCalf = ({ block, low, gear, arm, girdle = [0, 0, 0] }) => ({
  total: rise.total,
  views: { back: { yaw: Math.PI - .60, y: .92, d: 5.3 }, front: { yaw: .95, y: .92, d: 5.3 } },
  gear: (fig) => (block ? together(calfBlock(fig, { top: block, edge: EDGE }), gear(fig)) : gear(fig)),
  pose(t) {
    const k = rise.at(t), heel = mix(low, 36, k), ankle = onBall(Z, heel, block), hips = [ankle[0] + Math.sqrt(.8145 ** 2 - (HIPS - ankle[1]) ** 2), HIPS];
    return {
      body: { at: [0, ...hips], pitch: 1.5 },
      arm,
      girdle,
      foot: { x: .100, z: Z, y: block, toes: 5, knees: 5, heel, ball: true },
      breath: air.at(t),
      heat: effort.at(t),
    };
  },
});
const BAR = [0, 1.427, -.106];
export const barbellCalf = freeCalf({ block: .07, low: -20, gear: (fig) => barbell(fig, { parent: fig.chest, at: BAR }), arm: { bar: { at: BAR, width: .34, tip: -8, pole: [.35, -1, -.42] } }, girdle: [-.006, .010, -.010] });
export const dumbbellCalf = freeCalf({ block: .06, low: -18, gear: dumbbells, arm: { elbow: 6, out: 6, raise: 1, twist: 86 } });
export const smithCalf = freeCalf({ block: .07, low: -20, gear: (fig) => together(barbell(fig, { parent: fig.chest, at: BAR }), smithRails(fig, { z: HIPS - .092 })), arm: { bar: { at: BAR, width: .34, tip: -8, pole: [.35, -1, -.42] } }, girdle: [-.006, .010, -.010] });

// Sitting on a bench with the bar on the thighs, just behind the knees.
export const barbellSeatedCalf = {
  ...seatedCalfRaise,
  views: { back: { yaw: Math.PI - 1.05, y: .66, d: 5.4, up: .35, z: -.02 }, front: { yaw: 1.10, y: .66, d: 5.4, up: .35, z: -.02 } },
  gear: (fig) => together(bench(fig, { top: SEAT, from: -.90, to: .15 }), calfBlock(fig, { top: LOW, edge: FOOT + .080 }), barbell(fig)),
  pose(t) {
    const pose = seatedCalfRaise.pose(t), [y, z] = pose.pad;
    return { ...pose, arm: { world: { at: [0, y + .022, z - .010], width: .205, tip: 128, pole: [.7, -1, -.6] } } };
  },
};
