// The stretches of gym/stretches.ts, by id: into the posture, held while breathing, and a little out of it.
// The left side is the one stretched; the app mirrors the video for the right one.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { box, painted, post, shownWith } from '../gear.js';
import { wall } from '../machines.js';
import { DEG, mix, track } from './timing.js';
import HOLDS from './stretch-holds.json' with { type: 'json' };

const nothing = () => ({ show() {} });
const into = track([[1.5, 1], [4.0, 1], [1.2, 0], [.3, 0]]);
const air = track([[1.3, .2], [1.1, 1], [1.2, .1], [1.0, .9], [1.2, .1], [1.2, .3]]);
const feel = track([[1.6, 1], [3.9, 1], [1.2, .35], [.3, .35]]);

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => { const size = Math.hypot(...a); return a.map((v) => v / size); };

// A hand at a point of the room, told by where its fingers and its palm face. `pole`: the elbow, on the body's own axes.
// Like everything of a side, written as if it were the left one: x grows away from the middle.
export function hand([x, y, z], fingers, palm, pole) {
  const up = unit(fingers), lean = Math.asin(Math.max(-.995, Math.min(.995, up[0]))), tip = Math.atan2(up[2], up[1]);
  const f = [Math.sin(lean), Math.cos(lean) * Math.cos(tip), Math.cos(lean) * Math.sin(tip)];
  const along = unit([-1 + f[0] * f[0], f[0] * f[1], f[0] * f[2]]), flat = cross(f, along);
  const spin = -Math.atan2(dot(f, cross(flat, palm)), dot(flat, palm));
  return { world: { at: [0, y, z], width: x, tip: tip / DEG, lean: lean / DEG, spin: spin / DEG, pole } };
}

// The numbers of moves/stretch-holds.json, `k` of the way from loose to held (five moments of it): where hands, feet and elbows go so that they
// rest on what they hold without going through it (clash.js measures it). `L` and `R` are ready-made hands.
const holds = (id, k) => {
  const stops = HOLDS[id], at = Math.min(stops.length - 2, Math.floor(k * (stops.length - 1))), part = k * (stops.length - 1) - at;
  const p = Object.fromEntries(Object.entries(stops[at]).map(([name, from]) => [name, from.map((v, i) => mix(v, stops[at + 1][name][i], part))]));
  const arm = (s) => p[`${s}at`] && hand(p[`${s}at`], p[`${s}fin`], p[`${s}palm`], p[`${s}pole`]);
  return { ...p, L: arm('L'), R: arm('R') };
};

const stretch = ({ pose, ...rest }) => ({
  total: into.total, gear: nothing, ground: [.8, .5, .04], ...rest,
  pose: (t) => ({ open: true, breath: air.at(t), heat: feel.at(t), ...pose(into.at(t)) }),
});

const HIPS = .893, FACE_UP = .106;
// From the thighs up, for the ones of the arms and the neck.
const HALF = { y: 1.20, d: 3.75, up: .20 };
const flat = (z, x = .085, toes = 4, knees = 2) => ({ x, z, toes, knees });
// From hips lying face up, `hip` degrees of bend: a point `far` down the thigh and `off` it, towards the chest.
const onThigh = (hip, far, off) => {
  const c = Math.cos(hip * DEG), s = Math.sin(hip * DEG);
  return [FACE_UP + far * s + off * c, far * c - off * s];
};
const LYING = { yaw: 1.05, y: .30, d: 4.1, up: .95, z: -.10 }, LYING_GROUND = [.9, 1.8, -.15];
const down = { at: [0, FACE_UP, 0], pitch: -90 };

// ---------- Standing ----------

const abrazo = stretch({
  views: { front: { ...HALF, yaw: 2.35, z: .12 } },
  pose: (k) => {
    // One hand over the back of the other.
    const over = (z) => hand([.050, mix(1.22, 1.20, k), z], [-1, .1, .25], [0, 0, -1], [1, -.25, .1]);
    return { foot: flat(0, .10), move: [0, -.012, -.02 * k], spine: mix(6, 24, k), neck: mix(6, 24, k), girdle: [mix(0, .012, k), 0, mix(0, .035, k)], arm: [over(mix(.465, .610, k)), over(mix(.420, .565, k))] };
  },
});

