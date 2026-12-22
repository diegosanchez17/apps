// Builds model/figure.bin + figure.json: one light mesh with skin on head, hands and feet, and how much each joint moves each vertex.
import { writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { loadPieces, skin } from './lib.mjs';
import { makeHand } from './hand.mjs';
import { makeHead } from './head.mjs';
const V = (a) => new THREE.Vector3(...a); const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const P = await loadPieces(); const by = (n) => P.find((p) => p.name === n);
const end = (p, top, f = .22) => { const L = p.max[1] - p.min[1]; const s = V([0, 0, 0]); let n = 0; for (let i = 0; i < p.pos.length; i += 3) if (top ? p.pos[i + 1] > p.max[1] - L * f : p.pos[i + 1] < p.min[1] + L * f) { s.add(V([p.pos[i], p.pos[i + 1], p.pos[i + 2]])); n++; } return s.multiplyScalar(1 / n); };

const { hand, open: openHand, grip, across, palm, down } = makeHand(by, end);

// ---- Head and feet ----
const lum = (p) => ({ pos: p.pos, idx: p.idx });
const isHead = (p) => p.min[1] > 1.475 && !/cervical|Atlas|Axis|vertebra/.test(p.name);
const headParts = P.filter((p) => p.max[1] > 1.5);
const head = makeHead(P, isHead);
const isFoot = (p) => p.max[1] < .13;
const footParts = P.filter((p) => p.side !== 'right' && p.min[1] < .1 && p.min[0] > 0);
const foot = skin(footParts.map(lum), { h: .0024, grow: .012, shrink: .0085, blur: 8, keep: (x, y) => y < .105 });
console.log('skin vertices: hand', hand.pos.length / 3, 'head', head.pos.length / 3, 'foot', foot.pos.length / 3);

// ---- Body: outer muscles plus the few deep ones and bones that show ----
const BONES = /clavicle|scapula|humerus|radius|ulna|patella|tibia|fibula|femur|hip bone|sacrum|sternum|Manubrium|Xiphoid|seventh costal/i;
const DEEP = /flexor digitorum longus|flexor digitorum profundus|flexor hallucis longus|flexor pollicis longus|gluteus minimus|iliacus|iliocostalis lumborum|internal oblique|longissimus thoracis|obturator internus|piriformis|plantaris|popliteus|pronator quadratus|psoas major|scalenus|semispinalis capitis|tibialis posterior|transversus abdominis|biceps femoris|supinator|extensor indicis|intercostal|subscapularis|supraspinatus|levator|splenius|rhomboid/i;
// Deep in the armpit, it only shows by poking through when the arm goes up.
const LEFT_OUT = /coracobrachialis/i;
const body = P.filter((p) => { if (LEFT_OUT.test(p.name) || isHead(p) || isFoot(p) || (Math.abs(p.min[0]) > .2 && Math.abs(p.max[0]) > .2 && p.max[1] < .9)) return false; if (p.layer === 'skeleton') return BONES.test(p.name) && !/metacarpal|metatarsal/.test(p.name); return p.layer === 'superficial muscles' || DEEP.test(p.name); });

// ---- Joints (left side, metres) and how much each vertex follows them ----
const J = { shoulder: [.1659, 1.3984, -.0006], elbow: [.2093, 1.1215, -.0112], wrist: [.2475, .885, .036], hip: [.080, .893, -.001], knee: [.075, .470, -.004], ankle: [.070, .075, -.004], spine: [0, 1.06, -.035], neck: [0, 1.475, -.02] };
const elbow = V(J.elbow), shoulder = V(J.shoulder), wristJ = V(J.wrist);
const arm = elbow.clone().sub(shoulder).normalize(), fore = wristJ.clone().sub(elbow).normalize(), foreL = wristJ.distanceTo(elbow); const bis = arm.clone().add(fore).normalize();
let hinge = V([.2408, 1.1324, -.0186]).sub(V([.1777, 1.1265, -.0111])); hinge.addScaledVector(fore, -hinge.dot(fore)).normalize(); // Out along +x: turning by −angle lifts the forearm forward.
const side = (p) => p.side === 'right' ? [-p.max[0], -p.min[0]] : [p.min[0], p.max[0]];
const ARM = (p) => side(p)[1] > .2 && p.min[1] > .7 && p.max[1] < 1.45 && !/deltoid/.test(p.name);
const PELVIS = /hip bone|sacrum|coccyx/i, HIP = /glute|psoas|iliacus|piriformis|obturator|gemellus|quadratus femoris|tensor fasciae/i;
const LEG = (p) => !PELVIS.test(p.name) && (HIP.test(p.name) || p.max[1] < 1.05 && p.min[1] < .87 && side(p)[1] < .2);
const trunkOf = (y) => [smooth(1.02, 1.24, y), smooth(1.42, 1.53, y)];
const roll = (q, s) => s * smooth(-.02, .27, q.clone().sub(shoulder).dot(arm));
// Wide muscles that run from the trunk to the arm: each strand stays fixed at its origin and its other end goes with the
// arm, so it stretches straight instead of swinging out. `share`: how far along its strand a point is, 1 at the arm.
const ANCHORS = { chest: [.188, 1.342, .004], back: [.168, 1.338, -.012], shoulder: [.197, 1.262, -.005] };
const SHEETS = [
  { of: /pectoralis major/i, limb: 4, to: V(ANCHORS.chest), inner: .004, upper: 1.44, lower: .5 },
  { of: /latissimus|teres major/i, limb: 8, to: V(ANCHORS.back), inner: .004, upper: 1.6, lower: 1.0 },
];
const share = ({ to, inner, upper, lower }, q) => {
  const strand = q.clone().sub(to), d = strand.length(); if (d < 1e-4) return 1;
  strand.divideScalar(d);
  const left = Math.min(strand.x < 0 ? (inner - q.x) / strand.x : 9, strand.y > 0 ? (upper - q.y) / strand.y : 9, strand.y < 0 ? (lower - q.y) / strand.y : 9);
  return Math.min(1, Math.max(0, left / (d + left))) ** 2;
};
// x already on the left side → [limb: 0 arm, 2 leg], [wrist, twist, elbow, shoulder] or [ankle, knee, hip, –], [spine, neck, bulge]
const follow = (p, x, y, z) => {
  const n = p.name, q = V([x, y, z]);
  if (ARM(p)) {
    let e = 0, s = 1, bulge = 0; const f = q.clone().sub(elbow), t = f.dot(bis);
    if (/humerus$/i.test(n)) e = 0; else if (/ulna$|radius$/i.test(n)) e = 1;
    else if (/triceps|anconeus/i.test(n)) e = smooth(-.022, .012, t);
    else if (/biceps|brachialis/i.test(n)) { e = smooth(-.022, .04, t); const u = -f.dot(arm); bulge = smooth(.02, .085, u) * (1 - smooth(.10, .20, u)) * (/biceps/i.test(n) ? 1 : .5); }
    else e = smooth(-.045, .03, t);
    if (/biceps|triceps|coraco/i.test(n)) s = 1 - smooth(1.345, 1.405, y);
    const tw = Math.min(1, Math.max(0, (f.dot(fore) - .03) / (foreL - .05)));
    return [0, [0, tw, e, s], [1, 0, bulge, roll(q, s)]];
  }
  if (LEG(p)) {
    const back = 1 - smooth(-.055, .005, z), inner = 1 - smooth(.02, .075, x); const t = J.hip[1] - y;
    const c = .012 + .05 * back + .045 * inner * (1 - back * .5); let h = smooth(c - .10, c + .09, t), k, a = 1 - smooth(.06, .12, y);
    if (/femur$/i.test(n)) h = 1;
    k = /femur$/i.test(n) ? 0 : /tibia$|fibula$/i.test(n) ? 1 : /patella$/i.test(n) ? .5 : smooth(-.055, .055, J.knee[1] - y); if (/tibia$|fibula$/i.test(n)) a = 0;
    // The band at the side of the thigh swells with the muscle under it, which would come through it otherwise.
    const bulge = /vastus|rectus femoris|iliotibial/i.test(n) ? smooth(.52, .62, y) * (1 - smooth(.70, .84, y)) : 0;
    return [2, [a, k, h, 0], [/psoas/i.test(n) ? trunkOf(y)[0] : 0, 0, bulge]];
  }
  const sheet = SHEETS.find((kind) => kind.of.test(n));
  // The last number: it has to stay on top of what lies under it when the arm goes up.
  if (sheet) return [sheet.limb, [0, 0, 0, share(sheet, q)], [...trunkOf(y), 0, /latissimus|clavicular part/i.test(n) ? 1 : 0]];
  let s = 0, limb = 0;
  if (/deltoid/.test(n)) limb = 12, s = Math.min(1, Math.max(0, (q.sub(shoulder).dot(arm) + .02) / .135));
  else if (/teres minor|infraspinatus|supraspinatus|subscapularis/i.test(n)) s = smooth(.12, .185, x) * (1 - smooth(1.38, 1.42, y) * .5);
  const [sp, nk] = PELVIS.test(n) ? [0, 0] : trunkOf(y);
  return [limb, [0, 0, 0, s], [sp, nk, 0, /deltoid/.test(n) ? roll(V([x, y, z]), s) * .6 : 0]];
};
// Muscles hidden under a sheet are painted on the sheet above them, where it passes close enough. `near` and `far`:
// distance (metres) at which the colour is whole and gone; `low`, `high`: heights between which it fades out.
const UNDER = [
  { over: /external oblique/i, hidden: /rectus abdominis/i, near: .008, far: .0135 },
  { over: /latissimus|thoracolumbar fascia/i, hidden: /(iliocostalis lumborum|longissimus thoracis|quadratus lumborum)$/i, near: .022, far: .036, low: 1.12, high: 1.2 },
  { over: /trapezius/i, hidden: /rhomboid/i, near: .009, far: .016, low: 1.385, high: 1.415 },
];
const CELL = .01;
const cell = (x, y, z) => `${Math.floor(x / CELL)},${Math.floor(y / CELL)},${Math.floor(z / CELL)}`;
for (const u of UNDER) {
  u.pieces = P.filter((p) => u.hidden.test(p.name)); u.grid = new Map();
  for (const { pos: v } of u.pieces) for (let i = 0; i < v.length; i += 3) { const k = cell(v[i], v[i + 1], v[i + 2]); if (!u.grid.has(k)) u.grid.set(k, []); u.grid.get(k).push(v[i], v[i + 1], v[i + 2]); }
}
const underOf = (p) => UNDER.find((u) => u.over.test(p.name));
const beneath = (p) => {
  const u = underOf(p); if (!u) return null;
  const R = Math.ceil(u.far / CELL);
  return (i) => {
    const [x, y, z] = [p.pos[i * 3], p.pos[i * 3 + 1], p.pos[i * 3 + 2]];
    if (u.high && y > u.high) return 0;
    let d = 9;
    for (let a = -R; a <= R; a++) for (let c = -R; c <= R; c++) for (let e = -R; e <= R; e++) {
      const l = u.grid.get(cell(x + a * CELL, y + c * CELL, z + e * CELL));
      if (l) for (let j = 0; j < l.length; j += 3) d = Math.min(d, Math.hypot(l[j] - x, l[j + 1] - y, l[j + 2] - z));
    }
    return (1 - smooth(u.near, u.far, d)) * (u.high ? 1 - smooth(u.low, u.high, y) : 1);
  };
};
// Gym build: metres each belly grows outwards, fading to nothing at the tendons. Sheets over a muscle grow with it.
const GROW = [[/deltoid/i, .0065], [/pectoralis major/i, .0065], [/biceps brachii/i, .0050], [/brachialis|coraco/i, .0025], [/triceps/i, .0065], [/brachioradialis|extensor carpi radialis/i, .0035], [/trapezius/i, .0040], [/latissimus|teres major/i, .0060], [/infraspinatus|teres minor|rhomboid/i, .0030], [/gluteus maximus/i, .0045], [/gluteus medius|tensor fasciae/i, .0050], [/vastus|rectus femoris/i, .0070], [/iliotibial/i, .0072], [/sartorius|gracilis/i, .0045], [/biceps femoris|semitend|semimemb/i, .0055], [/adductor|pectineus/i, .0030], [/gastrocnemius/i, .0055], [/soleus|tibialis anterior|fibularis|peroneus/i, .0035], [/external oblique/i, .0012], [/flexor|extensor|pronator|palmaris/i, .0018], [/serratus anterior/i, .0025]];
const growOf = (n) => (GROW.find(([t]) => t.test(n)) || [0, 0])[1];
// Fibres: along each one the pattern hardly changes, across them it does. Fans meet at a point; the rest run parallel (a point far away).
const FAN = [[/deltoid/i, [.197, 1.262, -.005]], [/pectoralis major/i, [.188, 1.342, .004]], [/latissimus/i, [.168, 1.338, -.012]], [/Descending part.*trapezius/i, [.155, 1.415, -.020]], [/Ascending part.*trapezius/i, [.075, 1.395, -.080]], [/gluteus medius|gluteus minimus/i, [.138, .865, -.012]]];
const ALONG = [[/gluteus maximus/i, [.62, -.74, .26]], [/external oblique/i, [-.55, -.80, .20]], [/Transverse part.*trapezius/i, [1, .05, .15]]];
const fibres = (p) => {
  const n = p.pos.length / 3, right = p.side === 'right', s = right ? -1 : 1; const c = [0, 0, 0]; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) c[k] += p.pos[i * 3 + k] / n;
  let C = FAN.find(([t]) => t.test(p.name))?.[1]; if (C) C = [C[0] * s, C[1], C[2]]; else {
    let d = ALONG.find(([t]) => t.test(p.name))?.[1]; if (d) d = [d[0] * s, d[1], d[2]]; else { // Longest direction of the piece.
      const m = [0, 0, 0, 0, 0, 0, 0, 0, 0]; for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) for (let e = 0; e < 3; e++) m[a * 3 + e] += (p.pos[i * 3 + a] - c[a]) * (p.pos[i * 3 + e] - c[e]); d = [.3, 1, .2]; for (let r = 0; r < 40; r++) { const q = [0, 1, 2].map((a) => m[a * 3] * d[0] + m[a * 3 + 1] * d[1] + m[a * 3 + 2] * d[2]); const l = Math.hypot(...q); d = q.map((v) => v / l); } }
    const l = Math.hypot(...d); C = c.map((v, k) => v + d[k] / l * 2.5); }
  const R = Math.hypot(c[0] - C[0], c[1] - C[1], c[2] - C[2]), u0 = c.map((v, k) => (v - C[k]) / R);
  return (i) => { const v = [0, 1, 2].map((k) => p.pos[i * 3 + k] - C[k]), r = Math.max(.02, Math.hypot(...v)); const u = v.map((x) => x / r); return u.map((x, k) => (x - u0[k]) * R + u0[k] * (r - R) * .06); };
};
// The closed hands come first and the open ones last, with the body between them: one run of triangles draws it with
// either pair.
const hands = {};
const pos = [], fibre = [], nor = [], shade = [], tendon = [], piece = [], weight = [], trunk = [], limb = [], under = [], idx = []; const names = [], hidden = {};
const add = (name, m, w, opt = {}) => {
  const id = names.push(name) - 1; if (opt.hides) hidden[id] = opt.hides; const map = new Int32Array(m.pos.length / 3).fill(-1);
  const cut = opt.cut || (() => false); const flip = !!opt.mirror;
  for (let t = 0; t < m.idx.length; t += 3) {
    const tri = [m.idx[t], m.idx[t + 1], m.idx[t + 2]]; if (tri.every((i) => cut(m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2]))) continue;
    if (flip) tri.reverse();
    for (const i of tri) { if (map[i] < 0) { map[i] = pos.length / 3; const x = m.pos[i * 3] * (flip ? -1 : 1), y = m.pos[i * 3 + 1], z = m.pos[i * 3 + 2]; const [sh, td] = opt.tone ? opt.tone(i) : [1, 0]; const g = (opt.grow || 0) * (1 - td) ** 1.5; pos.push(x + m.nor[i * 3] * (flip ? -1 : 1) * g, y + m.nor[i * 3 + 1] * g, z + m.nor[i * 3 + 2] * g); const fb = opt.fibre ? opt.fibre(i) : [0, 0, 0]; fibre.push(...fb, opt.fibre ? 1 : 0); nor.push(m.nor[i * 3] * (flip ? -1 : 1), m.nor[i * 3 + 1], m.nor[i * 3 + 2]); shade.push(sh); tendon.push(td); piece.push(id); const [lb, wt, tr] = w(Math.abs(x), y, z); weight.push(...wt); trunk.push(...tr, ...(tr.length < 4 ? [0] : [])); limb.push(lb + (x > 0 ? 0 : 1)); under.push(opt.under ? opt.under(i) : 0); } idx.push(map[i]); }
  }
};
const withHand = () => [0, [1, 1, 1, 1], [1, 0, 0, 1]];
// The open hand bends back at the wrist much more than the closed one: its cuff bends little by little.
const withOpenHand = (x, y) => [0, [1 - smooth(.868, .908, y), 1, 1, 1], [1, 0, 0, 1]];
add('Hand left', hand, withHand); add('Hand right', hand, withHand, { mirror: true }); hands.body = idx.length;
for (const p of body) if (!/rectus abdominis/i.test(p.name)) add(p.name, p, (x, y, z) => follow(p, x, y, z), {
  under: beneath(p), hides: underOf(p)?.pieces.map((q) => q.name), grow: growOf(p.name), fibre: p.layer === 'skeleton' ? null : fibres(p),
  // Forearm tendons end inside the hand skin, leg tendons inside the foot, neck inside the head.
  // The back of the hip bone would come through the lower back when it arches.
  cut: (x, y, z) => (Math.abs(x) > .19 && y < .872) || y < .085 || (/hip bone/i.test(p.name) && y > .94 && z < -.05),
  tone: (i) => { const r = p.col[i * 3], g = p.col[i * 3 + 1]; const td = p.layer === 'skeleton' ? 1 : smooth(.15, .75, g / Math.max(r, .001)); const ref = p.layer === 'skeleton' ? .72 : .17 + .5 * td; return [Math.min(1, Math.pow(r / ref, .6)), td]; },
});
const withHead = (x, y) => [0, [0, 0, 0, 0], [1, trunkOf(y)[1], 0]], withFoot = (x, y, z) => [2, [1 - smooth(.06, .12, y), 1, 1, 0], [0, 0, 0, smooth(.092, .124, z)]];
add('Head', head, withHead, { tone: (i) => [1 - head.dark[i], 0] }); add('Foot left', foot, withFoot); add('Foot right', foot, withFoot, { mirror: true });
hands.closed = [0, idx.length]; add('Open hand left', openHand, withOpenHand); add('Open hand right', openHand, withOpenHand, { mirror: true }); hands.open = [hands.body, idx.length - hands.body];

