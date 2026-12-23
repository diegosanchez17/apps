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
// Without `bar`, only the seat: what the hands hold comes apart.
export function pulldown(fig, { seat, thighs, bar: withBar = true }) {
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
  if (!withBar) { fig.room.add(all); return { show: shownWith(all) }; }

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
  return (from, to, thick = radius) => {
    const way = to.clone().sub(from), length = way.length();
    part.position.copy(from).add(to).multiplyScalar(.5);
    part.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), way.divideScalar(length || 1));
    part.scale.set(thick, length, thick);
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
// `behind`: [height, depth] on the resting trunk where the ends meet, when the rope goes over the shoulders.
export function cableRope(fig, { pulley, rigid = false, length = .21, behind = null }) {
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
      if (behind) ring.set(0, ...behind).applyMatrix4(fig.chest.matrix).applyMatrix4(fig.root.matrix);
      if (behind) way.copy(from).sub(ring).normalize();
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

// Padded cuff round one ankle (the left one), pulled from `pulley`.
export function ankleCuff(fig, { pulley, side = 0 }) {
  const all = new THREE.Group(), from = new Vector3(...pulley), cuff = link(all, .047, padding()), hook = link(all, .009, chrome()), cable = link(all, .004, rubber());
  fig.room.add(all);
  return {
    show: shownWith(all),
    pose() {
      const ankle = fig.ankles[side], up = fig.knees[side].clone().sub(ankle).normalize(), middle = ankle.clone().addScaledVector(up, .070);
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

// Kettlebell standing up, with the middle of its handle's sides at the origin.
function bell(size = 1) {
  const all = new THREE.Group(), black = rubber(), steel = gripped(40, 6);
  lay(all, new THREE.SphereGeometry(.094, 48, 32), black);
  all.children.at(-1).position.y = -.128;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(.058, .058, .02, 48), black);
  base.position.y = -.214;
  const line = [[-.044, -.066], [-.057, -.030], [-.058, .010], [-.046, .040], [0, .050], [.046, .040], [.058, .010], [.057, -.030], [.044, -.066]].map(([x, y]) => new Vector3(x, y, 0));
  const handle = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line), 80, .0145, 20), steel);
  for (const part of [base, handle]) { part.castShadow = part.receiveShadow = true; all.add(part); }
  all.scale.setScalar(size);
  return all;
}
// At a point of the body or of the room.
export function kettlebell(fig, { parent = fig.room, at, size = 1, turn = 0 }) {
  const all = bell(size);
  all.position.set(...at);
  all.rotation.y = turn * Math.PI / 180;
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
function weightPlate(R) {
  const w = .019, plate = new THREE.Group();
  lay(plate, lathe([[.026, -w], [.052, -w], [.056, -w * .62], [R * .80, -w * .62], [R * .84, -w], [R * .985, -w], [R, -w * .8], [R, w * .8], [R * .985, w], [R * .84, w], [R * .80, w * .62], [.056, w * .62], [.052, w], [.026, w]], 72), rubber());
  lay(plate, lathe([[.0255, -w], [.044, -w], [.046, -w * .9], [.046, w * .9], [.044, w], [.0255, w]], 40), chrome());
  return plate;
}
export function heldPlate(fig, { radius }) {
  const plate = weightPlate(radius);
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

// Straight bar resting on two uprights, to hang under it.
export function rackBar(fig, { at: [, y, z], half = .60 }) {
  const all = new THREE.Group(), frame = painted();
  lay(all, tube(.0145, half * 2), gripped(16, 165));
  all.children.at(-1).position.set(0, y, z);
  for (const end of [-1, 1]) {
    box(all, new RoundedBoxGeometry(.055, y + .10, .055, 2, .008), frame, end * (half + .02), (y + .10) / 2, z);
    box(all, new RoundedBoxGeometry(.06, .045, .60, 2, .010), frame, end * (half + .02), .0225, z);
  }
  fig.room.add(all);
  return { show: shownWith(all) };
}

// Two short handles side by side, hooked over a pull-up bar.
export function vGrip(fig, { at: [, y, z], half, bar }) {
  const all = new THREE.Group(), steel = chrome(), web = rubber(), top = new Vector3(0, bar, z);
  for (const side of [-1, 1]) {
    const ends = [-.062, .062].map((along) => new Vector3(side * half, y, z + along));
    link(all, .0150, web)(...ends);
    for (const end of ends) link(all, .0065, steel)(end, top);
  }
  lay(all, lathe([[.016, -.020], [.024, -.020], [.024, .020], [.016, .020]], 32), steel);
  all.children.at(-1).position.copy(top);
  fig.room.add(all);
  return { show: shownWith(all) };
}

// Belt round the waist with a plate that hangs in front of the thighs.
export function dipBelt(fig) {
  const all = new THREE.Group(), plate = new THREE.Group(), leather = rubber(), steel = chrome(), belt = new THREE.Mesh(new THREE.TorusGeometry(1, .13, 14, 72), leather);
  belt.rotation.x = Math.PI / 2;
  belt.scale.set(.150, .118, .16);
  belt.position.set(0, .985, .004);
  fig.root.add(belt);
  const R = .125, w = .018;
  lay(plate, lathe([[.026, -w], [.052, -w], [.056, -w * .62], [R * .80, -w * .62], [R * .84, -w], [R * .985, -w], [R, -w * .8], [R, w * .8], [R * .985, w], [R * .84, w], [R * .80, w * .62], [.056, w * .62], [.052, w], [.026, w]], 72), leather);
  plate.rotation.y = Math.PI / 2;
  const chains = [-1, 1].map((side) => [side, link(all, .005, steel)]);
  all.add(plate);
  fig.room.add(all);
  return {
    show: (on) => { all.visible = belt.visible = on; },
    pose() {
      const front = new Vector3(0, .975, .125).applyMatrix4(fig.root.matrix), middle = front.clone().add(new Vector3(0, -.31, .075));
      plate.position.copy(middle);
      for (const [side, chain] of chains) chain(new Vector3(side * .07, .985, .110).applyMatrix4(fig.root.matrix), middle.clone().add(new Vector3(0, .030, 0)));
    },
  };
}

// Hexagonal bar: the figure stands inside and holds the two raised handles, `x` from the middle.
export function trapBar(fig, { x }) {
  const all = new THREE.Group(), steel = chrome(), black = rubber(), low = -.060;
  const corners = [[.30, .34], [.56, 0], [.30, -.34], [-.30, -.34], [-.56, 0], [-.30, .34]].map(([a, b]) => new Vector3(a, low, b));
  corners.forEach((corner, i) => link(all, .0165, steel)(corner, corners[(i + 1) % 6]));
  for (const side of [-1, 1]) {
    link(all, .0145, gripped(16, 30))(new Vector3(side * x, 0, -.085), new Vector3(side * x, 0, .085));
    for (const end of [-1, 1]) {
      link(all, .0125, steel)(new Vector3(side * x, 0, end * .085), new Vector3(side * x, low, end * .115));
      link(all, .0145, steel)(new Vector3(side * x, low, end * .115), new Vector3(side * x, low, end * (.34 - (x - .30) * 1.31)));
    }
    link(all, .0145, steel)(new Vector3(side * x, low, -.115), new Vector3(side * x, low, .115));
    for (const [at, R, w] of [[.660, .205, .021], [.700, .150, .015]]) {
      lay(all, lathe([[.026, -w], [.052, -w], [.056, -w * .62], [R * .80, -w * .62], [R * .84, -w], [R * .985, -w], [R, -w * .8], [R, w * .8], [R * .985, w], [R * .84, w], [R * .80, w * .62], [.056, w * .62], [.052, w], [.026, w]], 72), black, side * at, side);
      all.children.at(-1).position.y = low;
    }
    lay(all, tube(.0245, .22), steel, side * .665, side);
    all.children.at(-1).position.y = low;
  }
  fig.room.add(all);
  return { show: shownWith(all), pose: (pose) => all.position.set(...pose.arm.world.at) };
}

// Small wheel with a handle at each side.
export function abWheel(fig) {
  const all = new THREE.Group(), black = rubber();
  lay(all, lathe([[0, -.020], [.070, -.020], [.086, -.016], [.090, -.008], [.090, .008], [.086, .016], [.070, .020], [0, .020]], 64), black);
  lay(all, tube(.0145, .36), gripped(16, 50));
  fig.room.add(all);
  return { show: shownWith(all), pose: (pose) => all.position.set(...pose.arm.world.at) };
}

// Something firm to step on, from depth `from` to `to`.
export function platform(fig, { top, from, to, width = .70, bottom = 0 }) {
  const all = new THREE.Group();
  box(all, new RoundedBoxGeometry(width, top - bottom, to - from, 3, .012), rubber(), 0, (top + bottom) / 2, (from + to) / 2);
  fig.room.add(all);
  return { show: shownWith(all) };
}

// Two light plates flat between the palms.
export function pressedPlates(fig, { radius = .088 } = {}) {
  const all = new THREE.Group(), w = .0095, R = radius;
  for (const side of [-1, 1]) lay(all, lathe([[.018, -w], [R * .97, -w], [R, -w * .6], [R, w * .6], [R * .97, w], [.018, w]], 64), rubber(), side * .0105, side);
  fig.room.add(all);
  return { show: shownWith(all), pose() { all.position.copy(handPoint(fig, 0)).add(handPoint(fig, 1)).multiplyScalar(.5); } };
}

// A dumbbell that rests across the thighs, or on one of them: `along` from the hip to the knee, `up` over the bone.
export function lapDumbbell(fig, { along, up, side = null, size = 1.25 }) {
  const all = new THREE.Group(), black = rubber(), steel = chrome();
  const head = lathe([[0, -.030], [.030, -.030], [.0375, -.026], [.0445, -.019], [.0445, .019], [.0375, .026], [.026, .028], [.024, .026], [0, .026]], 6).toNonIndexed();
  head.computeVertexNormals();
  lay(all, tube(.0135, .13), gripped(14, 18));
  for (const end of [-1, 1]) { lay(all, head, black, end * .083, end); lay(all, lathe([[0, .0275], [.021, .0275], [.0225, .0262], [.0225, .024]], 40), steel, end * .083, end); }
  all.scale.setScalar(size);
  fig.room.add(all);
  return {
    show: shownWith(all),
    pose() {
      const sides = side === null ? [0, 1] : [side], middle = new Vector3();
      for (const s of sides) {
        const hip = new Vector3(s ? -.08 : .08, .893, -.001).applyMatrix4(fig.root.matrix), way = fig.knees[s].clone().sub(hip), over = new Vector3(0, way.z, -way.y).normalize();
        middle.add(hip.addScaledVector(way, along).addScaledVector(over, up));
      }
      all.position.copy(middle.divideScalar(sides.length));
    },
  };
}

// A plate that rests flat on the front of the trunk; `at`: [height, depth] on the resting figure.
export function chestPlate(fig, { at: [y, z], radius = .150, lean = 0 }) {
  const plate = weightPlate(radius);
  plate.rotation.set(-lean * Math.PI / 180, Math.PI / 2, 0, 'XYZ');
  plate.position.set(0, y, z);
  fig.chest.add(plate);
  return { show: shownWith(plate) };
}

// A bar that goes where the pose says (`pose.sled`), not where the hands are.
export function looseBar(fig) {
  const holder = new THREE.Group(), bar = barbell(fig, { parent: holder, at: [0, 0, 0] });
  fig.room.add(holder);
  return { ...bar, pose(...all) { bar.pose?.(...all); holder.position.set(0, ...all[0].sled); } };
}

// Part of the room moved aside or turned about its upright axis, for gear that only knows how to stand along the body.
export function placed(fig, { at = [0, 0, 0], turn = 0 }) {
  const room = new THREE.Group();
  room.position.set(...at);
  room.rotation.y = turn * Math.PI / 180;
  fig.room.add(room);
  return Object.create(fig, { room: { value: room } });
}

// From the floor to the top of the handle of a kettlebell that stands on it.
export const BELL_HEIGHT = .274;
// The top of its handle at `at`, with the ball towards `down` and the handle along `along`.
const hangBell = (all, at, down, along) => {
  const y = down.clone().negate().normalize(), x = along.clone().addScaledVector(y, -along.dot(y)).normalize();
  all.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)));
  all.position.copy(at).addScaledVector(y, -.050 * all.scale.x);
};
// Where something of the resting hand points to, in the room.
const handWay = (fig, side, way) => {
  const turned = way.clone();
  if (side) turned.x *= -1;
  return turned.transformDirection(fig.held[side].matrix).transformDirection(fig.root.matrix);
};

