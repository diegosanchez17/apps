// The movements of gym/warmups.ts, by id: they never stop, so the video goes round without a break.
// The left side is the one that moves; the app mirrors the video for the right one.
import * as THREE from 'three';
import { post } from '../gear.js';
import { wall } from '../machines.js';
import { ON_HIP } from './aim.js';
import { airSquat } from './deep-squat.js';
import { floorBridge } from './glute-bridge.js';
import { LEG } from './floor.js';
import { hand } from './stretches.js';
import { DEG, mix, track } from './timing.js';
import { fromHips } from './trunk.js';

const nothing = () => ({ show() {} });
// There and back, `t` seconds into a lap of `total`: 0 at the start, 1 halfway.
const wave = (t, total) => .5 - .5 * Math.cos(2 * Math.PI * t / total);
const warmup = ({ total, pose, ...rest }) => ({
  total, gear: nothing, ground: [.8, .5, .04], ...rest,
  pose: (t) => ({ open: true, breath: wave(t, total), heat: .75 + .25 * wave(t * 2, total), ...pose(t, wave(t, total)) }),
});
const flat = (z, x = .085, toes = 4, knees = 2) => ({ x, z, toes, knees });

// From the waist up, for the ones of the arms.
const HALF = { y: 1.22, d: 4.1, up: .20 };
const SHOULDER = [.166, 1.392, .004], ARM = .580;
const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);
const between = (a, b, k) => a.map((v, i) => mix(v, b[i], k));

// ---------- Standing ----------

const step = track([[.55, 1], [.55, 0], [1.1, 0]]);
const marcha = warmup({
  total: step.total,
  views: { front: { yaw: .95, y: .88, d: 5.0 } },
  pose(t) {
    const up = [step.at(t), step.at(t + 1.1)], swing = up[0] - up[1];
    const arm = (back) => ({ elbow: 82, raise: 8 + 34 * back, out: 7, twist: 78 });
    return {
      tilt: 2, neck: -2, twist: -4 * swing,
      leg: up.map((k) => ({ hip: mix(2, 92, k), knee: mix(3, 98, k), ankle: mix(-1, 6, k), out: 1 })),
      arm: [arm(-swing), arm(swing)],
    };
  },
});

const ANKLE_WALL = .590;
const tobilloPared = warmup({
  total: 2.4, only: 'left',
  views: { front: { yaw: 1.45, y: .80, d: 5.0, up: .22, z: .14 } },
  ground: [.9, 1.2, .1],
  gear: (fig) => wall(fig, { z: ANKLE_WALL + .05, width: 1.0, height: 1.75 }),
  pose: (_, k) => ({
    body: { at: [0, mix(.830, .758, k), mix(.08, .285, k)], pitch: mix(8, 2, k) }, neck: 0,
    foot: [flat(.30, .085, 0, 0), { ...flat(-.22, .085, 0, 0), heel: mix(12, 40, k), ball: true }],
    arm: hand([.20, 1.27, ANKLE_WALL - .022], [0, 1, .05], [0, 0, 1], [.8, -1, -.2]),
  }),
});

const REST_POST = [-.34, .34];
const balanceoFrontal = warmup({
  total: 1.9, only: 'left',
  views: { front: { yaw: 1.15, y: .88, d: 5.2, up: .15 } },
  ground: [.8, .9, .05],
  gear: (fig) => post(fig, { at: REST_POST, height: 1.112 }),
  pose(_, k) {
    const hip = mix(-20, 58, k);
    return {
      tilt: mix(4, -3, k), spine: mix(-1, 2, k), neck: 0,
      foot: [null, flat(0, .07)], leg: [{ hip, knee: 8 + 26 * wave(k + .12, 1), ankle: mix(0, -4, k), out: 3 }, null],
      arm: [ON_HIP, hand([.344, 1.119, .32], [-.313, .002, .951], [.08, -1.091, .101], [1.115, .002, .087])],
    };
  },
});