const n = pos.length / 3; const parts = []; let off = 0; const meta = { vertices: n, triangles: idx.length / 3, names, hidden, attrs: {} };
const put = (name, arr) => { const b = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength); const pad = (4 - (off % 4)) % 4; parts.push(Buffer.alloc(pad), b); off += pad; meta.attrs[name] = [off, arr.length]; off += b.length; };
put('position', Int16Array.from(pos, (x) => Math.round(x * 10000))); // 0.1 mm
put('normal', Int8Array.from({ length: n * 4 }, (_, i) => i % 4 === 3 ? 0 : Math.round(nor[(i >> 2) * 3 + i % 4] * 127)));
put('tone', Uint8Array.from({ length: n * 4 }, (_, i) => [shade[i >> 2] * 255, tendon[i >> 2] * 255, limb[i >> 2], under[i >> 2] * 255][i % 4]));
put('follow', Uint8Array.from(weight, (x) => Math.round(x * 255)));
put('trunk', Uint8Array.from(trunk, (x) => Math.round(x * 255)));
put('fibre', Int16Array.from(fibre, (x, i) => i % 4 === 3 ? x * 32767 : Math.max(-32767, Math.min(32767, Math.round(x * 50000))))); // Units of 0.02 mm.
put('piece', Uint16Array.from(piece)); put('index', Uint32Array.from(idx));
Object.assign(meta, { hands: { closed: hands.closed, open: hands.open }, joints: J, anchors: ANCHORS, hinge: hinge.toArray(), fore: fore.toArray(), grip: grip.toArray(), across: across.toArray(), down: down.toArray(), palm: palm.toArray() });
const out = (name) => new URL(`./model/${name}`, import.meta.url);
writeFileSync(out('figure.bin'), Buffer.concat(parts)); writeFileSync(out('figure.json'), JSON.stringify(meta));
console.log(n, 'vertices', idx.length / 3, 'triangles', (off / 1e6).toFixed(1), 'MB', body.length, 'pieces');
