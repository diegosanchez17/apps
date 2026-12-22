// The equipment. Each piece is made for one movement and hangs from the hands, the chest or the room.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const { Vector3 } = THREE;
const X = new Vector3(1, 0, 0);

// Diamond pattern of a grip.
function knurl(u, v) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 32;
  const pen = canvas.getContext('2d');
  pen.fillStyle = '#888';
  pen.fillRect(0, 0, 32, 32);
  pen.lineWidth = 5;
  pen.strokeStyle = '#111';
  for (const slope of [-1, 1]) {
    for (let i = -32; i <= 64; i += 16) {
      pen.beginPath();
      pen.moveTo(i, slope > 0 ? 0 : 32);
      pen.lineTo(i + 32, slope > 0 ? 32 : 0);
      pen.stroke();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(u, v);
  texture.anisotropy = 4;
  return texture;
}

export const chrome = () => new THREE.MeshStandardMaterial({ color: '#b9bfc6', roughness: .24, metalness: .95 });
export const gripped = (u, v) => new THREE.MeshStandardMaterial({ color: '#a4abb3', roughness: .42, metalness: .85, bumpMap: knurl(u, v), bumpScale: 1.2 });
export const rubber = () => new THREE.MeshStandardMaterial({ color: '#24272c', roughness: .62, envMapIntensity: .7 });

// Adds a part lying along x, at `x`; `flip` −1 turns it to face the other end.
export function lay(group, geometry, material, x = 0, flip = 1) {
  const part = new THREE.Mesh(geometry, material);
  part.rotation.z = -Math.PI / 2 * flip;
  part.position.x = x;
  part.castShadow = part.receiveShadow = true;
  group.add(part);
}
export const lathe = (profile, sides = 64) => new THREE.LatheGeometry(profile.map(([radius, y]) => new THREE.Vector2(radius, y)), sides);
export const tube = (radius, length) => new THREE.CylinderGeometry(radius, radius, length, 28);

export function dumbbells(fig, { sides = [0, 1] } = {}) {
  // Hexagonal rubber heads with bevelled edges and a steel cap; the handle is thicker in the middle.
  const head = lathe([[0, -.030], [.030, -.030], [.0375, -.026], [.0445, -.019], [.0445, .019], [.0375, .026], [.026, .028], [.024, .026], [0, .026]], 6).toNonIndexed();
  head.computeVertexNormals();
  const cap = lathe([[0, .0275], [.021, .0275], [.0225, .0262], [.0225, .024]], 40);
  const handle = lathe([[.0120, -.055], [.0128, -.048], [.0136, -.020], [.0140, 0], [.0136, .020], [.0128, .048], [.0120, .055]], 40);
  const collar = lathe([[.0135, -.004], [.0175, -.003], [.0175, .003], [.0135, .004]], 32);
  const all = sides.map((side) => {
    const hand = fig.held[side];
    const dumbbell = new THREE.Group(), black = rubber(), steel = chrome(), mirror = side ? -1 : 1;
    lay(dumbbell, handle, gripped(14, 16));
    for (const end of [-1, 1]) {
      lay(dumbbell, head, black, end * .083, end);
      lay(dumbbell, cap, steel, end * .083, end);
      lay(dumbbell, collar, steel, end * .052, end);
    }
    dumbbell.position.set(fig.grip.x * mirror, fig.grip.y, fig.grip.z);
    dumbbell.quaternion.setFromUnitVectors(X, new Vector3(fig.across.x, fig.across.y * mirror, fig.across.z * mirror));
    hand.add(dumbbell);
    return dumbbell;
  });
  return { show: (on) => all.forEach((dumbbell) => { dumbbell.visible = on; }) };
}

// Olympic bar with two bumper plates per side: fixed at a point of the body (`parent`, `at`), or in the hands.
export function barbell(fig, { parent = fig.room, at = null, pad = false } = {}) {
  const bar = new THREE.Group(), steel = chrome(), black = rubber();
  lay(bar, tube(.0136, .20), steel);
  for (const end of [-1, 1]) {
    lay(bar, tube(.0138, .30), gripped(16, 44), end * .25);
    lay(bar, tube(.0136, .21), steel, end * .505);
  }
  // Raised rim, sunken face, raised ring round a steel hub.
  const plate = (R, w) => lathe([[.026, -w], [.052, -w], [.056, -w * .62], [R * .80, -w * .62], [R * .84, -w], [R * .985, -w], [R, -w * .8], [R, w * .8], [R * .985, w], [R * .84, w], [R * .80, w * .62], [.056, w * .62], [.052, w], [.026, w]], 72);
  const sleeve = lathe([[0, -.012], [.024, -.012], [.033, -.008], [.033, .006], [.026, .012], [.0245, .014], [.0245, .205], [.022, .210], [0, .210]], 40);
  const hub = (w) => lathe([[.0245, -w], [.044, -w], [.046, -w * .9], [.046, w * .9], [.044, w], [.0245, w]], 40);
  const clip = lathe([[.0245, -.012], [.038, -.012], [.040, -.009], [.040, .009], [.038, .012], [.0245, .012]], 32);
  for (const end of [-1, 1]) {
    lay(bar, sleeve, steel, end * .612, end);
    lay(bar, plate(.205, .021), black, end * .650, end);
    lay(bar, plate(.150, .015), black, end * .688, end);
    lay(bar, hub(.022), steel, end * .650, end);
    lay(bar, hub(.016), steel, end * .688, end);
    lay(bar, clip, black, end * .722, end);
  }
  // Foam round the middle, where it rests on the hips.
  if (pad) lay(bar, lathe([[.0140, -.21], [.040, -.21], [.045, -.204], [.045, .204], [.040, .21], [.0140, .21]], 48), padding());
  if (at) bar.position.set(...at);
  parent.add(bar);
  return {
    show: (on) => { bar.visible = on; },
    pose: (pose) => { if (!at) bar.position.set(...pose.arm.world.at); },
  };
}

// Several pieces that appear together.
export const together = (...pieces) => ({
  show: (on) => pieces.forEach((piece) => piece.show(on)),
  pose: (pose) => pieces.forEach((piece) => piece.pose?.(pose)),
});

export const padding = () => new THREE.MeshStandardMaterial({ color: '#2b3037', roughness: .7, envMapIntensity: .6 });
export const painted = () => new THREE.MeshStandardMaterial({ color: '#8b939c', roughness: .45, metalness: .5 });
export function box(group, geometry, material, x, y, z) {
  const part = new THREE.Mesh(geometry, material);
  part.position.set(x, y, z);
  part.castShadow = part.receiveShadow = true;
  group.add(part);
  return part;
}

// Flat bench along z, from `from` to `to`, with its padding ending at height `top`.
// With `across`, it is turned to lie along x, at that depth. `x`: away from the middle of the room.
export function bench(fig, { top, from, to, width = .28, across = null, x = 0 }) {
  const all = new THREE.Group(), frame = painted(), middle = (from + to) / 2, length = to - from;
  const pad = new RoundedBoxGeometry(width, .075, length, 5, .022);
  box(all, pad, padding(), 0, top - .0375, middle);
  box(all, new RoundedBoxGeometry(.06, .05, length - .12, 2, .008), frame, 0, top - .10, middle);
  for (const z of [from + .16, to - .16]) {
    box(all, new RoundedBoxGeometry(.055, top - .13, .055, 2, .008), frame, 0, (top - .13) / 2 + .02, z);
    box(all, new RoundedBoxGeometry(.40, .045, .06, 2, .010), frame, 0, .0225, z);
  }
  all.position.x = x;
  if (across !== null) { all.rotation.y = Math.PI / 2; all.position.z = across; }
  fig.room.add(all);
  return { show: (on) => { all.visible = on; } };
}

// Fixed bar hanging from two arms that go up out of the picture.
export function pullUpBar(fig, { at, half = .62 }) {
  const all = new THREE.Group(), frame = painted();
  const bar = new THREE.Group();
  lay(bar, tube(.0150, half * 2), gripped(16, 170));
  for (const end of [-1, 1]) box(bar, new RoundedBoxGeometry(.045, 1.2, .045, 2, .008), frame, end * half, .58, 0);
  bar.position.set(...at);
  all.add(bar);
  fig.room.add(all);
  return { show: (on) => { all.visible = on; } };
}

// Lat machine: wide bar on a cable that goes up out of the picture, seat and thigh roller. No tower: it would hide the back.
export function pulldown(fig, { seat, thighs }) {
  const all = new THREE.Group(), frame = painted(), cushion = padding();
  box(all, new RoundedBoxGeometry(.34, .07, .36, 5, .022), cushion, 0, seat - .035, .03);
  box(all, new RoundedBoxGeometry(.07, seat - .07, .07, 2, .008), frame, 0, (seat - .07) / 2, .03);
  box(all, new RoundedBoxGeometry(.07, .05, .80, 2, .010), frame, 0, .025, .26);
  box(all, new RoundedBoxGeometry(.46, .05, .07, 2, .010), frame, 0, .025, -.12);
  const [y, z] = thighs;
  box(all, new RoundedBoxGeometry(.05, y, .05, 2, .008), frame, 0, y / 2, z);
  const roller = new THREE.Group();
  for (const end of [-1, 1]) lay(roller, lathe([[0, -.10], [.040, -.10], [.047, -.092], [.047, .092], [.040, .10], [0, .10]], 40), cushion, end * .13);
  lay(roller, tube(.012, .50), chrome());
  roller.position.set(0, y, z);
  all.add(roller);

  const bar = new THREE.Group(), steel = chrome();
  lay(bar, tube(.0136, .92), gripped(16, 126));
  for (const end of [-1, 1]) {
    const tip = new THREE.Mesh(tube(.0136, .16), steel);
    tip.rotation.z = end * (Math.PI / 2 - .45);
    tip.position.set(end * .532, -.034, 0);
    tip.castShadow = true;
    bar.add(tip);
  }
  const cable = new THREE.Mesh(tube(.004, 2), rubber()), hook = new THREE.Mesh(tube(.011, .09), steel);
  cable.position.y = 1.08;
  hook.position.y = .045;
  bar.add(cable, hook);
  all.add(bar);
  fig.room.add(all);
  return { show: (on) => { all.visible = on; }, pose: (pose) => { bar.position.set(...pose.arm.world.at); } };
}

// Bench with its back raised: `lean` is how far the back lies from upright (degrees) and `middle` the centre of that
// padding [height, depth]. The seat, when there is one, goes from `seat.from` to `seat.to` at height `seat.top`.
export function raisedBench(fig, { lean, middle, length, seat = null, width = .28 }) {
  const all = new THREE.Group(), frame = painted(), cushion = padding(), [y, z] = middle;
  const rest = new THREE.Group(), angle = lean * Math.PI / 180;
  box(rest, new RoundedBoxGeometry(width, length, .075, 5, .022), cushion, 0, 0, 0);
  box(rest, new RoundedBoxGeometry(.06, length - .14, .05, 2, .008), frame, 0, 0, -.06);
  rest.rotation.x = -angle;
  rest.position.set(0, y, z);
  all.add(rest);
  // A post under the middle of the back, on a foot, joined to the seat's.
  const under = [y - .06 * Math.sin(angle), z - .06 * Math.cos(angle)];
  box(all, new RoundedBoxGeometry(.055, under[0], .055, 2, .008), frame, 0, under[0] / 2, under[1]);
  box(all, new RoundedBoxGeometry(.42, .045, .06, 2, .010), frame, 0, .0225, under[1]);
  if (seat) {
    const centre = (seat.from + seat.to) / 2;
    box(all, new RoundedBoxGeometry(width, .07, seat.to - seat.from, 5, .022), cushion, 0, seat.top - .035, centre);
    box(all, new RoundedBoxGeometry(.055, seat.top - .06, .055, 2, .008), frame, 0, (seat.top - .06) / 2, centre);
    box(all, new RoundedBoxGeometry(.06, .045, centre - under[1], 2, .010), frame, 0, .0225, (centre + under[1]) / 2);
    box(all, new RoundedBoxGeometry(.34, .045, .06, 2, .010), frame, 0, .0225, centre);
  }
  fig.room.add(all);
  return { show: (on) => { all.visible = on; } };
}

// Short bar with angled grips: it zigzags in the plane of the palms, so it turns with the hands.
// `under`: held with the palms up, so its angles face the other way.
// `wide`: the slopes for the palms are further apart.
export function zBar(fig, { under = false, wide = false } = {}) {
  const bar = new THREE.Group(), steel = chrome(), black = rubber();
  const half = wide
    ? [[.02, -.036], [.10, -.034], [.130, -.0146], [.210, .0146], [.232, .020], [.252, .014], [.300, -.004], [.320, -.004], [.40, -.004]]
    : [[.02, -.036], [.055, -.024], [.075, -.0146], [.155, .0146], [.178, .020], [.200, .014], [.255, -.004], [.280, -.004], [.40, -.004]];
  const line = [...half.map(([x, z]) => new Vector3(-x, 0, z)).reverse(), ...half.map(([x, z]) => new Vector3(x, 0, z))];
  const rod = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line, false, 'catmullrom', .35), 200, .0136, 20), gripped(90, 8));
  rod.castShadow = rod.receiveShadow = true;
  bar.add(rod);
  const plate = lathe([[.026, -.018], [.050, -.018], [.054, -.012], [.092, -.012], [.097, -.018], [.112, -.018], [.115, -.014], [.115, .014], [.112, .018], [.097, .018], [.092, .012], [.054, .012], [.050, .018], [.026, .018]], 64);
  const sleeve = lathe([[0, -.010], [.030, -.010], [.030, .006], [.0245, .010], [.0245, .150], [.022, .154], [0, .154]], 40);
  const clip = lathe([[.0245, -.012], [.038, -.012], [.040, -.009], [.040, .009], [.038, .012], [.0245, .012]], 32);
  for (const end of [-1, 1]) {
    const tip = new THREE.Group();
    lay(tip, sleeve, steel, end * .400, end);
    lay(tip, plate, black, end * .432, end);
    lay(tip, plate, black, end * .470, end);
    lay(tip, clip, black, end * .503, end);
    tip.position.z = -.004;
    bar.add(tip);
  }
  fig.room.add(bar);
  return {
    show: (on) => { bar.visible = on; },
    pose: (pose) => { bar.position.set(...pose.arm.world.at); bar.rotation.x = pose.arm.world.tip * Math.PI / 180 + (under ? Math.PI : 0); },
  };
}