const POST = [.02, .80];
const dorsalSoporte = stretch({
  only: 'left',
  views: { front: { yaw: 2.2, y: .70, d: 4.7, up: .45, z: .10 } },
  ground: [1.0, 1.4, .1],
  gear: (fig) => post(fig, { at: POST, height: 1.45 }),
  pose: (k) => ({
    open: false,
    move: [mix(0, .03, k), mix(-.09, -.15, k), mix(-.14, -.30, k)], tilt: mix(34, 50, k), spine: mix(4, 8, k), bend: mix(0, -9, k), neck: -8,
    girdle: [[0, mix(0, .025, k), .015], [0, 0, 0]],
    foot: flat(0, .11),
    arm: [hand([.055, 1.06, POST[1] - .03], [-.2, 0, 1], [-1, 0, -.1], [.6, -1, 0]), hand([.13, mix(.63, .57, k), mix(.20, .15, k)], [-.1, -.5, 1], [0, -1, -.5], [1, .1, -.6])],
  }),
});

const JAMB = { x: .50, z: .10 };
function doorFrame(fig) {
  const all = new THREE.Group(), frame = painted();
  box(all, new RoundedBoxGeometry(.10, 2.12, .09, 2, .010), frame, JAMB.x, 1.06, JAMB.z);
  fig.room.add(all);
  return { show: shownWith(all) };
}
const pechoMarco = stretch({
  only: 'left',
  views: { front: { ...HALF, yaw: -.55, d: 4.1, x: .12 } },
  ground: [1.0, 1.0, .1],
  gear: doorFrame,
  pose: (k) => {
    const ahead = mix(.02, .15, k);
    return {
      move: [0, -.035, ahead], twist: mix(0, -14, k), neck: 0, look: mix(0, 8, k), spine: -3 * k,
      foot: [{ ...flat(-.16), heel: mix(8, 22, k), ball: true }, flat(.30)],
      arm: [hand([JAMB.x - .02, 1.66, JAMB.z - .075], [0, 1, 0], [0, 0, 1], [1, -.35, -.4]), { elbow: 12, out: 8, twist: 60 }],
    };
  },
});

const manosAtras = stretch({
  views: { front: { ...HALF, yaw: 1.05, z: -.08 } },
  pose: (k) => ({
    foot: flat(0, .09), spine: mix(0, -9, k), neck: mix(2, -3, k), girdle: [mix(0, .006, k), mix(0, -.008, k), mix(0, -.030, k)],
    arm: hand([.030, mix(.84, .93, k), mix(-.24, -.42, k)], [-.35, -1, -.35], [-1, .2, .2], [.7, 0, -1]),
  }),
});

const brazoCruzado = stretch({
  only: 'left',
  views: { front: { ...HALF, yaw: .62 } },
  pose: (k) => {
    const { L, R } = holds('brazo-cruzado', k);
    return { foot: flat(0, .09), neck: 0, girdle: [[mix(0, -.015, k), -.008, mix(.005, .022, k)], [0, 0, 0]], arm: [L, R] };
  },
});

const tricepsNuca = stretch({
  only: 'left',
  views: { front: { ...HALF, yaw: Math.PI - .55, y: 1.28 } },
  pose: (k) => {
    const { L, R } = holds('triceps-nuca', k);
    return { foot: flat(0, .09), neck: 4, bend: mix(0, -4, k), girdle: [[0, .022, 0], [0, .012, 0]], arm: [L, R] };
  },
});

const SIDE_WALL = .74;
function sideWall(fig) {
  const all = new THREE.Group();
  box(all, new RoundedBoxGeometry(.05, 1.95, .80, 2, .008), painted(), SIDE_WALL + .025, .975, -.28);
  fig.room.add(all);
  return { show: shownWith(all) };
}
const bicepsPared = stretch({
  only: 'left',
  views: { front: { ...HALF, yaw: -.30, d: 4.1, x: .20 } },
  ground: [1.0, .9, 0],
  gear: sideWall,
  pose: (k) => ({
    body: { at: [.06, HIPS - .01, 0], pitch: 0, turn: mix(0, -16, k) }, twist: mix(0, -14, k), look: mix(0, -6, k),
    foot: flat(.02, .10),
    girdle: [[0, -.006, mix(0, -.02, k)], [0, 0, 0]],
    arm: [hand([SIDE_WALL - .022, 1.34, -.20], [0, .12, -1], [1, 0, 0], [.1, -1, -.3]), { elbow: 10, out: 7, twist: 70 }],
  }),
});

