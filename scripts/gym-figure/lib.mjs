// Shared by the build: loads the model and turns bony parts (head, hands, feet) into smooth skin.
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
globalThis.self = globalThis;

export async function loadPieces() {
  const b = readFileSync(new URL('./model/ecorche.meshopt.glb', import.meta.url));
  const g = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), '');
  g.scene.updateMatrixWorld(true);
  const out = []; const v = new THREE.Vector3(); const nm = new THREE.Matrix3();
  g.scene.traverse((o) => {
    if (!o.isMesh) return;
    const P = o.geometry.attributes.position, N = o.geometry.attributes.normal, C = o.geometry.attributes.color, n = P.count;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
    nm.getNormalMatrix(o.matrixWorld);
    const min = [9, 9, 9], max = [-9, -9, -9];
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld).toArray(pos, i * 3);
      for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], pos[i * 3 + k]); max[k] = Math.max(max[k], pos[i * 3 + k]); }
      v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize().toArray(nor, i * 3);
      col[i * 3] = C.getX(i); col[i * 3 + 1] = C.getY(i); col[i * 3 + 2] = C.getZ(i);
    }
    out.push({ name: o.userData.name, layer: o.userData.layer, side: o.userData.side, pos, nor, col, idx: Uint32Array.from(o.geometry.index.array), min, max });
  });
  return out;
}

