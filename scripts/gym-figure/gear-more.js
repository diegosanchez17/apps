// Balls, straps, sleds, ropes and other loose things.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { barbell, bodyPoint, box, chrome, gripped, handPoint, lathe, lay, link, painted, rubber, shownWith, tube } from './gear.js';

const { Vector3 } = THREE;
const X = new Vector3(1, 0, 0);
const web = () => new THREE.MeshStandardMaterial({ color: '#3a4048', roughness: .85, envMapIntensity: .5 });
const vinyl = () => new THREE.MeshStandardMaterial({ color: '#aab4bf', roughness: .42, envMapIntensity: .8 });
const solid = (group, geometry, material) => { const part = new THREE.Mesh(geometry, material); part.castShadow = part.receiveShadow = true; group.add(part); return part; };
const shown = (fig, group, pose) => { fig.room.add(group); return { show: shownWith(group), ...(pose ? { pose } : {}) }; };

// A big ball. Where the pose says (`pose.ball`, its middle), squashed a little by what rests on it; it rolls as it moves.
export function fitball(fig, { radius = .32, at = null }) {
  const all = new THREE.Group(), ball = new THREE.Group(), skin = vinyl();
  solid(ball, new THREE.SphereGeometry(radius, 64, 48), skin);
  for (const x of [-.55, -.35, -.15, .15, .35, .55]) { const ring = solid(ball, new THREE.TorusGeometry(radius * Math.sqrt(1 - x * x), .0022, 8, 96), skin); ring.rotation.y = Math.PI / 2; ring.position.x = x * radius; }
  all.add(ball);
  return shown(fig, all, (pose) => { const [x, y, z] = at ?? pose.ball; ball.position.set(x, y, z); ball.rotation.x = z / radius; });
}
// Half a ball on its flat side.
export function bosu(fig, { radius = .32, at: [x, z] }) {
  const all = new THREE.Group();
  const dome = solid(all, new THREE.SphereGeometry(radius, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2), vinyl());
  dome.scale.y = .72;
  dome.position.y = .045;
  const base = solid(all, new THREE.CylinderGeometry(radius * 1.02, radius * .96, .045, 64), rubber());
  base.position.y = .0225;
  all.position.set(x, 0, z);
  return shown(fig, all);
}
// Medicine ball: in one hand (`side`), or free where `pose.ball` says.
export function medicineBall(fig, { radius = .095 } = {}) {
  const all = new THREE.Group();
  solid(all, new THREE.SphereGeometry(radius, 48, 32), rubber());
  for (const turn of [0, Math.PI / 2]) solid(all, new THREE.TorusGeometry(radius * 1.002, .0028, 8, 72), web()).rotation.y = turn;
  return shown(fig, all, ({ ball }) => all.position.set(...ball));
}

// Straps from `from` (one point of the room per side) to a handle in each hand. `ring`: gymnastic rings instead of handles.
export function handStraps(fig, { from, ring = false, sides = [0, 1] }) {
  const all = new THREE.Group(), cloth = web(), black = rubber();
  const parts = sides.map((side) => ({ side, run: link(all, .0075, cloth), ...(ring ? { hoop: solid(all, new THREE.TorusGeometry(.098, .0145, 18, 64), new THREE.MeshStandardMaterial({ color: '#b9a58a', roughness: .6 })) } : { grip: link(all, .0155, black), a: link(all, .0055, cloth), b: link(all, .0055, cloth) }) }));
  return shown(fig, all, () => {
    for (const { side, run, hoop, grip, a, b } of parts) {
      const far = new Vector3(...from[side]), middle = handPoint(fig, side), ends = [-.060, .060].map((along) => handPoint(fig, side, along)), way = far.clone().sub(middle).normalize();
      if (hoop) {
        // The ring stands in the plane of the strap and of the handle.
        const along = ends[1].clone().sub(ends[0]).normalize(), up = way.clone().addScaledVector(along, -way.dot(along)).normalize();
        hoop.position.copy(middle).addScaledVector(up, .098);
        hoop.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(along, up, along.clone().cross(up)));
        run(hoop.position.clone().addScaledVector(up, .098), far);
      } else {
        const knot = middle.clone().addScaledVector(way, .16);
        grip(...ends); a(ends[0], knot); b(ends[1], knot); run(knot, far);
      }
    }
  });
}
// Straps with a loop round each foot.
export function footStraps(fig, { from, sides = [0, 1] }) {
  const all = new THREE.Group(), cloth = web(), parts = sides.map((side) => ({ side, run: link(all, .0075, cloth), a: link(all, .0065, cloth), b: link(all, .0065, cloth), under: link(all, .0140, rubber()) }));
  return shown(fig, all, () => {
    for (const { side, run, a, b, under } of parts) {
      const ankle = fig.ankles[side], way = ankle.clone().sub(fig.knees[side]).normalize(), far = new Vector3(...from[side]), low = ankle.clone().addScaledVector(way, .012).add(new Vector3(0, -.052, 0)), knot = ankle.clone().add(far.clone().sub(ankle).setLength(.20)), ends = [-1, 1].map((s) => low.clone().add(new Vector3(s * .062, 0, 0)));
      under(...ends); a(ends[0], knot); b(ends[1], knot); run(knot, far);
    }
  });
}