const fingersOf = (fig, side) => handWay(fig, side, fig.palm).cross(handWay(fig, side, fig.across)).multiplyScalar(side ? 1 : -1).normalize();

// One kettlebell per hand. `pose.bell` (one for both, or [left, right]): degrees from in line with the forearm, past the
// fingers, to the back of the hand, where the ball rests on the forearm; without it, the ball hangs straight down.
export const RESTS = 128;
export function kettlebells(fig, { sides = [0, 1], size = .85 } = {}) {
  const all = sides.map((side) => ({ side, group: bell(size) }));
  all.forEach(({ group }) => fig.room.add(group));
  return {
    show: (on) => all.forEach(({ group }) => { group.visible = on; }),
    pose(pose) {
      for (const { side, group } of all) {
        const told = Array.isArray(pose.bell) ? pose.bell[side] : pose.bell, along = handWay(fig, side, fig.across), down = new Vector3(0, -1, 0), at = handPoint(fig, side);
        if (typeof told === 'number') {
          const palm = handWay(fig, side, fig.palm), fingers = fingersOf(fig, side), a = told * Math.PI / 180;
          down.copy(fingers).multiplyScalar(Math.cos(a)).addScaledVector(palm, -Math.sin(a));
          // Resting on the forearm, the handle lies across the heel of the hand.
          at.addScaledVector(fingers, -.024 * Math.min(1, Math.max(0, told / RESTS)));
          // `pose.plumb`: how much it hangs straight down instead (1 when it stands on the floor).
          const plumb = (Array.isArray(pose.plumb) ? pose.plumb[side] : pose.plumb) ?? 0;
          down.lerp(new Vector3(0, -1, 0), plumb).normalize();
        }
        hangBell(group, at, down, along);
      }
    },
  };
}
// One held with both hands, the ball `pose.ball` away from them (a direction of the room; down without it) or, with
// `inline`, past the fingers.
export function sharedBell(fig, { size = 1, up = 0, inline = false } = {}) {
  const all = bell(size);
  fig.room.add(all);
  return {
    show: shownWith(all),
    pose(pose) {
      const [left, right] = [0, 1].map((side) => handPoint(fig, side)), down = new Vector3(...(pose.ball ?? [0, -1, 0]));
      if (inline) down.copy(fingersOf(fig, 0)).add(fingersOf(fig, 1));
      down.normalize();
      hangBell(all, left.clone().add(right).multiplyScalar(.5).addScaledVector(down, -up * size), down, left.sub(right));
    },
  };
}
// One that goes where the pose says: `pose.free` = { at, down, along }.
export function freeBell(fig, { size = .85 } = {}) {
  const all = bell(size);
  fig.room.add(all);
  return { show: shownWith(all), pose: ({ free }) => hangBell(all, new Vector3(...free.at), new Vector3(...free.down), new Vector3(...free.along)) };
}

