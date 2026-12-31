// Runs one arcade game in its canvas: the «Toca para empezar» screen, the frame loop, input (taps, drags,
// swipes, keys), the shared effects (bursts of particles, floating words, screen shake) and the score on top.
// Each game only steps its own world and draws it; this owns the clock and the canvas.

import { createParts, FX_FONT } from './parts';
import type { Rng } from './random';

export interface Theme {
  day: string; dayFrom: string; dayOn: string; text: string; muted: string; surface: string; raised: string; bg: string;
}

export interface Fx {
  burst(x: number, y: number, color: string, count?: number): void;
  // Ring, light, sparks and shards at once; 1 is a normal hit, 2 a big one.
  boom(x: number, y: number, color: string, power?: number): void;
  ring(x: number, y: number, color: string, to?: number): void;
  text(text: string, x: number, y: number, color?: string, size?: number): void;
  shake(amount: number): void;
  // The whole screen lights up for a moment.
  flash(color: string, amount?: number): void;
  // Time runs at `rate` for a moment: the big hits are felt.
  slow(rate: number, seconds: number): void;
  // The camera closes in and comes back.
  punch(amount: number): void;
  buzz(pattern: number | number[]): void;
}

export type Dir = 'up' | 'down' | 'left' | 'right';

// What a game gives the runner. Coordinates handed to it are fractions of the canvas (0–1).
export interface ArcadeSim {
  score(): number;
  over(): boolean;
  step(dt: number, fx: Fx, size: { w: number; h: number }): void;
  draw(ctx: CanvasRenderingContext2D, w: number, h: number, theme: Theme, playing: boolean): void;
  // Finger down / moved / lifted. A game with `swipe` gets its taps on lift (to tell them from swipes).
  press?(x: number, y: number, fx: Fx): void;
  move?(x: number, y: number): void;
  release?(x: number, y: number, fx: Fx): void;
  swipe?(direction: -1 | 1, fx: Fx): void;
  // Four ways: the finger can keep turning without being lifted.
  steer?(direction: Dir, fx: Fx): void;
  key?(key: string, fx: Fx): boolean;
  // With `swipe`: the finger flicked up.
  jump?(fx: Fx): void;
  // It draws its own bar under the score, so the one to the mark is left out.
  ownBar?: boolean;
}

export type SimFactory = (rng: Rng) => ArcadeSim;

// How far the finger goes to count as a turn.
const STEER_PX = 16;

let running: { canvas: HTMLCanvasElement; stop: () => void } | undefined;

export const isRunning = (canvas: Element): boolean => running?.canvas === canvas;

export function stopArcade(): void {
  running?.stop();
  running = undefined;
}

// Theme colours resolved to something a canvas understands (custom properties can hold color-mix()).
function readTheme(from: Element): Theme {
  const probe = document.createElement('span');
  probe.style.display = 'none';
  from.parentElement?.appendChild(probe);
  const test = document.createElement('canvas').getContext('2d')!;
  const v = (name: string, fallback: string) => {
    probe.style.color = `var(${name}, ${fallback})`;
    const color = getComputedStyle(probe).color;
    test.fillStyle = '#010203';
    test.fillStyle = color;
    return test.fillStyle === '#010203' ? fallback : color;
  };
  const theme = {
    day: v('--day', '#ff8a5b'), dayFrom: v('--day-from', '#ff8a5b'), dayOn: v('--day-on', '#ffffff'), text: v('--text', '#111111'),
    muted: v('--muted', '#777777'), surface: v('--surface', '#ffffff'), raised: v('--raised', '#f3f3f3'), bg: v('--bg', '#fafafa'),
  };
  probe.remove();
  return theme;
}

export interface ArcadeOptions {
  best: number;
  // What to do, under «Toca para empezar».
  label: string;
  // The score that passes the game, and its colours.
  target: number;
  accent: string;
  ink: string;
  onEnd: (score: number) => void;
}

// How long the last blow is seen before the result comes.
const END_FOR = 1.15;

