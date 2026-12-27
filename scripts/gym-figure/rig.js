// The figure's skeleton: turns a pose into how much each joint rotates. Limbs reach a point on their own (feet on the
// floor, hands on a bar). Only maths, so the tests can check it without a browser.
import { Euler, Matrix4, Quaternion, Vector2, Vector3, Vector4 } from 'three';

const DEG = Math.PI / 180;
// From the ankle to the tip of the toes.
const TOES = .17;
// Where the toes bend, from under the ankle: up and ahead.
const BALL = [.020, .112];
const X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1), DOWN = new Vector3(0, -1, 0);
const vec = (a) => new Vector3(...a);
// The model is the left side; the right one is its reflection.
const mirrorV = (v) => new Vector3(-v.x, v.y, v.z);
const mirrorQ = (q) => new Quaternion(q.x, -q.y, -q.z, q.w);
const turn = (axis, degrees) => new Quaternion().setFromAxisAngle(axis, degrees * DEG);
const angle = (q) => 2 * Math.acos(Math.min(1, Math.abs(q.w))) / DEG;
const move = (v) => new Matrix4().makeTranslation(v.x, v.y, v.z);
const turnAbout = (pivot, q) => move(pivot).multiply(new Matrix4().makeRotationFromQuaternion(q)).multiply(move(pivot.clone().negate()));

// As axis + angle, which the shader can apply in fractions.
function axisAngle(q, out) {
  const sign = q.w < 0 ? -1 : 1, w = Math.min(1, q.w * sign), s = Math.sqrt(1 - w * w);
  return s < 1e-5 ? out.set(1, 0, 0, 0) : out.set(q.x * sign / s, q.y * sign / s, q.z * sign / s, 2 * Math.acos(w));
}

// The part of a rotation that goes around an axis.
function twistAround(q, axis) {
  const t = q.x * axis.x + q.y * axis.y + q.z * axis.z;
  return new Quaternion(axis.x * t, axis.y * t, axis.z * t, q.w).normalize();
}

// Two-bone reach: how much the middle joint bends (degrees, around `axis`) and how the first one turns so that `end`
// lands on `target` with the middle joint towards `pole`.
// `least`: a limb stretched past straight no longer knows which way its middle joint faces.
function reach(first, mid, end, axis, target, pole, least = 0) {
  const a = mid.clone().sub(first), b = end.clone().sub(mid), to = target.clone().sub(first);
  let low = least, high = 160;
  for (let i = 0; i < 26; i++) {
    const middle = (low + high) / 2;
    if (a.clone().add(b.clone().applyQuaternion(turn(axis, middle))).length() > to.length()) low = middle; else high = middle;
  }
  const bend = (low + high) / 2, qMid = turn(axis, bend);
  const straight = a.clone().add(b.clone().applyQuaternion(qMid)).normalize(), aim = to.clone().normalize();
  const swing = new Quaternion().setFromUnitVectors(straight, aim);
  const across = (v) => v.addScaledVector(aim, -v.dot(aim)).normalize();
  const now = across(a.clone().applyQuaternion(swing)), goal = across(pole.clone());
  const roll = Math.atan2(aim.dot(now.clone().cross(goal)), now.dot(goal));
  return { bend, qMid, qFirst: new Quaternion().setFromAxisAngle(aim, roll).multiply(swing) };
}