// A point of the resting body (`part`: `root` for the legs side of the waist, `chest` for the rest), in the room.
export const bodyPoint = (fig, part, at) => {
  const point = new Vector3(...at);
  if (part === 'chest') point.applyMatrix4(fig.chest.matrix);
  return point.applyMatrix4(fig.root.matrix);
};
const elastic = () => new THREE.MeshStandardMaterial({ color: '#4a5058', roughness: .78, envMapIntensity: .55 });

// Rubber bands. `lines(pose)`: for each one, the points it goes through; it gets thinner as it stretches past `rest`.
export function bands(fig, { lines, count, points = 2, radius = .0085, rest = .8 }) {
  const all = new THREE.Group(), web = elastic();
  const parts = Array.from({ length: count }, () => ({ runs: Array.from({ length: points - 1 }, () => link(all, 1, web)), knots: Array.from({ length: points }, () => { const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), web); ball.castShadow = true; all.add(ball); return ball; }) }));
  fig.room.add(all);
  return {
    show: shownWith(all),
    pose(pose) {
      lines(pose).forEach((line, i) => {
        const { runs, knots } = parts[i], length = line.slice(1).reduce((sum, point, j) => sum + point.distanceTo(line[j]), 0), thick = radius * Math.min(1.15, Math.sqrt(rest / Math.max(length, .01)));
        runs.forEach((run, j) => run(line[j], line[j + 1], thick));
        knots.forEach((ball, j) => { ball.position.copy(line[j]); ball.scale.setScalar(thick); });
      });
    },
  };
}

