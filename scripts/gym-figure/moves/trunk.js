import { DEG } from './timing.js';

const turned = ([y, z], degrees) => {
  const c = Math.cos(degrees * DEG), s = Math.sin(degrees * DEG);
  return [y * c - z * s, y * s + z * c];
};

// From the hips to a point of the trunk, [height, depth]: `point` on the resting body (hips at .893, waist at 1.06), once
// the body leans `pitch` degrees and bends `spine` more at the waist.
export function fromHips([y, z], pitch, spine = 0) {
  const [a, b] = turned([y - 1.06, z + .035], spine);
  return turned([a + 1.06 - .893, b - .035 + .001], pitch);
}
