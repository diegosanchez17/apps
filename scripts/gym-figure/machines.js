// The machines: only the parts that touch the body and what moves, so they do not hide the muscles. `room` is [height, depth].
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { box, chrome, gripped, handPoint, lathe, lay, link, padding, painted, rubber, shownWith, tube } from './gear.js';

const { Vector3 } = THREE;
const DEG = Math.PI / 180;
const at = (x, [y, z]) => new Vector3(x, y, z);

// Everything of a machine hangs from one group of the room.
function machine(fig, build) {
  const all = new THREE.Group(), pose = build({ all, frame: painted(), cushion: padding(), black: rubber(), steel: chrome() });
  fig.room.add(all);
  return { show: shownWith(all), pose };
}
// Square beam between two points of the middle plane, or of the plane at `x`.
function beam(all, material, from, to, { x = 0, width = .06 } = {}) {
  const [dy, dz] = [to[0] - from[0], to[1] - from[1]];
  const part = box(all, new RoundedBoxGeometry(width, Math.hypot(dy, dz), width, 2, .008), material, x, (from[0] + to[0]) / 2, (from[1] + to[1]) / 2);
  part.rotation.x = Math.atan2(dz, dy);
  return part;
}
const foot = (all, material, z, width = .46) => box(all, new RoundedBoxGeometry(width, .045, .065, 2, .010), material, 0, .0225, z);
// Cushion whose face passes through `middle` and looks towards `facing` degrees (0 up, 90 to the front).
function cushioned(all, material, { middle: [y, z], facing, length, width = .30, x = 0, thick = .07 }) {
  const part = box(all, new RoundedBoxGeometry(width, thick, length, 5, .022), material, x, y - Math.cos(facing * DEG) * thick / 2, z - Math.sin(facing * DEG) * thick / 2);
  part.rotation.x = facing * DEG;
  return part;
}
// Foam roller along x, `half` to each side of its middle.
function roller(all, material, half, radius = .045) {
  const group = new THREE.Group();
  lay(group, lathe([[0, -half], [radius * .84, -half], [radius, -half + .008], [radius, half - .008], [radius * .84, half], [0, half]], 40), material);
  all.add(group);
  return group;
}
const disc = (radius, half) => lathe([[0, -half], [radius * .96, -half], [radius, -half * .8], [radius, half * .8], [radius * .96, half], [0, half]], 64);

// Two rails along z to hold on to. Each one hangs from a post further out, so nothing stands in front of the body.
export function dipBars(fig, { x, y, length = .56, post = .50 }) {
  return machine(fig, ({ all, frame }) => {
    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(tube(.0165, length), gripped(16, 60));
      rail.rotation.x = Math.PI / 2;
      rail.position.set(side * x, y, 0);
      rail.castShadow = rail.receiveShadow = true;
      all.add(rail);
      for (const z of [-length / 2 + .02, length / 2 - .02]) box(all, new RoundedBoxGeometry(post - x + .03, .036, .036, 2, .008), frame, side * (x + post) / 2, y, z);
      box(all, new RoundedBoxGeometry(.045, .045, length, 2, .008), frame, side * post, y, 0);
      beam(all, frame, [.02, 0], [y, 0], { x: side * post, width: .055 });
      box(all, new RoundedBoxGeometry(.06, .04, .72, 2, .010), frame, side * post, .02, 0);
    }
    box(all, new RoundedBoxGeometry(post * 2, .04, .05, 2, .010), frame, 0, .02, -.33);
  });
}

// 45° bench for the lower back: pads under the thighs, rollers behind the ankles and a plate for the feet.
export function hyperBench(fig, { ankle, hips, lean }) {
  return machine(fig, ({ all, frame, cushion, black }) => {
    const along = [Math.cos(lean * DEG), Math.sin(lean * DEG)], ahead = [-along[1], along[0]];
    const on = (up, out) => [ankle[0] + along[0] * up + ahead[0] * out, ankle[1] + along[1] * up + ahead[1] * out];
    const reach = Math.hypot(hips[0] - ankle[0], hips[1] - ankle[1]);
    for (const side of [-1, 1]) cushioned(all, cushion, { middle: on(reach - .20, .098), facing: lean - 90, length: .27, width: .15, x: side * .092 });
    beam(all, frame, on(-.06, .20), on(reach - .16, .20));
    beam(all, frame, on(reach - .24, .20), on(reach - .24, .13), { width: .05 });
    beam(all, frame, [.03, on(reach - .30, .20)[1]], on(reach - .30, .20));
    beam(all, frame, on(-.02, .20), [.03, on(-.06, .20)[1] - .02]);
    foot(all, frame, on(reach - .30, .20)[1]);
    foot(all, frame, on(-.06, .20)[1] - .02);
    beam(all, frame, [.025, on(-.06, .20)[1]], [.025, on(reach - .30, .20)[1]], { width: .045 });
    const plate = box(all, new RoundedBoxGeometry(.36, .018, .24, 3, .006), black, 0, ...on(-.087, .06));
    plate.rotation.x = lean * DEG;
    const roll = roller(all, cushion, .17, .040);
    roll.position.set(0, ...on(.095, -.078));
    beam(all, frame, on(.095, -.078), on(.06, .20), { x: .19, width: .030 });
    beam(all, frame, on(.095, -.078), on(.06, .20), { x: -.19, width: .030 });
    const cross = new THREE.Group();
    lay(cross, tube(.013, .40), frame);
    cross.position.set(0, ...on(.06, .20));
    all.add(cross);
  });
}

