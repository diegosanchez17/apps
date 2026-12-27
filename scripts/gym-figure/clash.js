// How deep one part of the body goes into another in a pose. Each part is taken as rigid, with the outline it has at rest
// around its bone; neighbours that share a joint are left out, since there the skin folds.
import { Matrix4, Quaternion, Vector3 } from 'three';

const SLICES = 44, SECTORS = 40;
const NEXT = {
  hand: ['fore'], fore: ['hand', 'upper'], upper: ['fore', 'chest'], foot: ['shin'], shin: ['foot', 'thigh'], thigh: ['shin', 'belly'], chest: ['upper', 'belly', 'head'], belly: ['thigh', 'chest'], head: ['chest'],
};
const kind = (part) => part.replace(/[LR]$/, ''), side = (part) => part.match(/[LR]$/)?.[0] ?? '';
const joined = (a, b) => NEXT[kind(a)].includes(kind(b)) && (!side(a) || !side(b) || side(a) === side(b));

const turnAbout = (pivot, v, share = 1) => new Matrix4().makeTranslation(pivot).multiply(new Matrix4().makeRotationFromQuaternion(new Quaternion().setFromAxisAngle(new Vector3(v.x, v.y, v.z).normalize(), v.w * share))).multiply(new Matrix4().makeTranslation(pivot.clone().negate()));