// A straight piece between two points that move: a cable, a strap, the side of a handle.
export function link(group, radius, material) {
  const part = new THREE.Mesh(tube(1, 1), material);
  part.castShadow = true;
  group.add(part);
  return (from, to) => {
    const way = to.clone().sub(from), length = way.length();
    part.position.copy(from).add(to).multiplyScalar(.5);
    part.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), way.divideScalar(length || 1));
    part.scale.set(radius, length, radius);
  };
}
// A point of the handle a hand holds, in the room: `along` metres from its middle, towards the thumb.
export function handPoint(fig, side, along = 0) {
  const point = fig.grip.clone().addScaledVector(fig.across, along);
  if (side) point.x *= -1;
  return point.applyMatrix4(fig.held[side].matrix).applyMatrix4(fig.root.matrix);
}
export const shownWith = (group) => (on) => { group.visible = on; };

// A pulley near the floor, on its own low stand. `facing`: where the cable comes out, in degrees from the front.
export function lowPulley(fig, { at: [x, y, z], facing = 180 }) {
  const all = new THREE.Group(), frame = painted();
  box(all, new RoundedBoxGeometry(.34, .04, .22, 2, .010), frame, 0, .02, -.04);
  for (const end of [-1, 1]) box(all, new RoundedBoxGeometry(.014, y + .06, .10, 2, .005), frame, end * .030, (y + .06) / 2, 0);
  lay(all, lathe([[0, -.013], [.050, -.013], [.050, -.009], [.042, -.004], [.042, .004], [.050, .009], [.050, .013], [0, .013]], 48), rubber());
  all.children.at(-1).position.y = y;
  lay(all, tube(.009, .082), chrome());
  all.children.at(-1).position.y = y;
  all.position.set(x, 0, z);
  all.rotation.y = facing * Math.PI / 180;
  fig.room.add(all);
  return { show: shownWith(all) };
}

