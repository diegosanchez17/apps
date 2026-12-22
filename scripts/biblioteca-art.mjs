// Draws the engravings of Mi biblioteca (biblioteca/art/*.svg): old books seen from above, shaded with lines like a
// nineteenth-century print. Run: node scripts/biblioteca-art.mjs
import { writeFileSync } from 'node:fs';

const INK = '#3d6c9c';
const PAPER = '#f2ebdf';   // Hides what is behind; the same colour as the page.
const PITCH = (31 * Math.PI) / 180;

let seed = 7;
const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const between = (a, b) => a + (b - a) * rand();
const lerp = (a, b, t) => a + (b - a) * t;

let out = [];
let box = [Infinity, Infinity, -Infinity, -Infinity];
const project = ([x, y, z]) => [x, -(z * Math.cos(PITCH)) - y * Math.sin(PITCH)];
const f = (n) => String(Math.round(n * 10) / 10);

function track(points) {
  for (const [x, y] of points) box = [Math.min(box[0], x), Math.min(box[1], y), Math.max(box[2], x), Math.max(box[3], y)];
  return points;
}
const line = (points) => `M${track(points).map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}`;
const strokes = new Map();
const flush = () => {
  for (const [width, paths] of strokes) out.push(`<path d="${paths.join('')}" stroke-width="${width}"/>`);
  strokes.clear();
};
const ink = (points, width = 0.8) => { const w = width.toFixed(1); if (!strokes.has(w)) strokes.set(w, []); strokes.get(w).push(line(points)); };
const blank = (points, fill = PAPER) => { flush(); out.push(`<path d="${line(points)}Z" fill="${fill}" stroke="none"/>`); };

// A hand-pulled line between two points of a surface: a few steps, slightly off.
function pull(at, from, to, wobble = 0.35, steps = 5) {
  const points = [];
  for (let i = 0; i <= steps; i += 1) {
    const [u, v] = [lerp(from[0], to[0], i / steps), lerp(from[1], to[1], i / steps)];
    const [x, y] = project(at(u, v));
    points.push([x + between(-wobble, wobble), y + between(-wobble, wobble)]);
  }
  return points;
}

// Parallel lines over a surface along u; `tone(u, v)` from 0 (white) to 1 (solid) breaks and thickens them.
function shade(at, rows, tone, { cells = 26, max = 1.5 } = {}) {
  for (let r = 0; r < rows; r += 1) {
    const v = (r + 0.5 + between(-0.12, 0.12)) / rows;
    let start = null;
    let weight = 0;
    const stop = (u) => {
      if (start !== null && u - start > 0.012) ink(pull(at, [start, v], [u, v], 0.22, Math.max(1, Math.round((u - start) * 7))), Math.max(0.5, Math.round(weight * max * 5) / 5));
      start = null;
    };
    for (let c = 0; c < cells; c += 1) {
      const u = (c + between(0, 0.7)) / cells;
      const t = tone(u, v) + between(-0.16, 0.16);
      if (t > 0.3) { if (start === null) { start = u; weight = t; } else weight = Math.max(weight * 0.9, t); } else stop(u);
    }
    stop(1);
  }
}

const outline = (at, corners, width = 1.5) => corners.forEach((corner, i) => ink(pull(at, corner, corners[(i + 1) % corners.length], 0.3), width));
const SQUARE = [[0, 0], [1, 0], [1, 1], [0, 1]];

