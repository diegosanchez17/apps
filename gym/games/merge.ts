// Fusiona pesos: drop weight plates into a bucket; they fall, roll and pile up. Two plates of the same weight
// that touch fuse into the next one (1,25 → 2,5 → 5 → 10 → 15 → 20 → 25 kg), scoring more the heavier it is;
// two 25 kg plates fuse and vanish for a bonus. If the pile stays over the line at the top, the run is over.
// Every run ends: the plates dropped get heavier as it goes, the danger line comes down from early on, and the
// danger drains slowly instead of resetting, so a pile that churns around the line (fusing, settling, fusing
// again) still fills it. Fusions that follow one another closely make a chain, worth a bit more each.
// The world is 1 wide and MG_HEIGHT tall, y downwards.

import { roundRect, type ArcadeSim, type Fx } from './arcade-run';
import { FX_FONT } from './parts';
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
// Seconds between two fusions of the same chain.
const CHAIN_FOR = 0.75;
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
  // The one after that, shown in the corner.
  after: number;
  cooldown: number;
  score: number;
  danger: number;
  drops: number;
  // Fusions in a row, and the seconds left to add another.
  chain: number;
  chainLeft: number;
  over: boolean;
}

export interface Fusion { x: number; y: number; tier: number; gone: boolean; points: number; chain: number }

export function newMerge(rng: Rng): MergeWorld {
  return { discs: [], aim: 0.5, next: randomInt(rng, 2), after: randomInt(rng, 2), cooldown: 0, score: 0, danger: 0, drops: 0, chain: 0, chainLeft: 0, over: false };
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
  world.next = world.after;
  world.after = nextTier(world.drops, rng);
  world.cooldown = DROP_EVERY;
  return true;
}

// Advances the world; returns the fusions it made (for the effects).
export function stepMerge(world: MergeWorld, dt: number): Fusion[] {
  const fusions: Fusion[] = [];
  world.cooldown = Math.max(0, world.cooldown - dt);
  world.chainLeft = Math.max(0, world.chainLeft - dt);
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
          world.chain = world.chainLeft > 0 ? world.chain + 1 : 1;
          world.chainLeft = CHAIN_FOR;
          const points = (top ? MG_TOP_BONUS : MG_POINTS[a.tier + 1]) + world.chain - 1;
          world.score += points;
          fusions.push({ x, y, tier: top ? a.tier : a.tier + 1, gone: top, points, chain: world.chain });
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

const SPRITE = 3;
// Each weight is painted once per size: the plate, lit from above, and its lettering, which turns as it rolls.
const sprites = new Map<string, { body: HTMLCanvasElement; mark: HTMLCanvasElement }>();
function spriteOf(tier: number, r: number): { body: HTMLCanvasElement; mark: HTMLCanvasElement } {
  const key = `${tier}|${Math.round(r * 2)}`;
  const known = sprites.get(key);
  if (known) return known;
  if (sprites.size > 60) sprites.clear();
  const t = MG_TIERS[tier];
  const make = (paint: (c: CanvasRenderingContext2D) => void): HTMLCanvasElement => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = Math.ceil((r + 2) * 2 * SPRITE);
    const c = canvas.getContext('2d')!;
    c.scale(SPRITE, SPRITE);
    c.translate(r + 2, r + 2);
    paint(c);
    return canvas;
  };
  const circle = (c: CanvasRenderingContext2D, radius: number): void => { c.beginPath(); c.arc(0, 0, radius, 0, Math.PI * 2); };
  const made = {
    body: make((c) => {
      circle(c, r);
      const rubber = c.createRadialGradient(-r * 0.35, -r * 0.5, r * 0.1, 0, 0, r * 1.05);
      rubber.addColorStop(0, t.color);
      rubber.addColorStop(0.55, t.color);
      rubber.addColorStop(1, t.dark);
      c.fillStyle = rubber;
      c.fill();
      // The rim stands out: light on its upper edge, shade under the lower one.
      circle(c, r * 0.965);
      c.lineWidth = r * 0.07;
      c.strokeStyle = 'rgba(0,0,0,.24)';
      c.stroke();
      c.lineCap = 'round';
      c.beginPath();
      c.arc(0, 0, r * 0.9, Math.PI * 1.12, Math.PI * 1.88);
      c.lineWidth = r * 0.08;
      c.strokeStyle = 'rgba(255,255,255,.62)';
      c.stroke();
      const dip = c.createLinearGradient(0, -r, 0, r);
      dip.addColorStop(0, 'rgba(0,0,0,.3)');
      dip.addColorStop(1, 'rgba(255,255,255,.2)');
      circle(c, r * 0.72);
      c.fillStyle = dip;
      c.fill();
      circle(c, r * 0.68);
      const face = c.createLinearGradient(0, -r * 0.7, 0, r * 0.7);
      face.addColorStop(0, t.color);
      face.addColorStop(1, t.dark);
      c.fillStyle = face;
      c.fill();
    }),
    mark: make((c) => {
      // Four slots between the rim and the face, so the turning is seen.
      c.fillStyle = 'rgba(0,0,0,.34)';
      for (let i = 0; i < 4; i++) {
        c.rotate(Math.PI / 2);
        c.beginPath();
        c.roundRect(-r * 0.13, -r * 0.86, r * 0.26, r * 0.075, r * 0.04);
        c.fill();
      }
      const text = label(t.kg);
      c.fillStyle = t.ink;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = `900 ${r * (text.length > 3 ? 0.5 : text.length > 2 ? 0.68 : 0.8)}px ${FX_FONT}`;
      c.fillText(text, 0, r * 0.04);
    }),
  };
  sprites.set(key, made);
  return made;
}

