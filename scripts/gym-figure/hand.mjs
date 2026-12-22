// The hand, modelled with rounded tubes over the real joints: closed around a handle, and open (left; the right one is its mirror).
import * as THREE from 'three';
import { sample, surface } from './lib.mjs';
const V3 = THREE.Vector3; const lerp = (a, b, t) => a.clone().lerp(b, t); const D = Math.PI / 180;
export const smax = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * .25; };
// Rounded tube from a to b with a radius at each end: positive inside.
const tube = (a, b, ra, rb) => { const ab = b.clone().sub(a), l2 = ab.lengthSq(); return (x, y, z) => { const px = x - a.x, py = y - a.y, pz = z - a.z; const t = Math.min(1, Math.max(0, (px * ab.x + py * ab.y + pz * ab.z) / l2)); return ra + (rb - ra) * t - Math.hypot(px - ab.x * t, py - ab.y * t, pz - ab.z * t); }; };
const HANDLE = .0135;

export function makeHand(by, end) {
  const FINGERS = ['index', 'middle', 'ring', 'little'], META = { index: 'second', middle: 'third', ring: 'fourth', little: 'fifth' }; const FAT = { index: 1, middle: 1.03, ring: .97, little: .86 };
  const mc = Object.fromEntries(FINGERS.map((f) => { const b = by(`Left ${META[f]} metacarpal bone`); return [f, [end(b, true), end(b, false)]]; }));
  const across = mc.index[1].clone().sub(mc.little[1]).normalize(); const down0 = mc.middle[1].clone().sub(mc.middle[0]).normalize(); const palm = down0.clone().cross(across).normalize(), down = across.clone().cross(palm).normalize();
  const len = Object.fromEntries(FINGERS.map((f) => { const j = ['Proximal', 'Middle', 'Distal'].map((s) => by(`${s} phalanx of left ${f} finger`)); const p = [mc[f][1], end(j[1], true), end(j[2], true), end(j[2], false)]; return [f, [p[0].distanceTo(p[1]) * 1.02, p[1].distanceTo(p[2]) * 1.04, p[2].distanceTo(p[3]) + .008]]; }));
  const flat = (q, g) => { const d = q.clone().sub(g); return [d.dot(down), d.dot(palm)]; };
  // Finger angles that lay each bone on the handle without entering it.
  const wrap = (f, g) => {
    const [s0, s1] = flat(mc[f][1], g), L = len[f], R = HANDLE + .0084 * FAT[f]; let best = null, bc = 1e9;
    const cost = (a) => { if (a[0] < 5 || a[0] > 95 || a[1] < 20 || a[1] > 108 || a[2] < 8 || a[2] > 72) return 1e9; let x = s0, y = s1, phi = 0, c = 0; for (let i = 0; i < 3; i++) { phi += a[i]; const dx = Math.cos(phi * D) * L[i], dy = Math.sin(phi * D) * L[i]; for (const t of [.25, .5, .75, 1]) { const d = Math.hypot(x + dx * t, y + dy * t) - R; c += d < 0 ? d * d * 40 : d * d * (t === .5 ? 2 : .6); } x += dx; y += dy; } return c + ((a[2] / a[1] - .6) ** 2) * 1e-5 + ((a[0] - 62) / 60) ** 2 * 2.5e-4; };
    for (let a = 10; a <= 90; a += 8) for (let b = 24; b <= 104; b += 8) for (let c = 12; c <= 68; c += 8) { const k = cost([a, b, c]); if (k < bc) { bc = k; best = [a, b, c]; } }
    for (let s = 4; s > .3; s *= .6) for (let r = 0; r < 6; r++) for (let i = 0; i < 3; i++) for (const e of [-s, s]) { const q = [...best]; q[i] += e; const k = cost(q); if (k < bc) { bc = k; best = q; } }
    return { a: best, c: bc };
  };
  const mid = FINGERS.reduce((s, f) => s.add(mc[f][1]), new V3()).multiplyScalar(.25); let pick = null;
  for (let u = .001; u <= .008; u += .002) for (let v = .0245; v <= .029; v += .0015) { const g = mid.clone().addScaledVector(down, u).addScaledVector(palm, v); const w = FINGERS.map((f) => wrap(f, g)); const c = w.reduce((s, x) => s + x.c, 0) + (v - .0245) ** 2 * .5; if (!pick || c < pick.c) pick = { g, w, c, u, v }; }
  const grip = pick.g, pose = {};
  FINGERS.forEach((f, i) => { let q = mc[f][1].clone(), phi = 0; pose[f] = [q]; pick.w[i].a.forEach((a, j) => { phi += a; q = q.clone().addScaledVector(down, Math.cos(phi * D) * len[f][j]).addScaledVector(palm, Math.sin(phi * D) * len[f][j]); pose[f].push(q); }); });
  const off = (q) => { const d = q.clone().sub(grip); return d.addScaledVector(across, -d.dot(across)); };
  console.log('fingers', FINGERS.map((f, i) => pick.w[i].a.map((x) => x.toFixed(0)).join('/')).join('  '), '| handle', (pick.u * 1000).toFixed(0), (pick.v * 1000).toFixed(0));

  // Thumb: across the front of the index and middle fingers.
  const T0 = end(by('Left first metacarpal bone'), true), T1r = end(by('Proximal phalanx of left thumb'), true); const LT = [.046, .036, .031], RT = [.0125, .0108, .0100, .0082];
  const pad = lerp(pose.index[1], pose.index[2], .75).lerp(lerp(pose.middle[1], pose.middle[2], .7), .2); const target = pad.clone().addScaledVector(off(pad).normalize(), .0175); const block = ['index', 'middle'].flatMap((f) => pose[f].slice(1).map((q, i) => [pose[f][i], q, .0088 * FAT[f]]));
  const seg = (p, a, b) => { const ab = b.clone().sub(a); return p.distanceTo(a.clone().addScaledVector(ab, Math.min(1, Math.max(0, p.clone().sub(a).dot(ab) / ab.lengthSq())))); };
  const rest = T1r.clone().sub(T0).normalize(); let seed = 11; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 * 2 - 1; };
  const cost = (d) => { const p = [T0]; d.forEach((v, i) => p.push(p[i].clone().addScaledVector(v, LT[i]))); let c = p[3].distanceTo(target) * 3; const bend = [d[0].angleTo(rest), d[0].angleTo(d[1]), d[1].angleTo(d[2])].map((x) => x / D); c += Math.max(0, bend[0] - 45) * .01 + Math.max(0, bend[1] - 40) * .01 + Math.max(0, bend[2] - 45) * .01 + bend[1] * .0002; const n = d[0].clone().cross(d[1]), m = d[1].clone().cross(d[2]); if (n.dot(m) < 0) c += .03; for (let i = 0; i < 3; i++) for (const t of [.35, .7, 1]) { const s = lerp(p[i], p[i + 1], t), r = RT[i] + (RT[i + 1] - RT[i]) * t; for (const [a, b, R] of block) c += Math.max(0, r + R - .0012 - seg(s, a, b)) * 8; c += Math.max(0, HANDLE + r - off(s).length()) * 8; } return [c, p, bend]; };
  let best = [rest.clone(), rest.clone(), rest.clone()], bc = cost(best)[0]; for (let i = 0; i < 60000; i++) { const s = i < 12000 ? .8 : i < 36000 ? .2 : .04; const q = best.map((v) => v.clone().add(new V3(rnd() * s, rnd() * s, rnd() * s)).normalize()); const c = cost(q)[0]; if (c < bc) { bc = c; best = q; } }
  const [, T, bend] = cost(best); console.log('thumb miss mm', (T[3].distanceTo(target) * 1000).toFixed(1), 'bends', bend.map((x) => x.toFixed(0)).join('/'));

  // Flesh, for the bones of each finger (`pose`) and of the thumb (`T`).
  const flesh = (pose, T, lo) => {
  const base = [], digits = []; const at = (q, p, d = 0) => q.clone().addScaledVector(palm, p).addScaledVector(down, d);
  for (const f of FINGERS) {
    const k = FAT[f], [a, b] = mc[f], p = pose[f]; base.push(tube(at(a, .001), at(b, .0015), .0115, .0112 * k)); base.push(tube(at(b, -.0015), at(b, -.0015, .001), .0100 * k, .0100 * k));
    digits.push({ k: .007, fn: tube(p[0], p[1], .0100 * k, .0088 * k) }, { k: .0012, fn: tube(p[1], p[2], .0090 * k, .0080 * k) }, { k: .0012, fn: tube(p[2], lerp(p[2], p[3], .78), .0082 * k, .0074 * k) });
  }
  base.push(tube(at(lerp(mc.little[0], mc.little[1], .1), .006), at(lerp(mc.little[0], mc.little[1], .8), .005), .0120, .0100)); // Heel of the hand.
  base.push(tube(at(lerp(mc.index[0], T0, .5), .006), lerp(T0, T[1], .75), .0135, .0125), tube(lerp(mc.index[0], mc.index[1], .45), lerp(T0, T[1], .6), .0100, .0095)); // Ball of the thumb and the web.
  const rad = new V3(.2590, .8917, .0365), uln = new V3(.2405, .8895, .0350), up = new V3(-.0045, .034, -.004);
  base.push(tube(rad.clone().add(up), lerp(mc.index[0], mc.middle[0], .4), .0140, .0135), tube(uln.clone().add(up), lerp(mc.ring[0], mc.little[0], .5), .0132, .0130), tube(lerp(rad, uln, .5).add(up), mc.middle[0], .0145, .0135));
  const thumb = [0, 1, 2].map((i) => tube(T[i], i < 2 ? T[i + 1] : lerp(T[2], T[3], .8), RT[i], RT[i + 1])); const cuff = rad.y + .022;
  const hi = [.340, cuff + .006, .170];
  return surface(sample((x, y, z) => {
    let f = -1; for (const t of base) f = smax(f, t(x, y, z), .011); f = smax(f, thumb[0](x, y, z), .008);
    let g = -1; for (const d of digits) { const v = d.fn(x, y, z); if (d.k > .003) f = smax(f, v, .006); else g = smax(g, v, .0012); } let th = smax(thumb[1](x, y, z), thumb[2](x, y, z), .003);
    f = smax(f, th, .0018); return Math.min(smax(f, g, .0016) - Math.max(0, y - rad.y + .008) * .28, (cuff - y) * .8); // The wrist sinks into the forearm.
  }, lo, hi, .0015));
  };
  // Open: the fingers almost straight and a little apart, the thumb to the side.
  const CURL = [7, 9, 7], FAN = { index: .07, middle: .01, ring: -.06, little: -.15 }, flatHand = {};
  for (const f of FINGERS) { let q = mc[f][1].clone(), phi = 0; const ahead = down.clone().addScaledVector(across, FAN[f]).normalize(); flatHand[f] = [q]; CURL.forEach((a, j) => { phi += a; q = q.clone().addScaledVector(ahead, Math.cos(phi * D) * len[f][j]).addScaledVector(palm, Math.sin(phi * D) * len[f][j]); flatHand[f].push(q); }); }
  const wide = [[.62, .66, .16], [.80, .50, .10], [.90, .36, .10]], thumbOut = [T0]; wide.forEach(([d, a, p], j) => thumbOut.push(thumbOut[j].clone().addScaledVector(down.clone().multiplyScalar(d).addScaledVector(across, a).addScaledVector(palm, p).normalize(), LT[j])));
  return { hand: flesh(pose, T, [.200, .745, .000]), open: flesh(flatHand, thumbOut, [.180, .660, .000]), grip, across, palm, down };
}
