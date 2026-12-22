// On the floor, with no equipment.
import { DEG, mix, track } from './timing.js';
import { legTo, onBall } from './legs.js';
import { fromHips } from './trunk.js';

const nothing = () => ({ show() {} });
// From the ankles to the hips and from the hips to the shoulders, with the body in one line.
const LEG = .8155, TRUNK = .505;
// Face down on the toes with a straight body: the hips and the lean that put the shoulders at a height.
function straightBody(ankle, shoulders) {
  const pitch = Math.acos((shoulders - ankle[0]) / (LEG + TRUNK)) / DEG;
  return { pitch, hips: [ankle[0] + LEG * Math.cos(pitch * DEG), ankle[1] + LEG * Math.sin(pitch * DEG)] };
}

const down = track([[1.5, 1, 1], [.15, 1], [1.05, 0, .95], [.5, 0]]);
const push = track([[1.3, .5], [.4, 1], [.8, 1], [.5, .45], [.2, .4]]);
const pushAir = track([[1.5, 1], [.2, 1], [1.05, 0], [.45, .1]]);
const TOES = -.92, HEEL = 66, PUSH_FEET = onBall(TOES, HEEL);

const pushUpWith = ({ width, top, low, pole }) => ({
  total: down.total,
  views: { front: { yaw: .95, y: .24, d: 4.5, up: .75, z: -.10 }, back: { yaw: Math.PI - .95, y: .24, d: 4.5, up: 1.5, z: -.10 } },
  ground: [1.1, 2.1, -.10],
  gear: nothing,
  pose(t) {
    const k = down.at(t), { pitch, hips } = straightBody(PUSH_FEET, mix(top, low, k));
    return {
      open: true,
      body: { at: [0, ...hips], pitch },
      neck: -9,
      arm: { world: { at: [0, -.010, .52], width, tip: 90, spin: 4, lean: 6, pole } },
      girdle: [0, 0, mix(.012, -.014, k)],
      leg: { ...legTo(hips, pitch, PUSH_FEET, HEEL), toe: HEEL, out: 1 },
      breath: pushAir.at(t),
      heat: push.at(t),
    };
  },
});
export const pushUp = pushUpWith({ width: .40, top: .478, low: .172, pole: [.8, -.55, -.7] });
export const widePushUp = pushUpWith({ width: .47, top: .428, low: .166, pole: [1, -.35, -.7] });
export const closePushUp = pushUpWith({ width: .125, top: .526, low: .176, pole: [.30, -1, -.5] });

// Held still: only the breathing moves.
const hold = track([[1.6, 1], [1.9, 0], [.3, 0]]);
const strain = track([[1.7, .82], [1.8, 1], [.3, 1]]);
const PLANK_FEET = onBall(-.88, 68), PLANK = straightBody(PLANK_FEET, .326);
const [, ELBOW] = [0, PLANK.hips[1] + fromHips([1.398, 0], PLANK.pitch)[1]];

export const plank = {
  total: hold.total,
  views: { front: { yaw: 1.12, y: .22, d: 4.7, up: .14, z: .02 }, back: { yaw: Math.PI - 1.0, y: .20, d: 4.7, up: 1.4, z: .02 } },
  ground: [.9, 2.0, -.10],
  gear: nothing,
  pose: (t) => ({
    body: { at: [0, ...PLANK.hips], pitch: PLANK.pitch },
    neck: -5,
    arm: { world: { at: [0, .046, ELBOW + .268], width: .150, tip: 92, spin: 90, pole: [.25, -1, 1] } },
    leg: { ...legTo(PLANK.hips, PLANK.pitch, PLANK_FEET, 68), toe: 68, out: 1 },
    breath: hold.at(t),
    heat: strain.at(t),
  }),
};

const curlUp = track([[1.05, 1, .95], [1, 1], [1.45, 0, 1.05], [.45, 0]]);
const squeeze = track([[.7, .85], [.4, 1], [.95, 1], [1.45, .3], [.45, .2]]);
const curlAir = track([[1.05, 0], [.9, 0], [1.5, 1], [.5, .9]]);

export const crunch = {
  total: curlUp.total,
  views: { front: { yaw: 1.05, y: .26, d: 3.9, up: 1.15, z: -.16 } },
  ground: [.9, 1.7, -.15],
  gear: nothing,
  pose(t) {
    const k = curlUp.at(t);
    return {
      open: true,
      body: { at: [0, .106, 0], pitch: -90 },
      // The waist stays down; the chest rolls up from there.
      spine: 18 * k,
      neck: mix(4, 9, k),
      // Fingertips beside the ears.
      arm: { bar: { at: [0, 1.575, .030], width: .128, tip: -14, lean: -24, spin: 92, pole: [1, -.10, .35] } },
      girdle: [0, .012, mix(0, .006, k)],
      foot: { x: .075, z: .40, toes: -5, knees: 1 },
      breath: curlAir.at(t),
      heat: squeeze.at(t),
    };
  },
};

const sit = track([[1.35, 1, 1], [.9, 1], [1.7, 0, 1.02], [.45, 0]]);
const sitEffort = track([[.7, .95], [.65, .9], [.9, 1], [1.7, .4], [.45, .25]]);
const sitAir = track([[1.35, 0], [.8, 0], [1.75, 1], [.5, .9]]);
// The trunk comes off the floor from the head down, turning over the hips.
export const sitUp = {
  total: sit.total,
  views: { front: { yaw: 1.05, y: .34, d: 4.0, up: .9, z: -.10 } },
  ground: [.9, 1.7, -.15],
  gear: nothing,
  pose(t) {
    const k = sit.at(t), early = sit.at(t + .16);
    return {
      open: true,
      body: { at: [0, mix(.106, .098, k), 0], pitch: mix(-90, -34, k) },
      spine: 16 * early,
      neck: mix(3, 8, early),
      arm: { bar: { at: [0, 1.575, .010], width: .124, tip: -20, lean: -30, spin: 92, pole: [1, 0, .25] } },
      girdle: [0, .012, 0],
      foot: { x: .095, z: .40, toes: 3, knees: 3 },
      breath: sitAir.at(t),
      heat: sitEffort.at(t),
    };
  },
};
