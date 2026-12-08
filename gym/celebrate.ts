// Fireworks for a finished workout: a few bursts in the routine's colours on a canvas over the whole
// screen. It never blocks the page (no pointer events) and removes itself when the last spark fades.
// With reduced motion there is no animation at all.
import { prefersReducedMotion } from '../shared/motion';

export type CelebrationStyle = 'fireworks' | 'confetti' | 'stars' | 'gold' | 'hearts' | 'bubbles' | 'snow' | 'balloons' | 'dumbbells';

type Shape = 'dot' | 'paper' | 'star' | 'coin' | 'heart' | 'bubble' | 'flake' | 'balloon' | 'dumbbell';

interface Spark {
  x: number; y: number;
  vx: number; vy: number;
  life: number; // 1 → 0
  decay: number;
  size: number;
  color: string;
  shape: Shape;
  gravity: number;
  rot: number; // radians, for shapes that spin
  spin: number;
}

const GRAVITY = 0.045;
const DRAG = 0.987;
const GOLD = ['#ffd700', '#f5b700', '#ffe680', '#d4a017', '#fff1a8'];
// Icy blues: plain white would vanish on a light background.
const ICE = ['#93c5fd', '#60a5fa', '#bae6fd', '#38bdf8', '#cbd5e1'];

function star(ctx: CanvasRenderingContext2D, r: number): void {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 ? r * 0.45 : r;
    const angle = (i / 10) * Math.PI * 2 - Math.PI / 2;
    ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
  }
  ctx.closePath();
  ctx.fill();
}

function bubble(ctx: CanvasRenderingContext2D, r: number): void {
  ctx.lineWidth = Math.max(1.5, r * 0.18);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  // The shine that makes it read as a bubble.
  ctx.beginPath();
  ctx.arc(-r * 0.35, -r * 0.35, r * 0.22, 0, Math.PI * 2);
  ctx.fill();
}

function flake(ctx: CanvasRenderingContext2D, r: number): void {
  ctx.lineWidth = Math.max(1.5, r * 0.22);
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    const angle = (i / 3) * Math.PI;
    ctx.moveTo(Math.cos(angle) * r, Math.sin(angle) * r);
    ctx.lineTo(-Math.cos(angle) * r, -Math.sin(angle) * r);
  }
  ctx.stroke();
}

function balloon(ctx: CanvasRenderingContext2D, r: number): void {
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.8, r, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, r);
  ctx.lineTo(-r * 0.15, r * 1.2);
  ctx.lineTo(r * 0.15, r * 1.2);
  ctx.fill();
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, r * 1.2);
  ctx.quadraticCurveTo(r * 0.3, r * 1.8, 0, r * 2.4);
  ctx.stroke();
}

function dumbbell(ctx: CanvasRenderingContext2D, r: number): void {
  ctx.fillRect(-r, -r * 0.12, r * 2, r * 0.24);
  for (const side of [-1, 1]) {
    ctx.fillRect(side * r * 0.95 - r * 0.2, -r * 0.6, r * 0.4, r * 1.2);
    ctx.fillRect(side * r * 0.6 - r * 0.12, -r * 0.42, r * 0.24, r * 0.84);
  }
}

function heart(ctx: CanvasRenderingContext2D, r: number): void {
  ctx.beginPath();
  ctx.moveTo(0, r * 0.9);
  ctx.bezierCurveTo(-r * 1.4, -r * 0.1, -r * 0.6, -r * 1.2, 0, -r * 0.4);
  ctx.bezierCurveTo(r * 0.6, -r * 1.2, r * 1.4, -r * 0.1, 0, r * 0.9);
  ctx.fill();
}

// One spark that is not a plain dot, at its position and turn.
function paint(ctx: CanvasRenderingContext2D, s: Pick<Spark, 'x' | 'y' | 'rot' | 'size' | 'color' | 'shape'>): void {
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(s.rot);
  ctx.fillStyle = s.color;
  ctx.strokeStyle = s.color;
  // Paper and coins turn over as they fall: squash one axis with the spin.
  if (s.shape === 'paper') { ctx.scale(1, Math.cos(s.rot * 2)); ctx.fillRect(-s.size / 2, -s.size * 0.3, s.size, s.size * 0.6); }
  else if (s.shape === 'coin') { ctx.scale(Math.cos(s.rot * 2), 1); ctx.beginPath(); ctx.arc(0, 0, s.size / 2, 0, Math.PI * 2); ctx.fill(); }
  else if (s.shape === 'star') star(ctx, s.size);
  else if (s.shape === 'bubble') bubble(ctx, s.size);
  else if (s.shape === 'flake') flake(ctx, s.size);
  else if (s.shape === 'balloon') balloon(ctx, s.size);
  else if (s.shape === 'dumbbell') dumbbell(ctx, s.size);
  else if (s.shape === 'dot') { ctx.beginPath(); ctx.arc(0, 0, s.size, 0, Math.PI * 2); ctx.fill(); }
  else heart(ctx, s.size);
  ctx.restore();
}