// Handle of a band in one hand: `from(pose)`, where the band comes from. `strands`: 2 when it is a loop.
// `round(ring, far, pose)`: the point it bends at on its way, over the arm or behind the shoulder.
export function bandHandle(fig, { from, side = 0, rest = .8, round = null }) {
  const all = new THREE.Group(), grip = link(all, .0150, rubber()), web = elastic(), straps = [link(all, .0055, web), link(all, .0055, web)], runs = [link(all, 1, web), link(all, 1, web)];
  const knot = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), web);
  knot.castShadow = true;
  all.add(knot);
  fig.room.add(all);
  return {
    show: shownWith(all),
    pose(pose) {
      const ends = [-.060, .060].map((along) => handPoint(fig, side, along)), middle = handPoint(fig, side), far = from(pose), ring = middle.clone().add(far.clone().sub(middle).setLength(.115));
      grip(...ends);
      straps.forEach((strap, i) => strap(ends[i], ring));
      const corner = round ? round(ring, far, pose) : ring.clone().lerp(far, .5), thick = .0085 * Math.min(1.15, Math.sqrt(rest / Math.max(.01, ring.distanceTo(corner) + corner.distanceTo(far))));
      runs[0](ring, corner, thick);
      runs[1](corner, far, thick);
      knot.position.copy(corner);
      knot.scale.setScalar(thick);
    },
  };
}

