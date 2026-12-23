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

// `curl`: the roller goes behind the ankles, and another one holds the thighs down.
export function legExtension(fig, { seat, back, grips, knee, curl = false }) {
  return machine(fig, (kit) => {
    const { all, frame } = kit;
    chair(all, kit, { top: seat, from: -.16, to: knee[1] - .05, back });
    sideGrips(all, kit, grips);
    foot(all, frame, .20);
    for (const side of [-1, 1]) beam(all, frame, [seat - .10, .12], [knee[0], knee[1]], { x: side * .205, width: .035 });
    box(all, new RoundedBoxGeometry(.44, .045, .045, 2, .008), frame, 0, seat - .10, .12);
    if (curl) {
      const lap = roller(all, kit.cushion, .17, .046), at = [knee[0] + .118, knee[1] - .105];
      lap.position.set(0, ...at);
      for (const side of [-1, 1]) beam(all, frame, at, [knee[0], knee[1] - .02], { x: side * .205, width: .028 });
      lay(all, tube(.0125, .41), kit.steel);
      all.children.at(-1).position.set(0, ...at);
    }
    return shinLever(fig, all, kit, curl ? { ahead: -.082, up: .075 } : { ahead: .078 });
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
// `column`: depth of the upright; behind the back, or in front when the figure faces the pad.
export function pecDeck(fig, { seat, back, pivot, column = back.middle[1] - .20 }) {
  return machine(fig, (kit) => {
    const { all, frame, black } = kit, [x, y, z] = pivot;
    chair(all, kit, { top: seat, from: -.16, to: .24, back });
    beam(all, frame, [.03, column], [y + .05, column], { width: .07 });
    beam(all, frame, [y + .03, column], [y + .03, z], { width: .06 });
    foot(all, frame, column, .62);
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

// Smith machine: two upright rails at depth `z` and the carriages that slide on them. The bar itself is a `barbell`.
export function smithRails(fig, { z, height = 2.12, follow = null }) {
  return machine(fig, ({ all, frame, steel, black }) => {
    const x = .555, slides = [];
    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(tube(.0150, height), steel);
      rail.position.set(side * x, height / 2, z);
      rail.castShadow = true;
      all.add(rail);
      box(all, new RoundedBoxGeometry(.07, .05, .80, 2, .010), frame, side * x, .025, z);
      box(all, new RoundedBoxGeometry(.07, .05, .10, 2, .010), frame, side * x, height, z);
      slides.push(box(all, new RoundedBoxGeometry(.060, .13, .060, 3, .010), black, side * x, 1, z));
    }
    box(all, new RoundedBoxGeometry(x * 2, .045, .045, 2, .010), frame, 0, height, z);
    return (pose) => { const y = follow ? follow(pose) : (handPoint(fig, 0).y + handPoint(fig, 1).y) / 2; for (const slide of slides) slide.position.y = y; };
  });
}

// Bench that goes down towards the head. The knees hang over a roller at its high end and another one holds the shins.
export function declineBench(fig, { hips, pitch, knee, ankle }) {
  return machine(fig, ({ all, frame, cushion }) => {
    const up = [Math.cos(pitch * DEG), Math.sin(pitch * DEG)], front = [-up[1], up[0]];
    const on = (along, behind) => [hips[0] + up[0] * along - front[0] * behind, hips[1] + up[1] * along - front[1] * behind];
    cushioned(all, cushion, { middle: on(.33, .106), facing: 90 + pitch, length: .86, width: .28 });
    beam(all, frame, on(.68, .205), on(-.12, .205), { width: .055 });
    for (const along of [.56, -.02]) { const top = on(along, .205); beam(all, frame, [.03, top[1]], top, { width: .055 }); foot(all, frame, top[1], .42); }
    beam(all, frame, [.025, on(.56, .205)[1]], [.025, on(-.02, .205)[1]], { width: .045 });
    const shin = [knee[0] - ankle[0], knee[1] - ankle[1]].map((v) => v / .395), ahead = [-shin[1], shin[0]];
    const low = [ankle[0] + shin[0] * .085 + ahead[0] * .085, ankle[1] + shin[1] * .085 + ahead[1] * .085], high = [knee[0] - .100, knee[1] - .035];
    for (const [middle, radius] of [[high, .050], [low, .042]]) roller(all, cushion, .20, radius).position.set(0, ...middle);
    beam(all, frame, on(-.12, .205), high, { width: .040 });
    for (const side of [-1, 1]) beam(all, frame, high, low, { x: side * .215, width: .028 });
    for (const middle of [high, low]) { lay(all, tube(.0125, .44), frame); all.children.at(-1).position.set(0, ...middle); }
  });
}

// Seat with its back and two arms that turn at `pivot`, each with the handle its hand holds. `column`: depth of the uprights.
export function pressArms(fig, { seat, back, pivot: [x, y, z], out = .10, column = back.middle[1] - .16 }) {
  return machine(fig, (kit) => {
    const { all, frame, black } = kit, behind = column, arms = [0, 1].map(() => ({ arm: link(all, .021, frame), turn: link(all, .016, frame), hold: link(all, .0150, black) }));
    chair(all, kit, { top: seat, from: -.16, to: .26, back });
    for (const side of [-1, 1]) {
      lay(all, disc(.048, .030), black, side * x);
      all.children.at(-1).position.set(side * x, y, z);
      beam(all, frame, [y, z], [y < .8 ? .03 : y, behind], { x: side * x, width: .045 });
      if (y >= .8) beam(all, frame, [.03, behind], [y, behind], { x: side * x, width: .050 });
      box(all, new RoundedBoxGeometry(x, .045, .05, 2, .008), frame, side * x / 2, .025, behind);
    }
    if (y >= .8) box(all, new RoundedBoxGeometry(x * 2, .045, .045, 2, .008), frame, 0, y, behind);
    return () => arms.forEach(({ arm, turn, hold }, side) => {
      const sign = side ? -1 : 1, hand = handPoint(fig, side), ends = [-.062, .062].map((along) => handPoint(fig, side, along)), outer = ends[0].x * sign > ends[1].x * sign ? ends[0] : ends[1];
      const end = hand.clone().add(new Vector3(sign * out, 0, 0));
      arm(new Vector3(sign * x, y, z), end);
      turn(end, outer);
      hold(...ends);
    });
  });
}

// Squat machine: the back rests on a sled that slides along two leaning rails. `pose.sled`: where the hips are.
export function hackSled(fig, { pitch, hips, ankle, sole }) {
  return machine(fig, ({ all, frame, cushion, black, steel }) => {
    const up = [Math.cos(pitch * DEG), Math.sin(pitch * DEG)], front = [-up[1], up[0]], on = (along, behind) => [up[0] * along - front[0] * behind, up[1] * along - front[1] * behind];
    const sled = new THREE.Group();
    cushioned(sled, cushion, { middle: on(.30, .112), facing: 90 + pitch, length: .86, width: .34 });
    beam(sled, frame, on(-.12, .21), on(.74, .21), { width: .07 });
    for (const side of [-1, 1]) {
      const pad = box(sled, new RoundedBoxGeometry(.105, .070, .20, 5, .024), cushion, side * .150, ...on(.612, -.005));
      pad.rotation.x = pitch * DEG;
      beam(sled, frame, on(.662, -.03), on(.662, .21), { x: side * .150, width: .030 });
      for (const along of [-.04, .64]) { const [y, z] = on(along, .235); box(sled, new RoundedBoxGeometry(.24, .040, .040, 2, .008), frame, side * .13, y, z); lay(sled, disc(.034, .020), black, side * .265); sled.children.at(-1).position.set(side * .265, y, z); }
    }
    all.add(sled);
    const line = (along) => { const [y, z] = on(along, .270); return [hips[0] + y, hips[1] + z]; };
    const start = -(line(0)[0] - .04) / up[0], end = .80;
    for (const side of [-1, 1]) { beam(all, frame, line(start), line(end), { x: side * .265, width: .045 }); beam(all, frame, [.03, line(end - .06)[1]], line(end - .06), { x: side * .265, width: .045 }); }
    foot(all, frame, line(end - .06)[1], .66);
    const down = [Math.cos(sole * DEG), Math.sin(sole * DEG)], ahead = [-down[1], down[0]], middle = [0, 1].map((i) => ankle[i] - down[i] * .087 + ahead[i] * .06);
    const plate = box(all, new RoundedBoxGeometry(.56, .024, .40, 3, .008), black, 0, ...middle);
    plate.rotation.x = sole * DEG;
    beam(all, frame, [.03, middle[1]], [middle[0] - .02, middle[1]], { width: .07 });
    beam(all, frame, [.025, middle[1]], [.025, line(end - .06)[1]], { width: .055 });
    foot(all, frame, middle[1], .52);
    const holds = [0, 1].map(() => [link(all, .0150, black), link(all, .012, steel)]);
    return (pose) => {
      sled.position.set(0, ...pose.sled);
      holds.forEach(([hold, stem], side) => {
        const ends = [-.062, .062].map((along) => handPoint(fig, side, along)), [y, z] = on(.655, -.06), low = ends[0].y < ends[1].y ? 1 : 0;
        hold(...ends);
        stem(ends[low], new Vector3((side ? -1 : 1) * .165, pose.sled[0] + y, pose.sled[1] + z));
      });
    };
  });
}

// Bar that turns at one end on the floor, `pivot`, with a double handle in the hands and the weight `ahead` of them.
// `hands`: the ones that hold the bar itself, without the handle.
export function landmine(fig, { pivot, ahead, hands = null }) {
  return machine(fig, ({ all, frame, black, steel }) => {
    const bar = link(all, .0140, steel), sleeve = link(all, .0245, steel), plates = new THREE.Group(), root = at(0, pivot), holds = hands ? [] : [0, 1].map(() => [link(all, .0150, black), link(all, .0085, steel), link(all, .0085, steel)]);
    lay(plates, disc(.125, .018), black, 0);
    lay(plates, disc(.125, .018), black, .042);
    all.add(plates);
    box(all, new RoundedBoxGeometry(.26, .05, .20, 3, .010), frame, 0, .025, pivot[1]);
    return () => {
      const grips = hands ?? [0, 1], middle = grips.reduce((sum, side) => sum.add(handPoint(fig, side)), new Vector3()).divideScalar(grips.length), over = middle.clone().add(new Vector3(0, hands ? 0 : .035, 0)), way = over.clone().sub(root).normalize(), weight = over.clone().addScaledVector(way, ahead);
      bar(root, weight);
      sleeve(weight.clone().addScaledVector(way, -.05), weight.clone().addScaledVector(way, .13));
      plates.position.copy(weight);
      plates.quaternion.setFromUnitVectors(new Vector3(1, 0, 0), way);
      holds.forEach(([hold, a, b], side) => {
        const ends = [-.058, .058].map((along) => handPoint(fig, side, along));
        hold(...ends);
        a(ends[0], over);
        b(ends[1], over);
      });
    };
  });
}

// Tall frame to raise the legs: a back pad, two pads for the forearms and upright handles. Heights and depths in the room.
export function captainChair(fig, { back, elbow, hand, x }) {
  return machine(fig, ({ all, frame, cushion, black }) => {
    const behind = back.middle[1] - .16;
    cushioned(all, cushion, { ...back, width: .30 });
    for (const side of [-1, 1]) {
      cushioned(all, cushion, { middle: [elbow[0], (elbow[1] + hand[1]) / 2 - .05], facing: 0, length: .33, width: .12, x: side * x, thick: .055 });
      beam(all, frame, [elbow[0] - .075, behind], [elbow[0] - .075, hand[1] - .02], { x: side * x, width: .040 });
      beam(all, frame, [elbow[0] - .075, hand[1]], [hand[0] + .062, hand[1]], { x: side * x, width: .024 });
      const grip = new THREE.Mesh(tube(.0155, .125), black);
      grip.position.set(side * x, ...hand);
      all.add(grip);
      beam(all, frame, [.03, behind], [back.middle[0] + .20, behind], { x: side * x, width: .055 });
      box(all, new RoundedBoxGeometry(.06, .045, .80, 2, .010), frame, side * x, .0225, behind + .22);
    }
    for (const y of [back.middle[0] + .12, back.middle[0] - .12, .06]) box(all, new RoundedBoxGeometry(x * 2, .045, .045, 2, .008), frame, 0, y, behind);
    beam(all, frame, [back.middle[0], behind], [back.middle[0], back.middle[1] - .07], { width: .05 });
  });
}

// Uprights with the pins a bar rests on, at height `y`.
export function rackPins(fig, { y, z }) {
  return machine(fig, ({ all, frame, steel }) => {
    for (const side of [-1, 1]) {
      beam(all, frame, [0, z - .34], [1.95, z - .34], { x: side * .535, width: .055 });
      const pin = new THREE.Mesh(tube(.0150, .62), steel);
      pin.rotation.x = Math.PI / 2;
      pin.position.set(side * .535, y - .029, z - .04);
      pin.castShadow = true;
      all.add(pin);
      box(all, new RoundedBoxGeometry(.06, .045, .70, 2, .010), frame, side * .535, .0225, z - .10);
    }
    box(all, new RoundedBoxGeometry(1.07, .045, .045, 2, .010), frame, 0, .0225, z - .43);
  });
}

// Two arms that turn at the elbows and carry the bar the hands curl.
export function curlLever(fig, { pivot }) {
  return machine(fig, ({ all, frame, black }) => {
    const x = .305, bar = link(all, .0145, gripped(16, 60)), arms = [-1, 1].map((side) => {
      lay(all, disc(.046, .020), black, side * x);
      all.children.at(-1).position.set(side * x, ...pivot);
      beam(all, frame, [.03, pivot[1]], pivot, { x: side * x, width: .045 });
      return [side, link(all, .018, frame)];
    });
    foot(all, frame, pivot[1], .67);
    return () => {
      const { y, z } = handPoint(fig, 0);
      bar(new Vector3(-x, y, z), new Vector3(x, y, z));
      for (const [side, arm] of arms) arm(at(side * x, pivot), new Vector3(side * x, y, z));
    };
  });
}

// A padded strap over the lower legs of someone lying on a bench of height `top`.
export function ankleStrap(fig, { top, at: depth }) {
  return machine(fig, ({ all, frame, cushion }) => {
    const over = roller(all, cushion, .150, .040);
    over.position.set(0, top + .150, depth);
    for (const side of [-1, 1]) beam(all, frame, [top - .06, depth], [top + .165, depth], { x: side * .168, width: .030 });
    box(all, new RoundedBoxGeometry(.36, .030, .030, 2, .006), frame, 0, top - .075, depth);
  });
}

// The piece of wall behind someone, with its face at depth `z`.
export function wall(fig, { z, width, height }) {
  return machine(fig, ({ all, frame }) => { box(all, new RoundedBoxGeometry(width, height, .05, 2, .008), frame, 0, height / 2, z - .025); });
}

// Standing leg curl: a pad ahead of the left thigh, two handles and the lever that turns level with the knee.
export function standingCurl(fig, { pad, knee: [y, z], grips }) {
  return machine(fig, (kit) => {
    const { all, frame, cushion, black } = kit, depth = pad.middle[1] + .10, x = .215, axis = [y, z];
    cushioned(all, cushion, { ...pad, length: .22, width: .40 });
    beam(all, frame, [.03, depth], [grips.y + .02, depth], { width: .07 });
    beam(all, frame, [pad.middle[0], pad.middle[1] + .03], [pad.middle[0], depth]);
    foot(all, frame, depth, .56);
    for (const side of [-1, 1]) {
      const bar = new THREE.Mesh(tube(.0140, .16), gripped(16, 22));
      bar.rotation.x = Math.PI / 2 - .5;
      bar.rotation.y = Math.PI / 2;
      bar.position.set(side * grips.x, grips.y, grips.z);
      all.add(bar);
      beam(all, frame, [grips.y - .03, grips.z + .075], [grips.y - .03, depth], { x: side * grips.x, width: .030 });
    }
    box(all, new RoundedBoxGeometry(grips.x * 2 + .03, .035, .035, 2, .008), frame, 0, grips.y - .03, depth);
    lay(all, disc(.050, .024), black, x);
    all.children.at(-1).position.set(x, ...axis);
    beam(all, frame, [y, depth], axis, { x: x + .020, width: .035 });
    const arm = link(all, .016, frame), back = roller(all, cushion, .070, .042), stub = link(all, .010, frame);
    return () => {
      const ankle = fig.ankles[0], shin = ankle.clone().sub(fig.knees[0]).normalize(), behind = new Vector3(0, shin.z, -shin.y).multiplyScalar(-1);
      const middle = ankle.clone().addScaledVector(shin, -.050).addScaledVector(behind, -.092);
      back.position.set(ankle.x, middle.y, middle.z);
      arm(new Vector3(x, ...axis), new Vector3(x, middle.y, middle.z));
      stub(new Vector3(x, middle.y, middle.z), new Vector3(ankle.x, middle.y, middle.z));
    };
  });
}

// A pad for the knees and a roller that holds the ankles down, at [height, depth].
export function kneelingPad(fig, { top, from, to, roller: [y, z] }) {
  return machine(fig, ({ all, frame, cushion }) => {
    box(all, new RoundedBoxGeometry(.56, top - .02, to - from, 4, .018), cushion, 0, (top + .02) / 2, (from + to) / 2);
    beam(all, frame, [.022, z - .05], [.022, to - .02], { width: .044 });
    foot(all, frame, z - .05, .62);
    roller(all, cushion, .230, .046).position.set(0, y, z);
    for (const side of [-1, 1]) beam(all, frame, [.03, z - .05], [y, z], { x: side * .262, width: .034 });
  });
}

// Seat with rollers over the ankles and a frame that folds with the chest: pads under the upper arms and two handles.
// `pads` and `hands`: [height, depth] on the resting trunk; `hips`: where the lever of the legs turns.
// `waist`: where the frame turns, in the room.
export function crunchMachine(fig, { seat, back, hips, waist: pivot, pads, hands, x }) {
  // The frame folds with the trunk, so it hangs from it and is hidden apart from the rest.
  const chest = new THREE.Group(), rest = machine(fig, (kit) => {
    const { all, frame, cushion, black } = kit, waist = [1.06, -.035], out = x + .115;
    chair(all, kit, { top: seat, from: -.16, to: .24, back });
    foot(all, frame, .04);
    for (const side of [-1, 1]) {
      cushioned(chest, cushion, { middle: pads, facing: -8, length: .17, width: .10, x: side * x, thick: .05 });
      const grip = new THREE.Mesh(tube(.0150, .13), black);
      grip.rotation.z = Math.PI / 2;
      grip.position.set(side * x, ...hands);
      grip.castShadow = true;
      chest.add(grip);
      beam(chest, frame, waist, [pads[0] - .06, pads[1]], { x: side * out, width: .032 });
      beam(chest, frame, [pads[0] - .06, pads[1]], hands, { x: side * out, width: .028 });
      box(chest, new RoundedBoxGeometry(.13, .028, .028, 2, .006), frame, side * (x + .055), pads[0] - .055, pads[1]);
      box(chest, new RoundedBoxGeometry(.06, .024, .024, 2, .006), frame, side * (out - .022), ...hands);
    }
    for (const side of [-1, 1]) {
      lay(all, disc(.044, .020), black, side * out);
      all.children.at(-1).position.set(side * out, ...pivot);
      beam(all, frame, [seat - .10, pivot[1]], pivot, { x: side * out, width: .036 });
    }
    box(all, new RoundedBoxGeometry(out * 2, .036, .036, 2, .008), frame, 0, seat - .10, pivot[1]);
    fig.chest.add(chest);
    const roll = roller(all, cushion, .17, .046), arms = [-1, 1].map((side) => { lay(all, disc(.042, .014), black, side * .235); all.children.at(-1).position.set(side * .235, ...hips); return [side, link(all, .015, frame)]; }), axle = link(all, .0125, frame);
    for (const side of [-1, 1]) beam(all, frame, [seat - .08, hips[1]], hips, { x: side * .235, width: .030 });
    box(all, new RoundedBoxGeometry(.49, .035, .035, 2, .008), frame, 0, seat - .09, hips[1]);
    return () => {
      const [ankle] = fig.ankles, shin = fig.knees[0].clone().sub(ankle).setX(0).normalize(), front = new Vector3(0, -shin.z, shin.y);
      const middle = ankle.clone().addScaledVector(shin, .055).addScaledVector(front, .080).setX(0);
      roll.position.copy(middle);
      for (const [side, arm] of arms) arm(at(side * .235, hips), middle.clone().setX(side * .235));
      axle(middle.clone().setX(-.235), middle.clone().setX(.235));
    };
  });
  return { ...rest, show: (on) => { rest.show(on); chest.visible = on; } };
}

// Two levers that turn low behind, one at each side, with the handles beside the body and the weights further ahead.
export function leverArms(fig, { pivot, out, ahead = .20 }) {
  return machine(fig, ({ all, frame, black, steel }) => {
    const sides = [0, 1].map((side) => {
      const x = (side ? -1 : 1) * out, plate = new THREE.Group();
      lay(plate, disc(.170, .020), black);
      lay(plate, disc(.050, .024), steel);
      all.add(plate);
      lay(all, disc(.044, .028), black);
      all.children.at(-1).position.set(x, ...pivot);
      beam(all, frame, [.03, pivot[1]], pivot, { x, width: .055 });
      box(all, new RoundedBoxGeometry(.06, .045, .60, 2, .010), frame, x, .0225, pivot[1] + .10);
      return { side, x, plate, arm: link(all, .021, frame), hold: link(all, .0150, black), joins: [link(all, .010, frame), link(all, .010, frame)], peg: link(all, .020, steel) };
    });
    box(all, new RoundedBoxGeometry(out * 2, .05, .05, 2, .010), frame, 0, .025, pivot[1]);
    return () => {
      for (const { side, x, plate, arm, hold, joins, peg } of sides) {
        const ends = [-.062, .062].map((along) => handPoint(fig, side, along)), root = at(x, pivot), middle = handPoint(fig, side).setX(x), way = middle.clone().sub(root).normalize(), end = middle.clone().addScaledVector(way, ahead);
        hold(...ends);
        arm(root, end.clone().addScaledVector(way, .04));
        joins.forEach((join, i) => join(ends[i], ends[i].clone().setX(x)));
        plate.position.copy(end).setX(x + Math.sign(x) * .050);
        peg(end, plate.position.clone().setX(x + Math.sign(x) * .085));
      }
    };
  });
}

// A chest pad on two posts, so that the bar of a T-bar row can pass below it, and a step for the feet.
export function chestPad(fig, { pad, step }) {
  return machine(fig, ({ all, frame, cushion, black }) => {
    cushioned(all, cushion, { ...pad, width: .27 });
    const [y, z] = pad.middle, under = [y - .05, z + .04];
    for (const side of [-1, 1]) {
      beam(all, frame, [.03, under[1]], [under[0] - .02, under[1]], { x: side * .30, width: .045 });
      box(all, new RoundedBoxGeometry(.20, .035, .035, 2, .008), frame, side * .21, under[0] - .02, under[1]);
      beam(all, frame, [.025, step.from], [.025, under[1] + .12], { x: side * .30, width: .05 });
      box(all, new RoundedBoxGeometry(.20, .025, step.to - step.from, 3, .008), black, side * .20, step.top - .0125, (step.from + step.to) / 2);
      box(all, new RoundedBoxGeometry(.05, step.top - .02, .05, 2, .008), frame, side * .28, (step.top - .02) / 2, (step.from + step.to) / 2);
    }
  });
}

// Glute-ham bench: a round pad under the thighs, and the feet between rollers against a plate.
export function gluteHam(fig, { knee, ankle }) {
  return machine(fig, ({ all, frame, cushion, black }) => {
    const [y, z] = [knee[0] - .158, knee[1] + .050];
    for (const side of [-1, 1]) { const pad = roller(all, cushion, .100, .118); pad.position.set(side * .112, y, z); }
    box(all, new RoundedBoxGeometry(.36, .05, .07, 2, .008), frame, 0, y, z);
    beam(all, frame, [.03, z], [y, z], { width: .07 });
    for (const off of [.092, -.088]) roller(all, cushion, .19, .040).position.set(0, ankle[0] + off, ankle[1] + (off > 0 ? .010 : .030));
    box(all, new RoundedBoxGeometry(.40, .34, .022, 3, .008), black, 0, ankle[0] - .02, ankle[1] - .100);
    beam(all, frame, [.03, ankle[1] - .135], [ankle[0] + .14, ankle[1] - .135], { width: .06 });
    for (const off of [.092, -.088]) beam(all, frame, [ankle[0] + off, ankle[1] - .13], [ankle[0] + off, ankle[1] + .02], { x: .205, width: .024 });
    for (const off of [.092, -.088]) beam(all, frame, [ankle[0] + off, ankle[1] - .13], [ankle[0] + off, ankle[1] + .02], { x: -.205, width: .024 });
    beam(all, frame, [.025, ankle[1] - .135], [.025, z], { width: .055 });
    foot(all, frame, ankle[1] - .135, .60);
    foot(all, frame, z, .60);
  });
}

// A lever that comes from behind and lies across the hips of someone bent over, and a block for the balls of the feet.
export function donkeyLever(fig, { block, pivot }) {
  return machine(fig, ({ all, frame, cushion, black, steel }) => {
    box(all, new RoundedBoxGeometry(.52, block.top, .18, 3, .012), black, 0, block.top / 2, block.edge + .09);
    beam(all, frame, [.03, pivot[1]], [pivot[0] + .05, pivot[1]], { width: .075 });
    beam(all, frame, [.025, pivot[1]], [.025, block.edge + .10], { width: .06 });
    foot(all, frame, pivot[1], .62);
    const pad = roller(all, cushion, .17, .055), arm = link(all, .024, frame), horn = link(all, .020, steel), weight = new THREE.Group();
    lay(weight, disc(.150, .020), black, .055);
    lay(weight, disc(.150, .020), black, -.055);
    all.add(weight);
    return (pose) => {
      const root = at(0, pivot), end = at(0, pose.pad), way = end.clone().sub(root), hung = root.clone().addScaledVector(way, .45);
      pad.position.copy(end);
      arm(root, end);
      weight.position.copy(hung);
      horn(hung.clone().setX(-.09), hung.clone().setX(.09));
    };
  });
}

// Seat with its back, side grips, and an upright plate that the balls of the feet push away.
export function calfPress(fig, { seat, back, grips, pivot }) {
  return machine(fig, (kit) => {
    const { all, frame, black } = kit, plate = box(all, new RoundedBoxGeometry(.46, .24, .022, 3, .008), black, 0, 0, 0), arm = link(all, .024, frame), rib = link(all, .018, frame);
    chair(all, kit, { top: seat, from: -.16, to: .26, back });
    sideGrips(all, kit, grips);
    beam(all, frame, [.03, .05], [.03, pivot[1]], { width: .06 });
    beam(all, frame, [.03, pivot[1]], [pivot[0], pivot[1]], { width: .07 });
    foot(all, frame, pivot[1], .56);
    return (pose) => {
      const [y, z] = pose.sled;
      plate.position.set(0, y - .05, z);
      arm(at(0, pivot), at(0, [y - .05, z + .03]));
      rib(new THREE.Vector3(-.16, y - .05, z + .022), new THREE.Vector3(.16, y - .05, z + .022));
    };
  });
}
