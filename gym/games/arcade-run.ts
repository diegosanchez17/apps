// Runs one arcade game in its canvas: the «Toca para empezar» screen, the frame loop, input (taps, drags,
// swipes, keys), the shared effects (bursts of particles, floating words, screen shake) and the score on top.
// Each game only steps its own world and draws it; this owns the clock and the canvas.

import type { Rng } from './random';

export interface Theme {
  day: string; dayFrom: string; dayOn: string; text: string; muted: string; surface: string; raised: string; bg: string;
}

export interface Fx {
  burst(x: number, y: number, color: string, count?: number): void;
  text(text: string, x: number, y: number, color?: string, size?: number): void;
  shake(amount: number): void;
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
  // Dark in every theme: the score goes in white.
  night?: boolean;
  // Four ways: the finger can keep turning without being lifted.
  steer?(direction: Dir, fx: Fx): void;
  key?(key: string, fx: Fx): boolean;
}

export type SimFactory = (rng: Rng) => ArcadeSim;

// How far the finger goes to count as a turn.
const STEER_PX = 16;

interface Particle { x: number; y: number; vx: number; vy: number; life: number; color: string; size: number }
interface Floater { text: string; x: number; y: number; life: number; color: string; size: number }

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

export function mountArcade(canvas: HTMLCanvasElement, sim: ArcadeSim, options: { best: number; label: string; onEnd: (score: number) => void }): void {
  stopArcade();
  const ctx = canvas.getContext('2d')!;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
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
  let shake = 0;
  let particles: Particle[] = [];
  let floaters: Floater[] = [];
  let shownScore = 0;
  let bump = 0;

  const fx: Fx = {
    burst(x, y, color, count = 14) {
      if (reduced) count = Math.min(count, 4);
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const s = 60 + Math.random() * 220;
        particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 80, life: 0.5 + Math.random() * 0.4, color, size: 2 + Math.random() * 4 });
      }
    },
    text(text, x, y, color, size = 26) { floaters.push({ text, x, y, life: 0.9, color: color ?? theme.day, size }); },
    shake(amount) { if (!reduced) shake = Math.max(shake, amount); },
    buzz(pattern) { navigator.vibrate?.(pattern); },
  };

  const draw = () => {
    ctx.save();
    ctx.clearRect(0, 0, w, h);
    if (shake > 0.2) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    sim.draw(ctx, w, h, theme, started);
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 2));
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const f of floaters) {
      const t = 1 - f.life / 0.9;
      ctx.globalAlpha = Math.min(1, f.life * 2.5);
      ctx.font = `900 ${f.size * (1 + 0.25 * Math.max(0, 0.2 - t) * 5)}px system-ui, sans-serif`;
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(0,0,0,.35)';
      ctx.strokeText(f.text, f.x, f.y - t * 40);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y - t * 40);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    // Score, big and centred, with a little bump when it goes up.
    if (started) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.font = `900 ${44 * (1 + bump * 0.25)}px system-ui, sans-serif`;
      ctx.lineWidth = 6;
      ctx.strokeStyle = 'rgba(0,0,0,.25)';
      ctx.strokeText(String(shownScore), w / 2, 14);
      ctx.fillStyle = sim.night ? '#fff' : theme.text;
      ctx.fillText(String(shownScore), w / 2, 14);
    } else {
      ctx.fillStyle = 'rgba(0,0,0,.45)';
      ctx.fillRect(0, 0, w, h);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fff';
      ctx.font = '900 26px system-ui, sans-serif';
      ctx.fillText('Toca para empezar', w / 2, h / 2 - 12);
      ctx.font = '700 15px system-ui, sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,.8)';
      ctx.fillText(options.best ? `Récord: ${options.best}` : options.label, w / 2, h / 2 + 20);
    }
  };

  const tick = (now: number) => {
    const dt = Math.min(1 / 30, last ? (now - last) / 1000 : 1 / 60);
    last = now;
    if (!ended) sim.step(dt, fx, { w, h });
    for (const p of particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 600 * dt; p.life -= dt; }
    particles = particles.filter((p) => p.life > 0);
    for (const f of floaters) f.life -= dt;
    floaters = floaters.filter((f) => f.life > 0);
    shake *= Math.pow(0.002, dt);
    const score = sim.score();
    if (score !== shownScore) { shownScore = score; bump = 1; }
    bump = Math.max(0, bump - dt * 5);
    draw();
    if (sim.over() && !ended) { ended = true; endIn = 0.9; }
    if (ended) {
      endIn -= dt;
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
    } else sim.release?.(x, y, fx);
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
  draw();
}

// ---------- Drawing helpers shared by the games ----------

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
}

export const hsl = (h: number, s: number, l: number): string => `hsl(${((h % 360) + 360) % 360} ${s}% ${l}%)`;