// 45° press: a seat with its back, two rails and the sled the feet push. `pose.sled`: middle of its plate.
export function legPress(fig, { hips, pitch, lean, rail }) {
  return machine(fig, ({ all, frame, cushion, black, steel }) => {
    const back = [Math.cos(pitch * DEG), Math.sin(pitch * DEG)], out = [-back[1], back[0]];
    const on = (up, behind) => [hips[0] + back[0] * up - out[0] * behind, hips[1] + back[1] * up - out[1] * behind];
    cushioned(all, cushion, { middle: on(.30, .115), facing: 90 + pitch, length: .78, width: .36 });
    cushioned(all, cushion, { middle: [hips[0] - .098, hips[1] + .10], facing: -14, length: .30, width: .36 });
    beam(all, frame, on(.60, .20), on(-.10, .20));
    beam(all, frame, [.03, on(.45, .20)[1]], on(.45, .20));
    foot(all, frame, on(.45, .20)[1], .56);
    const way = [Math.cos(lean * DEG), Math.sin(lean * DEG)], low = [.06, rail.z], high = [low[0] + way[0] * rail.length, low[1] + way[1] * rail.length];
    for (const side of [-1, 1]) {
      beam(all, frame, low, high, { x: side * .30, width: .045 });
      beam(all, frame, [.03, high[1] - .08], [high[0] - .08 * way[0] / way[1], high[1] - .08], { x: side * .30, width: .045 });
      beam(all, frame, [.025, on(.45, .20)[1]], [.025, high[1] - .08], { x: side * .30, width: .040 });
      // Handles beside the seat.
      const bar = new THREE.Mesh(tube(.0135, .15), gripped(16, 22));
      bar.rotation.x = Math.PI / 2;
      bar.position.set(side * rail.handle[0], rail.handle[1], rail.handle[2]);
      all.add(bar);
      beam(all, frame, [rail.handle[1], rail.handle[2] - .07], [hips[0] - .20, rail.handle[2] - .07], { x: side * rail.handle[0], width: .026 });
      box(all, new RoundedBoxGeometry(rail.handle[0], .026, .026, 2, .006), frame, side * rail.handle[0] / 2, hips[0] - .20, rail.handle[2] - .07);
    }
    foot(all, frame, high[1] - .08, .66);
    // The sled: plate, axle with the weights, and a leg at each side that runs on the rail.
    const sled = new THREE.Group(), axle = [way[0] * .20, way[1] * .20];
    const plate = box(sled, new RoundedBoxGeometry(.50, .022, .40, 3, .008), black, 0, 0, 0);
    plate.rotation.x = rail.plate * DEG;
    beam(sled, frame, [0, 0], axle, { width: .07 });
    lay(sled, tube(.022, .94), steel);
    sled.children.at(-1).position.set(0, ...axle);
    for (const side of [-1, 1]) {
      for (const x of [.375, .412]) {
        lay(sled, disc(.155, .016), black, side * x, side);
        sled.children.at(-1).position.set(side * x, ...axle);
      }
      const run = [axle[0] - way[1] * rail.under, axle[1] + way[0] * rail.under];
      beam(sled, frame, axle, run, { x: side * .30, width: .036 });
      beam(sled, black, [run[0] - way[0] * .10, run[1] - way[1] * .10], [run[0] + way[0] * .10, run[1] + way[1] * .10], { x: side * .30, width: .062 });
    }
    all.add(sled);
    return (pose) => sled.position.set(0, ...pose.sled);
  });
}

