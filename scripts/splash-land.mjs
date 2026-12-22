// Prints the coarse world drawn by the opening screen (viajes/index.html, #splash-world): coastlines and
// inner borders, simplified. Each line is a flat list [x0, y0, dx, dy, ...] in half degrees.
// Usage: node scripts/splash-land.mjs
import { readFileSync } from 'node:fs';
import { merge, mesh } from 'topojson-client';

const world = JSON.parse(readFileSync(new URL('../node_modules/world-atlas/countries-110m.json', import.meta.url)));
const TOLERANCE = 0.45; // degrees
const MIN_AREA = 4; // square degrees: smaller islands are specks at this size

// Douglas-Peucker on each shared arc, so neighbouring lines still meet.
function simplify(points) {
  if (points.length < 3) return points;
  const [ax, ay] = points[0];
  const [bx, by] = points.at(-1);
  const length = Math.hypot(bx - ax, by - ay);
  let far = 0;
  let index = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = points[i];
    const d = length ? Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / length : Math.hypot(x - ax, y - ay);
    if (d > far) [far, index] = [d, i];
  }
  if (far < TOLERANCE) return [points[0], points.at(-1)];
  return [...simplify(points.slice(0, index + 1)).slice(0, -1), ...simplify(points.slice(index))];
}

const { scale, translate } = world.transform;
world.arcs = world.arcs.map((arc) => {
  let x = 0;
  let y = 0;
  return simplify(arc.map(([dx, dy]) => [(x += dx) * scale[0] + translate[0], (y += dy) * scale[1] + translate[1]]));
});
delete world.transform;
const countries = { ...world.objects.countries, geometries: world.objects.countries.geometries.filter((g) => g.id !== '010') };

const area = (ring) => Math.abs(ring.reduce((sum, [x, y], i) => {
  const [nx, ny] = ring[(i + 1) % ring.length];
  return sum + x * ny - nx * y;
}, 0)) / 2;
const encode = (line) => {
  let px = 0;
  let py = 0;
  return line.flatMap(([lng, lat]) => {
    const x = Math.round(lng * 2);
    const y = Math.round(lat * 2);
    const step = [x - px, y - py];
    [px, py] = [x, y];
    return step;
  });
};

const land = merge(world, countries.geometries).coordinates.flat().filter((ring) => area(ring) > MIN_AREA).map(encode);
const borders = mesh(world, countries, (a, b) => a !== b).coordinates.map(encode);
process.stdout.write(JSON.stringify({ land, borders }));