// A still picture of a celebration for its shop card: a few of its own pieces, in its own colours.
const SAMPLE_COLORS = ['#e8559a', '#3d7dca', '#f5b700', '#22a06b', '#f97316'];
const SAMPLE: Record<CelebrationStyle, { shape: Shape; size: number; colors?: string[] }> = {
  fireworks: { shape: 'dot', size: 3 }, confetti: { shape: 'paper', size: 11 }, stars: { shape: 'star', size: 8 },
  gold: { shape: 'coin', size: 13, colors: GOLD }, hearts: { shape: 'heart', size: 8 }, bubbles: { shape: 'bubble', size: 7 },
  snow: { shape: 'flake', size: 6, colors: ICE }, balloons: { shape: 'balloon', size: 8 }, dumbbells: { shape: 'dumbbell', size: 9 },
};
// Fixed spots across an 88 × 56 picture, so every card looks settled rather than random.
const SPOTS = [[14, 16, -0.4], [38, 10, 0.3], [64, 18, -0.2], [26, 38, 0.5], [52, 36, -0.5], [76, 40, 0.2]];
const samples = new Map<CelebrationStyle, string>();

export function sample(style: CelebrationStyle): string {
  const cached = samples.get(style);
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  const ratio = 2;
  canvas.width = 88 * ratio;
  canvas.height = 56 * ratio;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.scale(ratio, ratio);
  const look = SAMPLE[style];
  const colors = look.colors ?? SAMPLE_COLORS;
  // Fireworks: one burst of dots around the middle instead of scattered pieces.
  const spots = style === 'fireworks'
    ? Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * Math.PI * 2; const r = i % 2 ? 22 : 15; return [44 + Math.cos(a) * r, 28 + Math.sin(a) * r * 0.8, 0]; })
    : SPOTS;
  spots.forEach(([x, y, rot], i) => paint(ctx, { x, y: style === 'balloons' ? y - 6 : y, rot, size: look.size * (i % 2 ? 0.85 : 1), color: colors[i % colors.length], shape: look.shape }));
  const url = canvas.toDataURL('image/png');
  samples.set(style, url);
  return url;
}

