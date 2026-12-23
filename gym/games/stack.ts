// Torre de discos: a plate slides from side to side above the tower; tap to drop it. What hangs over the plate
// below is cut off and falls, so the tower narrows; landing it dead on («¡PERFECTO!») keeps its width, and
// three in a row widen it a little. Each plate slides a bit faster. Widths and positions are fractions of the
// canvas width.

import { hsl, roundRect, type ArcadeSim, type Fx } from './arcade-run';

export const STACK_BASE = 0.56;
export const STACK_PERFECT = 0.014;
const GRAVITY = 2.6;

export interface Plate { x: number; w: number }
export interface Chip { x: number; w: number; level: number; y: number; vy: number; spin: number; angle: number; hue: number }

export interface StackWorld {
  plates: Plate[];
  mover: Plate & { dir: 1 | -1 };
  speed: number;
  combo: number;
  over: boolean;
  // Cut-off pieces falling (y in plate heights below their level).
  chips: Chip[];
  // The plate that missed, falling.
  fallen?: Chip;
}

export function newStack(): StackWorld {
  return { plates: [{ x: (1 - STACK_BASE) / 2, w: STACK_BASE }], mover: { x: -STACK_BASE * 0.6, w: STACK_BASE, dir: 1 }, speed: 0.55, combo: 0, over: false, chips: [] };
}

export const stackScore = (world: StackWorld): number => world.plates.length - 1;
const hueOf = (level: number): number => 18 + level * 14;

export function stepStack(world: StackWorld, dt: number): void {
  if (!world.over) {
    const m = world.mover;
    m.x += m.dir * world.speed * dt;
    const lo = -m.w * 0.6;
    const hi = 1 - m.w * 0.4;
    if (m.x < lo) { m.x = lo; m.dir = 1; }
    if (m.x > hi) { m.x = hi; m.dir = -1; }
  }
  for (const chip of [...world.chips, ...(world.fallen ? [world.fallen] : [])]) {
    chip.vy += GRAVITY * 9 * dt;
    chip.y += chip.vy * dt;
    chip.angle += chip.spin * dt;
  }
  world.chips = world.chips.filter((c) => c.y < 40);
}

export type DropResult = 'perfect' | 'cut' | 'miss';

export function dropStack(world: StackWorld): DropResult {
  if (world.over) return 'miss';
  const top = world.plates[world.plates.length - 1];
  const m = world.mover;
  const level = world.plates.length;
  const left = Math.max(m.x, top.x);
  const right = Math.min(m.x + m.w, top.x + top.w);
  if (right - left <= 0.004) {
    world.over = true;
    world.fallen = { x: m.x, w: m.w, level, y: 0, vy: 0, spin: m.x < top.x ? -2 : 2, angle: 0, hue: hueOf(level) };
    return 'miss';
  }
  let result: DropResult;
  let plate: Plate;
  if (Math.abs(m.x - top.x) <= STACK_PERFECT) {
    world.combo++;
    const grow = world.combo >= 3 ? Math.min(0.03, STACK_BASE - top.w) : 0;
    plate = { x: top.x - grow / 2, w: top.w + grow };
    result = 'perfect';
  } else {
    world.combo = 0;
    plate = { x: left, w: right - left };
    // The overhang falls off the side it stuck out on.
    const cut = m.x < top.x ? { x: m.x, w: top.x - m.x } : { x: right, w: m.x + m.w - right };
    world.chips.push({ ...cut, level, y: 0, vy: 0, spin: m.x < top.x ? -3 : 3, angle: 0, hue: hueOf(level) });
    result = 'cut';
  }
  world.plates.push(plate);
  world.speed = Math.min(1.5, 0.55 + 0.045 * stackScore(world));
  // The next one comes in from alternate sides.
  const fromLeft = level % 2 === 0;
  world.mover = { x: fromLeft ? -plate.w * 0.6 : 1 - plate.w * 0.4, w: plate.w, dir: fromLeft ? 1 : -1 };
  return result;
}

// ---------- In the canvas ----------

export function createStack(): ArcadeSim {
  const world = newStack();
  let cam = 0;
  let flash = 0;
  let size = { w: 1, h: 1 };
  const plateH = () => Math.max(18, size.h / 17);
  const levelY = (level: number) => size.h - 36 - (level + 1) * plateH() + cam;
  return {
    night: true,
    score: () => stackScore(world),
    over: () => world.over,
    step(dt, _fx, s) {
      size = s;
      stepStack(world, dt);
      const target = Math.max(0, (world.plates.length - 7) * plateH());
      cam += (target - cam) * Math.min(1, dt * 6);
      flash = Math.max(0, flash - dt * 3);
    },
    press(_x, _y, fx: Fx) {
      const level = world.plates.length;
      const result = dropStack(world);
      const top = world.plates[world.plates.length - 1];
      const cx = (top.x + top.w / 2) * size.w;
      const cy = levelY(level);
      if (result === 'perfect') {
        flash = 1;
        fx.text(world.combo >= 2 ? `¡PERFECTO! x${world.combo}` : '¡PERFECTO!', size.w / 2, cy - 30, '#ffd43b', 24);
        fx.burst(cx, cy, hsl(hueOf(level), 90, 60), 18);
        fx.buzz(15);
      } else if (result === 'cut') {
        fx.buzz(8);
      } else {
        fx.shake(14);
        fx.buzz([40, 40, 60]);
      }
    },
    draw(ctx, w, h, theme) {
      size = { w, h };
      const ph = plateH();
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, hsl(hueOf(world.plates.length) + 180, 55, 22));
      sky.addColorStop(1, hsl(hueOf(world.plates.length) + 200, 45, 10));
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);
      // Floor.
      ctx.fillStyle = 'rgba(255,255,255,.08)';
      ctx.fillRect(0, h - 36 + cam, w, 36);
      const plate = (x: number, y: number, pw: number, hue: number, glow = 0) => {
        const px = x * w;
        const width = pw * w;
        roundRect(ctx, px, y, width, ph - 2, Math.min(8, ph / 2));
        const body = ctx.createLinearGradient(0, y, 0, y + ph);
        body.addColorStop(0, hsl(hue, 85, 62 + glow * 15));
        body.addColorStop(1, hsl(hue, 80, 44 + glow * 10));
        ctx.fillStyle = body;
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.28)';
        roundRect(ctx, px + 4, y + 3, Math.max(0, width - 8), 3, 2);
        ctx.fill();
      };
      world.plates.forEach((p, level) => {
        const y = levelY(level);
        if (y > h + ph || y < -ph) return;
        plate(p.x, y, p.w, hueOf(level), level === world.plates.length - 1 ? flash : 0);
      });
      for (const c of world.chips) {
        const y = levelY(c.level) + c.y * ph;
        ctx.save();
        ctx.translate((c.x + c.w / 2) * w, y + ph / 2);
        ctx.rotate(c.angle);
        ctx.translate(-(c.x + c.w / 2) * w, -(y + ph / 2));
        plate(c.x, y, c.w, c.hue);
        ctx.restore();
      }
      if (!world.over) plate(world.mover.x, levelY(world.plates.length), world.mover.w, hueOf(world.plates.length));
      if (world.fallen) {
        const c = world.fallen;
        const y = levelY(c.level) + c.y * ph;
        ctx.save();
        ctx.translate((c.x + c.w / 2) * w, y);
        ctx.rotate(c.angle);
        ctx.translate(-(c.x + c.w / 2) * w, -y);
        plate(c.x, y, c.w, c.hue);
        ctx.restore();
      }
      void theme;
    },
  };
}
