// On a big ball, a bosu or a cloth that slides.
import { cableHandle, heldPlate, post, together } from '../gear.js';
import { bosu, fitball, freePlate, heelCloth } from '../gear-more.js';
import { ON_HIP } from './aim.js';
import { joined } from './core.js';
import { crunch, PALMS } from './floor.js';
import { keyed, trunkPoint, trunkTurn } from './keys.js';
import { legTo, onAnkles, onBall } from './legs.js';
import { mix, track } from './timing.js';
import { fromHips } from './trunk.js';

const nothing = () => ({ show() {} });
const lift = track([[1.15, 1, .96], [.8, 1], [1.5, 0, 1.03], [.45, 0]]), effort = track([[.8, .85], [.35, 1], [.8, 1], [1.5, .35], [.45, .25]]), air = track([[1.15, 0], [.7, 0], [1.6, 1], [.45, .9]]);
const life = (t) => ({ breath: air.at(t), heat: effort.at(t) });
// The hips that leave a point of the trunk at a height and a depth.
const from = ([y, z], pitch, spine, point) => { const [a, b] = fromHips(point, pitch, spine); return { at: [0, y - a, z - b], pitch }; };
export const FOLDED = [.010, -.022].map((high) => ({ bar: { at: [0, 1.318 + high, .165], width: -.085, tip: 30, lean: -62, spin: 20, pole: [.8, -1, .3] } }));

// Calves on the ball, with the knees over the hips.
export const crunchOnBall = { ...crunch, gear: (fig) => fitball(fig, { radius: .245, at: [0, .245, .400] }), views: { front: { ...crunch.views.front, y: .34, d: 4.1, up: 1.0, z: -.08 } }, pose: (t) => ({ ...crunch.pose(t), foot: null, leg: { ...legTo([.106, 0], -90, [.548, .400], -62), out: 4, toe: 0 } }) };

// The hollow of the back over the ball.
const R = .30;
export const ballCrunch = {
  total: lift.total, views: { front: { yaw: 1.0, y: .50, d: 4.4, up: .70, z: .06 } }, ground: [.9, 1.6, .05], gear: (fig) => fitball(fig, { radius: R, at: [0, R, 0] }),
  pose(t) { const k = lift.at(t), spine = mix(-20, 16, k); return { body: from([R * 2 + .008, 0], -80, 0, [1.060, -.105]), spine, neck: mix(0, 10, k), arm: FOLDED, foot: { x: .150, z: .600, toes: 8, knees: 5 }, ...life(t) }; },
};

// Down, and there to one side and to the other, with the arms straight between the knees and the cables in the hands.
const LOW = .262, lies = (spine) => ({ body: from([LOW, 0], -68, 0, [1.045, -.105]), spine });
const cables = { arm: { far: .570, up: 96, out: -5, spin: 90, pole: [1, -.4, -.3] } }, held = { ...lies(22), neck: 8, ...cables, heat: 1 };
const aside = { ...held, bend: 17, breath: .2 };
export const bosuCrunch = keyed([[1.05, { ...held, breath: 0 }], [.25, { ...held, breath: .2 }], ...[1, -1].flatMap((way) => [[.65, { ...aside, bend: 17 * way }], [.30, { ...aside, bend: 17 * way, breath: .3 }], [.60, { ...held, bend: 0, breath: .5 }]]), [1.25, { ...lies(-16), neck: 0, ...cables, heat: .3, breath: 1 }], [.40, { ...lies(-16), neck: 0, ...cables, heat: .2, breath: .9 }]], {
  base: { foot: { x: .260, z: .560, toes: 16, knees: 14 }, bend: 0 }, finish: (pose) => pose, views: { front: { yaw: .90, y: .44, d: 4.9, up: .75, z: -.04 } }, ground: [1.1, 1.9, -.15],
  gear: (fig) => together(bosu(fig, { radius: .32, at: [0, 0] }), ...[0, 1].map((side) => cableHandle(fig, { pulley: [side ? -.40 : .40, .13, -1.30], side }))),
});

// Straight arms, and the ball under the shins: it rolls ahead with the knees.
const BALL = .250, HAND = [-.010, .52], SHOULDER = [.512, .505];
const onShins = (pitch, spine, ankle, ball, own) => ({ body: from(SHOULDER, pitch, spine, [1.398, 0]), spine, legs: [0, 1].map(() => ({ y: ankle[0], z: ankle[1], sole: 88, out: 1, toe: 0 })), ball: [0, BALL, ball], ...own });
const planking = { arm: { at: [.175, .056, HAND[1] - .050], pole: [.5, -.4, -1] } };
const shinsOut = onShins(91, 0, [.555, -.795], -.62, { neck: -12, heat: .4, breath: 1 }), shinsIn = onShins(104, 30, [.572, -.235], -.36, { neck: 4, heat: 1, breath: 0 });
const PALM = { world: { at: [0, ...HAND], width: .175, tip: 90, spin: 4, pole: [.4, -.4, -1] } }, onPalms = (pose) => ({ ...onAnkles(pose), arm: PALM, open: true });
export const ballPullIn = keyed([[1.15, shinsIn], [.75, shinsIn], [1.35, shinsOut], [.45, shinsOut]], { base: { foot: null, ...planking }, finish: onPalms, views: { front: { yaw: 1.10, y: .42, d: 4.8, up: .45, z: -.10 } }, ground: [.9, 2.0, -.10], gear: (fig) => fitball(fig, { radius: BALL }) });