const antebrazo = stretch({
  only: 'left',
  views: { front: { ...HALF, yaw: 1.0, z: .15 } },
  pose: (k) => {
    const { L, R } = holds('antebrazo', k);
    return { foot: flat(0, .09), neck: 6, girdle: [[-.01, 0, .02], [0, 0, .025]], arm: [L, R] };
  },
});

const trapecio = stretch({
  only: 'left',
  views: { front: { ...HALF, yaw: Math.PI - .35, y: 1.28 } },
  pose: (k) => ({
    foot: flat(0, .09), headBend: mix(-6, -34, k), neck: 5, girdle: [[0, mix(0, -.028, k), 0], [0, .008, 0]],
    arm: [{ elbow: 6, out: 9, twist: 60 }, hand([mix(-.055, -.005, k), mix(1.716, 1.656, k), .01], [-1, mix(-.3, -.75, k), 0], [mix(.3, .75, k), -1, 0], [1, .5, .1])],
  }),
});

const cuadricepsPie = stretch({
  only: 'left',
  views: { front: { yaw: 1.05, y: .92, d: 5.0, up: .15 } },
  ground: [.8, .9, .1],
  gear: (fig) => post(fig, { at: [-.34, .34], height: 1.10 }),
  pose: (k) => {
    const { L, R, deg: [knee, bend, ankle] } = holds('cuadriceps-pie', k);
    return {
      foot: [null, flat(0, .07)], leg: [{ hip: mix(6, -8, k), knee, ankle, out: -1 }, null],
      girdle: [[0, -.030, -.030], [0, 0, 0]], bend, spine: -3, arm: [L, R],
    };
  },
});

const WALL = .72;
const gemeloPared = stretch({
  only: 'left',
  views: { front: { yaw: 1.95, y: .85, d: 5.2, up: .25, z: .1 } },
  ground: [.9, 1.5, 0],
  gear: (fig) => wall(fig, { z: WALL + .045, width: 1.0, height: 1.75 }),
  pose: (k) => {
    const lean = mix(24, 32, k), ankle = -.44;
    const hips = [.075 + .8135 * Math.cos(lean * DEG), ankle + .8135 * Math.sin(lean * DEG)];
    return {
      body: { at: [0, ...hips], pitch: mix(12, 18, k) }, neck: -6,
      foot: [flat(ankle, .085, 0, 0), flat(.26, .085, 0, 0)],
      arm: hand([.20, 1.30, WALL - .025], [0, 1, .05], [0, 0, 1], [.8, -1, -.2]),
    };
  },
});

// ---------- On the floor ----------

const zancada = stretch({
  only: 'left',
  views: { front: { yaw: 1.2, y: .55, d: 4.5, up: .3, z: -.02 } },
  ground: [.8, 1.6, -.05],
  pose: (k) => {
    const { L, R } = holds('zancada', k);
    return {
      body: { at: [0, mix(.44, .37, k), mix(-.06, .07, k)], pitch: mix(4, -4, k) }, neck: 0,
      foot: [null, flat(.40, .085, 0, 0)], leg: [{ at: [.085, .060, -.60], pole: [0, -1, .6], ankle: 76 }, null], arm: [L, R],
    };
  },
});

const nino = stretch({
  views: { front: { yaw: 1.95, y: .16, d: 4.2, up: 1.35, z: .30 } },
  ground: [.9, 2.0, .35],
  pose: (k) => {
    const { L, at, ank, pole, deg: [pitch, spine, ankle] } = holds('nino', k);
    return {
      body: { at: [0, ...at], pitch }, spine, neck: mix(-4, 2, k), girdle: [0, mix(.010, .040, k), .010],
      leg: { at: ank, pole, ankle }, arm: L,
    };
  },
});

const cobra = stretch({
  views: { front: { yaw: .95, y: .25, d: 4.5, up: .55, z: -.10 } },
  ground: [.9, 2.0, -.2],
  pose: (k) => ({
    body: { at: [0, mix(.120, .110, k), 0], pitch: mix(90, 84, k) }, spine: mix(-16, -44, k), neck: mix(-6, -12, k),
    girdle: [0, mix(0, -.012, k), 0],
    leg: { hip: mix(0, -5, k), knee: 2, ankle: 74, out: 2 },
    arm: hand([.215, .022, .40], [0, 0, 1], [0, -1, 0], [.7, 0, -1]),
  }),
});

