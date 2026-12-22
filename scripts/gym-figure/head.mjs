// A calm, simple head: the real skull and face smoothed over, with eyelids, nose, lips, ears and short hair.
import { solid, surface } from './lib.mjs';
import { smax } from './hand.mjs';
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const tube = (a, b, ra, rb) => { const d = b.map((v, i) => v - a[i]), l2 = d.reduce((s, v) => s + v * v, 0) || 1e-9; return (x, y, z) => { const p = [x - a[0], y - a[1], z - a[2]]; const t = Math.min(1, Math.max(0, (p[0] * d[0] + p[1] * d[1] + p[2] * d[2]) / l2)); return ra + (rb - ra) * t - Math.hypot(p[0] - d[0] * t, p[1] - d[1] * t, p[2] - d[2] * t); }; };
const ball = (c, r) => (x, y, z) => { const q = Math.hypot((x - c[0]) / r[0], (y - c[1]) / r[1], (z - c[2]) / r[2]); return (1 - q) * Math.min(...r); };
// Height of the hairline from the forehead (front, z > 0) round the ear to the nape.
const LINE = [[-.12, 1.538], [-.075, 1.545], [-.03, 1.572], [-.008, 1.600], [.016, 1.600], [.03, 1.602], [.042, 1.630], [.056, 1.652], [.075, 1.663], [.12, 1.668]];
const hairline = (z) => { let i = 1; while (i < LINE.length - 1 && z > LINE[i][0]) i++; const [a, b] = [LINE[i - 1], LINE[i]]; return a[1] + (b[1] - a[1]) * smooth(a[0], b[0], z); };
export const hair = (x, y, z) => smooth(-.005, .006, y - hairline(z));