// Lying on one side over the ball: only the waist bends. A plate held beside the head by the upper hand.
const BIG = .300, TILT = 47;
export const ballSideBend = {
  total: lift.total, views: { front: { yaw: .25, y: .62, d: 4.7, x: -.08 }, back: { yaw: Math.PI - .25, y: .62, d: 4.7, x: -.08 } }, ground: [1.6, .9, .05],
  gear: (fig) => together(fitball(fig, { radius: BIG, at: [.115, BIG, -.010] }), freePlate(fig, { radius: .105 })),
  pose(t) {
    const k = lift.at(t), own = { body: { at: [-.080, .690, -.010], pitch: 0, roll: TILT, turn: 0 }, spine: 0, bend: mix(24, -20, k), twist: 0 }, at = trunkPoint(own, [-.108, 1.640, .012]), facing = trunkTurn(own);
    const axis = at.clone().set(1, 0, 0).applyQuaternion(facing);
    return {
      ...own, neck: 0,
      arm: [{ bar: { at: [0, 1.150, .160], width: -.070, tip: 40, lean: -72, spin: 20, pole: [.5, -1, .4] } }, { bar: { at: [0, 1.625, .010], width: .170, tip: 4, lean: -8, spin: 90, pole: [1, .1, .1] } }],
      leg: [{ hip: 17, knee: 4, ankle: 6, out: 2 }, { hip: -15, knee: 6, ankle: 4, out: -4 }], disc: { at: at.toArray(), facing: axis.toArray() }, ...life(t),
    };
  },
};

// The shoulders on the ball and the hips high: straight arms turn away from the pulley.
const LITTLE = .235, BLADES = [1.330, -.112], away = track([[1.1, 1, 1], [.5, 1], [1.3, 0, 1], [.5, 0]]);
export const ballCableTwist = {
  total: away.total, views: { front: { yaw: .55, y: .72, d: 5.6, up: .8, x: -.10, z: .10 } }, ground: [1.4, 1.2, .15],
  gear: (fig) => together(fitball(fig, { radius: LITTLE, at: [0, LITTLE, -.12] }), post(fig, { at: [-1.12, -.16], height: 1.50 }), cableHandle(fig, { pulley: [-1.10, 1.09, -.14], side: 1 })),
  pose(t) { const k = away.at(t); return { body: from([LITTLE * 2 + .004, -.12], -90, 0, BLADES), spine: 0, twist: 46 * k, look: -14 * k, neck: 4, arm: joined({ turn: 6 * k, up: 0, reach: .570, gap: .030 }), girdle: [-.004, 0, .010], foot: { x: .170, z: .690, toes: 10, knees: 6 }, thigh: .3, breath: 1 - k, heat: mix(.45, 1, k) }; },
};

// Belly on the ball: from the toes to a body level on straight arms.
const PRONE = .236, over = (own) => ({ body: { at: [0, PRONE * 2 + .100, -.030], pitch: 98 }, ball: [0, PRONE, .020], ...own }), BELOW = onBall(-.60, 62);
const HANDS = { arm: { at: [.180, .056, .470], pole: [.5, -.4, -1] } };
const waits = over({ ...HANDS, neck: -16, legs: [0, 1].map(() => ({ y: BELOW[0], z: BELOW[1], sole: 62, out: 5, toe: 62 })), spine: 0, heat: .3, breath: 1 }), level = over({ ...HANDS, neck: -26, legs: [0, 1].map(() => ({ y: .745, z: -.838, sole: 150, out: 3, toe: 0 })), spine: -5, heat: 1, breath: .3 });
export const faceDownBalance = keyed([[1.5, level], [2.2, { ...level, breath: .7 }], [1.4, waits], [.5, waits]], {
  base: { foot: null }, finish: (pose) => ({ ...onAnkles(pose), arm: { world: { at: [0, -.010, .520], width: .180, tip: 90, spin: 4, pole: [.4, -.4, -1] } }, open: true }), views: { front: { yaw: 1.10, y: .46, d: 4.9, up: .40, z: -.10 }, back: { yaw: Math.PI - .95, y: .50, d: 4.9, up: .85, z: -.10 } }, ground: [.9, 1.9, -.10], gear: (fig) => fitball(fig, { radius: PRONE }),
});

