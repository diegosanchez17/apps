import { barbell, bench, dumbbells, raisedBench, rackBar, together } from '../gear.js';
import { landmine, smithRails } from '../machines.js';
import { oneSide } from './aim.js';
import { legTo } from './legs.js';
import { DEG, mix, track } from './timing.js';
import { fromHips } from './trunk.js';

const pull = track([[1.05, 1, .95], [.45, 1], [1.6, 0, 1.05], [.6, 0]]);
const effort = track([[.7, .85], [.35, 1], [.45, 1], [1.6, .35], [.6, .3]]);
const air = track([[1.1, 0], [.4, 0], [1.6, 1], [.6, .9]]);

const HIPS = [.822, -.275], PITCH = 72, WAIST = -2;
const point = (at) => { const [y, z] = fromHips(at, PITCH, WAIST); return [HIPS[0] + y, HIPS[1] + z]; };
const SHOULDER = point([1.398, 0]);
// Hanging straight below the shoulders, and against the top of the belly.
const LOW = [SHOULDER[0] - .594, SHOULDER[1]], BELLY = point([1.115, .150]);

export const row = {
  total: pull.total,
  views: { front: { yaw: .95, y: .72, d: 4.6, z: 0 }, back: { yaw: Math.PI - .95, y: .72, d: 4.6, up: .55, z: 0 } },
  gear: (fig) => barbell(fig),
  pose(t) {
    const k = pull.at(t), blades = pull.at(t + .08);
    return {
      body: { at: [0, ...HIPS], pitch: PITCH },
      spine: WAIST,
      neck: -26,
      arm: { world: { at: [0, mix(LOW[0], BELLY[0], k), mix(LOW[1], BELLY[1], k ** 1.2)], width: .235, tip: mix(180, 172, k), pole: [mix(.4, .02, k), -.25, -1] } },
      girdle: [mix(.002, -.012, blades), 0, mix(.012, -.020, blades)],
      foot: { x: .13, z: 0, toes: 10, knees: 8 },
      breath: air.at(t),
      heat: effort.at(t),
    };
  },
};

// Palms to the trunk, from hanging below the shoulders to the sides of the waist.
const SIDE = point([1.135, .030]);
export const dumbbellRow = {
  ...row,
  gear: dumbbells,
  pose(t) {
    const k = pull.at(t);
    return { ...row.pose(t), arm: { world: { at: [0, mix(LOW[0] - .003, SIDE[0], k), mix(LOW[1], SIDE[1], k ** 1.15)], width: mix(.190, .225, k), tip: mix(180, 176, k), spin: 90, pole: [mix(.4, .10, k), -.1, -1] } } };
  },
};

// Palms up: the bar goes to the waist, with the elbows against the trunk.
const WAISTLINE = point([1.065, .150]);
export const reverseRow = {
  ...row,
  pose(t) {
    const k = pull.at(t);
    return { ...row.pose(t), arm: { world: { at: [0, mix(LOW[0] - .006, WAISTLINE[0], k), mix(LOW[1], WAISTLINE[1], k)], width: .185, tip: mix(180, 168, k), spin: 180, pole: [mix(.30, .12, k), -1, -.7] } } };
  },
};

// The upper arms stay along the trunk and only the forearms go back.
const extend = track([[1.05, 1, .95], [.6, 1], [1.5, 0, 1.05], [.45, 0]]);
const extendEffort = track([[.75, .85], [.3, 1], [.6, 1], [1.5, .35], [.45, .3]]);
const extendAir = track([[1.1, 0], [.5, 0], [1.55, 1], [.45, .9]]);
const ALONG = point([1.398 - .279, -.012]);
export const tricepsKickback = {
  ...row,
  total: extend.total,
  gear: dumbbells,
  pose(t) {
    const k = extend.at(t), angle = mix(-26, 66, k);
    return {
      ...row.pose(0),
      arm: { world: { at: [0, ALONG[0] - .314 * Math.cos(angle * DEG), ALONG[1] - .314 * Math.sin(angle * DEG)], width: .195, tip: 180 + angle, spin: 90, pole: [.15, -1, -.9] } },
      girdle: [-.004, 0, -.010],
      breath: extendAir.at(t),
      heat: extendEffort.at(t),
    };
  },
};

// On rails, the bar goes straight up to the bottom of the chest.
export const smithRow = {
  ...row,
  gear: (fig) => together(barbell(fig), smithRails(fig, { z: .100 })),
  pose(t) {
    const k = pull.at(t);
    return { ...row.pose(t), arm: { world: { at: [0, mix(.402, .775, k), .100], width: .235, tip: mix(190, 176, k), pole: [mix(.4, .10, k), -.25, -1] } } };
  },
};