// A seat with its back, on a post. `back`: [middle, facing, length].
function chair(all, { frame, cushion }, { top, from, to, back, width = .34 }) {
  cushioned(all, cushion, { middle: [top, (from + to) / 2], facing: 0, length: to - from, width });
  beam(all, frame, [.03, (from + to) / 2], [top - .07, (from + to) / 2], { width: .07 });
  if (!back) return;
  cushioned(all, cushion, back);
  const behind = [back.middle[0] - Math.cos(back.facing * DEG) * .09, back.middle[1] - Math.sin(back.facing * DEG) * .09];
  beam(all, frame, [.03, behind[1] - .02], [behind[0] + back.length * .3, behind[1]], { width: .055 });
  beam(all, frame, [.025, behind[1] - .02], [.025, (from + to) / 2], { width: .05 });
  foot(all, frame, behind[1] - .02);
}
// Vertical-ish grips at both sides of a seat.
function sideGrips(all, { frame }, { x, y, z, down = .14 }) {
  for (const side of [-1, 1]) {
    const bar = new THREE.Mesh(tube(.0135, .15), gripped(16, 22));
    bar.rotation.x = Math.PI / 2;
    bar.position.set(side * x, y, z);
    bar.castShadow = true;
    all.add(bar);
    beam(all, frame, [y, z - .07], [y - down, z - .07], { x: side * x, width: .024 });
    box(all, new RoundedBoxGeometry(x, .024, .024, 2, .006), frame, side * x / 2, y - down, z - .07);
  }
}

// Arm that turns with the shins about the knees and carries a roller: in front of the ankles or behind them.
function shinLever(fig, all, { frame, cushion, black, steel }, { ahead, up = .055 }) {
  const roll = roller(all, cushion, .17, .046), bars = [-1, 1].map((side) => [side, link(all, .015, frame), link(all, .0125, steel)]);
  const pivots = [-1, 1].map((side) => { const part = new THREE.Group(); lay(part, disc(.045, .016), black); part.position.x = side * .235; all.add(part); return part; });
  return () => {
    const [ankle] = fig.ankles, [knee] = fig.knees, shin = knee.clone().sub(ankle).setX(0).normalize(), front = new Vector3(0, -shin.z, shin.y);
    const middle = ankle.clone().addScaledVector(shin, up).addScaledVector(front, ahead).setX(0);
    roll.position.copy(middle);
    for (const part of pivots) part.position.set(part.position.x, knee.y, knee.z);
    for (const [side, arm, axle] of bars) {
      const x = new Vector3(side * .235, 0, 0), end = middle.clone().add(x);
      arm(knee.clone().setX(0).add(x), end);
      axle(end, middle.clone().addScaledVector(x, .72));
    }
  };
}

export function legExtension(fig, { seat, back, grips, knee }) {
  return machine(fig, (kit) => {
    const { all, frame } = kit;
    chair(all, kit, { top: seat, from: -.16, to: knee[1] - .05, back });
    sideGrips(all, kit, grips);
    foot(all, frame, .20);
    for (const side of [-1, 1]) beam(all, frame, [seat - .10, .12], [knee[0], knee[1]], { x: side * .205, width: .035 });
    box(all, new RoundedBoxGeometry(.44, .045, .045, 2, .008), frame, 0, seat - .10, .12);
    return shinLever(fig, all, kit, { ahead: .078 });
  });
}

// Bench in two slopes, highest under the hips. `chest`, `thighs`: [middle, facing, length] of each pad.
export function legCurl(fig, { chest, thighs, knee, grips }) {
  return machine(fig, (kit) => {
    const { all, frame, cushion } = kit;
    cushioned(all, cushion, { ...chest, width: .34 });
    cushioned(all, cushion, { ...thighs, width: .34 });
    const [a, b] = [chest.middle, thighs.middle];
    beam(all, frame, [.03, a[1]], [a[0] - .07, a[1]]);
    beam(all, frame, [.03, b[1]], [b[0] - .07, b[1]]);
    beam(all, frame, [.025, a[1]], [.025, b[1]], { width: .05 });
    foot(all, frame, a[1]);
    foot(all, frame, b[1]);
    for (const side of [-1, 1]) {
      beam(all, frame, [b[0] - .10, b[1]], knee, { x: side * .205, width: .035 });
      const bar = new THREE.Mesh(tube(.0135, .15), gripped(16, 22));
      bar.rotation.x = Math.PI / 2;
      bar.position.set(side * grips.x, grips.y, grips.z);
      bar.castShadow = true;
      all.add(bar);
      box(all, new RoundedBoxGeometry(grips.x, .026, .026, 2, .006), frame, side * grips.x / 2, grips.y, grips.z + .06);
    }
    beam(all, frame, [grips.y, grips.z + .06], [a[0] - .09, a[1] + .06], { width: .035 });
    box(all, new RoundedBoxGeometry(.44, .045, .045, 2, .008), frame, 0, b[0] - .10, b[1]);
    return shinLever(fig, all, kit, { ahead: -.082, up: .075 });
  });
}