const BAR = { y: 1.06, z: .46 };
const balanceoLateral = warmup({
  total: 1.9, only: 'left',
  views: { front: { yaw: Math.PI - .5, y: .88, d: 5.2, up: .15 } },
  ground: [1.1, .8, .05],
  gear: (fig) => post(fig, { at: [0, .62], height: 1.10, bar: BAR }),
  pose(_, k) {
    const out = mix(-14, 42, k), middle = 1 - Math.abs(2 * k - 1);
    return {
      open: false, move: [-.05, 0, 0], bend: mix(1, -3, k), neck: 0,
      foot: [null, flat(0, .055 + .02)], leg: [{ hip: mix(31, 0, k) + 4 * middle, knee: 5 + 14 * middle, ankle: -6, out }, null],
      arm: hand([.19, BAR.y, BAR.z], [0, .45, 1], [0, -1, .45], [.7, -1, -.3]),
    };
  },
});

const fold = track([[1.5, 1], [.1, 1], [1.2, 0], [.2, 0]]);
const bisagra = warmup({
  total: fold.total,
  views: { front: { yaw: 1.85, y: .80, d: 4.9 } },
  pose(t) {
    const k = fold.at(t), knee = mix(9, 21, k);
    const hips = [.466 + .423 * Math.cos(knee * DEG), -.004 - .423 * Math.sin(knee * DEG)];
    return {
      body: { at: [0, ...hips], pitch: mix(0, 74, fold.at(t + .06)) }, spine: mix(0, -2, k), neck: mix(0, -20, k),
      foot: { x: .105, z: -.004, toes: 8, knees: 6 }, arm: ON_HIP,
    };
  },
});

const sentadilla = {
  ...airSquat, views: { front: airSquat.views.front },
  pose(t) {
    const pose = airSquat.pose(t);
    // Level with the floor, whatever the trunk leans.
    return { ...pose, arm: { elbow: 4, raise: 86 + pose.tilt + pose.spine, out: 2, twist: 70 }, girdle: [0, 0, .010] };
  },
};

// Around a point ahead and to the side: up by the front and down by the back, as far back as a shoulder lets it.
const CENTRE = 28 * DEG, WIDE = 64 * DEG;
const circulosBrazos = warmup({
  total: 2.6,
  views: { front: { ...HALF, yaw: .62, y: 1.34, d: 5.0 } },
  pose(t) {
    const turn = 2 * Math.PI * t / 2.6;
    const axis = new THREE.Vector3(Math.cos(CENTRE), 0, Math.sin(CENTRE)), front = new THREE.Vector3(-Math.sin(CENTRE), 0, Math.cos(CENTRE));
    const to = axis.multiplyScalar(Math.cos(WIDE)).addScaledVector(front, Math.sin(WIDE) * Math.sin(turn)).add(new THREE.Vector3(0, -Math.sin(WIDE) * Math.cos(turn), 0)).normalize();
    // The arm as it hangs, taken there the short way: it does not wring itself.
    const swing = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), to), of = (v) => new THREE.Vector3(...v).applyQuaternion(swing).toArray();
    const high = Math.max(0, to.y), girdle = [-.004 * high, .034 * high, .012 * Math.max(0, to.z)];
    return {
      foot: flat(0, .10), neck: 0, spine: -2 * high, girdle,
      arm: hand(add(add(SHOULDER, girdle), to.toArray(), ARM), to.toArray(), of([-1, 0, .25]), of([.35, 0, -1])),
    };
  },
});

const BACK_WALL = -.150;
const angelesPared = warmup({
  total: 3.4,
  views: { front: { ...HALF, yaw: .55, y: 1.30, d: 4.8 } },
  ground: [1.0, .9, .1],
  gear: (fig) => wall(fig, { z: BACK_WALL, width: 1.35, height: 2.15 }),
  pose(_, k) {
    const girdle = [0, mix(0, .030, k), -.010];
    return {
      move: [0, -.030, 0], foot: flat(.20, .10), neck: 0, girdle,
      arm: hand([mix(.475, .330, k), mix(1.600, 1.880, k), BACK_WALL + .055], [mix(.05, -.12, k), 1, 0], [0, 0, 1], [1, mix(-1, -.25, k), -.10]),
    };
  },
});

const juntarOmoplatos = warmup({
  total: 2.8,
  views: { front: { ...HALF, yaw: Math.PI - .85, y: 1.20, d: 3.8 } },
  pose(_, k) {
    const girdle = [mix(.004, -.014, k), mix(0, -.006, k), mix(.034, -.030, k)];
    return {
      foot: flat(0, .10), neck: 0, spine: mix(1, -3, k), girdle,
      arm: hand(between([.175, 1.375, SHOULDER[2] + .034 + .570], [.235, 1.215, .185], k), [0, .08, 1], [-1, 0, 0], [mix(.5, .45, k), -1, mix(-.2, -1, k)]),
    };
  },
});