export function drawPlate(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, tier: number, angle = 0): void {
  const { body, mark } = spriteOf(tier, r);
  const side = body.width / SPRITE;
  ctx.drawImage(body, x - side / 2, y - side / 2, side, side);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.drawImage(mark, -side / 2, -side / 2, side, side);
  ctx.restore();
}

// Lamps out of focus at the back of the gym, always the same.
const LAMPS = Array.from({ length: 14 }, (_, i) => ({ x: ((i * 61.8) % 100) / 100, y: 0.04 + ((i * 37) % 50) / 100, r: 9 + ((i * 13) % 22), a: 0.06 + ((i * 7) % 5) / 60 }));

export function createMerge(rng: Rng): ArcadeSim {
  const world = newMerge(rng);
  let size = { w: 1, h: 1 };
  let pressed = false;
  let time = 0;
  // How each plate is seen: how far it has rolled, and the seconds of its pop when it comes out of a fusion.
  const looks = new WeakMap<Disc, { angle: number; pop: number }>();
  // Pixels per world unit, and where the world's top-left corner sits in the canvas.
  const fit = () => {
    const k = Math.min(size.w * 0.92, (size.h - 26) / MG_HEIGHT);
    return { k, ox: (size.w - k) / 2, oy: size.h - 26 - MG_HEIGHT * k };
  };
  const toWorld = (x: number) => { const { k, ox } = fit(); return Math.min(1, Math.max(0, (x * size.w - ox) / k)); };
  const drop = (fx: Fx) => { if (dropDisc(world, rng)) fx.buzz(5); };

  function scenery(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    const wall = ctx.createLinearGradient(0, 0, 0, h);
    wall.addColorStop(0, '#2b0a2e');
    wall.addColorStop(0.6, '#6d1550');
    wall.addColorStop(1, '#a82a5c');
    ctx.fillStyle = wall;
    ctx.fillRect(-20, -20, w + 40, h + 40);
    for (const lamp of LAMPS) {
      const x = lamp.x * w;
      const y = lamp.y * h;
      const light = ctx.createRadialGradient(x, y, 0, x, y, lamp.r * 2);
      light.addColorStop(0, `rgba(255,196,224,${lamp.a * 2.4})`);
      light.addColorStop(0.75, `rgba(255,150,200,${lamp.a})`);
      light.addColorStop(1, 'rgba(255,150,200,0)');
      ctx.fillStyle = light;
      ctx.beginPath();
      ctx.arc(x, y, lamp.r * 2, 0, Math.PI * 2);
      ctx.fill();
    }
    // The platform the bucket stands on.
    const floor = ctx.createLinearGradient(0, h - 26, 0, h);
    floor.addColorStop(0, '#e2a066');
    floor.addColorStop(1, '#8c4a2a');
    ctx.fillStyle = floor;
    ctx.fillRect(-20, h - 26, w + 40, 46);
    ctx.fillStyle = 'rgba(255,255,255,.4)';
    ctx.fillRect(-20, h - 26, w + 40, 2);
    ctx.fillStyle = 'rgba(70,24,14,.35)';
    for (let x = 18; x < w; x += 46) ctx.fillRect(x, h - 24, 1.5, 24);
  }

  return {
    score: () => world.score,
    over: () => world.over,
    step(dt, fx: Fx, s) {
      size = s;
      time += dt;
      const { k, ox, oy } = fit();
      for (const f of stepMerge(world, dt)) {
        const x = ox + f.x * k;
        const y = oy + f.y * k;
        const color = MG_TIERS[f.tier].color;
        fx.boom(x, y, color, f.gone ? 2.4 : 0.55 + f.tier * 0.17);
        fx.text(f.gone ? `¡+${f.points}!` : `+${f.points}`, x, y - 20, f.gone ? '#ffd43b' : '#fff', f.tier >= 4 ? 30 : 22);
        if (f.chain >= 2) fx.text(`¡CADENA x${f.chain}!`, size.w / 2, Math.max(120, y - 62), '#ffe27a', 24 + Math.min(4, f.chain) * 3);
        if (f.tier >= 4) { fx.shake(f.gone ? 16 : 7); fx.punch(f.gone ? 0.06 : 0.02); }
        if (f.gone) { fx.flash('#ffd43b', 0.5); fx.slow(0.35, 0.4); }
        fx.buzz(f.gone ? [30, 30, 60] : f.tier >= 4 ? 25 : 10);
      }
      for (const d of world.discs) {
        const look = looks.get(d) ?? { angle: 0, pop: d.age > 0.2 ? 0.26 : 0 };
        look.angle += (d.vx * dt) / radius(d);
        look.pop = Math.max(0, look.pop - dt);
        looks.set(d, look);
      }
    },
    press(x) { pressed = true; world.aim = toWorld(x); },
    move(x) { if (pressed) world.aim = toWorld(x); },
    release(x, _y, fx) {
      pressed = false;
      world.aim = toWorld(x);
      drop(fx);
    },
    key(key, fx) {
      if (key === 'ArrowLeft' || key === 'ArrowRight') { world.aim = Math.min(1, Math.max(0, world.aim + (key === 'ArrowLeft' ? -0.06 : 0.06))); return true; }
      if (key === ' ' || key === 'Enter') { drop(fx); return true; }
      return false;
    },
    draw(ctx, w, h, _theme, playing) {
      size = { w, h };
      const { k, ox, oy } = fit();
      scenery(ctx, w, h);
      const top = oy + MG_LINE * k;
      const base = oy + MG_HEIGHT * k;
      const line = oy + dangerLine(world.drops) * k;
      const alarm = world.danger > 0 ? 0.5 + 0.5 * Math.sin(time * 16) : 0;
      // The back of the bucket: dark glass, so the plates stand out.
      const glass = ctx.createLinearGradient(ox, 0, ox + k, 0);
      glass.addColorStop(0, 'rgba(22,4,26,.74)');
      glass.addColorStop(0.5, 'rgba(38,8,42,.56)');
      glass.addColorStop(1, 'rgba(22,4,26,.74)');
      ctx.fillStyle = glass;
      ctx.beginPath();
      ctx.roundRect(ox - 3, top - 6, k + 6, base - top + 8, [6, 6, 14, 14]);
      ctx.fill();
      if (alarm) {
        const red = ctx.createLinearGradient(0, top, 0, line + 70);
        red.addColorStop(0, `rgba(255,40,70,${0.42 * alarm})`);
        red.addColorStop(1, 'rgba(255,40,70,0)');
        ctx.fillStyle = red;
        ctx.fillRect(ox, top - 6, k, line + 76 - top);
      }
      // The line the pile must stay under.
      ctx.setLineDash([9, 7]);
      ctx.lineDashOffset = -time * 14;
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = world.danger > 0 ? `rgba(255,${90 + 90 * alarm},${100 + 80 * alarm},1)` : 'rgba(255,190,220,.55)';
      ctx.beginPath();
      ctx.moveTo(ox + 3, line);
      ctx.lineTo(ox + k - 3, line);
      ctx.stroke();
      ctx.setLineDash([]);
      // Aim: the next plate held over the bucket, and a beam of light down to where it falls.
      if (playing && !world.over) {
        const r = MG_TIERS[world.next].r * k;
        const ax = ox + Math.min(k - r, Math.max(r, world.aim * k));
        const landing = Math.min(base, ...world.discs.filter((d) => Math.abs(d.x * k + ox - ax) < radius(d) * k + r * 0.4 && d.age > 0.3).map((d) => oy + (d.y - radius(d) * 0.6) * k));
        const beam = ctx.createLinearGradient(0, top, 0, landing);
        beam.addColorStop(0, 'rgba(255,255,255,.3)');
        beam.addColorStop(1, 'rgba(255,255,255,.05)');
        ctx.fillStyle = beam;
        ctx.fillRect(ax - r * 0.86, top - 10, r * 1.72, Math.max(0, landing - top + 10));
        const ready = 1 - world.cooldown / DROP_EVERY;
        ctx.globalAlpha = 0.35 + 0.65 * ready;
        // It grows into place by scale, so its painting is made only once.
        ctx.save();
        ctx.translate(ax, top - r - 12);
        ctx.scale(0.75 + 0.25 * ready, 0.75 + 0.25 * ready);
        drawPlate(ctx, 0, 0, r, world.next);
        ctx.restore();
        ctx.globalAlpha = 1;
      }
      for (const d of world.discs) {
        const look = looks.get(d);
        const pop = look?.pop ? Math.sin((look.pop / 0.26) * Math.PI) * 0.2 : 0;
        const [x, y, r] = [ox + d.x * k, oy + d.y * k, radius(d) * k];
        if (!pop) { drawPlate(ctx, x, y, r, d.tier, look?.angle); continue; }
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(1 + pop, 1 + pop);
        drawPlate(ctx, 0, 0, r, d.tier, look?.angle);
        ctx.restore();
      }
      // The front of the bucket: thick walls with their shine, over the plates.
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const [width, color] of [[9, 'rgba(255,214,236,.3)'], [4, 'rgba(255,240,248,.85)']] as const) {
        ctx.lineWidth = width;
        ctx.strokeStyle = color;
        ctx.beginPath();
        ctx.moveTo(ox - 5, top - 10);
        ctx.lineTo(ox - 5, base - 10);
        ctx.quadraticCurveTo(ox - 5, base + 4, ox + 9, base + 4);
        ctx.lineTo(ox + k - 9, base + 4);
        ctx.quadraticCurveTo(ox + k + 5, base + 4, ox + k + 5, base - 10);
        ctx.lineTo(ox + k + 5, top - 10);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255,255,255,.12)';
      ctx.fillRect(ox + 7, top + 6, 9, base - top - 26);
      ctx.fillRect(ox + 20, top + 6, 3, base - top - 60);
      if (!playing || world.over) return;
      // The one that comes after, in its corner.
      roundRect(ctx, w - 66, 12, 54, 66, 15);
      ctx.fillStyle = 'rgba(20,2,20,.55)';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = 'rgba(255,200,228,.4)';
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.85)';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `800 10.5px ${FX_FONT}`;
      ctx.fillText('Luego', w - 39, 24);
      drawPlate(ctx, w - 39, 52, 13 + world.after * 1.6, world.after);
    },
  };
}
