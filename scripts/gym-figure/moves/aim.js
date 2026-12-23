import { DEG } from './timing.js';

// A hand `length` metres away from `from` [aside, height, depth], towards `to` (of any length), with the fingers along
// that line. For `world` and for `bar`; `extra`: its `spin`, its `pole`…
export function aimed([x, y, z], to, length, extra) {
  const size = Math.hypot(...to), [a, b, c] = to.map((v) => v / size);
  return { at: [0, y + b * length, z + c * length], width: x + a * length, tip: Math.atan2(c, b) / DEG, lean: Math.asin(a) / DEG, ...extra };
}

// The fist of an arm that does not work, on the hip.
export const ON_HIP = { bar: { at: [0, 1.045, .030], width: .205, tip: 128, lean: -58, spin: 40, pole: [1, -.1, -.45] } };

// The same movement with the left arm only. `other`: what the right one does meanwhile.
export const oneSide = (move, { gear, other = ON_HIP, views = move.views }) => ({
  ...move,
  only: 'left',
  views,
  gear,
  pose(t) {
    const pose = move.pose(t);
    return { ...pose, arm: [pose.arm, other], bulge: [pose.bulge ?? 0, 0] };
  },
});
