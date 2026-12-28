// Where the pets of the plaza go: beside whoever they live with, a little behind when they walk. Pure; plaza-stage.ts draws them.

import { MAX_FRAME_MS } from './plaza-steps';
import { scaleAt, type Point } from './plaza-view';

const BESIDE = 40; // From the middle of one to the middle of the other, at full size.
const EDGE = 16;
const RIGHT = 390 - EDGE;

// `side`: 1, on the right as it is seen; -1, on the left. `floor`: how far under them the ground is, for whoever sits or hangs.
export function petSpot(owner: Point, side: 1 | -1, floor = 0): Point {
  const y = owner.y + floor + 1;
  const far = BESIDE * scaleAt(y);
  const x = owner.x + side * far;
  return { x: x < EDGE || x > RIGHT ? owner.x - side * far : x, y };
}

// Faster the further behind it is.
export function followOn(at: Point, to: Point, ms: number): Point {
  const gap = Math.hypot(to.x - at.x, to.y - at.y);
  if (!gap) return at;
  const step = (Math.min(110, 14 + gap * 2.4) * Math.min(ms, MAX_FRAME_MS)) / 1000;
  if (step >= gap) return to;
  return { x: at.x + ((to.x - at.x) * step) / gap, y: at.y + ((to.y - at.y) * step) / gap };
}