// Exact squared distance transform, one axis at a time (Felzenszwalb).
function edt(f, dims) {
  const [nx, ny, nz] = dims; const m = Math.max(nx, ny, nz);
  const g = new Float64Array(m), d = new Float64Array(m), v = new Int32Array(m), z = new Float64Array(m + 1);
  const line = (start, step, n) => {
    for (let i = 0; i < n; i++) g[i] = f[start + i * step];
    let k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20;
    for (let q = 1; q < n; q++) {
      let s = ((g[q] + q * q) - (g[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      while (s <= z[k]) { k--; s = ((g[q] + q * q) - (g[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
      k++; v[k] = q; z[k] = s; z[k + 1] = 1e20;
    }
    k = 0;
    for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) ** 2 + g[v[k]]; }
    for (let i = 0; i < n; i++) f[start + i * step] = d[i];
  };
  for (let y = 0; y < ny; y++) for (let z2 = 0; z2 < nz; z2++) line(nx * (y + ny * z2), 1, nx);
  for (let x = 0; x < nx; x++) for (let z2 = 0; z2 < nz; z2++) line(x + nx * ny * z2, nx, ny);
  for (let x = 0; x < nx; x++) for (let y = 0; y < ny; y++) line(x + nx * y, nx * ny, nz);
}

// meshes: [{pos, idx}] → smooth closed surface: grow by `grow`, close gaps, shrink back by `shrink`, blur, extract.
export function solid(meshes, { h, grow, shrink, blur = 2, keep = () => true, box }) {
  const lo = [9, 9, 9], hi = [-9, -9, -9];
  const each = (cb) => { for (const m of meshes) { const { pos, idx } = m; for (let t = 0; t < idx.length; t += 3) cb(pos, idx[t] * 3, idx[t + 1] * 3, idx[t + 2] * 3, m); } };
  const pts = [];
  each((p, a, b, c, m) => {
    if (!keep(p[a], p[a + 1], p[a + 2], m)) return;
    const e = Math.max(Math.hypot(p[a] - p[b], p[a + 1] - p[b + 1], p[a + 2] - p[b + 2]), Math.hypot(p[a] - p[c], p[a + 1] - p[c + 1], p[a + 2] - p[c + 2]), Math.hypot(p[c] - p[b], p[c + 1] - p[b + 1], p[c + 2] - p[b + 2]));
    const n = Math.max(1, Math.ceil(e / h * 1.3));
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) {
      const u = i / n, w = j / n, q = 1 - u - w;
      for (let k = 0; k < 3; k++) { const x = p[a + k] * q + p[b + k] * u + p[c + k] * w; pts.push(x); lo[k] = Math.min(lo[k], x); hi[k] = Math.max(hi[k], x); }
    }
  });
  if (box) for (let k = 0; k < 3; k++) { lo[k] = box[0][k]; hi[k] = box[1][k]; }
  const pad = box ? 0 : grow + 5 * h; const o = lo.map((x) => x - pad); const dims = lo.map((x, k) => Math.ceil((hi[k] - x + 2 * pad) / h) + 1);
  const [nx, ny, nz] = dims; const N = nx * ny * nz; const at = (x, y, z) => x + nx * (y + ny * z);
  const d = new Float64Array(N).fill(1e9);
  for (let i = 0; i < pts.length; i += 3) d[at(Math.round((pts[i] - o[0]) / h), Math.round((pts[i + 1] - o[1]) / h), Math.round((pts[i + 2] - o[2]) / h))] = 0;
  edt(d, dims);
  const R = grow / h; const out = new Uint8Array(N); const stack = [0]; out[0] = 1; const nb = [1, -1, nx, -nx, nx * ny, -nx * ny];
  while (stack.length) { const i = stack.pop(); const x = i % nx; for (const s of nb) { const j = i + s; if (j < 0 || j >= N || (s === 1 && x === nx - 1) || (s === -1 && x === 0) || out[j] || d[j] <= R * R) continue; out[j] = 1; stack.push(j); } }
  const e = new Float64Array(N); for (let i = 0; i < N; i++) e[i] = out[i] ? 0 : 1e9;
  edt(e, dims);
  let f = new Float32Array(N); for (let i = 0; i < N; i++) f[i] = out[i] ? -(Math.sqrt(d[i]) - R) - shrink / h : Math.sqrt(e[i]) - shrink / h;
  for (let r = 0; r < blur; r++) for (const s of [1, nx, nx * ny]) { const g = new Float32Array(f); for (let i = s; i < N - s; i++) g[i] = f[i] * .5 + (f[i - s] + f[i + s]) * .25; f = g; }
  for (let i = 0; i < N; i++) f[i] *= h;
  return { f, dims, o, h };
}

// Field from a formula, on a box.
export function sample(fn, lo, hi, h) {
  const dims = lo.map((x, k) => Math.ceil((hi[k] - x) / h) + 1), [nx, ny, nz] = dims; const f = new Float32Array(nx * ny * nz); let i = 0;
  for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) f[i++] = fn(lo[0] + x * h, lo[1] + y * h, lo[2] + z * h, i - 1);
  return { f, dims, o: lo, h };
}
export const skin = (meshes, opts) => surface(solid(meshes, opts));

export function surface({ f, dims, o, h }) {
  const [nx, ny, nz] = dims, N = nx * ny * nz; const at = (x, y, z) => x + nx * (y + ny * z);
  // Surface nets.
  const pos = [], idx = [], id = new Int32Array(N).fill(-1);
  for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
    let n = 0; const s = [0, 0, 0];
    const E = (x0, y0, z0, ax) => { const a = f[at(x + x0, y + y0, z + z0)], b = f[at(x + x0 + (ax === 0), y + y0 + (ax === 1), z + z0 + (ax === 2))]; if ((a > 0) === (b > 0)) return; const t = a / (a - b); s[0] += x0 + (ax === 0 ? t : 0); s[1] += y0 + (ax === 1 ? t : 0); s[2] += z0 + (ax === 2 ? t : 0); n++; };
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { E(0, a, b, 0); E(a, 0, b, 1); E(a, b, 0, 2); }
    if (!n) continue; id[at(x, y, z)] = pos.length / 3; pos.push(o[0] + (x + s[0] / n) * h, o[1] + (y + s[1] / n) * h, o[2] + (z + s[2] / n) * h);
  }
  for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) {
    const a = f[at(x, y, z)] > 0;
    const quad = (p, q, r2, s, flip) => { if (flip) idx.push(p, q, r2, p, r2, s); else idx.push(p, r2, q, p, s, r2); };
    if (a !== (f[at(x + 1, y, z)] > 0)) quad(id[at(x, y - 1, z - 1)], id[at(x, y, z - 1)], id[at(x, y, z)], id[at(x, y - 1, z)], a);
    if (a !== (f[at(x, y + 1, z)] > 0)) quad(id[at(x - 1, y, z - 1)], id[at(x - 1, y, z)], id[at(x, y, z)], id[at(x, y, z - 1)], a);
    if (a !== (f[at(x, y, z + 1)] > 0)) quad(id[at(x - 1, y - 1, z)], id[at(x, y - 1, z)], id[at(x, y, z)], id[at(x - 1, y, z)], a);
  }
  const nor = new Float32Array(pos.length);
  for (let i = 0; i < pos.length; i += 3) {
    const g = [0, 1, 2].map((k) => { const c = [0, 1, 2].map((j) => Math.min(dims[j] - 3, Math.max(2, Math.round((pos[i + j] - o[j]) / h)))); const p = [...c], q = [...c]; p[k] += 1; q[k] -= 1; return f[at(...q)] - f[at(...p)]; });
    const l = Math.hypot(...g) || 1; for (let k = 0; k < 3; k++) nor[i + k] = g[k] / l;
  }
  return { pos: Float32Array.from(pos), nor, idx: Uint32Array.from(idx) };
}