const ELBOW = [.205, 1.112, -.012], FOREARM = .292;
const rotacionHombro = warmup({
  total: 2.8,
  views: { front: { ...HALF, yaw: Math.PI - .62, y: 1.20, d: 3.8 } },
  pose(_, k) {
    const turn = mix(-24, 68, k) * DEG, to = [Math.sin(turn), .02, Math.cos(turn)], at = add(ELBOW, to, FOREARM);
    return {
      foot: flat(0, .10), neck: 0, girdle: [mix(0, -.006, k), 0, mix(.006, -.014, k)],
      arm: hand(at, to, [-Math.cos(turn), 0, Math.sin(turn)], add(ELBOW, between(SHOULDER, at, .5), -1)),
    };
  },
});

const PUSH_WALL = .800, press = track([[1.25, 1], [.1, 1], [1.0, 0], [.25, 0]]);
const flexionesPared = warmup({
  total: press.total,
  views: { front: { yaw: 1.25, y: .86, d: 5.3, up: .22, z: .30 } },
  ground: [.9, 1.3, .25],
  gear: (fig) => wall(fig, { z: PUSH_WALL + .05, width: 1.1, height: 1.85 }),
  pose(t) {
    const k = press.at(t), pitch = mix(11, 20.5, k);
    return {
      body: { at: [0, .075 + LEG * Math.cos(pitch * DEG) - .004, LEG * Math.sin(pitch * DEG)], pitch }, neck: -8,
      foot: flat(0, .085, 0, 0), girdle: [0, 0, mix(.012, -.014, k)],
      arm: hand([.225, 1.255, PUSH_WALL - .022], [0, 1, .05], [0, 0, 1], [.8, -1, -.35]),
    };
  },
});

// ---------- On the floor ----------

const puente = { ...floorBridge };

const FOURS = { yaw: 1.12, y: .36, d: 4.5, up: .55, z: .10 }, FOURS_GROUND = [.9, 1.8, .05];
const PALM = [.170, .022, .505], KNEES = { at: [.095, .058, -.392], pole: [0, -1, .15], ankle: 78 };
const palm = (pole) => hand(PALM, [0, 0, 1], [0, -1, 0], pole);
const gatoCamello = warmup({
  total: 4.2, views: { front: { ...FOURS, yaw: 1.35 } }, ground: FOURS_GROUND,
  pose: (_, k) => ({
    // Arched at 0, rounded at 1.
    body: { at: [0, .474, 0], pitch: mix(96, 62, k) }, spine: mix(-23, 40, k), neck: mix(-30, 34, k),
    girdle: [0, 0, mix(-.022, .034, k)], leg: KNEES, arm: palm([.5, 0, -1]),
  }),
});

const giroCuatroPatas = warmup({
  total: 3.6, only: 'left', views: { front: { ...FOURS, up: 1.0 } }, ground: FOURS_GROUND,
  pose: (_, k) => ({
    body: { at: [0, .474, 0], pitch: 84 }, spine: 2, neck: mix(6, -4, k), twist: mix(-24, 44, k), look: mix(-6, 14, k),
    girdle: [[0, .012, mix(.006, -.016, k)], [0, 0, .010]], leg: KNEES,
    arm: [{ bar: { at: [0, 1.575, .004], width: .124, tip: -22, lean: -34, spin: 92, pole: [1, mix(-.25, .05, k), mix(.75, .05, k)] } }, palm([.5, 0, -1])],
  }),
});

export const WARMUP_MOVES = {
  marcha, 'tobillo-pared': tobilloPared, 'balanceo-frontal': balanceoFrontal, 'balanceo-lateral': balanceoLateral, bisagra, sentadilla,
  'circulos-brazos': circulosBrazos, 'angeles-pared': angelesPared, 'juntar-omoplatos': juntarOmoplatos, 'rotacion-hombro': rotacionHombro,
  'flexiones-pared': flexionesPared, puente, 'gato-camello': gatoCamello, 'giro-cuatro-patas': giroCuatroPatas,
};
