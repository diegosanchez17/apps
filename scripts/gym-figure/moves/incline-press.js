import { barbell, dumbbells, raisedBench, together } from '../gear.js';
import { smithRails } from '../machines.js';
import { mix, track } from './timing.js';
import { fromHips } from './trunk.js';

const down = track([[2, 1, 1], [.6, 1], [1, 0, .92], [1, 0]]);
const effort = track([[1.7, .45], [.75, 1], [.7, 1], [.55, .3], [.9, .2]]);
const air = track([[2, 1], [.65, 1], [.95, 0], [1, 0]]);

// The trunk lies 40° up from the floor, with the back on the padding.
const PITCH = -50, SEAT = .43, HIPS = [SEAT + .100, 0];
const point = (at) => { const [y, z] = fromHips(at, PITCH); return [HIPS[0] + y, HIPS[1] + z]; };
const SHOULDER = point([1.392, -.006]), CHEST = point([1.352, .152]);
const padded = (fig) => raisedBench(fig, { lean: -PITCH, middle: point([1.30, -.146]), length: .72, seat: { top: SEAT, from: -.10, to: .27 } });
export const INCLINED = { HIPS, PITCH, SHOULDER, bench: padded };

const press = ({ top, chest, pole, tip, gear, spin }) => ({
  total: down.total,
  views: { front: { yaw: .72, y: .70, d: 4.75, up: 2.0, z: -.06 } },
  ground: [1.0, 1.5, -.05],
  gear: (fig) => together(raisedBench(fig, { lean: -PITCH, middle: point([1.30, -.146]), length: .72, seat: { top: SEAT, from: -.10, to: .27 } }), gear(fig)),
  pose(t) {
    const k = down.at(t);
    return {
      body: { at: [0, ...HIPS], pitch: PITCH },
      neck: 4,
      arm: { world: { at: [0, mix(top[0], chest[0], k), mix(top[1], chest[1], k ** 1.15)], width: mix(top[2], chest[2], k), tip, pole, ...(spin ? { spin } : {}) } },
      girdle: [-.006, -.008, mix(.002, -.010, k)],
      foot: { x: .215, z: .43, toes: 14, knees: 12 },
      breath: air.at(t),
      heat: effort.at(t),
    };
  },
});

// Straight up from the shoulders, down to the upper chest.
export const inclinePress = press({ top: [SHOULDER[0] + .562, SHOULDER[1] + .02, .345], chest: [CHEST[0] + .012, CHEST[1], .345], tip: -10, pole: [.75, -.75, -.7], gear: barbell });
export const inclineDumbbellPress = press({ top: [SHOULDER[0] + .588, SHOULDER[1] + .01, .150], chest: [CHEST[0] + .075, CHEST[1] - .03, .395], tip: -4, pole: [.85, -.65, -.7], gear: dumbbells });
export const inclineNeutralPress = press({ top: [SHOULDER[0] + .586, SHOULDER[1] + .01, .185], chest: [CHEST[0] + .065, CHEST[1] - .03, .345], tip: -4, spin: 90, pole: [.70, -.80, -.7], gear: dumbbells });
// On rails, straight above the upper chest.
export const smithInclinePress = press({ top: [SHOULDER[0] + .538, CHEST[1], .345], chest: [CHEST[0] + .012, CHEST[1], .345], tip: -10, pole: [.75, -.75, -.7], gear: (fig) => together(barbell(fig), smithRails(fig, { z: CHEST[1], height: 1.95 })) });