// Wide grip to the upper chest with the elbows out: a bench press upside down.
const LEVEL = 80, wideHips = [.822, -.290], onLevel = (at) => { const [y, z] = fromHips(at, LEVEL, WAIST); return [wideHips[0] + y, wideHips[1] + z]; };
const wideLow = onLevel([1.398, 0]), UPPER = onLevel([1.315, .158]);
export const rearDeltRow = {
  ...row,
  pose(t) {
    const k = pull.at(t);
    return { ...row.pose(t), body: { at: [0, ...wideHips], pitch: LEVEL }, neck: -30, arm: { world: { at: [0, mix(wideLow[0] - .548, UPPER[0], k), mix(wideLow[1], UPPER[1], k)], width: .375, tip: mix(180, 176, k), pole: [1, mix(-.1, -.25, k), -.8] } } };
  },
};

// Chest on a bench raised 40°.
const SLOPE = 50, STAND = [.62, .16], onSlope = (at) => { const [y, z] = fromHips(at, SLOPE); return [STAND[0] + y, STAND[1] + z]; };
const HUNG = onSlope([1.398, 0]), RIBS = onSlope([1.165, -.010]);
export const inclineRow = {
  ...row,
  views: { back: { yaw: Math.PI - .70, y: .62, d: 5.0, up: 1.1, z: .06 }, front: { yaw: .95, y: .62, d: 5.0, up: .5, z: .10 } },
  ground: [1.0, 1.6, .05],
  gear: (fig) => together(raisedBench(fig, { lean: -SLOPE, middle: onSlope([1.17, .178]), length: .60 }), dumbbells(fig)),
  pose(t) {
    const k = pull.at(t), blades = pull.at(t + .08);
    return {
      body: { at: [0, ...STAND], pitch: SLOPE },
      neck: -14,
      arm: { world: { at: [0, mix(HUNG[0] - .594, RIBS[0], k), mix(HUNG[1], RIBS[1], k ** 1.15)], width: mix(.205, .235, k), tip: mix(180, 176, k), spin: 90, pole: [mix(.4, .14, k), -.2, -1] } },
      girdle: [mix(.002, -.012, blades), 0, mix(.012, -.020, blades)],
      foot: { x: .13, z: -.625, toes: 4, knees: 4, heel: 46 },
      breath: air.at(t),
      heat: effort.at(t),
    };
  },
};

// Astride a bar that turns on the floor behind, so the hands go up in an arc.
const PIVOT = [.05, -1.15], ASTRIDE = 50, SAT = [.800, -.235], leaning = (at) => { const [y, z] = fromHips(at, ASTRIDE, WAIST); return [SAT[0] + y, SAT[1] + z]; };
const top = leaning([1.398, 0]), RADIUS = Math.hypot(top[0] - .588 - PIVOT[0], top[1] - PIVOT[1]);
export const tBarRow = {
  ...row,
  views: { front: { yaw: .90, y: .76, d: 4.9, z: -.05 }, back: { yaw: Math.PI - .85, y: .76, d: 5.3, up: .55, z: -.22 } },
  ground: [.8, 1.7, -.2],
  gear: (fig) => landmine(fig, { pivot: PIVOT, ahead: .36 }),
  pose(t) {
    const k = pull.at(t), y = mix(top[0] - .588, .790, k), z = PIVOT[1] + Math.sqrt(RADIUS ** 2 - (y - PIVOT[0]) ** 2);
    return {
      ...row.pose(t),
      body: { at: [0, ...SAT], pitch: ASTRIDE },
      neck: -18,
      arm: { world: { at: [0, y, z], width: .062, tip: mix(180, 172, k), spin: 90, pole: [mix(.4, .22, k), -.4, -1] } },
      foot: { x: .21, z: -.02, toes: 16, knees: 16 },
    };
  },
};

// Hanging under a bar with the body in one line, heels on the floor: it turns about them.
const HEELS = [.062, 0], SHAFT = .8155, TRUNK = .505, WIDTH = .275;
const lineAt = (pitch) => ({ pitch, hips: [HEELS[0] + SHAFT * Math.cos(pitch * DEG), HEELS[1] + SHAFT * Math.sin(pitch * DEG)] });
const partOf = ({ pitch, hips }, at) => { const [y, z] = fromHips(at, pitch); return [hips[0] + y, hips[1] + z]; };
const NEAR = -57, bar = partOf(lineAt(NEAR), [1.318, .162]);
let FAR = -89;
for (const reach = Math.sqrt(.590 ** 2 - (WIDTH - .166) ** 2); ; FAR += .1) { const [y, z] = partOf(lineAt(FAR), [1.398, 0]); if (Math.hypot(y - bar[0], z - bar[1]) < reach) break; }
export const invertedRow = {
  ...row,
  views: { front: { yaw: .95, y: .56, d: 5.2, up: .45, z: -.55 }, back: { yaw: Math.PI - .95, y: .52, d: 5.2, up: .10, z: -.55 } },
  ground: [1.0, 1.9, -.55],
  gear: (fig) => rackBar(fig, { at: [0, ...bar] }),
  pose(t) {
    const k = pull.at(t), blades = pull.at(t + .08), { pitch, hips } = lineAt(mix(FAR, NEAR, k));
    return {
      body: { at: [0, ...hips], pitch },
      neck: 8,
      arm: { world: { at: [0, ...bar], width: WIDTH, tip: mix(6, 4, k), pole: [mix(.8, .55, k), -.45, -1] } },
      girdle: [mix(.002, -.012, blades), 0, mix(.012, -.020, blades)],
      leg: { ...legTo(hips, pitch, HEELS, pitch + 8), out: 2 },
      breath: air.at(t),
      heat: effort.at(t),
    };
  },
};