// Upright post to hold on to, with an optional bar across at height `bar`, on the side of the figure.
export function post(fig, { at: [x, z], height, bar = null }) {
  const all = new THREE.Group(), frame = painted();
  box(all, new RoundedBoxGeometry(.05, height, .05, 3, .012), frame, 0, height / 2, 0);
  box(all, new RoundedBoxGeometry(.36, .04, .30, 2, .010), frame, 0, .02, 0);
  if (bar) {
    lay(all, tube(.0145, .50), gripped(16, 68));
    all.children.at(-1).position.set(0, bar.y, bar.z - z);
    box(all, new RoundedBoxGeometry(.035, .035, Math.abs(bar.z - z), 2, .008), frame, 0, bar.y, (bar.z - z) / 2);
  }
  all.position.set(x, 0, z);
  fig.room.add(all);
  return { show: shownWith(all) };
}

// Short straight bar at the end of a cable that comes from `pulley`.
export function cableBar(fig, { pulley, half = .24 }) {
  const all = new THREE.Group(), bar = new THREE.Group(), steel = chrome(), from = new Vector3(...pulley);
  lay(bar, tube(.0136, half * 2), gripped(16, half * 270));
  lay(bar, lathe([[0, -.016], [.021, -.016], [.021, .016], [0, .016]], 32), steel);
  for (const end of [-1, 1]) lay(bar, lathe([[0, -.008], [.018, -.008], [.018, .008], [0, .008]], 32), steel, end * half);
  const cable = link(all, .004, rubber()), hook = link(all, .010, steel);
  all.add(bar);
  fig.room.add(all);
  return {
    show: shownWith(all),
    pose(pose) {
      const at = new Vector3(...pose.arm.world.at), near = at.clone().add(from.clone().sub(at).setLength(.10));
      bar.position.copy(at);
      hook(at, near);
      cable(near, from);
    },
  };
}