// ---- A closed book lying flat, spine to the front ----
function closedBook({ x = 0, y = 0, z = 0, length, depth, height, turn = 0, bands = 4, dark = 0.5, title = true }) {
  const a = (turn * Math.PI) / 180;
  const put = (lx, ly, lz) => [x + lx * Math.cos(a) - ly * Math.sin(a), y + lx * Math.sin(a) + ly * Math.cos(a), z + lz];
  const [L, D, H] = [length / 2, depth / 2, height];
  const side = turn > 0 ? -1 : 1;
  const board = Math.min(3.4, H * 0.13);

  // Side: two boards with the page block, set back, between them.
  const end = (u, v) => put(side * L, lerp(-D, D, u), v * H);
  blank(SQUARE.map(([u, v]) => project(end(u, v))));
  const pages = (u, v) => put(side * (L - 3), lerp(-D + 5, D - 2, u), lerp(board, H - board, v));
  shade(pages, Math.max(5, Math.round(H / 2.3)), (u, v) => 0.46 + (v > 0.72 ? 0.4 : 0) + (u < 0.1 ? 0.3 : 0), { cells: 14, max: 1 });
  for (const [low, high] of [[0, board], [H - board, H]]) {
    const edge = (u, v) => put(side * L, lerp(-D, D, u), lerp(low, high, v));
    blank(SQUARE.map(([u, v]) => project(edge(u, v))));
    outline(edge, SQUARE, 1.1);
    shade(edge, 2, () => 0.55, { cells: 12, max: 1 });
  }

  // Spine, a little rounded: darker at the bottom and under each raised band.
  const spine = (u, v) => put(lerp(-L, L, u), -D - Math.sin(v * Math.PI) * 3, v * H);
  const rim = [];
  for (let i = 0; i <= 8; i += 1) rim.push(project(spine(1, i / 8)));
  blank([...[0, 1].map((u) => project(spine(u, 0))), ...rim, project(spine(0, 1)), ...rim.map((_, i) => project(spine(0, 1 - i / 8)))]);
  const places = Array.from({ length: bands }, (_, i) => (i + 1) / (bands + 1));
  const label = title && bands >= 2 ? [places[0] + 0.03, places[1] - 0.03] : [2, 2];
  shade(spine, Math.max(6, Math.round(H / 2.1)), (u, v) => {
    if (u > label[0] && u < label[1] && v > 0.2 && v < 0.82) return 0;
    const near = Math.min(...places.map((p) => Math.abs(u - p - 0.012)), 1);
    return dark + (v < 0.35 ? 0.35 : 0) - (v > 0.62 && v < 0.86 ? 0.42 : 0) + (near < 0.022 ? 0.4 : 0) + (u < 0.03 || u > 0.97 ? 0.3 : 0);
  }, { cells: 54 });
  for (const p of places) for (const d of [-0.007, 0.007]) ink(pull(spine, [p + d, 0.02], [p + d, 0.98], 0.15, 6), 1.1);
  if (label[0] < 1) {
    for (const k of [0, 1]) ink(pull(spine, [label[k], 0.2], [label[k], 0.82], 0.15, 4), 0.8);
    for (const v of [0.2, 0.82]) ink(pull(spine, [label[0], v], [label[1], v], 0.15), 0.8);
    for (const v of [0.62, 0.42]) {
      let u = label[0] + 0.02;
      while (u < label[1] - 0.035) { const w = between(0.012, 0.026); ink(pull(spine, [u, v], [u + w, v], 0.4, 3), 1.5); u += w + 0.009; }
    }
  }
  ink(pull(spine, [0, 0], [1, 0], 0.3), 1.7);
  for (const u of [0, 1]) { const curve = []; for (let i = 0; i <= 8; i += 1) curve.push(project(spine(u, i / 8))); ink(curve, 1.4); }

  // Cover, with a tooled double frame.
  const top = (u, v) => put(lerp(-L, L, u), lerp(-D, D, v), H);
  blank(SQUARE.map(([u, v]) => project(top(u, v))));
  shade(top, Math.round(depth / 4.2), (u, v) => 0.08 + (v < 0.07 ? 0.5 : 0) + (side > 0 ? u : 1 - u) * 0.34 + (v > 0.9 ? 0.2 : 0), { cells: 40, max: 1.1 });
  outline(top, SQUARE, 1.6);
  ink(pull(top, [0, 0.05], [1, 0.05], 0.25), 1);
  for (const m of [0.07, 0.095]) outline(top, [[m * 0.8, m * 1.5], [1 - m * 0.8, m * 1.5], [1 - m * 0.8, 1 - m], [m * 0.8, 1 - m]], 0.7);
  // The shadow the next book throws is drawn by the next book.
  return { put, H, top };
}