// The upper back on the ball: the hips go down in front of it and up until thighs and trunk are level.
export const ballBridge = {
  total: lift.total, views: { front: { yaw: 1.05, y: .48, d: 4.6, up: .60, z: .10 }, back: { yaw: Math.PI - .95, y: .48, d: 4.6, up: .35, z: .14 } }, ground: [.9, 1.6, .15], gear: (fig) => fitball(fig, { radius: LITTLE, at: [0, LITTLE, -.14] }),
  pose(t) { const k = lift.at(t); return { body: from([LITTLE * 2 - .010 * (1 - k), -.14 + .050 * (1 - k)], mix(-60, -91, k), 0, BLADES), neck: mix(16, 4, k), arm: ON_HIP, foot: { x: .150, z: .690, toes: 8, knees: 6 }, ...life(t) }; },
};

// Face up with the heels on the ball: hips up, and the knees bend to bring it in.
const HEEL_BALL = .245, UPPER = [1.40, -.100], REST = [.004, -.44];
const rolled = (pitch, spine, ankle, ball, own) => ({ body: from(REST, pitch, spine, UPPER), spine, legs: [0, 1].map(() => ({ y: ankle[0], z: ankle[1], sole: ankle[2], out: 3, toe: 0 })), ball: [0, HEEL_BALL, ball], ...own });
const downThere = rolled(-93, 2, [.553, .735, -72], .700, { neck: 5, heat: .3, breath: 1 }), bridged = rolled(-111, 6, [.556, .795, -76], .730, { neck: 13, heat: .7, breath: .8 }), curled = rolled(-119, 8, [.545, .385, -30], .525, { neck: 17, heat: 1, breath: 0 });
export const ballLegCurl = keyed([[.85, bridged], [.15, bridged], [1.05, curled], [.45, curled], [1.20, { ...bridged, heat: .5 }], [.10, bridged], [.85, downThere], [.40, downThere]], {
  base: { foot: null, arm: PALMS }, finish: (pose) => ({ ...onAnkles(pose), arm: { world: { ...PALMS.world, at: [0, -.004, .092], width: .270 } }, open: true }), views: { front: { yaw: 1.10, y: .38, d: 4.9, up: .75, z: .10 }, back: { yaw: Math.PI - 1.0, y: .38, d: 4.9, up: .60, z: .10 } }, ground: [.9, 2.0, .10], gear: (fig) => fitball(fig, { radius: HEEL_BALL }),
});

// One heel slides on the floor over a cloth; the other leg stays straight.
export const heelSlide = {
  total: lift.total, only: 'left', views: { front: { yaw: 1.10, y: .24, d: 4.6, up: .95, z: .05 }, back: { yaw: Math.PI - .95, y: .22, d: 4.6, up: .80, z: .05 } }, ground: [.9, 1.9, .05], gear: heelCloth,
  pose(t) { const k = lift.at(t), slide = (z, sole) => legTo([.106, 0], -90, [.062, z], sole); return { open: true, body: { at: [0, .106, 0], pitch: -90 }, neck: 4, arm: PALMS, leg: [{ ...slide(mix(.812, .300, k), mix(-66, -14, k)), out: 2 }, { ...slide(.812, -66), out: 4 }], ...life(t) }; },
};
// Face down on the floor, one leg bends until the shin is past upright.
export const oneLegProneCurl = {
  total: lift.total, only: 'left', views: { back: { yaw: Math.PI - 1.0, y: .28, d: 4.6, up: .85, z: -.10 }, front: { yaw: 1.05, y: .28, d: 4.6, up: .70, z: -.10 } }, ground: [.9, 1.9, -.05], gear: nothing,
  pose(t) {
    const k = lift.at(t), rest = { hip: 0, knee: 3, ankle: 60, out: 3 };
    return { open: true, body: { at: [0, .112, 0], pitch: 90 }, neck: -8, arm: { world: { at: [0, .012, .640], width: .060, tip: 96, lean: -60, spin: 0, pole: [1, .1, -.1] } }, girdle: [0, .016, 0], leg: [{ ...rest, knee: mix(3, 104, k), ankle: mix(60, 14, k) }, rest], ...life(t) };
  },
};

// Belly on the ball and toes on the floor: the trunk goes up from the waist with a plate under the chin.
const STANDS = onBall(-.700, 52);
export const ballBackRaise = {
  total: lift.total, views: { back: { yaw: Math.PI - .95, y: .56, d: 4.7, up: .60, z: -.08 }, front: { yaw: 1.05, y: .56, d: 4.7, up: .45, z: -.08 } }, ground: [.9, 1.7, -.10], gear: (fig) => together(fitball(fig, { radius: R, at: [0, R, .060] }), heldPlate(fig, { radius: .125 })),
  pose(t) {
    const k = lift.at(t), hips = [.660, -.080], pitch = mix(84, 72, k), spine = mix(16, -16, k);
    return { body: { at: [0, ...hips], pitch }, spine, neck: mix(-4, -10, k), arm: { bar: { at: [0, 1.400, .190], width: .130, tip: 60, lean: -20, spin: 88, pole: [1, -.6, -.4] } }, leg: { ...legTo(hips, pitch, STANDS, 52), toe: 52, out: 7 }, ...life(t) };
  },
};
