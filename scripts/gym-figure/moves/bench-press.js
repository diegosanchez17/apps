import { barbell, bench, dumbbells, together } from '../gear.js';
import { mix, track } from './timing.js';

// Down takes twice as long as up; a short stop on the chest and one second with the arms locked.
const down = track([[2, 1, 1], [.28, 1], [1, 0, .92], [1, 0]]);
const effort = track([[1.7, .45], [.45, 1], [.7, 1], [.55, .3], [.88, .2]]);
const air = track([[2, 1], [.35, 1], [.95, 0], [.98, 0]]);

const BENCH = .43;
// Height of the hips with the back and the glutes on the padding.
const HIPS = BENCH + .106;

// `top` and `chest`: where the hands go from and to, [height, along the body, half the distance between them].
const press = ({ top, chest, pole, gear, tip = -14, spin, view = {} }) => ({
  total: down.total,
  views: { front: { yaw: .82, y: .60, d: 4.3, up: 2.1, z: -.24, ...view } },
  ground: [1.0, 1.7, -.2],
  gear: (fig) => together(bench(fig, { top: BENCH, from: -.96, to: .14 }), gear(fig)),
  pose(t) {
    const k = down.at(t), go = effort.at(t);
    return {
      body: { at: [0, HIPS, 0], pitch: -90 },
      arm: { world: { at: [0, mix(top[0], chest[0], k), mix(top[1], chest[1], k ** 1.15)], width: mix(top[2], chest[2], k), tip, pole, ...(spin ? { spin } : {}) } },
      // The shoulder blades stay together and low, against the bench.
      girdle: [-.006, -.008, mix(.002, -.010, k)],
      foot: { x: .215, z: .375, toes: 14, knees: 12 },
      breath: air.at(t),
      heat: go,
    };
  },
});

// The bar goes from over the shoulders to the middle of the chest.
export const benchPress = press({ top: [1.095, -.492, .345], chest: [HIPS + .166, -.375, .345], pole: [.62, -.55, -1], gear: barbell });

// Hands at shoulder width and the elbows along the trunk.
export const closeGripPress = press({ top: [1.118, -.485, .195], chest: [HIPS + .166, -.345, .195], pole: [.16, -1, -.8], gear: barbell });

// Down beside the chest with the forearms upright; the dumbbells come together at the top.
export const dumbbellPress = press({ top: [1.121, -.500, .150], chest: [HIPS + .262, -.405, .405], pole: [.80, -.40, -1], tip: -6, gear: dumbbells });

export const widePress = press({ top: [1.046, -.488, .430], chest: [HIPS + .166, -.385, .430], pole: [.80, -.42, -1], gear: barbell });
// Palms facing each other, straight up from the shoulders.
export const neutralPress = press({ top: [1.121, -.500, .185], chest: [HIPS + .240, -.395, .330], pole: [.55, -.70, -1], tip: -5, spin: 90, gear: dumbbells });