// Stirrup handle in one hand, at the end of a cable from `pulley`.
export function cableHandle(fig, { pulley, side = 0 }) {
  const all = new THREE.Group(), from = new Vector3(...pulley), web = rubber(), steel = chrome();
  const grip = link(all, .0150, web), straps = [link(all, .0055, steel), link(all, .0055, steel)], cable = link(all, .004, web), hook = link(all, .009, steel);
  fig.room.add(all);
  return {
    show: shownWith(all),
    pose() {
      const ends = [-.062, .062].map((along) => handPoint(fig, side, along)), middle = handPoint(fig, side);
      const way = from.clone().sub(middle).normalize(), ring = middle.clone().addScaledVector(way, .135), near = ring.clone().addScaledVector(way, .05);
      grip(...ends);
      straps.forEach((strap, i) => strap(ends[i], ring));
      hook(ring, near);
      cable(near, from);
    },
  };
}

// Both hands on one attachment: the two ends of a rope, or with `rigid` the steel V of the seated row.
export function cableRope(fig, { pulley, rigid = false, length = .21 }) {
  const all = new THREE.Group(), from = new Vector3(...pulley), web = rubber(), steel = chrome();
  const rope = rigid ? steel : new THREE.MeshStandardMaterial({ color: '#3a3f46', roughness: .9, envMapIntensity: .5 });
  const sides = [0, 1].map(() => ({ hold: link(all, rigid ? .0145 : .0135, rigid ? web : rope), lead: link(all, rigid ? .0070 : .0135, rope), tail: link(all, rigid ? .0070 : .0135, rope) }));
  const balls = [0, 1].map(() => { const ball = new THREE.Mesh(new THREE.SphereGeometry(.0215, 24, 18), web); ball.castShadow = true; ball.visible = !rigid; all.add(ball); return ball; });
  const cable = link(all, .004, web), hook = link(all, .010, steel);
  fig.room.add(all);
  return {
    show: shownWith(all),
    pose() {
      const tops = [0, 1].map((side) => handPoint(fig, side, .055)), ends = [0, 1].map((side) => handPoint(fig, side, rigid ? -.055 : -.070));
      const middle = tops[0].clone().add(tops[1]).multiplyScalar(.5), half = tops[0].distanceTo(tops[1]) / 2;
      const way = from.clone().sub(middle).normalize(), ring = middle.clone().addScaledVector(way, Math.sqrt(Math.max(.0016, length ** 2 - half ** 2)));
      sides.forEach(({ hold, lead, tail }, side) => {
        hold(tops[side], ends[side]);
        lead(tops[side], ring);
        tail(ends[side], rigid ? ring : tops[side]);
        balls[side].position.copy(ends[side]);
      });
      const near = ring.clone().addScaledVector(way, .06);
      hook(ring, near);
      cable(near, from);
    },
  };
}