export function mountArcade(canvas: HTMLCanvasElement, sim: ArcadeSim, options: ArcadeOptions): void {
  stopArcade();
  const ctx = canvas.getContext('2d')!;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.motion === 'reduce';
  let theme = readTheme(canvas);
  let w = 0;
  let h = 0;
  const fit = () => {
    const dpr = Math.min(3, devicePixelRatio || 1);
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  fit();

  let started = false;
  let ended = false;
  let endIn = 0;
  let frame = 0;
  let last = 0;
  let clock = 0;
  let shake = 0;
  let zoom = 0;
  let light = { color: '#fff', left: 0 };
  let slow = { rate: 1, left: 0 };
  let shownScore = 0;
  let bump = 0;
  let share = 0;
  let passed = false;
  const parts = createParts(reduced);

  const fx: Fx = {
    burst(x, y, color, count = 14) { parts.sparks(x, y, color, count * 0.7); parts.shards(x, y, color, count * 0.5); },
    boom: parts.boom,
    ring: parts.ring,
    text(text, x, y, color, size = 26) {
      // Kept inside, whatever its length.
      ctx.font = `900 ${size}px ${FX_FONT}`;
      const half = Math.min(w / 2, ctx.measureText(text).width * 0.62);
      parts.say(text, Math.max(half, Math.min(w - half, x)), Math.max(size, y), color ?? theme.day, size);
    },
    shake(amount) { if (!reduced) shake = Math.max(shake, amount); },
    flash(color, amount = 0.35) { light = { color, left: reduced ? amount * 0.4 : amount }; },
    slow(rate, seconds) { if (!reduced) slow = { rate, left: seconds }; },
    punch(amount) { if (!reduced) zoom = Math.max(zoom, amount); },
    buzz(pattern) { navigator.vibrate?.(pattern); },
  };

  // The score, big and centred, and under it how near the mark is.
  const drawScore = () => {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.lineJoin = 'round';
    ctx.font = `900 ${46 * (1 + bump * 0.22)}px ${FX_FONT}`;
    ctx.lineWidth = 8;
    ctx.strokeStyle = 'rgba(6,2,16,.5)';
    ctx.strokeText(String(shownScore), w / 2, 12);
    ctx.fillStyle = passed ? '#ffdf6b' : '#fff';
    ctx.fillText(String(shownScore), w / 2, 12);
    if (sim.ownBar) return;
    const [bw, bh, by] = [Math.min(150, w * 0.42), 8, 64];
    const bx = (w - bw) / 2;
    roundRect(ctx, bx - 2, by - 2, bw + 4, bh + 4, 6);
    ctx.fillStyle = 'rgba(6,2,16,.5)';
    ctx.fill();
    if (share > 0.01) {
      roundRect(ctx, bx, by, Math.max(bh, bw * share), bh, bh / 2);
      ctx.fillStyle = passed ? '#ffd23f' : options.accent;
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.55)';
      roundRect(ctx, bx + 3, by + 1.5, Math.max(0, bw * share - 6), 2, 1);
      ctx.fill();
    }
    ctx.font = `800 12px ${FX_FONT}`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.lineWidth = 4;
    ctx.strokeText(String(options.target), bx + bw + 8, by + bh / 2);
    ctx.fillStyle = '#fff';
    ctx.fillText(String(options.target), bx + bw + 8, by + bh / 2);
  };

  // Before the first touch: the game behind, and a button that breathes.
  const drawStart = () => {
    const shade = ctx.createLinearGradient(0, 0, 0, h);
    shade.addColorStop(0, 'rgba(6,2,16,.35)');
    shade.addColorStop(0.5, 'rgba(6,2,16,.72)');
    shade.addColorStop(1, 'rgba(6,2,16,.35)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, w, h);
    const beat = reduced ? 0 : (1 + Math.sin(clock * 3.4)) / 2;
    const r = Math.min(46, h * 0.09);
    const [cx, cy] = [w / 2, h / 2 - r * 0.9];
    ctx.globalAlpha = 0.5 * (1 - beat);
    ctx.strokeStyle = options.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, r + 5 + beat * 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.arc(cx, cy + 5, r, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,.45)';
    ctx.fill();
    const face = ctx.createLinearGradient(0, cy - r, 0, cy + r);
    face.addColorStop(0, '#fff');
    face.addColorStop(0.35, options.accent);
    face.addColorStop(1, options.accent);
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = face;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.26, cy - r * 0.4);
    ctx.lineTo(cx + r * 0.46, cy);
    ctx.lineTo(cx - r * 0.26, cy + r * 0.4);
    ctx.closePath();
    ctx.lineJoin = 'round';
    ctx.lineWidth = r * 0.16;
    ctx.fillStyle = ctx.strokeStyle = options.ink;
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff';
    ctx.font = `900 25px ${FX_FONT}`;
    ctx.fillText('Toca para empezar', w / 2, cy + r + 36);
    ctx.font = `700 15px ${FX_FONT}`;
    ctx.fillStyle = 'rgba(255,255,255,.86)';
    ctx.fillText(options.label, w / 2, cy + r + 64);
    if (options.best) {
      ctx.fillStyle = '#ffdf6b';
      ctx.fillText(`Récord: ${options.best}`, w / 2, cy + r + 88);
    }
  };

  const draw = () => {
    ctx.save();
    ctx.clearRect(0, 0, w, h);
    if (zoom > 0.002) { ctx.translate(w / 2, h / 2); ctx.scale(1 + zoom, 1 + zoom); ctx.translate(-w / 2, -h / 2); }
    if (shake > 0.2) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    sim.draw(ctx, w, h, theme, started);
    parts.draw(ctx);
    ctx.restore();
    if (light.left > 0) {
      ctx.globalAlpha = Math.min(0.6, light.left);
      ctx.fillStyle = light.color;
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = 1;
    }
    if (started) drawScore();
    else drawStart();
  };

  const tick = (now: number) => {
    const real = Math.min(1 / 30, last ? (now - last) / 1000 : 1 / 60);
    last = now;
    clock += real;
    if (!started) {
      // Closed or drawn again without a word: it goes with its canvas.
      if (!canvas.isConnected) return;
      draw();
      frame = requestAnimationFrame(tick);
      return;
    }
    const dt = slow.left > 0 ? real * slow.rate : real;
    slow.left -= real;
    sim.step(ended ? dt * 0.35 : dt, fx, { w, h });
    parts.step(real);
    shake *= Math.pow(0.002, real);
    zoom *= Math.pow(0.004, real);
    light.left = Math.max(0, light.left - real * 1.6);
    const score = sim.score();
    if (score !== shownScore) { shownScore = score; bump = 1; }
    bump = Math.max(0, bump - real * 5);
    share += (Math.min(1, score / options.target) - share) * Math.min(1, real * 9);
    if (!passed && score >= options.target) {
      // The mark: from here on it is all for the record.
      passed = true;
      fx.flash('#ffd23f', 0.4);
      parts.boom(w / 2, 40, '#ffd23f', 2);
      parts.say('¡META!', w / 2, h * 0.3, '#ffdf6b', 46);
      fx.buzz([20, 40, 20, 40, 60]);
    }
    draw();
    if (sim.over() && !ended) { ended = true; endIn = reduced ? 0.5 : END_FOR; fx.flash('#ff3b4e', 0.45); fx.punch(0.09); }
    if (ended) {
      endIn -= real;
      if (endIn <= 0) {
        const end = options.onEnd;
        stopArcade();
        end(sim.score());
        return;
      }
    }
    frame = requestAnimationFrame(tick);
  };

  const at = (event: PointerEvent): [number, number] => {
    const box = canvas.getBoundingClientRect();
    return [(event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height];
  };
  let down: { x: number; y: number; px: number; py: number; id: number } | undefined;
  const start = () => {
    started = true;
    last = 0;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(tick);
  };
  const onDown = (event: PointerEvent) => {
    event.preventDefault();
    if (ended) return;
    if (!started) {
      start();
      // The touch that starts it can already be the first turn.
      if (!sim.steer) return;
    }
    canvas.setPointerCapture?.(event.pointerId);
    const [x, y] = at(event);
    down = { x, y, px: event.clientX, py: event.clientY, id: event.pointerId };
    if (!sim.swipe) sim.press?.(x, y, fx);
  };
  const onMove = (event: PointerEvent) => {
    if (!started || ended) return;
    const [x, y] = at(event);
    sim.move?.(x, y);
    if (down && sim.swipe && event.pointerId === down.id) {
      const dx = event.clientX - down.px;
      if (Math.abs(dx) > 28 && Math.abs(dx) > Math.abs(event.clientY - down.py)) {
        sim.swipe(dx > 0 ? 1 : -1, fx);
        down = undefined;
      } else if (sim.jump && event.clientY - down.py < -28) {
        sim.jump(fx);
        down = undefined;
      }
    }
    if (down && sim.steer && event.pointerId === down.id) {
      const dx = event.clientX - down.px;
      const dy = event.clientY - down.py;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < STEER_PX) return;
      sim.steer(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'), fx);
      down = { ...down, px: event.clientX, py: event.clientY };
    }
  };
  const onUp = (event: PointerEvent) => {
    if (!started || ended) return;
    const [x, y] = at(event);
    if (sim.swipe) {
      if (down && event.pointerId === down.id) sim.press?.(x, y, fx);
    } else if (down) sim.release?.(x, y, fx);
    down = undefined;
  };
  const onKey = (event: KeyboardEvent) => {
    if (ended || !canvas.isConnected) return;
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      if (!started) { start(); return; }
      if (event.repeat) return;
      if (!sim.key?.(event.key, fx)) { sim.press?.(0.5, 0.5, fx); sim.release?.(0.5, 0.5, fx); }
      return;
    }
    if (started && sim.key?.(event.key, fx)) event.preventDefault();
  };
  const onResize = () => { fit(); theme = readTheme(canvas); if (!started) draw(); };
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', () => { down = undefined; });
  canvas.addEventListener('keydown', onKey);
  addEventListener('resize', onResize);
  running = {
    canvas,
    stop: () => {
      cancelAnimationFrame(frame);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('keydown', onKey);
      removeEventListener('resize', onResize);
    },
  };
  if (reduced) draw();
  else frame = requestAnimationFrame(tick);
}

// ---------- Drawing helpers shared by the games ----------

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
}

export const hsl = (h: number, s: number, l: number): string => `hsl(${((h % 360) + 360) % 360} ${s}% ${l}%)`;