// A rope that hangs straight, thick enough to climb.
export function hangingRope(fig, { at: [x, z], from = 3.2, to = .06, radius = .017 }) {
  const all = new THREE.Group();
  twisted(all, radius)(new Vector3(x, to, z), new Vector3(x, from, z));
  return shown(fig, all);
}
// A thick rope through points that move.
const hemp = () => new THREE.MeshStandardMaterial({ color: '#8d8069', roughness: .95, envMapIntensity: .35 });
const twisted = (group, radius) => link(group, radius, hemp());
export function ropeThrough(fig, { lines, count, points, radius = .017 }) {
  const all = new THREE.Group(), cord = hemp(), parts = Array.from({ length: count }, () => ({ runs: Array.from({ length: points - 1 }, () => link(all, radius, cord)), knots: Array.from({ length: points }, () => solid(all, new THREE.SphereGeometry(radius, 14, 10), cord)) }));
  return shown(fig, all, (pose) => lines(pose).forEach((line, i) => { parts[i].runs.forEach((run, j) => run(line[j], line[j + 1])); parts[i].knots.forEach((knot, j) => knot.position.copy(line[j])); }));
}

// A loaded sled on two runners. `at(pose)`: its depth; the ropes go from its near end to the handles.
export function sled(fig, { at, near = 1, gap = .12, height = .160 }) {
  const all = new THREE.Group(), body = new THREE.Group(), frame = painted(), black = rubber(), cord = web();
  for (const side of [-1, 1]) {
    box(body, new RoundedBoxGeometry(.05, .045, .86, 3, .012), frame, side * .24, .0225, 0);
    for (const z of [-.30, .30]) box(body, new RoundedBoxGeometry(.045, .10, .045, 2, .008), frame, side * .24, .09, z);
  }
  box(body, new RoundedBoxGeometry(.56, .03, .62, 3, .010), frame, 0, .145, 0);
  const plate = lathe([[0, -.022], [.196, -.022], [.200, -.016], [.200, .016], [.196, .022], [0, .022]], 64);
  for (const i of [0, 1, 2]) { const part = solid(body, plate, black); part.position.y = .183 + i * .046; }
  const pole = solid(body, tube(.022, .36), chrome());
  pole.position.y = .30;
  all.add(body);
  const parts = [0, 1].map((side) => ({ side, run: link(all, .0060, cord), grip: link(all, .0150, black), a: link(all, .0050, cord), b: link(all, .0050, cord) }));
  return shown(fig, all, (pose) => {
    const z = at(pose);
    body.position.z = z;
    for (const { side, run, grip, a, b } of parts) {
      const far = new Vector3(side ? -gap : gap, height, z - near * .31), middle = handPoint(fig, side), ends = [-.060, .060].map((along) => handPoint(fig, side, along)), knot = middle.clone().add(far.clone().sub(middle).setLength(.13));
      grip(...ends); a(ends[0], knot); b(ends[1], knot); run(knot, far);
    }
  });
}

// A plate that lies on the floor.
const disc = (group, R, w = .019) => {
  lay(group, lathe([[.026, -w], [.052, -w], [.056, -w * .62], [R * .80, -w * .62], [R * .84, -w], [R * .985, -w], [R, -w * .8], [R, w * .8], [R * .985, w], [R * .84, w], [R * .80, w * .62], [.056, w * .62], [.052, w], [.026, w]], 72), rubber());
  lay(group, lathe([[.0255, -w], [.044, -w], [.046, -w * .9], [.046, w * .9], [.044, w], [.0255, w]], 40), chrome());
  return group;
};
export function floorPlate(fig, { at: [x, z], radius = .19 }) {
  const all = disc(new THREE.Group(), radius);
  all.rotation.z = Math.PI / 2;
  all.position.set(x, .019, z);
  return shown(fig, all);
}
// A plate in one hand, held by its rim: it hangs under the fingers, edge on. `two`: a pair pinched together.
export function rimPlate(fig, { sides = [0, 1], radius = .150, two = false }) {
  const all = new THREE.Group(), parts = sides.map((side) => { const one = new THREE.Group(); for (const x of two ? [-.013, .013] : [0]) { const d = disc(new THREE.Group(), radius, two ? .012 : .016); d.position.x = x; one.add(d); } all.add(one); return { side, one }; });
  return shown(fig, all, (pose) => { for (const { side, one } of parts) one.position.copy(handPoint(fig, side)).add(new Vector3(0, -radius - .004 - (pose.slip ?? 0), 0)); });
}
// A plate where the pose says: `pose.disc` = { at, facing } (which way its face looks).
export function freePlate(fig, { radius = .150 }) {
  const all = disc(new THREE.Group(), radius);
  return shown(fig, all, ({ disc: { at, facing } }) => { all.position.set(...at); all.quaternion.setFromUnitVectors(X, new Vector3(...facing).normalize()); });
}