// `meta` is model/figure.json.
export function createRig(meta) {
  const J = Object.fromEntries(Object.entries(meta.joints).map(([name, at]) => [name, vec(at)]));
  // Four joints per limb, from the tip inwards. Limbs: arms (left, right), legs (left, right).
  const armJoints = [J.wrist, J.wrist, J.elbow, J.shoulder], legJoints = [J.ankle, J.knee, J.hip, J.hip];
  const hinge = vec(meta.hinge), fore = vec(meta.fore), grip = vec(meta.grip), across = vec(meta.across);
  const upperArm = J.elbow.clone().sub(J.shoulder).normalize();
  const pelvis = new Vector3(0, J.hip.y, J.hip.z);
  // The hand's own axes: along the handle, towards the fingers, out of the palm.
  const fingers = vec(meta.palm).cross(across).negate().normalize();
  const handAxes = new Matrix4().makeBasis(across, fingers, across.clone().cross(fingers));

  const still = () => new Vector4(1, 0, 0, 0);
  const turns = Array.from({ length: 16 }, still), rolls = [still(), still()], trunk = [still(), still()];
  const root = new Matrix4(), chest = new Matrix4(), held = [new Matrix4(), new Matrix4()];
  // One per side, like the ankles and the knees (points of the room).
  const shape = { bulge: [new Vector2(), new Vector2()], girdle: [new Vector3(), new Vector3()], breath: 0, heat: 0 };
  const ankles = [new Vector3(), new Vector3()], knees = [new Vector3(), new Vector3()];
  const ball = [J.ankle.x, BALL[0], J.ankle.z + BALL[1]], toes = [0, 0];
  // What the left side does, with the right one in `right`.
  const info = {};

  const setLimb = (limb, side, joints) => joints.forEach((q, j) => axisAngle(side ? mirrorQ(q) : q, turns[limb * 4 + j]));

  // Overhand grip: thumbs inwards. `tip` leans the fingers from straight up towards the front, `lean` out to the side
  // (degrees); `spin` turns the palm: 90 facing the other hand, 180 underhand.
  const barHand = ({ tip = 0, spin = 0, lean = 0 }) => {
    const side = Math.cos(lean * DEG), up = new Vector3(Math.sin(lean * DEG), side * Math.cos(tip * DEG), side * Math.sin(tip * DEG));
    const along = new Vector3(-1, 0, 0).addScaledVector(up, up.x).normalize().applyAxisAngle(up, -spin * DEG);
    return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(along, up, along.clone().cross(up)).multiply(handAxes.clone().transpose()));
  };

  // Turns of the arm's four joints for a hand and the point it holds, both on the resting body.
  function armTo(hand, at, pole, girdle, told) {
    const wrist = at.clone().sub(grip.clone().sub(J.wrist).applyQuaternion(hand));
    const { bend, qMid, qFirst } = reach(J.shoulder, J.elbow, J.wrist, hinge.clone().negate(), wrist.sub(girdle), vec(pole));
    const rest = qFirst.clone().multiply(qMid).invert().multiply(hand);
    const twist = twistAround(rest, fore), bendHand = twist.clone().invert().multiply(rest);
    Object.assign(told, { elbow: bend, wrist: angle(bendHand), forearmTwist: angle(twist), shoulder: angle(qFirst) });
    return [bendHand, twist, qMid, qFirst];
  }

  // Every limb is worked out as a left one. For the right side the room is reflected first, and the turns at the end.
  const reflect = new Matrix4().makeScale(-1, 1, 1);
  const roomOf = (side) => (side ? reflect.clone().multiply(root).multiply(reflect) : root.clone());

  function poseArm(side, arm, girdle, told) {
    let joints;
    if (arm.world) {
      // The bar stands in the room: brought to the resting body, whatever the body is doing.
      const { at, width, pole } = arm.world, trunkOf = side ? reflect.clone().multiply(chest).multiply(reflect) : chest, back = roomOf(side).multiply(trunkOf).invert();
      const hand = new Quaternion().setFromRotationMatrix(back).multiply(barHand(arm.world));
      joints = armTo(hand, new Vector3(width + (side ? -at[0] : at[0]), at[1], at[2]).applyMatrix4(back), pole, girdle, told);
    } else if (arm.bar) {
      joints = armTo(barHand(arm.bar), new Vector3(arm.bar.width, arm.bar.at[1], arm.bar.at[2]), arm.bar.pole, girdle, told);
    } else {
      // `twist` turns the palm, from facing forwards towards the body.
      const { elbow = 0, raise = 0, out = 0, wrist = 0, twist = 0 } = arm;
      joints = [turn(hinge, -wrist), turn(fore, twist), turn(hinge, -elbow), new Quaternion().setFromEuler(new Euler(-raise * DEG, 0, out * DEG))];
      Object.assign(told, { elbow });
    }
    const points = upperArm.clone().applyQuaternion(joints[3]);
    // `upperArm`: away from hanging down the side; `sweep`: from straight ahead of the chest out to the side.
    Object.assign(told, { upperArm: points.angleTo(DOWN) / DEG, sweep: Math.atan2(points.x, points.z) / DEG });
    // The first joint splits in two: a roll around the upper arm, shared out along it, and the swing of the whole arm.
    const roll = twistAround(joints[3], upperArm);
    axisAngle(side ? mirrorQ(roll) : roll, rolls[side]);
    setLimb(side, side, [joints[0], joints[1], joints[2], joints[3].clone().multiply(roll.clone().invert())]);
    const m = new Matrix4();
    joints.forEach((q, j) => m.premultiply(side ? turnAbout(mirrorV(armJoints[j]), mirrorQ(q)) : turnAbout(armJoints[j], q)));
    held[side].copy(chest).multiply(m.premultiply(move(side ? mirrorV(girdle) : girdle)));
  }

  function poseLeg(side, foot, leg, tilt, told) {
    const room = roomOf(side);
    let joints = Array.from({ length: 4 }, () => new Quaternion());
    toes[side] = -(foot?.ball ? foot.heel ?? 0 : leg?.toe ?? 0) * DEG;
    if (foot) {
      // Feet stay where they are put, whatever the body does: flat, or up on the toes by `heel` degrees. `y`: height of
      // what they stand on. With `ball`, the toes stay flat and the foot turns over the ball.
      const back = tilt.clone().invert(), raised = turn(X, foot.heel ?? 0);
      const [up, ahead] = foot.ball ? BALL : [0, TOES];
      const lift = new Vector3(0, J.ankle.y - up, -ahead).applyQuaternion(raised).add(new Vector3(0, up + (foot.y ?? 0), ahead));
      const ankle = new Vector3(foot.x, lift.y, foot.z + lift.z).applyMatrix4(room.clone().invert());
      const pole = (foot.pole ? vec(foot.pole) : new Vector3(Math.sin(foot.knees * DEG), 0, Math.cos(foot.knees * DEG))).applyQuaternion(back);
      const { bend, qMid, qFirst } = reach(J.hip, J.knee, J.ankle, X, ankle, pole, 4);
      const sole = back.clone().multiply(turn(Y, foot.toes)).multiply(raised);
      joints = [qFirst.clone().multiply(qMid).invert().multiply(sole), qMid, qFirst, new Quaternion()];
      Object.assign(told, { knee: bend, hip: angle(qFirst) });
    } else if (leg?.at) {
      // The ankle at a point of the room and the knee towards `pole`; the foot goes along with the shin.
      const ankle = vec(leg.at).applyMatrix4(room.clone().invert());
      const { bend, qMid, qFirst } = reach(J.hip, J.knee, J.ankle, X, ankle, vec(leg.pole).applyQuaternion(tilt.clone().invert()), 2);
      joints = [turn(X, leg.ankle ?? 0), qMid, qFirst, new Quaternion()];
      Object.assign(told, { knee: bend, hip: angle(qFirst) });
    } else if (leg) {
      const { hip = 0, knee = 0, ankle = 0, out = 0, roll = 0 } = leg;
      joints = [turn(X, ankle), turn(X, knee), new Quaternion().setFromEuler(new Euler(-hip * DEG, 0, out * DEG)).multiply(turn(Y, roll)), new Quaternion()];
      Object.assign(told, { knee, hip });
    }
    const thigh = J.knee.clone().sub(J.hip).applyQuaternion(joints[2]).add(J.hip);
    const end = J.ankle.clone().sub(J.knee).applyQuaternion(joints[1]).applyQuaternion(joints[2]).add(thigh).applyMatrix4(room);
    const knee = thigh.applyMatrix4(room);
    // `shin`: how far it leans forwards.
    told.shin = Math.atan2(knee.z - end.z, knee.y - end.y) / DEG;
    ankles[side].copy(side ? mirrorV(end) : end);
    knees[side].copy(side ? mirrorV(knee) : knee);
    setLimb(2 + side, side, joints);
  }

  return {
    J, grip, across, palm: vec(meta.palm), root, chest, held, turns, rolls, trunk, shape, info, ankles, knees, ball, toes,
    pivots: [...armJoints, ...armJoints.map(mirrorV), ...legJoints, ...legJoints.map(mirrorV)],
    trunkPivots: [J.spine, J.neck],
    // Both sides mirror each other, unless `arm`, `foot`, `leg`, `girdle`, `bulge` or `thigh` come as a pair [left, right],
    // each one written as if it were the left. Angles in degrees, distances in metres.
    // `body` puts the hips at a point of the room, lying or hanging (pitch −90: face up), instead of `move` and `tilt`.
    // Arms: free angles, a `bar` fixed to the body or a bar in the room (`world`); its `pole` is where the elbow points.
    // Legs: `foot` on the floor (`pole`: where the knee points, in the room, when `knees` is not enough), the ankle at a
    // point of the room (`leg.at`, with its `pole` and the bend of its `ankle`) or free angles (`leg`; its `toe` bends the toes up and its `roll` turns the thigh about
    // itself, bringing the foot across).
    // To the left, when positive: `body.roll` lays the body on that side and `body.turn` faces it that way; `bend` and
    // `twist` do the same from the waist up, and `headBend` and `look` only with the head.
    pose({ body = null, move: shift = [0, 0, 0], tilt = 0, spine = 0, bend = 0, twist = 0, neck = 0, look = 0, headBend = 0, arm = {}, foot = null, leg = null, bulge = 0, thigh = 0, girdle = [0, 0, 0], breath = 0, heat = 0 }) {
      if (body) { shift = vec(body.at).sub(pelvis).toArray(); tilt = body.pitch; }
      const qTilt = turn(Y, body?.turn ?? 0).multiply(turn(X, tilt)).multiply(turn(Z, -(body?.roll ?? 0)));
      const qSpine = turn(X, spine).multiply(turn(Z, -bend)).multiply(turn(Y, twist));
      root.makeTranslation(...shift).multiply(turnAbout(pelvis, qTilt));
      chest.copy(turnAbout(J.spine, qSpine));
      axisAngle(qSpine, trunk[0]);
      axisAngle(turn(X, neck).multiply(turn(Z, -headBend)).multiply(turn(Y, look)), trunk[1]);
      Object.assign(shape, { breath, heat });
      Object.assign(info, { trunk: tilt + spine, bend, twist });
      info.right = {};
      for (const side of [0, 1]) {
        const own = (value) => (Array.isArray(value) ? value[side] : value), told = side ? info.right : info;
        const shoulder = vec(Array.isArray(girdle[0]) ? girdle[side] : girdle);
        shape.bulge[side].set(own(bulge) * .009, own(thigh) * .007);
        shape.girdle[side].copy(shoulder);
        poseArm(side, own(arm), shoulder, told);
        poseLeg(side, own(foot), own(leg), side ? mirrorQ(qTilt) : qTilt, told);
      }
    },
  };
}
