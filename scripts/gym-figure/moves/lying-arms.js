// Presses to the neck and to the chin, and the triceps on every bench and with every cable.
import { barbell, bench, cableBar, cableRope, dumbbells, heavyDumbbell, lapDumbbell, lowPulley, pressedPlates, rackBar, together, zBar } from '../gear.js';
import { rackPins } from '../machines.js';
import { oneSide } from './aim.js';
import { press } from './bench-press.js';
import { DECLINED } from './decline.js';
import { LEG, pushUpWith, TRUNK } from './floor.js';
import { INCLINED } from './incline-press.js';
import { legTo, onBall } from './legs.js';
import { pullover } from './pullover.js';
import { seatedKickback } from './row.js';
import { lyingExtension } from './skull-crusher.js';
import { DEG, mix, track } from './timing.js';
import { fromHips } from './trunk.js';

const BENCH = .43, HIPS = BENCH + .106, SHOULDERS = -.505;
const LYING = { body: { at: [0, HIPS, 0], pitch: -90 }, foot: { x: .215, z: .375, toes: 14, knees: 12 } };
const flat = (from = -.96) => (fig) => bench(fig, { top: BENCH, from, to: .14 });

// Straight above the neck, and down to it with the elbows out.
export const neckPress = press({ top: [1.078, -.580, .345], chest: [HIPS + .100, -.612, .345], pole: [.9, -.25, -.12], tip: -6, gear: barbell });
export const guillotinePress = press({ top: [1.058, -.585, .390], chest: [HIPS + .118, -.612, .390], pole: [1, -.20, -.10], tip: -6, gear: barbell });
// Arched, to the bottom of the chest.
export const powerPress = press({ top: [1.078, -.460, .375], chest: [HIPS + .196, -.330, .375], pole: [.58, -.60, -1], tip: -10, gear: barbell, lying: { body: { at: [0, HIPS + .004, 0], pitch: -78 }, spine: -18, neck: 6, foot: { x: .235, z: .290, toes: 18, knees: 16 } } });
// Only the top half: each repetition starts from the pins.
const PINNED = [HIPS + .330, -.440];
const fromPins = press({ top: [1.095, -.490, .345], chest: [...PINNED, .345], pole: [.70, -.62, -1], tip: -8, gear: (fig) => together(barbell(fig), rackPins(fig, { y: PINNED[0], z: PINNED[1] })) });
export const pinPress = { ...fromPins, views: { front: { yaw: .82, y: .70, d: 5.2, up: 1.8, z: -.24 } }, pose: (t) => fromPins.pose(t + 2.0) };
// Half extension, half press: the bar comes down over the upper chest with the elbows ahead.
export const jmPress = press({ top: [1.114, -.460, .165], chest: [HIPS + .246, -.545, .165], pole: [.14, -1, .55], tip: -34, gear: barbell });

// Head down, straight arms from over the chest until they are level behind the head.
const declined = pullover({ hips: DECLINED.lying.body.at.slice(1), pitch: DECLINED.lying.body.pitch, width: .260, reach: .572, fold: 4, arc: [-2, 95], neck: 3, views: { front: { yaw: .95, y: .60, d: 5.8, up: 1.0, z: -.36 } }, gear: (fig) => together(DECLINED.bench(fig), barbell(fig)) });
export const declinePullover = { ...declined, pose: (t) => ({ ...declined.pose(t), foot: null, leg: DECLINED.lying.leg }) };

// Standing, two plates squeezed between the palms.
const squeeze = track([[1.4, 1, 1], [.6, 1], [1.5, 0, 1], [.6, 0]]), squeezeEffort = track([[1.2, .95], [.8, 1], [1.4, .8], [.7, .75]]), squeezeAir = track([[1.4, 0], [.5, 0], [1.6, 1], [.6, .9]]);
export const svendPress = {
  total: squeeze.total,
  views: { front: { yaw: .72, y: 1.06, d: 4.4, up: .30, z: .10 } },
  gear: (fig) => pressedPlates(fig),
  pose(t) {
    const k = squeeze.at(t);
    return {
      open: true, move: [0, -.008, 0],
      arm: { bar: { at: [0, mix(1.290, 1.330, k), mix(.250, .560, k)], width: .001, tip: mix(82, 90, k), lean: mix(-24, -12, k), spin: 90, pole: [1, mix(-.75, -.9, k), mix(-.5, -.2, k)] } },
      girdle: [-.008, 0, mix(0, .016, k)],
      foot: { x: .13, z: 0, toes: 9, knees: 8 },
      breath: squeezeAir.at(t), heat: squeezeEffort.at(t),
    };
  },
};

