// The show for a finished workout, on a canvas over the screen. It never blocks the page (no pointer events) and removes
// itself when the last piece is gone. With reduced motion there is none.
import { prefersReducedMotion } from '../shared/motion';
import { paintPiece, type Stamps } from './celebrate-art';
import { stage, type CelebrationStyle } from './celebrate-shows';
import { createWorld } from './celebrate-world';

export type { CelebrationStyle };

// After a pause (a hidden tab, a slow phone) it goes on from where it was instead of jumping ahead.
const LONGEST_STEP = 0.05;

// `bursts` trims the show: a finished rest game gets the first three waves, a finished workout all nine.
// `style` is the celebration bought in «Tienda»; fireworks are the default. `host` keeps it inside an element, which places
// the canvas with its own CSS, instead of over the whole screen.
export function celebrate(colors: string[], options: { bursts?: number; style?: CelebrationStyle; host?: HTMLElement } = {}): void {
  if (prefersReducedMotion() || colors.length === 0) return;

  const canvas = document.createElement('canvas');
  canvas.className = 'celebrate';
  canvas.setAttribute('aria-hidden', 'true');
  (options.host ?? document.body).appendChild(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) { canvas.remove(); return; }

  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const width = options.host ? canvas.clientWidth : window.innerWidth;
  const height = options.host ? canvas.clientHeight : window.innerHeight;
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  ctx.scale(ratio, ratio);

  const world = createWorld(width, height);
  const stamps: Stamps = new Map();
  stage(world, options.style ?? 'fireworks', colors, options.bursts);

  let last = performance.now();
  const frame = (now: number): void => {
    // Its sheet was closed.
    if (!canvas.isConnected) return;
    world.step(Math.max(0, Math.min(LONGEST_STEP, (now - last) / 1000)));
    last = now;
    ctx.clearRect(0, 0, width, height);
    for (const piece of world.pieces) paintPiece(ctx, piece, stamps, ratio);
    if (world.isOver()) canvas.remove();
    else requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