// Where a bar is, `x` metres from its middle: in the hands, or on the body at `at`.
export const onBar = (fig, x, at = null) => (pose) => (at ? bodyPoint(fig, 'chest', [x, at[1], at[2]]) : new Vector3(pose.arm.world.at[0] + x, pose.arm.world.at[1], pose.arm.world.at[2]));

// A chain that hangs from a point (`from(pose)`); what does not fit piles up on the floor.
export function chain(fig, { from, length = 1.1, thick = .0062 }) {
  const all = new THREE.Group(), steel = chrome(), step = thick * 5.6, shape = new THREE.TorusGeometry(thick * 2.6, thick, 10, 20);
  const links = Array.from({ length: Math.round(length / step) }, () => { const part = new THREE.Mesh(shape, steel); part.scale.y = 1.45; part.castShadow = true; all.add(part); return part; });
  fig.room.add(all);
  return {
    show: shownWith(all),
    pose(pose) {
      const top = from(pose), floor = thick * 2;
      links.forEach((part, i) => {
        const y = top.y - .030 - i * step, sunk = floor - y, turn = i * 2.4;
        if (sunk <= 0) { part.position.set(top.x, y, top.z); part.rotation.set(0, i % 2 ? Math.PI / 2 : 0, 0); return; }
        // On the floor: each one lies down where it lands, round the foot of the chain.
        const lies = Math.min(1, sunk / step), out = Math.min(.075, sunk * .30) * (.55 + .45 * Math.sin(i * 1.7) ** 2);
        part.position.set(top.x + Math.cos(turn) * out, floor + Math.min(.05, sunk * .10) * (.5 + .5 * Math.cos(i * 1.3)), top.z + Math.sin(turn) * out);
        part.rotation.set(Math.PI / 2 * lies, i % 2 ? Math.PI / 2 * (1 - lies) : 0, turn * lies);
      });
    },
  };
}

// Something heavy on the floor that holds the end of a band.
export function floorWeight(fig, { at: [x, z], size = [.15, .10, .22] }) {
  const all = new THREE.Group();
  box(all, new RoundedBoxGeometry(...size, 4, .018), rubber(), 0, size[1] / 2, 0);
  lay(all, tube(.009, size[0] * .7), chrome());
  all.children.at(-1).position.y = size[1] + .012;
  all.position.set(x, 0, z);
  fig.room.add(all);
  return { show: shownWith(all) };
}

// The way of a band that comes from a point, goes round a limb (`along`: which way it runs) and comes back.
export function looped(from, middle, along, radius) {
  const back = middle.clone().sub(from).projectOnPlane(along).normalize(), aside = along.clone().cross(back).normalize();
  const on = (degrees) => middle.clone().addScaledVector(back, radius * Math.sin(degrees * Math.PI / 180)).addScaledVector(aside, radius * Math.cos(degrees * Math.PI / 180));
  return [from, ...[-20, 25, 65, 115, 155, 200].map(on), from];
}
// And of one that holds two limbs together, round the outside of both.
export function roundBoth(left, right, radius) {
  const half = (middle, degrees) => degrees.map((turn) => middle.clone().add(new Vector3(radius * Math.cos(turn * Math.PI / 180), 0, radius * Math.sin(turn * Math.PI / 180))));
  const line = [...half(left, [90, 45, 0, -45, -90]), ...half(right, [-90, -135, 180, 135, 90])];
  return [...line, line[0]];
}

// A handle in one hand with a chain that hangs beside the forearm.
export function chainHandle(fig, { side = 0, length = 1.1 }) {
  const out = side ? -1 : 1, ring = () => handPoint(fig, side).add(new Vector3(out * .076, -.100, 0));
  return together(bandHandle(fig, { side, from: () => handPoint(fig, side).add(new Vector3(out * .080, -.106, 0)) }), chain(fig, { from: () => ring().add(new Vector3(0, .020, 0)), length }));
}