// Hands on a bar at the height of the knees, palms up: the straight body turns about the toes.
const TOES = onBall(-1.02, 40), LONG = LEG + TRUNK, REACH = 1.238, LOWEST = 59, HAND = LOWEST + 6.5, over = (at, long) => [TOES[0] + long * Math.cos(at * DEG), TOES[1] + long * Math.sin(at * DEG)];
const HIGHEST = HAND - Math.acos((LONG ** 2 + REACH ** 2 - .579 ** 2) / (2 * LONG * REACH)) / DEG, RAIL = over(HAND, REACH);
const underhand = pushUpWith({
  width: .200, top: over(HIGHEST, LONG)[0], low: over(LOWEST, LONG)[0], pole: [.16, -.9, -.8], feet: TOES, heel: 40, hand: RAIL, neck: -7,
  gear: (fig) => rackBar(fig, { at: [0, ...RAIL], half: .48 }), views: { front: { yaw: .95, y: .60, d: 5.0, up: .5, z: -.10 }, back: { yaw: Math.PI - .95, y: .60, d: 5.0, up: .7, z: -.10 } },
});
export const underhandPushUp = {
  ...underhand,
  pose(t) {
    const pose = underhand.pose(t), k = (pose.body.pitch - HIGHEST) / (LOWEST - HIGHEST);
    return { ...pose, open: false, arm: { world: { ...pose.arm.world, tip: mix(148, 78, k), spin: 180, lean: 0 } } };
  },
};

// Lying with the upper arms still.
// Straight behind the head, level with the floor, and down until the forearms hang.
const behind = lyingExtension({ gear: (fig) => barbell(fig), width: .150, spin: 0, bend: [88, 176], elbow: [HIPS + .066, SHOULDERS - .276], under: flat(-.735) });
export const behindHeadExtension = {
  ...behind,
  views: { front: { yaw: .95, y: .52, d: 5.6, up: 1.1, z: -.52 } }, ground: [1.0, 2.0, -.40],
  pose(t) { const pose = behind.pose(t); return { ...pose, neck: 4, arm: { world: { ...pose.arm.world, pole: [.25, 1, .1] } }, girdle: [-.010, .028, .006] }; },
};
// The head hangs past the end of the bench.
const toChin = lyingExtension({ gear: (fig) => zBar(fig), width: .115, spin: 20, bend: [4, 119], elbow: [HIPS + .270, -.470], under: flat(-.590) });
export const chinExtension = { ...toChin, views: { front: { yaw: .95, y: .64, d: 5.0, up: 1.2, z: -.30 } }, pose: (t) => ({ ...toChin.pose(t), neck: -20 }) };

// One arm: the other hand steadies it above the elbow.
const STEADY = { bar: { at: [0, 1.352, .190], width: -.118, tip: 40, lean: -58, spin: 30, pole: [.8, -1, .3] } };
const single = (spin, bend) => oneSide(lyingExtension({ gear: dumbbells, width: .190, spin, bend }), { gear: (fig) => together(flat()(fig), dumbbells(fig, { sides: [0] })), other: STEADY });
export const pronatedExtension = single(0, [6, 118]);
export const supinatedExtension = single(180, [6, 118]);
export const pronatedExtensions = lyingExtension({ gear: dumbbells, width: .190, spin: 0, bend: [8, 122] });

// Sitting bent over, one arm; the other one rests on the knee.
export const seatedOneKickback = oneSide(seatedKickback, { gear: (fig) => together(bench(fig, { top: .46, from: -.42, to: .42, across: -.02 }), dumbbells(fig, { sides: [0] })), other: { world: { at: [0, .572, .425], width: .150, tip: 116, spin: 6, lean: -8, pole: [1, .1, -.6] } } });