// Padded cuff round the left ankle, pulled from `pulley`.
export function ankleCuff(fig, { pulley }) {
  const all = new THREE.Group(), from = new Vector3(...pulley), cuff = link(all, .047, padding()), hook = link(all, .009, chrome()), cable = link(all, .004, rubber());
  fig.room.add(all);
  return {
    show: shownWith(all),
    pose() {
      const [ankle] = fig.ankles, up = fig.knees[0].clone().sub(ankle).normalize(), middle = ankle.clone().addScaledVector(up, .070);
      cuff(middle.clone().addScaledVector(up, -.026), middle.clone().addScaledVector(up, .026));
      const way = from.clone().sub(middle).normalize(), edge = middle.clone().addScaledVector(way, .044), near = edge.clone().addScaledVector(way, .05);
      hook(edge, near);
      cable(near, from);
    },
  };
}

// Seat and foot plates of the low row, with its pulley between them.
export function rowSeat(fig, { top, feet: [y, z], lean, pulley }) {
  const all = new THREE.Group(), frame = painted(), cushion = padding(), end = pulley[2];
  box(all, new RoundedBoxGeometry(.36, .07, .46, 5, .022), cushion, 0, top - .035, -.02);
  for (const at of [-.14, .10]) box(all, new RoundedBoxGeometry(.06, top - .07, .06, 2, .008), frame, 0, (top - .07) / 2, at);
  box(all, new RoundedBoxGeometry(.07, .05, end + .30, 2, .010), frame, 0, .025, (end - .30) / 2 + .02);
  box(all, new RoundedBoxGeometry(.44, .05, .07, 2, .010), frame, 0, .025, -.20);
  box(all, new RoundedBoxGeometry(.44, .05, .07, 2, .010), frame, 0, .025, end);
  for (const side of [-1, 1]) {
    const plate = box(all, new RoundedBoxGeometry(.13, .27, .022, 3, .008), rubber(), side * .125, y, z);
    plate.rotation.x = lean * Math.PI / 180;
    const arm = link(all, .018, frame);
    arm(new Vector3(side * .125, y - .02, z + .014), new Vector3(0, .05, end - .06));
  }
  for (const side of [-1, 1]) box(all, new RoundedBoxGeometry(.014, pulley[1] + .06, .08, 2, .005), frame, side * .030, (pulley[1] + .06) / 2, end);
  lay(all, lathe([[0, -.013], [.046, -.013], [.046, -.009], [.038, -.004], [.038, .004], [.046, .009], [.046, .013], [0, .013]], 48), rubber());
  all.children.at(-1).position.set(0, pulley[1], end);
  fig.room.add(all);
  return { show: shownWith(all) };
}

