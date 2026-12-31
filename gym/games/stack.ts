// Torre de discos: a slab slides in over the tower, once from each side; tap to drop it. What hangs over the one
// below is cut off and falls, so the tower narrows; landing it dead on («¡PERFECTO!») keeps its size, and three in
// a row widen it a little. Each slab slides a bit faster. Seen from above a corner, climbing out of the city into
// space. Sizes and positions are fractions of the board, x to the right and z to the left.

import { hsl, type ArcadeSim, type Fx } from './arcade-run';

export const STACK_BASE = 0.56;
export const STACK_PERFECT = 0.018;
const REACH = 0.66;

export type Axis = 'x' | 'z';
export interface Plate { x: number; z: number; w: number; d: number }
export interface Chip extends Plate { level: number; drop: number; speed: number; dx: number; dz: number; hue: number }

export interface StackWorld {
  plates: Plate[];
  mover: Plate & { axis: Axis; dir: 1 | -1 };
  speed: number;
  combo: number;
  over: boolean;
  // Cut-off pieces falling, and the slab that missed (`drop` in levels below their own).
  chips: Chip[];
}

const SIZE = { x: 'w', z: 'd' } as const;
const topOf = (world: StackWorld): Plate => world.plates[world.plates.length - 1];
const START = (1 - STACK_BASE) / 2;

export function newStack(): StackWorld {
  const base: Plate = { x: START, z: START, w: STACK_BASE, d: STACK_BASE };
  return { plates: [base], mover: { ...base, x: START - REACH, axis: 'x', dir: 1 }, speed: 0.55, combo: 0, over: false, chips: [] };
}

export const stackScore = (world: StackWorld): number => world.plates.length - 1;
const hueOf = (level: number): number => 14 + level * 11;

export function stepStack(world: StackWorld, dt: number): void {
  if (!world.over) {
    const m = world.mover;
    const from = topOf(world)[m.axis];
    m[m.axis] += m.dir * world.speed * dt;
    if (m[m.axis] < from - REACH) { m[m.axis] = from - REACH; m.dir = 1; }
    if (m[m.axis] > from + REACH) { m[m.axis] = from + REACH; m.dir = -1; }
  }
  for (const chip of world.chips) {
    chip.speed += 42 * dt;
    chip.drop += chip.speed * dt;
    chip.x += chip.dx * dt;
    chip.z += chip.dz * dt;
  }
  world.chips = world.chips.filter((c) => c.drop < 40);
}

export type DropResult = 'perfect' | 'cut' | 'miss';

export function dropStack(world: StackWorld): DropResult {
  if (world.over) return 'miss';
  const top = topOf(world);
  const { axis, dir: _dir, ...slab } = world.mover;
  const size = SIZE[axis];
  const level = world.plates.length;
  const off = slab[axis] - top[axis];
  const fall = (piece: Plate): void => {
    const away = Math.sign(off) * 0.55;
    world.chips.push({ ...piece, level, drop: 0, speed: 0, dx: axis === 'x' ? away : 0, dz: axis === 'z' ? away : 0, hue: hueOf(level) });
  };
  const left = top[size] - Math.abs(off);
  if (left <= 0.004) {
    world.over = true;
    fall(slab);
    return 'miss';
  }
  let result: DropResult;
  let plate: Plate;
  if (Math.abs(off) <= STACK_PERFECT) {
    world.combo++;
    // Three in a row give some of the slab back, on the side that lost more.
    plate = { ...top };
    if (world.combo >= 3) {
      const side: Axis = top.w <= top.d ? 'x' : 'z';
      const grow = Math.min(0.03, STACK_BASE - top[SIZE[side]]);
      plate[side] -= grow / 2;
      plate[SIZE[side]] += grow;
    }
    result = 'perfect';
  } else {
    world.combo = 0;
    plate = { ...top, [axis]: Math.max(slab[axis], top[axis]), [size]: left };
    fall({ ...slab, [axis]: off < 0 ? slab[axis] : top[axis] + top[size], [size]: Math.abs(off) });
    result = 'cut';
  }
  world.plates.push(plate);
  world.speed = Math.min(1.45, 0.55 + 0.04 * stackScore(world));
  // The next one comes in along the other side.
  const next: Axis = axis === 'x' ? 'z' : 'x';
  world.mover = { ...plate, [next]: plate[next] - REACH, axis: next, dir: 1 };
  return result;
}