// Block for the balls of the feet, column, and the pads on the shoulders. `pose.pads`: middle of their underside.
export function calfStand(fig, { block, column }) {
  return machine(fig, ({ all, frame, cushion, black }) => {
    box(all, new RoundedBoxGeometry(.52, block.top, .16, 3, .012), black, 0, block.top / 2, block.edge + .08);
    beam(all, frame, [.03, column], [1.86, column], { width: .075 });
    beam(all, frame, [.025, block.edge + .10], [.025, column], { width: .06 });
    foot(all, frame, column, .62);
    const carriage = new THREE.Group();
    box(carriage, new RoundedBoxGeometry(.12, .16, .12, 3, .012), frame, 0, .06, column);
    for (const side of [-1, 1]) {
      cushioned(carriage, cushion, { middle: [.075, 0], facing: 0, length: .25, width: .105, x: side * .150, thick: .075 });
      box(carriage, new RoundedBoxGeometry(.038, .038, column + .10, 2, .008), frame, side * .150, .092, (column - .10) / 2);
      const bar = new THREE.Mesh(tube(.0135, .15), gripped(16, 22));
      bar.position.set(side * .150, -.095, .30);
      bar.castShadow = true;
      carriage.add(bar);
      box(carriage, new RoundedBoxGeometry(.022, .12, .022, 2, .005), frame, side * .150, .035, .30);
    }
    box(carriage, new RoundedBoxGeometry(.34, .04, .04, 2, .008), frame, 0, .092, column);
    all.add(carriage);
    return (pose) => carriage.position.set(0, ...pose.pads);
  });
}

// Seat, block for the balls of the feet and the pad on the thighs, on an arm that turns at the column in front.
export function seatedCalf(fig, { seat, block, column }) {
  return machine(fig, (kit) => {
    const { all, frame, cushion, black, steel } = kit;
    chair(all, kit, { top: seat, from: -.17, to: .15 });
    foot(all, frame, -.02);
    box(all, new RoundedBoxGeometry(.46, .035, .13, 3, .010), black, 0, block.top - .0175, block.edge + .065);
    beam(all, frame, [.03, block.edge + .07], [block.top - .03, block.edge + .07]);
    beam(all, frame, [.025, -.02], [.025, column[1]], { width: .05 });
    beam(all, frame, [.03, column[1]], column);
    foot(all, frame, column[1]);
    const pad = new THREE.Group();
    box(pad, new RoundedBoxGeometry(.42, .075, .13, 5, .024), cushion, 0, .0375, 0);
    lay(pad, tube(.0135, .40), gripped(16, 54));
    pad.children.at(-1).position.set(0, .115, .015);
    for (const side of [-1, 1]) box(pad, new RoundedBoxGeometry(.022, .08, .022, 2, .005), frame, side * .19, .085, .015);
    all.add(pad);
    const arm = link(all, .021, frame), horn = link(all, .016, steel), weight = new THREE.Group();
    for (const side of [-1, 1]) lay(weight, disc(.150, .017), black, side * .075, side);
    all.add(weight);
    return (pose) => {
      const middle = at(0, pose.pad), pivot = at(0, column), way = pivot.clone().sub(middle), hang = middle.clone().addScaledVector(way, .52);
      pad.position.copy(middle);
      arm(middle.clone().setY(middle.y + .05), pivot);
      hang.y += .03;
      weight.position.copy(hang);
      horn(hang.clone().setX(-.12), hang.clone().setX(.12));
    };
  });
}

