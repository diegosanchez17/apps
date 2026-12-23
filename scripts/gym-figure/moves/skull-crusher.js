import { barbell, bench, cableHandle, cableRope, dumbbells, heavyDumbbell, lowPulley, raisedBench, together, zBar } from '../gear.js';
import { oneSide } from './aim.js';
import { DECLINED } from './decline.js';
import { INCLINED } from './incline-press.js';
import { DEG, mix, track } from './timing.js';

const down = track([[1.8, 1, 1.02], [.35, 1], [1.2, 0, .95], [.65, 0]]);
const effort = track([[1.5, .6], [.5, 1], [.8, 1], [.55, .6], [.65, .4]]);
const air = track([[1.8, 1], [.4, 1], [1.15, 0], [.65, 0]]);

const BENCH = .43, HIPS = BENCH + .106;
// The elbows stay over the shoulders; from there to the middle of the hand.
const ELBOW = [HIPS + .274, -.520], FOREARM = .322;

export const lyingExtension = ({ gear, width, spin, bend: [least, most], forearm = FOREARM, elbow = ELBOW, under = (fig) => bench(fig, { top: BENCH, from: -.96, to: .14 }), lying = { body: { at: [0, HIPS, 0], pitch: -90 }, foot: { x: .215, z: .375, toes: 14, knees: 12 } } }) => ({
  total: down.total,
  views: { front: { yaw: 1.0, y: .60, d: 4.2, up: 1.3, z: -.24 } },
  ground: [1.0, 1.7, -.2],
  gear: (fig) => together(under(fig), gear(fig)),
  pose(t) {
    const k = down.at(t), angle = mix(least, most, k);
    return {
      ...lying,
      arm: { world: { at: [0, elbow[0] + forearm * Math.cos(angle * DEG), elbow[1] - forearm * Math.sin(angle * DEG)], width, tip: -angle, spin, pole: [.18, -1, .6] } },
      girdle: [-.004, -.002, 0],
      breath: air.at(t),
      heat: effort.at(t),
    };
  },
});
export const skullCrusher = lyingExtension({ gear: (fig) => zBar(fig), width: .115, spin: 20, bend: [6, 108] });
// Palms facing each other, down beside the ears.
export const dumbbellCrusher = lyingExtension({ gear: dumbbells, width: .160, spin: 90, bend: [8, 122] });

// Upper arms beside the head, pointing up: only the forearms go down behind it. `shoulder`: where it is in the room.
export const overhead = ({ gear, width, spin, hold, shoulder, body, views, ground, hang, open }) => {
  const bend = [shoulder[0] + .272, shoulder[1] + .052], reach = Math.sqrt(FOREARM ** 2 - Math.max(0, .150 - width) ** 2);
  return {
    total: down.total,
    views,
    ...(ground ? { ground } : {}),
    gear,
    pose(t) {
      const k = down.at(t), angle = mix(9, 126, k);
      return {
        ...body,
        neck: mix(2, 5, k),
        arm: { world: { at: [0, bend[0] + reach * Math.cos(angle * DEG), bend[1] - reach * Math.sin(angle * DEG)], width, tip: -angle, spin, ...hold, pole: [.42, .15, 1] } },
        girdle: [-.012, .026, .004],
        ...(hang ? { hang: hang(k) } : {}),
        ...(open ? { open } : {}),
        breath: air.at(t),
        heat: effort.at(t),
      };
    },
  };
};
const STANDING = { move: [0, -.008, 0], foot: { x: .14, z: 0, toes: 9, knees: 8 } }, UPRIGHT = { front: { yaw: .95, y: 1.10, d: 5.2, z: -.02 }, back: { yaw: Math.PI - .70, y: 1.10, d: 5.2, z: -.02 } };
const hanging = (k) => mix(0, 22, k);
export const barOverhead = overhead({ gear: (fig) => barbell(fig), width: .115, spin: 0, shoulder: [1.416, .004], body: STANDING, views: { front: { ...UPRIGHT.front, yaw: .60, d: 5.6 }, back: { ...UPRIGHT.back, d: 5.6 } } });
export const dumbbellOverhead = overhead({ gear: (fig) => heavyDumbbell(fig), width: .042, spin: 90, shoulder: [1.416, .004], body: STANDING, views: UPRIGHT, hang: hanging });