// ---------- In the canvas ----------

// The sky by height: dusk over the city, night, the edge of the air, space.
const SKY: [level: number, high: [number, number, number], low: [number, number, number]][] = [
  [0, [265, 52, 24], [18, 88, 60]],
  [12, [238, 58, 17], [322, 62, 44]],
  [26, [228, 62, 9], [208, 72, 32]],
  [44, [250, 60, 4], [262, 58, 17]],
];
const blend = (a: number[], b: number[], t: number): number[] => a.map((v, i) => {
  // Hues go round the short way.
  const by = i ? b[i] - v : ((b[i] - v + 540) % 360) - 180;
  return v + by * t;
});
function skyAt(level: number): [string, string] {
  const next = SKY.findIndex(([at]) => at > level);
  if (next < 0) { const [, a, b] = SKY[SKY.length - 1]; return [hsl(...a), hsl(...b)]; }
  const [from, to] = [SKY[next - 1], SKY[next]];
  const t = (level - from[0]) / (to[0] - from[0]);
  const [high, low] = [blend(from[1], to[1], t), blend(from[2], to[2], t)];
  return [hsl(high[0], high[1], high[2]), hsl(low[0], low[1], low[2])];
}
// Fixed scenery, the same in every run.
const STARS = Array.from({ length: 70 }, (_, i) => ({ x: ((i * 137.5) % 100) / 100, y: ((i * 61.8) % 100) / 100, r: 0.6 + ((i * 7) % 10) / 9 }));
const TOWERS = Array.from({ length: 15 }, (_, i) => ({ x: i / 14, w: 0.05 + ((i * 13) % 7) / 160, h: 0.1 + ((i * 29) % 17) / 75 }));
const CLOUDS = Array.from({ length: 9 }, (_, i) => ({ x: ((i * 0.37) % 1.2) - 0.1, level: 9 + i * 3.4, s: 0.7 + ((i * 5) % 4) / 5, v: 0.008 + (i % 3) * 0.004 }));

