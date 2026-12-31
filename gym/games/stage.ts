// The stage of the games that are not drawn in a canvas of their own: the scene behind the board and a canvas over
// everything for the effects. That canvas only runs while something is moving in it.

import { prefersReducedMotion } from '../../shared/motion';
import { createParts, type Parts } from './parts';

// Two beams of light, the glow of the floor and some dust in the air; the colours come from worlds.ts.
export const SCENE = `<div class="games-scene" aria-hidden="true"><i class="gs-beam"></i><i class="gs-beam"></i><i class="gs-floor"></i>${
  Array.from({ length: 9 }, (_, i) => `<b style="--x:${(i * 37 + 9) % 100};--s:${2 + (i * 7) % 4};--t:${11 + (i * 5) % 9};--d:${-((i * 17) % 20)}"></b>`).join('')}</div>`;

let canvas: HTMLCanvasElement | undefined;
let parts: Parts = createParts();
let frame = 0;
let last = 0;

export function mountStage(layer: HTMLElement): void {
  canvas = document.createElement('canvas');
  canvas.className = 'games-fx';
  canvas.setAttribute('aria-hidden', 'true');
  layer.appendChild(canvas);
}

function wake(): void {
  if (frame || !canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const ratio = Math.min(devicePixelRatio || 1, 2);
  const [width, height] = [canvas.clientWidth, canvas.clientHeight];
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  ctx.scale(ratio, ratio);
  last = performance.now();
  const tick = (now: number): void => {
    parts.step(Math.min(1 / 30, Math.max(0, (now - last) / 1000)));
    last = now;
    ctx.clearRect(0, 0, width, height);
    if (!parts.alive()) { frame = 0; return; }
    parts.draw(ctx);
    frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
}

export function clearStage(): void {
  parts.clear();
}

type Spot = Element | null | undefined | readonly [number, number];

// The middle of an element (or a point), on the screen; nothing for one that is not there.
export function spotOf(at: Spot): [number, number] | undefined {
  if (!at) return undefined;
  if (!(at instanceof Element)) return [at[0], at[1]];
  const box = at.getBoundingClientRect();
  return box.width ? [box.left + box.width / 2, box.top + box.height / 2] : undefined;
}

// Each effect is asked for by place; the setting for less motion is read every time, as it can change with the app open.
function put(at: Spot, show: (x: number, y: number) => void): void {
  const spot = spotOf(at);
  if (!spot || !canvas) return;
  if (!parts.alive()) parts = createParts(prefersReducedMotion());
  show(...spot);
  wake();
}

export const boom = (at: Spot, color: string, power = 1): void => put(at, (x, y) => parts.boom(x, y, color, power));
export const sparks = (at: Spot, color: string, count = 10, power = 1): void => put(at, (x, y) => parts.sparks(x, y, color, count, power));
export const shards = (at: Spot, color: string, count = 6, power = 1): void => put(at, (x, y) => parts.shards(x, y, color, count, power));
export const ring = (at: Spot, color: string, to = 60, width = 6): void => put(at, (x, y) => parts.ring(x, y, color, to, width));
export const glow = (at: Spot, color: string, size = 90): void => put(at, (x, y) => parts.glow(x, y, color, size));

// Words that jump out over an element, never cut by the edge of the screen.
export function say(at: Spot, text: string, color = '#fff', size = 30): void {
  put(at, (x, y) => {
    const half = Math.min(innerWidth / 2, text.length * size * 0.34);
    parts.say(text, Math.max(half, Math.min(innerWidth - half, x)), Math.max(size + 8, y), color, size);
  });
}

// A copy of an element flies from where it was to where it is now, in an arc, and leaves nothing behind.
export function fly(layer: HTMLElement, copy: Element, from: DOMRect, to: DOMRect, options: { duration?: number; lift?: number; end?: () => void } = {}): void {
  if (prefersReducedMotion() || !from.width || !to.width) { options.end?.(); return; }
  const el = copy.cloneNode(true) as HTMLElement;
  el.classList.add('games-fly');
  el.setAttribute('aria-hidden', 'true');
  el.style.width = `${from.width}px`;
  el.style.height = `${from.height}px`;
  layer.appendChild(el);
  const scale = to.width / from.width;
  const [x, y] = [to.left + (to.width - from.width) / 2, to.top + (to.height - from.height) / 2];
  const lift = options.lift ?? 40;
  const [mx, my] = [(from.left + x) / 2, Math.min(from.top, y) - lift];
  const done = (): void => { el.remove(); options.end?.(); };
  const flight = el.animate([
    { transform: `translate(${from.left}px, ${from.top}px)`, easing: 'cubic-bezier(.2,.7,.4,1)' },
    { transform: `translate(${mx}px, ${my}px) scale(${(1 + scale) / 2 + 0.12})`, easing: 'cubic-bezier(.6,0,.8,.4)' },
    { transform: `translate(${x}px, ${y}px) scale(${scale})` },
  ], { duration: options.duration ?? 340, fill: 'forwards' });
  flight.onfinish = done;
  flight.oncancel = done;
}