export function makeHead(P, isHead) {
  const box = [[-.105, 1.462, -.125], [.105, 1.735, .155]], h = .0021; const m = (p, full) => ({ pos: p.pos, idx: p.idx, full });
  const whole = solid(P.filter((p) => p.max[1] > 1.5 && !/nasal cartilage|alar cartilage/i.test(p.name)).map((p) => m(p, isHead(p))), { h, box, grow: .015, shrink: .0138, blur: 14, keep: (x, y, z, q) => q.full || y > 1.492 });
  const ears = solid(P.filter((p) => /External ear/i.test(p.name)).map((p) => m(p, true)), { h, box, grow: .0036, shrink: .0014, blur: 2 });
  const [nx, ny, nz] = whole.dims; const S = [-1, 1]; const near = (x, y, z) => { const c = [x, y, z].map((v, k) => Math.round((v - box[0][k]) / h)); return c[0] + nx * (c[1] + ny * c[2]); };
  // Depth of the smooth face at a point, so every feature sits on the surface wherever that is.
  const depth = (x, y) => { for (let k = nz - 1; k > 0; k--) { const i = near(x, y, 0) % (nx * ny) + nx * ny * k; if (whole.f[i] > 0) { const p = whole.f[i], q = whole.f[i + nx * ny]; return box[0][2] + (k + p / (p - q)) * h; } } return 0; };
  const on = (x, y, d) => [x, y, depth(x, y) + d];
  console.log('face depth mm: eye', (depth(.031, 1.596) * 1000).toFixed(0), 'brow', (depth(.03, 1.616) * 1000).toFixed(0), 'nose root', (depth(0, 1.603) * 1000).toFixed(0), 'base', (depth(0, 1.565) * 1000).toFixed(0), 'mouth', (depth(0, 1.533) * 1000).toFixed(0), 'chin', (depth(0, 1.506) * 1000).toFixed(0));
  const E = 1.5965, pair = (f) => S.map(f);
  const sockets = pair((s) => ball([s * .0315, E + .001, depth(.0315, E) + .0035], [.0205, .0125, .0095]));
  const lids = pair((s) => ball([s * .0315, E - .001, depth(.0315, E) - .0095], [.0165, .0118, .0118]));
  const front = depth(.0315, E) + .0019; const lash = S.flatMap((s) => [tube([s * .0185, E - .0040, front - .0035], [s * .0315, E - .0052, front], .0009, .0010), tube([s * .0315, E - .0052, front], [s * .0445, E - .0030, front - .0050], .0010, .0009)]);
  const brow = S.flatMap((s) => [tube(on(s * .0130, 1.6130, -.0030), on(s * .0330, 1.6190, -.0030), .0050, .0052), tube(on(s * .0330, 1.6190, -.0030), on(s * .0480, 1.6130, -.0030), .0052, .0036)]);
  const N = depth(0, 1.567); const nose = [tube(on(0, 1.606, -.0030), [0, 1.5720, N + .0125], .0062, .0066), ball([0, 1.5680, N + .0125], [.0085, .0074, .0078]), ...pair((s) => ball([s * .0112, 1.5650, N + .0030], [.0062, .0056, .0080]))];
  const nostril = pair((s) => ball([s * .0058, 1.5605, N + .0075], [.0028, .0030, .0040]));
  const upper = S.flatMap((s) => [tube(on(s * .0225, 1.5325, -.0022), on(s * .0045, 1.5372, .0002), .0024, .0036)]).concat(tube(on(-.0045, 1.5372, .0002), on(.0045, 1.5372, .0002), .0036, .0036)), lower = [tube(on(-.0205, 1.5305, -.0026), on(-.0050, 1.5278, 0), .0024, .0044), tube(on(-.0050, 1.5278, 0), on(.0050, 1.5278, 0), .0044, .0044), tube(on(.0050, 1.5278, 0), on(.0205, 1.5305, -.0026), .0044, .0024)];
  const seam = [tube(on(-.0215, 1.5316, .0006), on(0, 1.5326, .0032), .0008, .0010), tube(on(0, 1.5326, .0032), on(.0215, 1.5316, .0006), .0010, .0008)];
  const chin = ball(on(0, 1.5085, -.0080), [.0170, .0115, .0125]), cheek = pair((s) => ball(on(s * .0400, 1.5755, -.0142), [.0250, .0150, .0118]));
  const all = (list, k, x, y, z) => { let v = -1; for (const g of list) v = smax(v, g(x, y, z), k); return v; };
  const f = new Float32Array(whole.f.length);
  for (let i = 0; i < f.length; i++) {
    const x = box[0][0] + (i % nx) * h, y = box[0][1] + (Math.floor(i / nx) % ny) * h, z = box[0][2] + Math.floor(i / nx / ny) * h; let v = whole.f[i];
    if (z > .03) {
      v = smax(v, all(cheek, .004, x, y, z), .024); v = smax(v, chin(x, y, z), .012);
      v = -smax(-v, all(sockets, .004, x, y, z), .010); v = smax(v, all(brow, .004, x, y, z), .008); v = smax(v, all(lids, .002, x, y, z), .0025); v = smax(v, all(nose, .006, x, y, z), .007); v = -smax(-v, all(nostril, .001, x, y, z), .003);
      v = smax(v, Math.max(all(upper, .003, x, y, z), all(lower, .003, x, y, z)), .004); v = -smax(-v, all(seam, .001, x, y, z), .0024);
    }
    v = smax(v, ears.f[i], .003); f[i] = v + .0024 * hair(x, y, z) * (1 - smooth(-.014, -.003, ears.f[i])) - Math.max(0, 1.490 - y) * .22;
  }
  const mesh = surface({ f, dims: whole.dims, o: whole.o, h }); mesh.dark = new Float32Array(mesh.pos.length / 3);
  // What is darker than skin: hair, eyebrows, lashes and, barely, the lips.
  for (let i = 0; i < mesh.dark.length; i++) {
    const [x, y, z] = [mesh.pos[i * 3], mesh.pos[i * 3 + 1], mesh.pos[i * 3 + 2]]; let d = hair(x, y, z) * (1 - smooth(-.007, -.002, ears.f[near(x, y, z)]));
    if (z > .05) d = Math.max(d, .8 * smooth(-.0034, -.0004, all(brow, .001, x, y, z)) * smooth(1.6095, 1.6125, y), .85 * smooth(-.0026, .0002, all(lash, .001, x, y, z)), .22 * smooth(-.0025, .0005, Math.max(all(upper, .003, x, y, z), all(lower, .003, x, y, z))), .5 * smooth(-.0016, .0004, all(seam, .001, x, y, z)));
    mesh.dark[i] = d;
  }
  return mesh;
}