export function createStack(): ArcadeSim {
  const world = newStack();
  let size = { w: 1, h: 1 };
  let cam = 0;
  let time = 0;
  let settle = 0;
  let flash = 0;
  const waves: { plate: Plate; level: number; t: number; big: number }[] = [];
  // Pixels per board, and per slab.
  const unit = () => Math.min(size.w * 0.7, size.h * 0.5);
  const tall = () => unit() * 0.098;
  const point = (x: number, z: number, level: number): [number, number] => {
    const u = unit();
    return [size.w / 2 + (x - z) * 0.866 * u, size.h * 0.7 + (x + z - 1) * 0.5 * u - (level - cam) * tall()];
  };
  const middle = (p: Plate, level: number) => point(p.x + p.w / 2, p.z + p.d / 2, level);

  function path(ctx: CanvasRenderingContext2D, corners: [number, number][]): void {
    ctx.beginPath();
    corners.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
  }

  // A slab: its lit top and the two sides that show. `top` also gets the ring and the hole of a weight plate.
  function slab(ctx: CanvasRenderingContext2D, p: Plate, level: number, hue: number, options: { lift?: number; bright?: number; face?: boolean; height?: number } = {}): void {
    const t = (options.height ?? 1) * tall();
    const lift = options.lift ?? 0;
    const shine = options.bright ?? 0;
    const at = (x: number, z: number, down = 0): [number, number] => { const [px, py] = point(x, z, level); return [px, py - t - lift + down]; };
    const [x1, z1] = [p.x + p.w, p.z + p.d];
    const [back, right, front, left] = [at(p.x, p.z), at(x1, p.z), at(x1, z1), at(p.x, z1)];
    path(ctx, [left, front, at(x1, z1, t), at(p.x, z1, t)]);
    ctx.fillStyle = hsl(hue, 78, 50 + shine * 24);
    ctx.fill();
    path(ctx, [front, right, at(x1, p.z, t), at(x1, z1, t)]);
    ctx.fillStyle = hsl(hue - 8, 74, 36 + shine * 24);
    ctx.fill();
    path(ctx, [back, right, front, left]);
    const light = ctx.createLinearGradient(left[0], back[1], right[0], front[1]);
    light.addColorStop(0, hsl(hue + 6, 96, 78 + shine * 18));
    light.addColorStop(1, hsl(hue, 90, 62 + shine * 24));
    ctx.fillStyle = light;
    ctx.fill();
    // The lit edge along the front.
    ctx.beginPath();
    ctx.moveTo(...left);
    ctx.lineTo(...front);
    ctx.lineTo(...right);
    ctx.lineWidth = 1.6;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(255,255,255,.55)';
    ctx.stroke();
    if (!options.face) return;
    const u = unit();
    const r = Math.min(p.w, p.d);
    if (r * u < 26) return;
    const [cx, cy] = at(p.x + p.w / 2, p.z + p.d / 2);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.transform(0.866 * u, 0.5 * u, -0.866 * u, 0.5 * u, 0, 0);
    ctx.lineWidth = r * 0.045;
    ctx.strokeStyle = 'rgba(255,255,255,.42)';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.36, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = hsl(hue - 10, 70, 30);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = r * 0.03;
    ctx.strokeStyle = 'rgba(255,255,255,.7)';
    ctx.stroke();
    ctx.restore();
  }

  function scenery(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    const [high, low] = skyAt(cam);
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, high);
    sky.addColorStop(1, low);
    ctx.fillStyle = sky;
    ctx.fillRect(-20, -20, w + 40, h + 40);
    const night = Math.min(1, Math.max(0.12, (cam - 4) / 20));
    ctx.fillStyle = '#fff';
    for (const [i, s] of STARS.entries()) {
      ctx.globalAlpha = night * (0.45 + 0.55 * Math.abs(Math.sin(time * 1.3 + i)));
      ctx.beginPath();
      ctx.arc(s.x * w, ((s.y * h + cam * 5) % h), s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // The sun goes down behind the city; far up, a planet comes in.
    const sunY = h * 0.6 + cam * 15;
    if (sunY < h * 1.4) {
      const sun = ctx.createRadialGradient(w * 0.74, sunY, 0, w * 0.74, sunY, w * 0.46);
      sun.addColorStop(0, 'rgba(255,240,190,.95)');
      sun.addColorStop(0.2, 'rgba(255,205,120,.75)');
      sun.addColorStop(1, 'rgba(255,150,90,0)');
      ctx.fillStyle = sun;
      ctx.fillRect(0, sunY - w * 0.46, w, w * 0.92);
    }
    if (cam > 24) {
      const y = -h * 0.24 + (cam - 24) * 12;
      const r = w * 0.2;
      const ball = ctx.createRadialGradient(w * 0.2 - r * 0.4, y - r * 0.4, r * 0.1, w * 0.2, y, r);
      ball.addColorStop(0, '#ffd9a8');
      ball.addColorStop(0.6, '#e07a5f');
      ball.addColorStop(1, '#6d2c4e');
      ctx.fillStyle = ball;
      ctx.beginPath();
      ctx.arc(w * 0.2, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,226,180,.75)';
      ctx.lineWidth = r * 0.11;
      ctx.beginPath();
      ctx.ellipse(w * 0.2, y, r * 1.62, r * 0.36, -0.35, 0.18, Math.PI * 0.97);
      ctx.stroke();
    }
    // Two rows of towers, the near one with its lights on.
    for (const [row, tone, speed] of [[0, 'rgba(70,24,84,.55)', 11], [1, 'rgba(34,10,50,.95)', 17]] as const) {
      const ground = h * (row ? 1 : 0.95) + cam * speed;
      TOWERS.forEach((tower, i) => {
        const tw = tower.w * w * (row ? 1.3 : 1);
        const x = ((tower.x + row * 0.037) * 1.1 - 0.05) * w - tw / 2;
        const top = ground - (TOWERS[(i * 4 + row * 3) % 15].h + (row ? 0 : 0.09)) * h;
        if (top > h) return;
        ctx.fillStyle = tone;
        ctx.fillRect(x, top, tw, h - top + 20);
        if (!row) return;
        ctx.fillStyle = 'rgba(255,214,130,.8)';
        for (let k = 0; k < 10; k++) if ((i * 3 + k * 7) % 5 < 2) ctx.fillRect(x + tw * (k % 2 ? 0.58 : 0.2), top + 8 + Math.floor(k / 2) * 13, tw * 0.2, 5);
      });
    }
    for (const c of CLOUDS) {
      const y = h * 0.5 - (c.level - cam) * tall() * 1.5;
      if (y < -60 || y > h + 60) continue;
      const x = (((c.x + time * c.v) % 1.3) - 0.15) * w;
      const r = 26 * c.s;
      ctx.fillStyle = 'rgba(255,235,250,.26)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.arc(x + r * 1.1, y - r * 0.35, r * 1.2, 0, Math.PI * 2);
      ctx.arc(x + r * 2.3, y, r * 0.9, 0, Math.PI * 2);
      ctx.rect(x, y, r * 2.3, r * 0.9);
      ctx.fill();
    }
  }

  return {
    score: () => stackScore(world),
    over: () => world.over,
    step(dt, _fx, s) {
      size = s;
      time += dt;
      stepStack(world, dt);
      cam += (Math.max(0, world.plates.length - 4) - cam) * Math.min(1, dt * 5);
      settle = Math.max(0, settle - dt * 6);
      flash = Math.max(0, flash - dt * 3);
      for (const wave of waves) wave.t += dt * 1.9;
      while (waves.length && waves[0].t > 1) waves.shift();
    },
    press(_x, _y, fx: Fx) {
      const level = world.plates.length;
      const result = dropStack(world);
      const top = topOf(world);
      const [cx, cy] = middle(top, level + 1);
      if (result === 'perfect') {
        flash = 1;
        settle = 1;
        waves.push({ plate: { ...top }, level, t: 0, big: Math.min(3, world.combo) });
        fx.text(world.combo >= 2 ? `¡PERFECTO! x${world.combo}` : '¡PERFECTO!', size.w / 2, cy - 54, '#ffe27a', 25 + Math.min(4, world.combo) * 2);
        fx.boom(cx, cy, hsl(hueOf(level), 95, 66), 0.9 + Math.min(5, world.combo) * 0.16);
        fx.punch(0.012 + Math.min(5, world.combo) * 0.006);
        fx.buzz(world.combo >= 3 ? [12, 20, 24] : 15);
      } else if (result === 'cut') {
        settle = 1;
        fx.burst(cx, cy, hsl(hueOf(level), 85, 64), 7);
        fx.shake(3);
        fx.buzz(8);
      } else {
        fx.shake(16);
        fx.slow(0.4, 0.5);
        fx.buzz([40, 40, 60]);
      }
    },
    draw(ctx, w, h) {
      size = { w, h };
      scenery(ctx, w, h);
      const last = world.plates.length - 1;
      // The plinth the tower stands on goes down out of sight.
      const base = world.plates[0];
      if (cam < 14) slab(ctx, { x: base.x - 0.05, z: base.z - 0.05, w: base.w + 0.1, d: base.d + 0.1 }, -7, 268, { height: 7 });
      const falling = (behind: boolean) => {
        for (const c of world.chips) {
          if ((c.dx < 0 || c.dz < 0) !== behind) continue;
          ctx.globalAlpha = Math.max(0, 1 - c.drop / 16);
          slab(ctx, c, c.level - c.drop, c.hue);
          ctx.globalAlpha = 1;
        }
      };
      falling(true);
      world.plates.forEach((p, level) => {
        if (level < cam - 12) return;
        slab(ctx, p, level, hueOf(level), level === last ? { bright: flash, face: world.over, lift: settle * -3 } : {});
      });
      falling(false);
      for (const wave of waves) {
        const out = (1 - (1 - wave.t) ** 3) * 0.2 * wave.big;
        const { x, z, w: pw, d } = wave.plate;
        path(ctx, [point(x - out, z - out, wave.level + 1), point(x + pw + out, z - out, wave.level + 1), point(x + pw + out, z + d + out, wave.level + 1), point(x - out, z + d + out, wave.level + 1)]);
        ctx.globalAlpha = 1 - wave.t;
        ctx.lineWidth = 5 * (1 - wave.t) + 1;
        ctx.strokeStyle = '#fff6cf';
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      if (!world.over) slab(ctx, world.mover, world.plates.length, hueOf(world.plates.length), { face: true });
    },
  };
}