// ---- An open book ----
function openBook({ x = 0, y = 0, z = 0, width, depth, turn = 0, rise = 17, thick = 7, ribbon = true }) {
  const a = (turn * Math.PI) / 180;
  const put = (lx, ly, lz) => [x + lx * Math.cos(a) - ly * Math.sin(a), y + lx * Math.sin(a) + ly * Math.cos(a), z + lz];
  const D = depth / 2;
  // Up quickly from the gutter, then a long fall to the edge.
  const curve = (u) => thick * (0.35 + 0.65 * Math.min(1, u * 6)) + rise * Math.sin(Math.PI * Math.min(1, u) ** 0.52) * (1 - 0.25 * u);
  const board = (u, v) => put(lerp(-width - 5, width + 5, u), lerp(-D - 4, D + 4, v), 0);
  blank(SQUARE.map(([u, v]) => project(board(u, v))));
  outline(board, SQUARE, 1.7);
  shade(board, Math.round(depth / 3), () => 0.6, { cells: 40, max: 1.2 });
  for (const s of [-1, 1]) {
    const N = 26;
    const sheet = (u, v) => put(s * u * width, lerp(-D, D, v), curve(u));
    // Outer edge and front of the block of pages.
    const outer = (u, v) => put(s * width, lerp(-D, D, u), v * curve(1));
    blank(SQUARE.map(([u, v]) => project(outer(u, v))));
    shade(outer, 5, () => 0.6, { cells: 10, max: 0.9 });
    const front = (u, v) => put(s * u * width, -D, v * curve(u));
    const edge = Array.from({ length: N + 1 }, (_, i) => project(front(i / N, 1)));
    blank([project(front(0, 0)), ...edge, project(front(1, 0))]);
    for (let k = 0; k < 8; k += 1) {
      const v = (k + 0.4) / 8;
      const from = between(0.01, 0.05);
      const to = k % 3 === 1 ? between(0.6, 0.9) : 1;
      ink(Array.from({ length: N + 1 }, (_, i) => { const u = lerp(from, to, i / N); const [px, py] = project(front(u, v)); return [px, py + between(-0.15, 0.15)]; }), k < 3 ? 1.1 : 0.7);
    }
    ink([project(front(0, 0)), project(front(1, 0)), project(front(1, 1))], 1.3);
    // The page.
    const far = Array.from({ length: N + 1 }, (_, i) => project(sheet(1 - i / N, 1)));
    blank([...edge, ...far]);
    ink(edge, 1.4); ink(far, 1.2);
    ink(pull(sheet, [1, 0], [1, 1], 0.2), 1.3);
    // Shade into the gutter, and a touch at the edge that falls away.
    const across = (u, v) => sheet(v, u);
    shade(across, 34, (u, v) => (v < 0.2 ? 0.95 - v * 4 : 0) + (s < 0 && v > 0.8 ? (v - 0.8) * 2.6 : 0), { cells: 12, max: 1.1 });
    // Lines of print, broken into words; a big first letter on the right-hand page.
    const rows = 15;
    for (let r = 0; r < rows; r += 1) {
      const v = lerp(0.9, 0.1, r / (rows - 1));
      let u = s > 0 && r < 3 ? 0.4 : 0.24;
      const last = r === rows - 1 || r === 6 ? 0.6 : 0.9;
      if (s < 0) { [u] = [0.24]; }
      while (u < last) {
        const w = between(0.03, 0.1);
        ink(pull(sheet, [u, v], [Math.min(last, u + w), v], 0.3, 4), 1);
        u += w + 0.022;
      }
    }
    if (s > 0) {
      const cap = (u, v) => sheet(lerp(0.24, 0.36, u), lerp(0.75, 0.92, v));
      outline(cap, SQUARE, 0.9);
      shade(cap, 7, (u, v) => (Math.abs(u - 0.5) < 0.2 && v > 0.15 && v < 0.85 ? 0 : 0.8), { cells: 10, max: 1 });
    }
  }
  ink(pull((u, v) => put(0, lerp(-D, D, v), curve(0)), [0, 0], [0, 1], 0.2), 2);
  if (ribbon) {
    // Out of the gutter, over the front edge and down.
    const [gx, gy] = project(put(0, -D, curve(0)));
    const mid = Array.from({ length: 13 }, (_, i) => { const t = i / 12; return [gx + Math.sin(t * 4.2) * 7 * t + t * 6, gy + t * 44]; });
    const half = 3.4;
    const left = mid.map(([px, py]) => [px - half, py]);
    const right = mid.map(([px, py]) => [px + half, py]);
    const [ex, ey] = mid.at(-1);
    blank([...left, [ex, ey - 5], ...right.reverse()]);
    ink([...left, [ex, ey - 5], ...right], 1.1);
    mid.forEach(([px, py], i) => { if (i) for (const d of [0, 1.8]) ink([[px - half + 0.6, py - d], [px + half * (i % 4 < 2 ? 0.8 : 0.1), py - d - 0.6]], 0.8); });
  }
  return { put, curve };
}

