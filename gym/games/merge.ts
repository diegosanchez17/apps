// Fusiona pesos: drop weight plates into a bucket; they fall, roll and pile up. Two plates of the same weight
// that touch fuse into the next one (1,25 → 2,5 → 5 → 10 → 15 → 20 → 25 kg), scoring more the heavier it is;
// two 25 kg plates fuse and vanish for a bonus. If the pile stays over the line at the top, the run is over.
// Every run ends: the plates dropped get heavier as it goes, the danger line comes down from early on, and the
// danger drains slowly instead of resetting, so a pile that churns around the line (fusing, settling, fusing
// again) still fills it.
// The world is 1 wide and MG_HEIGHT tall, y downwards.

import type { ArcadeSim, Fx } from './arcade-run';
import { randomInt, type Rng } from './random';

export const MG_HEIGHT = 1.3;
export const MG_LINE = 0.24;
export const MG_TIERS = [
  { kg: 1.25, r: 0.05, color: '#cbd5e1', dark: '#8794a7', ink: '#334155' },
  { kg: 2.5, r: 0.062, color: '#475569', dark: '#273142', ink: '#fff' },
  { kg: 5, r: 0.078, color: '#f1f5f9', dark: '#b8c2cf', ink: '#1e293b' },
  { kg: 10, r: 0.098, color: '#22c55e', dark: '#15803d', ink: '#fff' },
  { kg: 15, r: 0.12, color: '#eab308', dark: '#a16207', ink: '#fff' },
  { kg: 20, r: 0.145, color: '#3b82f6', dark: '#1d4ed8', ink: '#fff' },
  { kg: 25, r: 0.172, color: '#e5484d', dark: '#a61b22', ink: '#fff' },
] as const;
// Points for fusing into each weight (index = the new plate), and for two 25 kg plates.
export const MG_POINTS = [0, 1, 2, 4, 6, 8, 10];
export const MG_TOP_BONUS = 30;
const GRAVITY = 3.2;
const SUBSTEPS = 5;
const DROP_EVERY = 0.45;
const DANGER_FOR = 1.8;
// Below the line the danger drains at this fraction of the rate it fills.
const DANGER_DRAIN = 0.5;
// After this many drops the line starts to come down, this much per drop, to at most MG_LINE_LOWEST.
// Set by simulation so a run lasts about half of what it did (≈75 drops), still well past the 150-point mark.
const LINE_FROM = 10;
const LINE_STEP = 0.008;
export const MG_LINE_LOWEST = 0.9;

// Where the danger line is after `drops` plates.
export const dangerLine = (drops: number): number => Math.min(MG_LINE_LOWEST, MG_LINE + Math.max(0, drops - LINE_FROM) * LINE_STEP);

export interface Disc { x: number; y: number; vx: number; vy: number; tier: number; age: number }

export interface MergeWorld {
  discs: Disc[];
  aim: number;
  next: number;
  cooldown: number;
  score: number;
  danger: number;
  drops: number;
  over: boolean;
}

export interface Fusion { x: number; y: number; tier: number; gone: boolean }

export function newMerge(rng: Rng): MergeWorld {
  return { discs: [], aim: 0.5, next: randomInt(rng, 2), cooldown: 0, score: 0, danger: 0, drops: 0, over: false };
}

const radius = (d: Disc): number => MG_TIERS[d.tier].r;

// Mostly the small ones at first; then more 5s, then 10s and 15s, so the bucket fills sooner the longer the run.
export function nextTier(drops: number, rng: Rng): number {
  const fifteen = Math.min(0.25, Math.max(0, (drops - 120) * 0.003));
  const ten = Math.min(0.3, Math.max(0, (drops - 40) * 0.004));
  const five = Math.min(0.35, 0.15 + drops * 0.003);
  const roll = rng();
  if (roll < fifteen) return 4;
  if (roll < fifteen + ten) return 3;
  if (roll < fifteen + ten + five) return 2;
  return randomInt(rng, 2);
}