// A bar that goes where the pose says, turned: `pose.free` = { at, along }.
export function turnedBar(fig) {
  const holder = new THREE.Group(), bar = barbell(fig, { parent: holder, at: [0, 0, 0] });
  fig.room.add(holder);
  return { ...bar, pose: ({ free }) => { holder.position.set(...free.at); holder.quaternion.setFromUnitVectors(X, new Vector3(...free.along).normalize()); } };
}
// Straps that go straight up from a bar on the back.
export function barStraps(fig, { at: [, y, z], x = .44, top = 3 }) {
  const all = new THREE.Group(), cloth = web(), runs = [-1, 1].map((side) => [side, link(all, .011, cloth), solid(all, new THREE.TorusGeometry(.024, .008, 10, 28), cloth)]);
  return shown(fig, all, () => { for (const [side, run, loop] of runs) { const on = bodyPoint(fig, 'chest', [side * x, y, z]); loop.position.copy(on); loop.rotation.y = Math.PI / 2; run(on.clone().add(new Vector3(0, .02, 0)), new Vector3(on.x, top, on.z)); } });
}

// A long dumbbell on the floor, to stand on its handle. `pose.roll`: how far it has rolled.
export const ROLLER = .062;
export function floorDumbbell(fig, { z, half = .17 }) {
  const all = new THREE.Group(), black = rubber(), steel = chrome(), R = ROLLER - .004;
  lay(all, tube(.0165, half * 2), gripped(16, 40));
  for (const end of [-1, 1]) { lay(all, lathe([[0, -.034], [R * .94, -.034], [R, -.026], [R, .026], [R * .94, .034], [0, .034]], 48), black, end * (half + .034), end); lay(all, lathe([[0, .0345], [.022, .0345], [.022, .036], [0, .036]], 32), steel, end * (half + .034), end); }
  return shown(fig, all, (pose) => { all.position.set(0, R, z + (pose.roll ?? 0)); all.rotation.x = (pose.roll ?? 0) / R; });
}
// A board on a rocker: `pose.tip` degrees down towards the left.
export function balanceBoard(fig, { top, width = .72 }) {
  const all = new THREE.Group(), deck = new THREE.Group();
  box(deck, new RoundedBoxGeometry(width, .024, .34, 3, .010), new THREE.MeshStandardMaterial({ color: '#a08d70', roughness: .7 }), 0, -.012, 0);
  box(deck, new RoundedBoxGeometry(width - .05, .004, .30, 2, .002), rubber(), 0, .001, 0);
  const rocker = solid(all, new THREE.CylinderGeometry(top / 2 - .012, top / 2 - .012, .30, 48), rubber());
  rocker.rotation.x = Math.PI / 2;
  rocker.position.y = top / 2 - .012;
  deck.position.y = top;
  all.add(deck);
  all.position.z = .055;
  return shown(fig, all, (pose) => { deck.rotation.z = -(pose.tip ?? 0) * Math.PI / 180; });
}
// A towel (or a rope) from both hands to a point behind.
export function towel(fig, { to }) {
  const all = new THREE.Group(), cloth = new THREE.MeshStandardMaterial({ color: '#cfd6de', roughness: .95 }), run = link(all, .017, cloth), knot = link(all, .021, cloth);
  return shown(fig, all, (pose) => { const on = handPoint(fig, 0).add(handPoint(fig, 1)).multiplyScalar(.5), up = handPoint(fig, 0, .06).sub(handPoint(fig, 0, -.06)).normalize(); knot(on.clone().addScaledVector(up, -.075), on.clone().addScaledVector(up, .075)); run(on.clone().addScaledVector(up, -.070), new Vector3(...(typeof to === 'function' ? to(pose) : to))); });
}
// A stick that winds up a cord with a weight: `pose.wound`, metres already on it.
export function wristRoller(fig, { length = .80, half = .24 }) {
  const all = new THREE.Group(), stick = new THREE.Group(), cord = link(all, .0045, web()), weight = disc(new THREE.Group(), .100, .015), coil = solid(stick, new THREE.CylinderGeometry(1, 1, .055, 32), web());
  lay(stick, tube(.0170, half * 2), gripped(16, 60));
  coil.rotation.z = Math.PI / 2;
  all.add(stick, weight);
  weight.rotation.y = Math.PI / 2;
  return shown(fig, all, (pose) => {
    const middle = handPoint(fig, 0).add(handPoint(fig, 1)).multiplyScalar(.5), left = length - pose.wound, r = .019 + pose.wound * .022, low = middle.clone().add(new Vector3(0, -left, r));
    stick.position.copy(middle);
    stick.rotation.x = -pose.wound / .03;
    coil.scale.set(r, 1, r);
    cord(middle.clone().add(new Vector3(0, 0, r)), low);
    weight.position.copy(low).add(new Vector3(0, -.075, 0));
  });
}
// Boards one over the other on the chest.
export function chestBoards(fig, { at: [y, z], count = 2, lean = 0 }) {
  const all = new THREE.Group(), wood = new THREE.MeshStandardMaterial({ color: '#b39a75', roughness: .8 });
  for (let i = 0; i < count; i++) box(all, new RoundedBoxGeometry(.105, .30, .036, 2, .005), wood, 0, 0, i * .037 + .018);
  all.position.set(0, y, z);
  all.rotation.x = -lean * Math.PI / 180;
  fig.chest.add(all);
  return { show: shownWith(all) };
}

