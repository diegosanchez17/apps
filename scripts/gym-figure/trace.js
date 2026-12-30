// From a picture of where something is (0 to 1 at each point) to its outline as an SVG path.

// Evens out the edge: the average of the neighbours, twice, along each axis.
function soften(field, w, h, radius) {
  if (!radius) return field;
  let from = field;
  for (const [step, line, count, lines] of [[1, w, w, h], [w, 1, h, w], [1, w, w, h], [w, 1, h, w]]) {
    const to = new Float32Array(from.length);
    for (let l = 0; l < lines; l++) {
      const at = (i) => from[l * line + Math.min(count - 1, Math.max(0, i)) * step];
      let sum = 0;
      for (let i = -radius; i <= radius; i++) sum += at(i);
      for (let i = 0; i < count; i++) { to[l * line + i * step] = sum / (radius * 2 + 1); sum += at(i + radius + 1) - at(i - radius); }
    }
    from = to;
  }
  return from;
}

// Marching squares: the closed lines where the field crosses one half, inside on the same hand all along.
function rings(field, w, h) {
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : field[y * w + x]);
  const next = new Map(), points = new Map();
  const key = (x, y, down) => (y + 1) * (w + 2) * 2 + (x + 1) * 2 + down;
  const cut = (x, y, down) => {
    const id = key(x, y, down), a = at(x, y), b = down ? at(x, y + 1) : at(x + 1, y), k = (.5 - a) / (b - a);
    if (!points.has(id)) points.set(id, down ? [x, y + k] : [x + k, y]);
    return id;
  };
  for (let y = -1; y < h; y++) {
    for (let x = -1; x < w; x++) {
      const kind = (at(x, y) >= .5 ? 1 : 0) | (at(x + 1, y) >= .5 ? 2 : 0) | (at(x + 1, y + 1) >= .5 ? 4 : 0) | (at(x, y + 1) >= .5 ? 8 : 0);
      if (kind === 0 || kind === 15) continue;
      const top = () => cut(x, y, 0), right = () => cut(x + 1, y, 1), bottom = () => cut(x, y + 1, 0), left = () => cut(x, y, 1);
      const join = (a, b) => next.set(a(), b());
      if (kind === 1) join(left, top); else if (kind === 2) join(top, right); else if (kind === 3) join(left, right);
      else if (kind === 4) join(right, bottom); else if (kind === 5) { join(left, top); join(right, bottom); } else if (kind === 6) join(top, bottom);
      else if (kind === 7) join(left, bottom); else if (kind === 8) join(bottom, left); else if (kind === 9) join(bottom, top);
      else if (kind === 10) { join(top, right); join(bottom, left); } else if (kind === 11) join(bottom, right);
      else if (kind === 12) join(right, left); else if (kind === 13) join(right, top); else join(top, left);
    }
  }
  const found = [];
  while (next.size) {
    const ring = [];
    let [id] = next.keys();
    while (next.has(id)) { ring.push(points.get(id)); const to = next.get(id); next.delete(id); id = to; }
    found.push(ring);
  }
  return found;
}

const areaOf = (ring) => ring.reduce((sum, [x, y], i) => { const [a, b] = ring[(i + 1) % ring.length]; return sum + x * b - a * y; }, 0) / 2;

// Fewer points, none further than `loose` from the line (Douglas–Peucker).
function simplify(line, loose) {
  if (line.length < 3) return line;
  const [ax, ay] = line[0], [bx, by] = line.at(-1), long = Math.hypot(bx - ax, by - ay) || 1e-9;
  let worst = 0, where = 0;
  for (let i = 1; i < line.length - 1; i++) {
    const [x, y] = line[i], off = long < 1e-6 ? Math.hypot(x - ax, y - ay) : Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / long;
    if (off > worst) [worst, where] = [off, i];
  }
  return worst <= loose ? [line[0], line.at(-1)] : [...simplify(line.slice(0, where + 1), loose).slice(0, -1), ...simplify(line.slice(where), loose)];
}

// `unit`: points per unit of the drawing; `least`: the smallest piece worth drawing, and `loose`: how far the line may
// stray, both in those units.
export function outline(field, w, h, { unit, blur, least, loose }) {
  return rings(soften(field, w, h, blur), w, h).filter((ring) => Math.abs(areaOf(ring)) / unit ** 2 >= least).map((ring) => {
    // Split at the far end, so the line starts and ends at corners that stay.
    const far = ring.reduce((best, [x, y], i) => (Math.hypot(x - ring[0][0], y - ring[0][1]) > Math.hypot(ring[best][0] - ring[0][0], ring[best][1] - ring[0][1]) ? i : best), 0);
    const line = [...simplify(ring.slice(0, far + 1), loose * unit).slice(0, -1), ...simplify([...ring.slice(far), ring[0]], loose * unit).slice(0, -1)];
    return `M${line.map(([x, y]) => [x, y].map((n) => +((n + .5) / unit).toFixed(1)).join(' ')).join('L')}Z`;
  }).join('');
}