const SEAT = .100;
const mariposa = stretch({
  views: { front: { yaw: .42, y: .40, d: 3.5, up: 1.15, z: .08 } },
  ground: [1.1, 1.1, .1],
  pose: (k) => {
    const { L, ank, pole, deg: [pitch, spine, ankle] } = holds('mariposa', k);
    return { body: { at: [0, SEAT, 0], pitch }, spine, neck: 2, leg: { at: ank, pole, ankle }, arm: L };
  },
});

const femoralSentado = stretch({
  only: 'left',
  views: { front: { yaw: 1.15, y: .36, d: 4.0, up: .8, z: .28 } },
  ground: [1.0, 1.7, .3],
  pose: (k) => {
    const { L, R, ank, pole, deg: [ankle] } = holds('femoral-sentado', k);
    return {
      body: { at: [0, SEAT, 0], pitch: mix(6, 24, k), turn: 5 }, spine: mix(6, 20, k), neck: mix(0, -4, k),
      leg: [{ at: [.10, .066, .806], pole: [0, 1, 0], ankle: -4 }, { at: ank, pole, ankle }], arm: [L, R],
    };
  },
});

const giroSentado = stretch({
  only: 'left',
  views: { front: { yaw: 1.4, y: .42, d: 4.0, up: .55, z: .18 } },
  ground: [1.1, 1.6, .2],
  pose: (k) => {
    const { L, R, foot: [x, z], pole, deg: [pitch, twist] } = holds('giro-sentado', k);
    return {
      body: { at: [0, SEAT, 0], pitch }, spine: 2, bend: 5, twist, look: mix(4, 24, k),
      foot: [{ x, z, toes: 6, pole }, null], leg: [null, { at: [.085, .066, .812], pole: [0, 1, 0], ankle: 2 }], arm: [L, R],
    };
  },
});

const femoralTumbado = stretch({
  only: 'left',
  views: { front: { ...LYING, y: .42, d: 4.4 } }, ground: LYING_GROUND,
  pose: (k) => {
    const { L, R } = holds('femoral-tumbado', k);
    return {
      body: down, spine: 20, neck: 4, girdle: [0, 0, .030],
      leg: [{ hip: mix(80, 100, k), knee: mix(26, 5, k), ankle: -4 }, null], foot: [null, { x: .10, z: .42, toes: 0, knees: 6 }], arm: [L, R],
    };
  },
});

const figura4 = stretch({
  only: 'left',
  views: { front: { ...LYING, yaw: .58, d: 3.6, up: 1.15, z: -.12 } }, ground: LYING_GROUND,
  pose: (k) => {
    const { L, R, ank, pole, deg: [knee] } = holds('figura-4', k);
    return {
      body: down, spine: 20, neck: 4, girdle: [0, 0, .030],
      leg: [{ at: ank, pole, ankle: 0 }, { hip: mix(90, 106, k), knee, ankle: 0 }], arm: [L, R],
    };
  },
});

const rodillaHombro = stretch({
  only: 'left',
  views: { front: { ...LYING, d: 4.6, z: .06 } }, ground: LYING_GROUND,
  pose: (k) => {
    const { L, R, ank } = holds('rodilla-hombro', k);
    return {
      body: down, spine: 11, neck: 5, girdle: [0, 0, .022],
      leg: [{ at: ank, pole: [mix(-.05, -.12, k), .5, -1], ankle: 10 }, { hip: 1, knee: 4, ankle: 18, out: 1 }], arm: [L, R],
    };
  },
});

const rodillasPecho = stretch({
  views: { front: { ...LYING, d: 3.7 } }, ground: LYING_GROUND,
  pose: (k) => {
    const { L, deg: [knee, out] } = holds('rodillas-pecho', k);
    return { body: down, spine: 4 * k, neck: 3, leg: { hip: mix(104, 124, k), knee, ankle: 12, out }, arm: L };
  },
});

export const STRETCH_MOVES = {
  abrazo, 'dorsal-soporte': dorsalSoporte, 'pecho-marco': pechoMarco, 'manos-atras': manosAtras, 'brazo-cruzado': brazoCruzado,
  'triceps-nuca': tricepsNuca, 'biceps-pared': bicepsPared, antebrazo, trapecio, 'cuadriceps-pie': cuadricepsPie, 'gemelo-pared': gemeloPared,
  zancada, nino, cobra, mariposa, 'femoral-sentado': femoralSentado, 'giro-sentado': giroSentado,
  'femoral-tumbado': femoralTumbado, 'figura-4': figura4, 'rodilla-hombro': rodillaHombro, 'rodillas-pecho': rodillasPecho,
};