// Only the shoulders on the bench, across it, and one dumbbell upright between the hands.
const FLOATING = { hips: [.425, .470], pitch: -77 }, [upTo, along] = fromHips([1.398, 0], FLOATING.pitch), JOINT = [FLOATING.hips[0] + upTo, FLOATING.hips[1] + along];
const across = press({
  top: [JOINT[0] + .566, JOINT[1] + .030, .042], chest: [JOINT[0] + .345, JOINT[1] + .115, .042], pole: [.55, -.8, .6], tip: 0, spin: 90, gear: (fig) => heavyDumbbell(fig),
  lying: { body: { at: [0, ...FLOATING.hips], pitch: FLOATING.pitch }, neck: 2, foot: { x: .17, z: .885, toes: 10, knees: 9 } }, under: (fig) => bench(fig, { top: BENCH, from: -.55, to: .55, across: -.02 }),
});
export const dumbbellClosePress = { ...across, views: { front: { yaw: .95, y: .60, d: 4.9, up: .95, z: .20 } }, ground: [1.0, 1.9, .20] };

// Cables from behind the head.
const push = track([[1.1, 1, .95], [1, 1], [1.6, 0, 1.05], [.45, 0]]), pushEffort = track([[.8, .85], [.3, 1], [1, 1], [1.6, .35], [.45, .25]]), pushAir = track([[1.1, 0], [.9, 0], [1.65, 1], [.5, .9]]);
// `straight` and `bent`: the forearm, in degrees from upright towards the head.
const cableExtension = ({ straight, bent, elbow, width, spin, lying, under, pole = [.18, -1, .6], gear, views, ground, girdle = [-.004, -.002, 0] }) => ({
  total: push.total, views, ground,
  gear: (fig) => together(under(fig), gear(fig)),
  pose(t) {
    const angle = mix(bent, straight, push.at(t));
    return { ...lying, arm: { world: { at: [0, elbow[0] + .322 * Math.cos(angle * DEG), elbow[1] - .322 * Math.sin(angle * DEG)], width, tip: -angle, spin, pole } }, girdle, breath: pushAir.at(t), heat: pushEffort.at(t) };
  },
});
const alongside = { front: { yaw: 1.0, y: .60, d: 5.0, up: 1.1, z: -.52 } };
const HEADWARD = [0, .12, -1.42], RAISED = [0, .40, -1.52];
export const lowRowExtension = cableExtension({ straight: 5, bent: 99, elbow: [HIPS + .271, -.520], width: .070, spin: 90, lying: LYING, under: flat(), gear: (fig) => together(lowPulley(fig, { at: RAISED, facing: 0 }), cableRope(fig, { pulley: RAISED, length: .23 })), views: alongside, ground: [1.0, 2.2, -.5] });
export const lyingCableExtension = cableExtension({ straight: 4, bent: 116, elbow: [HIPS + .274, -.520], width: .090, spin: 0, lying: LYING, under: flat(), gear: (fig) => together(lowPulley(fig, { at: HEADWARD, facing: 0 }), cableBar(fig, { pulley: HEADWARD, half: .22 })), views: alongside, ground: [1.0, 2.2, -.5] });
const TILTED = 32, ON_SLOPE = { body: { at: [0, ...INCLINED.HIPS], pitch: INCLINED.PITCH }, neck: 4, foot: { x: .215, z: .43, toes: 14, knees: 12 } };
export const inclineCableExtension = cableExtension({
  straight: TILTED + 6, bent: TILTED + 118, elbow: [INCLINED.SHOULDER[0] + .008 + .268 * Math.cos(TILTED * DEG), INCLINED.SHOULDER[1] - .268 * Math.sin(TILTED * DEG)], width: .110, spin: 0, lying: ON_SLOPE, under: INCLINED.bench, pole: [.16, -.25, 1],
  gear: (fig) => cableBar(fig, { pulley: [0, 2.30, -1.70], half: .22 }), views: { front: { yaw: .95, y: .92, d: 5.6, up: .8, z: -.28 } }, ground: [1.1, 1.6, -.12],
});
// Straight arms from the thighs to over the head, against the same pulley.
const sweep = track([[1.7, 1, 1], [.3, 1], [1.3, 0, .97], [.9, 0]]), sweepEffort = track([[1.4, .5], [.6, .9], [1.0, 1], [.9, 1], [.3, .7]]), sweepAir = track([[1.7, 1], [.3, 1], [1.3, 0], [.9, .1]]);
export const inclinePushdown = {
  total: sweep.total, views: { front: { yaw: .95, y: .86, d: 5.4, up: .9, z: -.16 } }, ground: inclineCableExtension.ground,
  gear: (fig) => together(INCLINED.bench(fig), cableBar(fig, { pulley: [0, 2.30, -1.40], half: .30 })),
  pose(t) {
    const k = sweep.at(t), angle = mix(-17, 114, k), long = mix(.587, .590, k);
    return {
      ...ON_SLOPE,
      arm: { world: { at: [0, INCLINED.SHOULDER[0] + long * Math.sin(angle * DEG), INCLINED.SHOULDER[1] + long * Math.cos(angle * DEG)], width: .200, tip: 90 - angle, pole: [.8, mix(-.6, .3, k), mix(-.6, .8, k)] } },
      girdle: [0, mix(-.004, .022, k), mix(.006, 0, k)],
      breath: sweepAir.at(t), heat: sweepEffort.at(t),
    };
  },
};
// Kneeling, with the head and the back of the arms on a bench placed across.
const KNEELS = [.478, 0], BENT = 80, [rise, reach] = fromHips([1.398, 0], BENT), CORNER = [KNEELS[0] + rise - .004, KNEELS[1] + reach + .292], TABLE = CORNER[0] - .052;
export const kneelingExtension = {
  ...cableExtension({
    straight: -84, bent: 28, elbow: CORNER, width: .085, spin: 0, lying: { body: { at: [0, ...KNEELS], pitch: BENT }, neck: -2, leg: { hip: BENT + 1, knee: 91, ankle: 58, out: 2 } }, pole: [.15, -.35, 1], girdle: [-.012, .030, .004],
    under: (fig) => bench(fig, { top: TABLE, from: -.50, to: .50, across: CORNER[1] - .035 }), gear: (fig) => cableBar(fig, { pulley: [0, 2.40, -.70], half: .22 }),
    views: { front: { yaw: 1.10, y: .66, d: 5.4, up: .75, z: .36 }, back: { yaw: Math.PI - .95, y: .66, d: 5.4, up: .85, z: .30 } }, ground: [.9, 1.9, .35],
  }),
};