// Two short bars along the body that roll aside: `pose.roll` = how far each one is from the middle.
export const FLY_BAR = .115;
export function rollingBars(fig, { z, length = 1.10 }) {
  const all = new THREE.Group(), black = rubber(), R = FLY_BAR;
  const parts = [1, -1].map((side) => {
    const bar = new THREE.Group();
    lay(bar, tube(.0140, length), gripped(16, 120));
    for (const end of [-1, 1]) for (const i of [0, 1]) lay(bar, lathe([[.014, -.014], [R * .96, -.014], [R, -.008], [R, .008], [R * .96, .014], [.014, .014]], 56), black, end * (length / 2 - .06 - i * .030), end);
    const turned = new THREE.Group();
    turned.rotation.y = Math.PI / 2;
    turned.add(bar);
    all.add(turned);
    return { side, bar, turned };
  });
  return shown(fig, all, ({ roll }) => { for (const { side, bar, turned } of parts) { turned.position.set(side * roll, R, z); bar.rotation.x = side * roll / R; } });
}
// A heavy dumbbell standing on one end, to press on.
export const UPRIGHT = .29;
export function uprightDumbbell(fig, { z }) {
  const all = new THREE.Group(), black = rubber();
  const end = lathe([[0, -.048], [.078, -.048], [.084, -.040], [.084, .040], [.078, .048], [0, .048]], 48);
  for (const y of [.048, UPRIGHT - .048]) solid(all, end, black).position.y = y;
  solid(all, tube(.0165, UPRIGHT - .15), gripped(16, 40)).position.y = UPRIGHT / 2;
  all.position.z = z;
  return shown(fig, all);
}
// A folded cloth under a heel, which slides with it.
export function heelCloth(fig, { side = 0 } = {}) {
  const all = new THREE.Group();
  box(all, new RoundedBoxGeometry(.17, .014, .20, 3, .006), new THREE.MeshStandardMaterial({ color: '#cfd6de', roughness: .95 }), 0, .007, 0);
  return shown(fig, all, () => { const { x, z } = fig.ankles[side]; all.position.set(x, 0, z); });
}
// A cable that goes over the right shoulder as much as the pose says (`pose.over`), to a rope in both hands.
export function shoulderCable(fig, { pulley }) {
  const all = new THREE.Group(), from = new Vector3(...pulley), black = rubber(), runs = [link(all, .0045, black), link(all, .0125, web()), link(all, .0135, web())], joint = solid(all, new THREE.SphereGeometry(.0125, 20, 14), web());
  return shown(fig, all, ({ over }) => {
    const hands = handPoint(fig, 0).add(handPoint(fig, 1)).multiplyScalar(.5), way = hands.clone().sub(from), straight = from.clone().addScaledVector(way, Math.max(.4, 1 - .30 / way.length()));
    const middle = straight.lerp(bodyPoint(fig, 'chest', [-.135, 1.475, -.010]), over), ahead = hands.clone().sub(middle).normalize();
    runs[0](from, middle); runs[1](middle, hands); runs[2](hands, hands.clone().addScaledVector(ahead, .10)); joint.position.copy(middle);
  });
}