// Seat with a high back and two arms that turn from above the shoulders, each with its upright handle.
export function pecDeck(fig, { seat, back, pivot }) {
  return machine(fig, (kit) => {
    const { all, frame, black } = kit, [x, y, z] = pivot;
    chair(all, kit, { top: seat, from: -.16, to: .24, back });
    beam(all, frame, [.03, back.middle[1] - .20], [y + .05, back.middle[1] - .20], { width: .07 });
    beam(all, frame, [y + .03, back.middle[1] - .20], [y + .03, z], { width: .06 });
    foot(all, frame, back.middle[1] - .20, .62);
    box(all, new RoundedBoxGeometry(x * 2 + .09, .05, .07, 2, .010), frame, 0, y + .03, z);
    const arms = [0, 1].map(() => ({ out: link(all, .019, frame), down: link(all, .017, frame), foot: link(all, .013, frame), hold: link(all, .0145, black) }));
    return () => arms.forEach((arm, side) => {
      const ends = [-.062, .062].map((along) => handPoint(fig, side, along)), hand = handPoint(fig, side), top = new Vector3(side ? -x : x, y, z);
      // The arm passes behind the hand, clear of the fingers.
      const way = hand.clone().sub(top).setY(0).normalize(), elbow = hand.clone().addScaledVector(way, .085).setY(y);
      const low = elbow.clone().setY(Math.max(ends[0].y, ends[1].y) + .012), high = ends[0].y > ends[1].y ? ends[0] : ends[1];
      arm.out(top, elbow);
      arm.down(elbow, low);
      arm.foot(low, high.clone().setY(low.y));
      arm.hold(...ends);
    });
  });
}

// Seat with its back, and a pad against the outside of each knee, on arms that open from under the seat.
// `inner`: the pads push from inside the knees (hip adduction) instead of from outside.
export function abductor(fig, { seat, back, grips, inner = false }) {
  const outer = inner ? -1 : 1;
  return machine(fig, (kit) => {
    const { all, frame, cushion, black } = kit;
    chair(all, kit, { top: seat, from: -.16, to: .26, back });
    sideGrips(all, kit, grips);
    const sides = [0, 1].map(() => {
      const pad = new THREE.Mesh(new RoundedBoxGeometry(.055, .15, .19, 5, .022), cushion), step = new THREE.Mesh(new RoundedBoxGeometry(.10, .02, .24, 3, .006), black);
      for (const part of [pad, step]) { part.castShadow = part.receiveShadow = true; all.add(part); }
      return { pad, step, arm: link(all, .018, frame), post: link(all, .016, frame), rest: link(all, .014, frame) };
    });
    box(all, new RoundedBoxGeometry(.16, .06, .10, 2, .010), frame, 0, seat - .13, .20);
    return () => sides.forEach(({ pad, step, arm, post, rest }, side) => {
      const sign = side ? -1 : 1, knee = fig.knees[side], ankle = fig.ankles[side], pivot = new Vector3(sign * .05, seat - .13, .20);
      const thigh = knee.clone().sub(new Vector3(sign * .08, knee.y, 0)).setY(0).normalize(), out = new Vector3(sign * thigh.z, 0, -sign * thigh.x);
      const at = knee.clone().addScaledVector(thigh, -.075).addScaledVector(out, .098 * outer), turned = Math.atan2(thigh.x, thigh.z);
      pad.position.copy(at);
      pad.rotation.y = turned;
      const outside = at.clone().addScaledVector(out, .035 * outer), low = outside.clone().setY(pivot.y);
      arm(pivot, low);
      post(low, outside);
      const under = ankle.clone().addScaledVector(thigh, .055).setY(ankle.y - .081);
      step.position.copy(under);
      step.rotation.y = turned;
      rest(low, under.clone().addScaledVector(out, .040 * outer));
    });
  });
}

// Seat and slanted pad for the upper arms.
export function preacherBench(fig, { seat, at: depth, pad }) {
  return machine(fig, ({ all, frame, cushion }) => {
    cushioned(all, cushion, { middle: [seat, depth - .01], facing: 0, length: .30, width: .32 });
    beam(all, frame, [.03, depth - .01], [seat - .07, depth - .01], { width: .07 });
    cushioned(all, cushion, { ...pad, width: .52, thick: .06 });
    const under = [pad.middle[0] - Math.cos(pad.facing * DEG) * .075, pad.middle[1] - Math.sin(pad.facing * DEG) * .075];
    beam(all, frame, [.03, under[1] + .02], [under[0], under[1] + .02], { width: .06 });
    beam(all, frame, [.025, depth - .01], [.025, under[1] + .02], { width: .05 });
    foot(all, frame, depth - .01);
    foot(all, frame, under[1] + .02, .52);
  });
}

// A block to stand on with the balls of the feet.
export function calfBlock(fig, { top, edge }) {
  return machine(fig, ({ all, black }) => { box(all, new RoundedBoxGeometry(.62, top, .20, 3, .010), black, 0, top / 2, edge + .10); });
}
