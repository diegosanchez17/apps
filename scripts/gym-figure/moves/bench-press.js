import { barbell, bench, dumbbells, together, zBar } from '../gear.js';
import { smithRails } from '../machines.js';
import { oneSide } from './aim.js';
import { DEG, mix, track } from './timing.js';

// Down takes twice as long as up; a short stop on the chest and one second with the arms locked.
const down = track([[2, 1, 1], [.28, 1], [1, 0, .92], [1, 0]]);
const effort = track([[1.7, .45], [.45, 1], [.7, 1], [.55, .3], [.88, .2]]);
const air = track([[2, 1], [.35, 1], [.95, 0], [.98, 0]]);

const BENCH = .43;
// Height of the hips with the back and the glutes on the padding.
const HIPS = BENCH + .106;

// `top` and `chest`: where the hands go from and to, [height, along the body, half the distance between them].
// `lying`: where the body and the legs are; `under`: what it lies on.
const FLAT = { body: { at: [0, HIPS, 0], pitch: -90 }, foot: { x: .215, z: .375, toes: 14, knees: 12 } };
export const press = ({ top, chest, pole, gear, tip = -14, spin, view = {}, lying = FLAT, under = (fig) => bench(fig, { top: BENCH, from: -.96, to: .14 }) }) => ({
  total: down.total,
  views: { front: { yaw: .82, y: .60, d: 4.3, up: 2.1, z: -.24, ...view } },
  ground: [1.0, 1.7, -.2],
  gear: (fig) => together(under(fig), gear(fig)),
  pose(t) {
    const k = down.at(t), go = effort.at(t);
    return {
      arm: { world: { at: [0, mix(top[0], chest[0], k), mix(top[1], chest[1], k ** 1.15)], width: mix(top[2], chest[2], k), tip, pole, ...(spin ? { spin } : {}) } },
      // The shoulder blades stay together and low, against the bench.
      girdle: [-.006, -.008, mix(.002, -.010, k)],
      ...lying,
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

export const zBarPress = press({ top: [1.118, -.485, .115], chest: [HIPS + .160, -.325, .115], pole: [.12, -1, -.7], spin: 20, gear: (fig) => zBar(fig) });

// On rails the bar only goes up and down.
const onRails = (z) => (fig) => together(barbell(fig), smithRails(fig, { z, height: 1.75 }));
export const smithPress = press({ top: [1.078, -.392, .345], chest: [HIPS + .166, -.392, .345], pole: [.62, -.55, -1], gear: onRails(-.392) });
export const smithClosePress = press({ top: [1.114, -.375, .195], chest: [HIPS + .166, -.375, .195], pole: [.16, -1, -.8], gear: onRails(-.375) });

// One dumbbell; the other hand holds the edge of the bench.
export const oneArmPress = oneSide(press({ top: [1.121, -.500, .185], chest: [HIPS + .262, -.405, .405], pole: [.80, -.40, -1], tip: -6, gear: dumbbells }), {
  gear: (fig) => together(bench(fig, { top: BENCH, from: -.96, to: .14 }), dumbbells(fig, { sides: [0] })),
  other: { world: { at: [0, BENCH - .020, -.045], width: .158, tip: 96, spin: 78, pole: [1, 0, -.9] } },
});

// On the floor the upper arms stop on it, and the press starts again from there.
const GROUND = .106, onFloor = { view: { y: .42, up: 1.6, d: 4.2 }, under: () => ({ show() {} }), lying: { body: { at: [0, GROUND, 0], pitch: -90 }, foot: { x: .098, z: .40, toes: 3, knees: 3 } } };
export const floorPress = press({ ...onFloor, top: [GROUND + .580, -.480, .260], chest: [GROUND + .262, -.300, .260], pole: [.45, -.90, -.8], tip: -8, gear: barbell });
export const dumbbellFloorPress = press({ ...onFloor, top: [GROUND + .585, -.490, .150], chest: [GROUND + .262, -.310, .300], pole: [.55, -.80, -.8], tip: -6, gear: dumbbells });

// Palms to the face at shoulder width, with the elbows along the trunk.
export const reversePress = press({ top: [1.118, -.485, .195], chest: [HIPS + .166, -.350, .195], pole: [.14, -1, -.8], tip: -8, spin: 180, gear: barbell });

// The upper arms stay up and out; the forearms fold in until the dumbbells come down on the chest.
const HINGE = [.318, HIPS + .262, -.455], FORE = .322;
export const tatePress = {
  ...dumbbellPress,
  views: { front: { yaw: .50, y: .60, d: 4.7, up: 2.2, z: -.18 } },
  pose(t) {
    const k = down.at(t), fold = mix(14, 122, k), a = fold * DEG;
    return {
      ...dumbbellPress.pose(t),
      // Past level the palm keeps facing the feet: the hand's own axes turn over there.
      arm: { world: { at: [0, HINGE[1] + FORE * Math.cos(a), HINGE[2] + .012], width: HINGE[0] - FORE * Math.sin(a), tip: 0, lean: -fold, spin: fold > 90 ? 180 : 0, pole: [1, -.10, 0] } },
      girdle: [-.004, -.004, 0],
    };
  },
};