// `stride`: one of every so many points is looked at.
export function createClash(meta, bin, stride = 7) {
  const read = (Type, name) => new Type(bin.buffer.slice(bin.byteOffset + meta.attrs[name][0], bin.byteOffset + meta.attrs[name][0] + meta.attrs[name][1] * Type.BYTES_PER_ELEMENT));
  const at = read(Int16Array, 'position'), tone = read(Uint8Array, 'tone'), follow = read(Uint8Array, 'follow'), index = read(Uint32Array, 'index');
  const J = Object.fromEntries(Object.entries(meta.joints).map(([name, v]) => [name, new Vector3(...v)]));
  const flip = (v) => new Vector3(-v.x, v.y, v.z);
  // Only what is drawn with the hands open.
  const drawn = new Uint8Array(at.length / 3);
  for (let i = meta.hands.open[0]; i < meta.hands.open[0] + meta.hands.open[1]; i++) drawn[index[i]] = 1;

  const partOf = (i) => {
    const id = tone[i * 4 + 2], limb = id % 4, w = (j) => follow[i * 4 + j] / 255, LR = limb % 2 ? 'R' : 'L', y = at[i * 3 + 1] / 10000;
    if (id < 4 && limb < 2) { if (w(0) > .5) return `hand${LR}`; if (w(2) > .5) return `fore${LR}`; if (w(3) > .6) return `upper${LR}`; }
    if (id < 4 && limb > 1) { if (w(0) > .5) return `foot${LR}`; if (w(1) > .5) return `shin${LR}`; if (w(2) > .6) return `thigh${LR}`; }
    return y > meta.joints.neck[1] + .03 ? 'head' : y > meta.joints.spine[1] ? 'chest' : 'belly';
  };
  const middle = new Vector3(0, 0, -.01);
  const BONES = { hand: [J.wrist, new Vector3(...meta.grip)], fore: [J.elbow, J.wrist], upper: [J.shoulder, J.elbow], thigh: [J.hip, J.knee], shin: [J.knee, J.ankle], foot: [new Vector3(J.ankle.x, .035, -.05), new Vector3(J.ankle.x, .035, .17)],
    chest: [new Vector3(0, 1.06, middle.z), new Vector3(0, 1.45, middle.z)], belly: [new Vector3(0, .85, middle.z), new Vector3(0, 1.06, middle.z)], head: [new Vector3(0, 1.5, 0), new Vector3(0, 1.75, 0)] };
  const parts = {};
  for (let i = 0; i < drawn.length; i++) {
    if (!drawn[i]) continue;
    const name = partOf(i);
    (parts[name] ??= { points: [] }).points.push(new Vector3(at[i * 3] / 10000, at[i * 3 + 1] / 10000, at[i * 3 + 2] / 10000));
  }
  for (const [name, part] of Object.entries(parts)) {
    const [a, b] = BONES[kind(name)].map((v) => (side(name) === 'R' ? flip(v) : v)), axis = b.clone().sub(a).normalize();
    const u = new Vector3(Math.abs(axis.x) > .8 ? 0 : 1, 0, Math.abs(axis.x) > .8 ? 1 : 0).addScaledVector(axis, -(Math.abs(axis.x) > .8 ? axis.z : axis.x)).normalize(), v = axis.clone().cross(u);
    const local = (p) => { const q = p.clone().sub(a), h = q.dot(axis), x = q.dot(u), y = q.dot(v); return { h, r: Math.hypot(x, y), turn: Math.floor((Math.atan2(y, x) / Math.PI + 1) / 2 * SECTORS) % SECTORS }; };
    const all = part.points.map(local), low = Math.min(...all.slice(0, 9e4).map(({ h }) => h)), high = Math.max(...all.slice(0, 9e4).map(({ h }) => h));
    const edge = new Float32Array(SLICES * SECTORS);
    for (const { h, r, turn } of all) { const cell = Math.min(SLICES - 1, Math.max(0, Math.floor((h - low) / (high - low) * SLICES))) * SECTORS + turn; edge[cell] = Math.max(edge[cell], r); }
    part.depth = (p) => { const { h, r, turn } = local(p); if (h <= low || h >= high) return -.05; return Math.min(edge[Math.floor((h - low) / (high - low) * SLICES) * SECTORS + turn] - r, h - low, high - h); };
    part.points = part.points.filter((_, i) => i % stride === 0);
  }

  const placed = (rig) => {
    const places = { belly: rig.root.clone(), chest: rig.root.clone().multiply(rig.chest) };
    places.head = places.chest.clone().multiply(turnAbout(rig.trunkPivots[1], rig.trunk[1]));
    for (const s of [0, 1]) {
      const LR = s ? 'R' : 'L', joint = (limb, j, share) => turnAbout(rig.pivots[limb * 4 + j], rig.turns[limb * 4 + j], share), girdle = rig.shape.girdle[s];
      places[`upper${LR}`] = places.chest.clone().multiply(new Matrix4().makeTranslation(s ? -girdle.x : girdle.x, girdle.y, girdle.z)).multiply(joint(s, 3)).multiply(turnAbout(rig.pivots[s * 4 + 3], rig.rolls[s], .7));
      const whole = places.chest.clone().multiply(new Matrix4().makeTranslation(s ? -girdle.x : girdle.x, girdle.y, girdle.z)).multiply(joint(s, 3)).multiply(turnAbout(rig.pivots[s * 4 + 3], rig.rolls[s]));
      places[`fore${LR}`] = whole.clone().multiply(joint(s, 2)).multiply(joint(s, 1, .5));
      places[`hand${LR}`] = whole.clone().multiply(joint(s, 2)).multiply(joint(s, 1)).multiply(joint(s, 0));
      places[`thigh${LR}`] = rig.root.clone().multiply(joint(2 + s, 3)).multiply(joint(2 + s, 2));
      places[`shin${LR}`] = places[`thigh${LR}`].clone().multiply(joint(2 + s, 1));
      places[`foot${LR}`] = places[`shin${LR}`].clone().multiply(joint(2 + s, 0));
    }
    return places;
  };

  // How far `a` is into `b`, below zero when they do not touch (up to 5 cm).
  const touch = (places, a, b) => {
    const back = places[b].clone().invert().multiply(places[a]), to = new Vector3();
    return parts[a].points.reduce((most, p) => Math.max(most, parts[b].depth(to.copy(p).applyMatrix4(back))), -.05);
  };

  // Of the pose the rig is in: [part, part it goes into, metres deep, point of the room], the deepest first. `floor`: also under it.
  const clash = (rig) => {
    const places = placed(rig), found = [];
    for (const [a, part] of Object.entries(parts)) {
      const room = part.points.map((p) => p.clone().applyMatrix4(places[a]));
      const under = room.reduce((low, p) => (p.y < low.y ? p : low));
      if (under.y < -.004) found.push([a, 'floor', -under.y, under]);
      for (const [b, other] of Object.entries(parts)) {
        if (a === b || joined(a, b)) continue;
        const back = places[b].clone().invert(), to = new Vector3();
        let most = 0, where;
        for (const p of room) { const depth = other.depth(to.copy(p).applyMatrix4(back)); if (depth > most) { most = depth; where = p; } }
        if (most > .004) found.push([a, b, most, where]);
      }
    }
    return found.sort((x, y) => y[2] - x[2]);
  };
  return Object.assign(clash, { placed, touch, joined, names: Object.keys(parts), parts });
}