// ---- A quill: a curved shaft with barbs that part here and there ----
function quill({ from, to, bend, wide = 24 }) {
  const at = (t) => [0, 1].map((k) => (1 - t) ** 2 * from[k] + 2 * t * (1 - t) * bend[k] + t * t * to[k]);
  const N = 96;
  const reach = (t) => (t < 0.24 ? 0 : wide * Math.sin(Math.PI * ((t - 0.24) / 0.76) ** 0.62) ** 0.8);
  const tip = (t, s, extra = 1) => {
    const [px, py] = at(t);
    const [qx, qy] = at(Math.min(1.01, t + 0.01));
    const dir = Math.atan2(qy - py, qx - px) + s * 0.62;
    const r = reach(t) * extra * (s > 0 ? 1 : 0.72);
    return [px + Math.cos(dir) * r * 1.5, py + Math.sin(dir) * r * 1.5];
  };
  const samples = Array.from({ length: 40 }, (_, i) => 0.24 + (0.76 * i) / 39);
  blank([...samples.map((t) => tip(t, 1)), at(1), ...samples.slice().reverse().map((t) => tip(t, -1))]);
  for (const s of [-1, 1]) {
    let gap = 0;
    for (let i = 0; i <= N * 1.6; i += 1) {
      const t = 0.25 + (0.74 * i) / (N * 1.6);
      if (gap > 0) { gap -= 1; continue; }
      if (rand() < 0.035) gap = 2;
      const [px, py] = at(t);
      const [ex, ey] = tip(t, s, between(0.86, 1.03));
      const [qx, qy] = at(Math.min(1, t + 0.05));
      const mid = [lerp(qx, ex, 0.45), lerp(qy, ey, 0.45)];
      ink([[px, py], [lerp(px, mid[0], 0.6), lerp(py, mid[1], 0.6)], mid, [ex, ey]], s > 0 ? 0.9 : 0.6);
    }
  }
  const shaft = Array.from({ length: 24 }, (_, i) => at(i / 23));
  ink(shaft, 1.9);
  ink(shaft.slice(0, 7).map(([px, py]) => [px + 1.7, py + 0.5]), 0.9);
}

// Strokes of shadow on the table.
function ground(cx, cy, w, rows = 9, gap = 4.2) {
  for (let r = 0; r < rows; r += 1) {
    const reach = w * (1 - (r / rows) ** 1.7 * 0.62);
    let px = cx - reach / 2 + between(-14, 14);
    const end = cx + reach / 2 + between(-10, 16);
    while (px < end) {
      const len = between(18, 74) * (1 - r / rows / 2);
      const y = cy + r * gap + between(-0.6, 0.6);
      ink([[px, y], [Math.min(end, px + len / 2), y + between(-0.4, 0.4)], [Math.min(end, px + len), y]], r < 3 ? 1.3 : 0.8);
      px += len + between(4, 9 + r * 5);
    }
  }
}

function save(name, draw) {
  seed = 11; out = []; box = [Infinity, Infinity, -Infinity, -Infinity];
  draw();
  flush();
  const m = 4;
  const [x, y, w, h] = [box[0] - m, box[1] - m, box[2] - box[0] + 2 * m, box[3] - box[1] + 2 * m].map((n) => Math.round(n));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${w}" height="${h}" fill="none" stroke="${INK}" stroke-linecap="round" stroke-linejoin="round">${out.join('')}</svg>\n`;
  writeFileSync(new URL(`../biblioteca/art/${name}.svg`, import.meta.url), svg);
  console.log(name, `${w}x${h}`, `${Math.round(svg.length / 1024)} KB`);
}

save('abierto', () => {
  ground(4, 41, 330, 8);
  openBook({ x: 0, y: 0, z: 0, width: 132, depth: 150, turn: 4 });
  quill({ from: [-26, -18], to: [-176, -140], bend: [-120, -30], wide: 21 });
});
save('cerrado', () => {
  ground(0, 53, 330, 8);
  closedBook({ x: 0, y: 0, z: 0, length: 226, depth: 168, height: 46, turn: -14, bands: 4, dark: 0.55 });
});