// Hands on one bench and heels on another, with a dumbbell on the thighs.
const down = track([[1.5, 1, 1], [.15, 1], [1.05, 0, .95], [.5, 0]]), downEffort = track([[1.3, .5], [.4, 1], [.8, 1], [.5, .45], [.2, .4]]), downAir = track([[1.5, 1], [.2, 1], [1.05, 0], [.45, .1]]);
const HEELS = [.462, .938];
export const weightedBenchDip = {
  total: down.total,
  views: { front: { yaw: .95, y: .54, d: 5.2, up: .55, z: .36 }, back: { yaw: Math.PI - .95, y: .54, d: 5.2, up: .75, z: .36 } }, ground: [1.0, 1.9, .40],
  gear: (fig) => together(bench(fig, { top: BENCH, from: -.55, to: .55, across: -.155 }), bench(fig, { top: .40, from: -.42, to: .42, across: .960 }), lapDumbbell(fig, { along: .46, up: .125 })),
  pose(t) {
    const k = down.at(t), pitch = mix(-4, -7, k), hips = [mix(.430, .222, k), mix(.126, .160, k)];
    return {
      open: true, body: { at: [0, ...hips], pitch }, neck: 4,
      arm: { world: { at: [0, BENCH - .010, -.045], width: .195, tip: 98, spin: 4, pole: [.12, .1, -1] } },
      girdle: [0, mix(-.010, .014, k), mix(-.004, .008, k)],
      leg: { ...legTo(hips, pitch, HEELS, -48), out: 1 },
      breath: downAir.at(t), heat: downEffort.at(t),
    };
  },
};