export function dropDisc(world: MergeWorld, rng: Rng): boolean {
  if (world.over || world.cooldown > 0) return false;
  const r = MG_TIERS[world.next].r;
  const x = Math.min(1 - r, Math.max(r, world.aim));
  world.discs.push({ x, y: MG_LINE - r - 0.04, vx: 0, vy: 0.2, tier: world.next, age: 0 });
  world.drops++;
  world.next = nextTier(world.drops, rng);
  world.cooldown = DROP_EVERY;
  return true;
}

// Advances the world; returns the fusions it made (for the effects).
export function stepMerge(world: MergeWorld, dt: number): Fusion[] {
  const fusions: Fusion[] = [];
  world.cooldown = Math.max(0, world.cooldown - dt);
  if (world.over) return fusions;
  const h = dt / SUBSTEPS;
  for (let s = 0; s < SUBSTEPS; s++) {
    for (const d of world.discs) {
      d.vy += GRAVITY * h;
      d.vx *= 0.999;
      d.x += d.vx * h;
      d.y += d.vy * h;
      const r = radius(d);
      if (d.x < r) { d.x = r; d.vx = Math.abs(d.vx) * 0.3; }
      if (d.x > 1 - r) { d.x = 1 - r; d.vx = -Math.abs(d.vx) * 0.3; }
      if (d.y > MG_HEIGHT - r) { d.y = MG_HEIGHT - r; d.vy = -Math.abs(d.vy) * 0.15; d.vx *= 0.96; }
    }
    const merged = new Set<Disc>();
    for (let i = 0; i < world.discs.length; i++) {
      const a = world.discs[i];
      for (let j = i + 1; j < world.discs.length; j++) {
        const b = world.discs[j];
        if (merged.has(a) || merged.has(b)) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy) || 1e-6;
        const overlap = radius(a) + radius(b) - dist;
        if (overlap <= 0) continue;
        if (a.tier === b.tier) {
          merged.add(a);
          merged.add(b);
          const top = a.tier === MG_TIERS.length - 1;
          const x = (a.x + b.x) / 2;
          const y = (a.y + b.y) / 2;
          fusions.push({ x, y, tier: top ? a.tier : a.tier + 1, gone: top });
          world.score += top ? MG_TOP_BONUS : MG_POINTS[a.tier + 1];
          if (!top) world.discs.push({ x, y, vx: (a.vx + b.vx) / 2, vy: Math.min(a.vy, b.vy) - 0.5, tier: a.tier + 1, age: 0.3 });
          continue;
        }
        // Push apart in proportion to size (bigger plates are heavier), and damp the closing speed.
        const nx = dx / dist;
        const ny = dy / dist;
        const ma = radius(a) ** 2;
        const mb = radius(b) ** 2;
        const pa = mb / (ma + mb);
        const pb = ma / (ma + mb);
        a.x -= nx * overlap * pa;
        a.y -= ny * overlap * pa;
        b.x += nx * overlap * pb;
        b.y += ny * overlap * pb;
        const closing = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (closing < 0) {
          const impulse = -1.2 * closing;
          a.vx -= nx * impulse * pa;
          a.vy -= ny * impulse * pa;
          b.vx += nx * impulse * pb;
          b.vy += ny * impulse * pb;
        }
      }
    }
    if (merged.size) world.discs = world.discs.filter((d) => !merged.has(d));
  }
  for (const d of world.discs) d.age += dt;
  // Over the line for a while, once settled (a plate just dropped does not count).
  const line = dangerLine(world.drops);
  const high = world.discs.some((d) => d.age > 1 && d.y - radius(d) < line);
  world.danger = high ? world.danger + dt : Math.max(0, world.danger - dt * DANGER_DRAIN);
  if (world.danger >= DANGER_FOR) world.over = true;
  return fusions;
}

// ---------- In the canvas ----------

const label = (kg: number): string => String(kg).replace('.', ',');