// Kettlebell with the middle of its handle's sides at a point of the body.
export function kettlebell(fig, { parent, at }) {
  const all = new THREE.Group(), black = rubber(), steel = gripped(40, 6);
  lay(all, new THREE.SphereGeometry(.094, 48, 32), black);
  all.children.at(-1).position.y = -.128;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(.058, .058, .02, 48), black);
  base.position.y = -.214;
  const line = [[-.044, -.066], [-.057, -.030], [-.058, .010], [-.046, .040], [0, .050], [.046, .040], [.058, .010], [.057, -.030], [.044, -.066]].map(([x, y]) => new Vector3(x, y, 0));
  const handle = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line), 80, .0145, 20), steel);
  for (const part of [base, handle]) { part.castShadow = part.receiveShadow = true; all.add(part); }
  all.position.set(...at);
  parent.add(all);
  return { show: shownWith(all) };
}

// One dumbbell in both hands, held under its upper head: it hangs from them, `pose.hang` degrees away from straight down
// (towards the front).
export function heavyDumbbell(fig, { drop = .075 } = {}) {
  const all = new THREE.Group(), black = rubber(), steel = chrome();
  const head = lathe([[0, -.040], [.052, -.040], [.062, -.034], [.070, -.026], [.070, .026], [.062, .034], [.040, .037], [.034, .034], [0, .034]], 6).toNonIndexed();
  head.computeVertexNormals();
  const cap = lathe([[0, .0355], [.032, .0355], [.034, .034], [.034, .031]], 40);
  lay(all, tube(.0150, .17), gripped(14, 26));
  for (const end of [-1, 1]) {
    lay(all, head, black, end * .118, end);
    lay(all, cap, steel, end * .118, end);
  }
  fig.room.add(all);
  return {
    show: shownWith(all),
    pose(pose) {
      const middle = handPoint(fig, 0).add(handPoint(fig, 1)).multiplyScalar(.5), angle = (pose.hang ?? 0) * Math.PI / 180;
      const down = new Vector3(0, -Math.cos(angle), Math.sin(angle));
      all.position.copy(middle).addScaledVector(down, drop);
      all.quaternion.setFromUnitVectors(X, down);
    },
  };
}

// A plate held by its rim, one hand at each side.
export function heldPlate(fig, { radius }) {
  const R = radius, w = .019, plate = new THREE.Group();
  lay(plate, lathe([[.026, -w], [.052, -w], [.056, -w * .62], [R * .80, -w * .62], [R * .84, -w], [R * .985, -w], [R, -w * .8], [R, w * .8], [R * .985, w], [R * .84, w], [R * .80, w * .62], [.056, w * .62], [.052, w], [.026, w]], 72), rubber());
  lay(plate, lathe([[.0255, -w], [.044, -w], [.046, -w * .9], [.046, w * .9], [.044, w], [.0255, w]], 40), chrome());
  fig.room.add(plate);
  return {
    show: shownWith(plate),
    pose() {
      const across = handPoint(fig, 0).sub(handPoint(fig, 1)).normalize(), up = handPoint(fig, 0, .05).sub(handPoint(fig, 0, -.05)).normalize();
      plate.position.copy(handPoint(fig, 0)).add(handPoint(fig, 1)).multiplyScalar(.5);
      plate.quaternion.setFromUnitVectors(X, across.cross(up).normalize());
    },
  };
}