const SEAT = .46;
export const seatedOverhead = overhead({
  gear: (fig) => together(raisedBench(fig, { lean: 4, middle: [SEAT + .092 + .255, -.166], length: .46, seat: { top: SEAT, from: -.12, to: .27 } }), heavyDumbbell(fig)),
  width: .042, spin: 90, shoulder: [SEAT + .092 + .523, .004],
  body: { body: { at: [0, SEAT + .092, 0], pitch: 0 }, foot: { x: .19, z: .41, toes: 13, knees: 11 } },
  views: { front: { yaw: .95, y: .86, d: 4.9, up: .2, z: .06 }, back: { yaw: Math.PI - .80, y: .86, d: 4.9, up: .3, z: .06 } },
  ground: [.9, 1.1, .12], hang: hanging,
});

// Head down, on the declined bench.
export const declineCrusher = { ...lyingExtension({ gear: (fig) => zBar(fig), width: .115, spin: 20, bend: [6, 114], elbow: [DECLINED.shoulder[0] + .274, DECLINED.shoulder[1] - .015], under: DECLINED.bench, lying: DECLINED.lying }), views: { front: { yaw: .95, y: .66, d: 4.9, up: 1.3, z: -.10 } } };

// Both ends of a rope from a low pulley behind.
const PULLEY = [0, .12, -.86];
export const ropeOverhead = overhead({ gear: (fig) => together(lowPulley(fig, { at: PULLEY, facing: 0 }), cableRope(fig, { pulley: PULLEY, length: .19 })), width: .075, spin: 90, shoulder: [1.416, .004], body: STANDING, views: { front: { ...UPRIGHT.front, d: 5.6, y: 1.06, z: -.14 }, back: { ...UPRIGHT.back, d: 6.0, y: 1.00, z: -.20 } }, ground: [.8, 1.0, -.15] });

export const oneArmOverhead = oneSide(overhead({ gear: dumbbells, width: .112, spin: 20, shoulder: [1.416, .004], body: STANDING, views: UPRIGHT }), { gear: (fig) => dumbbells(fig, { sides: [0] }) });

export const declineDumbbells = { ...declineCrusher, ...lyingExtension({ gear: dumbbells, width: .160, spin: 90, bend: [8, 122], elbow: [DECLINED.shoulder[0] + .274, DECLINED.shoulder[1] - .015], under: DECLINED.bench, lying: DECLINED.lying }), views: declineCrusher.views };

// On a raised bench, the upper arms follow the line of the trunk.
const BACKWARD = 26;
const inclined = lyingExtension({
  gear: (fig) => barbell(fig), width: .130, spin: 8, bend: [BACKWARD + 6, BACKWARD + 122], elbow: [INCLINED.SHOULDER[0] + .008 + .268 * Math.cos(BACKWARD * DEG), INCLINED.SHOULDER[1] - .268 * Math.sin(BACKWARD * DEG)],
  under: INCLINED.bench, lying: { body: { at: [0, ...INCLINED.HIPS], pitch: INCLINED.PITCH }, neck: 4, foot: { x: .215, z: .43, toes: 14, knees: 12 } },
});
export const inclineCrusher = {
  ...inclined,
  pose(t) { const pose = inclined.pose(t); return { ...pose, arm: { world: { ...pose.arm.world, pole: [.16, -.25, 1] } } }; },
  views: { front: { yaw: .95, y: .92, d: 5.6, up: .8, z: -.22 } },
  ground: [1.1, 1.6, -.12],
};

// One arm against a low pulley behind; the other hand steadies it, below the elbow so that the face stays in sight.
const REAR = [.13, .12, -.86];
export const oneArmCableOverhead = oneSide(overhead({ gear: null, width: .112, spin: 20, shoulder: [1.416, .004], body: STANDING, views: ropeOverhead.views, ground: ropeOverhead.ground }), {
  gear: (fig) => together(lowPulley(fig, { at: REAR, facing: 0 }), cableHandle(fig, { pulley: REAR })),
  other: { bar: { at: [0, 1.480, .105], width: -.160, tip: 24, lean: -44, spin: 80, pole: [.25, -1, .4] } },
});