// Palms down with the elbows out, until the upper arms make a T with the trunk and the forearms still hang.
export const inclinePull = {
  ...inclineRow,
  pose(t) {
    const k = pull.at(t);
    return { ...inclineRow.pose(t), arm: { world: { at: [0, mix(HUNG[0] - .586, HUNG[0] - .265, k), mix(HUNG[1], HUNG[1] + .005, k)], width: mix(.255, .425, k), tip: mix(180, 178, k), pole: [1, mix(-.10, -.05, k), mix(-.7, -.25, k)] } } };
  },
};

// Bent over a bar that turns on the floor behind, holding the bar itself just behind the plates.
const LOW_BAR = SHOULDER[0] - .578, TURNS = [.05, -1.05], LONG = Math.hypot(LOW_BAR - TURNS[0], SHOULDER[1] - TURNS[1]);
const longBar = (hands, pull_, low = LOW_BAR) => ({
  ...tBarRow,
  ...(hands.length === 1 ? { only: 'left' } : {}),
  gear: (fig) => landmine(fig, { pivot: TURNS, ahead: hands.length === 1 ? .22 : .27, hands }),
  pose(t) {
    const k = pull.at(t), y = mix(low, .700, k), z = TURNS[1] + Math.sqrt(LONG ** 2 - (y - TURNS[0]) ** 2);
    return { ...row.pose(t), foot: { x: .20, z: -.02, toes: 14, knees: 14 }, ...pull_({ k, y, z, set: pull.at(t + .08) }) };
  },
});
// One hand ahead of the other.
export const longBarRow = longBar([0, 1], ({ k, y, z }) => ({
  arm: [.036, -.036].map((ahead) => ({ world: { at: [0, y + ahead * .25, z + ahead], width: .012, tip: mix(182, 174, k), spin: 90, lean: mix(-8, -14, k), pole: [mix(.5, .30, k), -.4, -1] } })),
}), LOW_BAR + .004);
// The right hand rests above its knee.
export const oneArmLongBar = longBar([0], ({ k, y, z, set }) => ({
  arm: [{ world: { at: [0, y, z], width: .012, tip: mix(182, 174, k), spin: 90, lean: mix(-8, -14, k), pole: [mix(.5, .16, k), -.4, -1] } }, { world: { at: [0, .600, -.022], width: .160, tip: 180, lean: -14, spin: 8, pole: [1, -.1, -.6] } }],
  girdle: [[mix(.002, -.012, set), 0, mix(.012, -.020, set)], [0, 0, .004]],
  bulge: [k * .7, 0],
}));

// The right hand on its thigh.
export const oneArmKickback = oneSide(tricepsKickback, { gear: (fig) => dumbbells(fig, { sides: [0] }), other: { world: { at: [0, .600, -.010], width: .118, tip: 180, lean: -14, spin: 8, pole: [1, -.1, -.6] } } });

// Sitting on the edge of a bench, bent over the thighs.
const LOW_SEAT = .46, SITS = [LOW_SEAT + .092, 0], FOLDED = 64, seatedPoint = (at) => { const [y, z] = fromHips(at, FOLDED); return [SITS[0] + y, SITS[1] + z]; }, FLANK = seatedPoint([1.146, -.046]).map((v, i) => v + [.012, -.028][i]);
export const seatedKickback = {
  ...tricepsKickback,
  views: { back: { yaw: Math.PI - .95, y: .62, d: 4.5, up: .55, z: .06 }, front: { yaw: 1.0, y: .62, d: 4.5, up: .35, z: .06 } },
  ground: [1.0, 1.2, .1],
  gear: (fig) => together(bench(fig, { top: LOW_SEAT, from: -.42, to: .42, across: -.02 }), dumbbells(fig)),
  pose(t) {
    const angle = mix(-24, 71, extend.at(t));
    return {
      ...tricepsKickback.pose(t),
      body: { at: [0, ...SITS], pitch: FOLDED },
      spine: 2,
      neck: -22,
      arm: { world: { at: [0, FLANK[0] - .314 * Math.cos(angle * DEG), FLANK[1] - .314 * Math.sin(angle * DEG)], width: .215, tip: 180 + angle, spin: 90, pole: [.15, -1, -.9] } },
      foot: { x: .10, z: .38, toes: 5, knees: 3 },
    };
  },
};