// `bursts` trims the show: a finished rest game gets the first three, a finished workout all nine.
// `style` is the celebration bought in «Tienda»; fireworks are the default.
export function celebrate(colors: string[], options: { bursts?: number; style?: CelebrationStyle } = {}): void {
  if (prefersReducedMotion() || colors.length === 0) return;
  const style = options.style ?? 'fireworks';
  if (style === 'gold') colors = GOLD;
  if (style === 'snow') colors = ICE;

  const canvas = document.createElement('canvas');
  canvas.className = 'celebrate';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) { canvas.remove(); return; }

  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const width = window.innerWidth;
  const height = window.innerHeight;
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  ctx.scale(ratio, ratio);

  const sparks: Spark[] = [];
  const pick = (): string => colors[Math.floor(Math.random() * colors.length)];

  const spark = (fields: Partial<Spark> & Pick<Spark, 'x' | 'y' | 'vx' | 'vy'>): void => {
    sparks.push({
      life: 1, decay: 0.006 + Math.random() * 0.005, size: 3 + Math.random() * 2.5, color: pick(),
      shape: 'dot', gravity: GRAVITY, rot: Math.random() * Math.PI * 2, spin: 0, ...fields,
    });
  };
  // Bursts scale with the screen, so they fill a phone and still look big on a tablet.
  const power = Math.min(width, height) / 110;

  // One wave of the chosen style. Fireworks and stars burst at (x, y); the rest fall or rise in a band around x.
  const burst = (x: number, y: number): void => {
    const color = pick();
    const band = (spread: number): number => x + (Math.random() - 0.5) * spread * width;
    // Mostly the burst's colour, with a few of the others mixed in.
    const tint = (): string => (Math.random() < 0.75 ? color : pick());
    if (style === 'fireworks' || style === 'stars') {
      const count = style === 'stars' ? 26 : 90;
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + Math.random() * 0.2;
        const speed = power * (style === 'stars' ? 0.6 + Math.random() * 0.7 : 0.9 + Math.random() * 1.1);
        spark({
          x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, color: tint(),
          ...(style === 'stars' && { shape: 'star', size: 7 + Math.random() * 5, decay: 0.005 + Math.random() * 0.003, spin: (Math.random() - 0.5) * 0.12, gravity: 0.03 }),
        });
      }
    } else if (style === 'snow' || style === 'dumbbells') {
      // Snow drifts down slowly; dumbbells tumble down a little faster.
      const snow = style === 'snow';
      for (let i = 0; i < (snow ? 40 : 12); i++) {
        spark({
          x: band(0.5), y: -20 - Math.random() * 90,
          vx: (Math.random() - 0.5) * (snow ? 1 : 1.6), vy: snow ? 0.8 + Math.random() * 1.2 : 2 + Math.random() * 2,
          shape: snow ? 'flake' : 'dumbbell', size: snow ? 4 + Math.random() * 5 : 9 + Math.random() * 6, color: tint(),
          gravity: snow ? 0.008 : 0.035, decay: snow ? 0.003 + Math.random() * 0.002 : 0.004 + Math.random() * 0.002,
          spin: (Math.random() - 0.5) * (snow ? 0.04 : 0.14),
        });
      }
    } else if (style === 'bubbles' || style === 'balloons') {
      // Both rise from below the screen; balloons are fewer, bigger and sway less.
      const balloons = style === 'balloons';
      for (let i = 0; i < (balloons ? 7 : 22); i++) {
        spark({
          x: band(balloons ? 0.5 : 0.4), y: height + 20 + Math.random() * 80,
          vx: (Math.random() - 0.5) * (balloons ? 0.6 : 1.2), vy: -(balloons ? 2 + Math.random() * 1.5 : 1.8 + Math.random() * 2.2),
          shape: balloons ? 'balloon' : 'bubble', size: balloons ? 16 + Math.random() * 8 : 5 + Math.random() * 9, color: tint(),
          gravity: balloons ? -0.008 : -0.01, decay: (balloons ? 0.0022 : 0.0035) + Math.random() * 0.0015,
          spin: (Math.random() - 0.5) * 0.02, rot: (Math.random() - 0.5) * (balloons ? 0.3 : 0),
        });
      }
    } else if (style === 'confetti' || style === 'gold') {
      // A curtain from above the screen that flutters down.
      for (let i = 0; i < 46; i++) {
        spark({
          x: band(0.5), y: -20 - Math.random() * 80,
          vx: (Math.random() - 0.5) * 2.2, vy: 1.5 + Math.random() * 2.5,
          shape: style === 'gold' ? 'coin' : 'paper', size: style === 'gold' ? 8 + Math.random() * 5 : 5 + Math.random() * 4,
          gravity: 0.03, decay: 0.0035 + Math.random() * 0.002, spin: (Math.random() - 0.5) * 0.3,
        });
      }
    } else {
      // Hearts float up from the bottom and fade out on the way.
      for (let i = 0; i < 14; i++) {
        spark({
          x: band(0.4), y: height + 20 + Math.random() * 60,
          vx: (Math.random() - 0.5) * 1.2, vy: -(2.6 + Math.random() * 2.4), color: tint(),
          shape: 'heart', size: 8 + Math.random() * 8, gravity: -0.012, decay: 0.0045 + Math.random() * 0.002,
          spin: (Math.random() - 0.5) * 0.03, rot: (Math.random() - 0.5) * 0.5,
        });
      }
    }
  };

  // Staggered bursts across the upper part of the screen.
  const plan = [
    { at: 0, x: 0.3, y: 0.3 },
    { at: 260, x: 0.72, y: 0.22 },
    { at: 560, x: 0.5, y: 0.42 },
    { at: 900, x: 0.2, y: 0.18 },
    { at: 1200, x: 0.8, y: 0.36 },
    { at: 1550, x: 0.42, y: 0.2 },
    { at: 1900, x: 0.65, y: 0.45 },
    { at: 2250, x: 0.28, y: 0.4 },
    { at: 2600, x: 0.55, y: 0.26 },
  ].slice(0, options.bursts ?? 9);
  const start = performance.now();
  let last = start;
  let next = 0;

  const frame = (now: number): void => {
    const elapsed = now - start;
    // Steps are measured in 60 Hz frames, so a 120 Hz screen does not play it twice as fast.
    const step = Math.min(3, (now - last) / (1000 / 60));
    last = now;
    while (next < plan.length && plan[next].at <= elapsed) {
      const shot = plan[next++];
      burst(shot.x * width + (Math.random() - 0.5) * 30, shot.y * height + (Math.random() - 0.5) * 30);
    }

    ctx.clearRect(0, 0, width, height);
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      const drag = DRAG ** step;
      s.vx *= drag;
      s.vy = s.vy * drag + s.gravity * step;
      s.x += s.vx * step;
      s.y += s.vy * step;
      s.rot += s.spin * step;
      s.life -= s.decay * step;
      if (s.life <= 0) { sparks.splice(i, 1); continue; }
      ctx.globalAlpha = Math.min(1, s.life * 1.4);
      ctx.fillStyle = s.color;
      if (s.shape === 'dot') {
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size * (0.4 + s.life * 0.6), 0, Math.PI * 2);
        ctx.fill();
        continue;
      }
      paint(ctx, s);
    }

    if (sparks.length || next < plan.length) requestAnimationFrame(frame);
    else canvas.remove();
  };
  requestAnimationFrame(frame);
}