export function drawPlate(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, tier: number): void {
  const t = MG_TIERS[tier];
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
  g.addColorStop(0, t.color);
  g.addColorStop(1, t.dark);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = Math.max(1.5, r * 0.08);
  ctx.strokeStyle = 'rgba(0,0,0,.25)';
  ctx.beginPath();
  ctx.arc(x, y, r * 0.72, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#1b1d22';
  ctx.beginPath();
  ctx.arc(x, y, r * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = t.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 ${Math.max(9, r * 0.42)}px system-ui, sans-serif`;
  ctx.fillText(label(t.kg), x, y - r * 0.42);
}

export function createMerge(rng: Rng): ArcadeSim {
  const world = newMerge(rng);
  let size = { w: 1, h: 1 };
  let pressed = false;
  // Pixels per world unit, and where the world's top-left corner sits in the canvas.
  const fit = () => {
    const k = Math.min(size.w, size.h / MG_HEIGHT);
    return { k, ox: (size.w - k) / 2, oy: size.h - MG_HEIGHT * k };
  };
  const toWorld = (x: number) => { const { k, ox } = fit(); return Math.min(1, Math.max(0, (x * size.w - ox) / k)); };
  return {
    score: () => world.score,
    over: () => world.over,
    step(dt, fx: Fx, s) {
      size = s;
      const { k, ox, oy } = fit();
      for (const f of stepMerge(world, dt)) {
        const x = ox + f.x * k;
        const y = oy + f.y * k;
        fx.burst(x, y, MG_TIERS[f.tier].color, f.gone ? 30 : 12);
        fx.text(f.gone ? `¡+${MG_TOP_BONUS}!` : `+${MG_POINTS[f.tier]}`, x, y - 20, f.gone ? '#ffd43b' : '#fff', f.tier >= 4 ? 28 : 20);
        if (f.tier >= 4) fx.shake(6);
        fx.buzz(f.tier >= 4 ? 25 : 10);
      }
    },
    press(x) { pressed = true; world.aim = toWorld(x); },
    move(x) { if (pressed) world.aim = toWorld(x); },
    release(x, _y, fx) {
      pressed = false;
      world.aim = toWorld(x);
      if (dropDisc(world, rng)) fx.buzz(5);
    },
    key(key, fx) {
      if (key === 'ArrowLeft' || key === 'ArrowRight') { world.aim = Math.min(1, Math.max(0, world.aim + (key === 'ArrowLeft' ? -0.06 : 0.06))); return true; }
      if (key === ' ' || key === 'Enter') { if (dropDisc(world, rng)) fx.buzz(5); return true; }
      return false;
    },
    draw(ctx, w, h, theme, playing) {
      size = { w, h };
      const { k, ox, oy } = fit();
      ctx.fillStyle = theme.raised;
      ctx.fillRect(0, 0, w, h);
      // The bucket: its walls, and the danger line, blinking red while the pile is over it.
      ctx.fillStyle = 'rgba(127,127,127,.12)';
      ctx.fillRect(ox, oy, k, MG_HEIGHT * k);
      const top = oy + MG_LINE * k;
      const line = oy + dangerLine(world.drops) * k;
      ctx.setLineDash([8, 6]);
      ctx.lineWidth = 2;
      ctx.strokeStyle = world.danger > 0 && Math.floor(world.danger * 6) % 2 === 0 ? '#e5484d' : 'rgba(127,127,127,.45)';
      ctx.beginPath();
      ctx.moveTo(ox, line);
      ctx.lineTo(ox + k, line);
      ctx.stroke();
      ctx.setLineDash([]);
      // Aim: the next plate over the bucket and a guide down from it.
      if (playing && !world.over) {
        const r = MG_TIERS[world.next].r * k;
        const ax = ox + Math.min(k - r, Math.max(r, world.aim * k));
        ctx.strokeStyle = 'rgba(127,127,127,.35)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(ax, top);
        ctx.lineTo(ax, h);
        ctx.stroke();
        ctx.globalAlpha = world.cooldown > 0 ? 0.45 : 1;
        drawPlate(ctx, ax, Math.max(r + 4, top - r - 6), r, world.next);
        ctx.globalAlpha = 1;
      }
      for (const d of world.discs) drawPlate(ctx, ox + d.x * k, oy + d.y * k, radius(d) * k, d.tier);
    },
  };
}
