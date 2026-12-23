// Sprint: run down a three-lane track; swipe (or tap a side, or the arrow keys) to change lanes. Benches and
// dumbbells block lanes; shakes are worth a bonus. The pace keeps rising. Every row leaves at least one lane
// free, and rows are spaced so a two-lane move fits in time. Distances are metres ahead of the runner.

import { roundRect, type ArcadeSim, type Fx } from './arcade-run';
import { randomInt, type Rng } from './random';

export const SP_LANES = 3;
export const SP_VIEW = 70;
export const SP_SHAKE = 15;
const HIT_DEPTH = 0.9;

export type ThingKind = 'bench' | 'dumbbell' | 'shake';
export interface Thing { lane: number; z: number; kind: ThingKind; taken?: boolean }

export interface SprintWorld {
  lane: number;
  distance: number;
  bonus: number;
  speed: number;
  things: Thing[];
  // Distance at which the next row appears (in run distance).
  nextRow: number;
  over: boolean;
}

export type SprintEvent = { kind: 'shake'; lane: number } | { kind: 'hit'; lane: number };

export function newSprint(): SprintWorld {
  return { lane: 1, distance: 0, bonus: 0, speed: 13, things: [], nextRow: 30, over: false };
}

export const sprintScore = (world: SprintWorld): number => Math.floor(world.distance) + world.bonus;

export function moveLane(world: SprintWorld, direction: -1 | 1): boolean {
  if (world.over) return false;
  const lane = Math.min(SP_LANES - 1, Math.max(0, world.lane + direction));
  if (lane === world.lane) return false;
  world.lane = lane;
  return true;
}

// Metres between rows at this speed: room for two lane changes at a human pace (about 0.3 s each).
export const rowGap = (speed: number): number => Math.max(speed * 0.75, 20 - (speed - 13) * 0.35);

function addRow(world: SprintWorld, rng: Rng): void {
  const z = world.nextRow - world.distance + SP_VIEW * 0.6;
  const blocked = rng() < 0.35 ? 2 : 1;
  const lanes = [0, 1, 2];
  for (let i = lanes.length - 1; i > 0; i--) {
    const j = randomInt(rng, i + 1);
    [lanes[i], lanes[j]] = [lanes[j], lanes[i]];
  }
  for (let i = 0; i < blocked; i++) world.things.push({ lane: lanes[i], z, kind: rng() < 0.5 ? 'bench' : 'dumbbell' });
  if (rng() < 0.35) world.things.push({ lane: lanes[blocked], z: z + (rng() < 0.5 ? 0 : 5), kind: 'shake' });
}

export function stepSprint(world: SprintWorld, dt: number, rng: Rng): SprintEvent[] {
  const events: SprintEvent[] = [];
  if (world.over) return events;
  const step = world.speed * dt;
  world.distance += step;
  world.speed = Math.min(32, 13 + world.distance / 45);
  while (world.distance >= world.nextRow) {
    addRow(world, rng);
    world.nextRow += rowGap(world.speed);
  }
  for (const thing of world.things) {
    const before = thing.z;
    thing.z -= step;
    // Reaching the runner this frame, in the runner's lane.
    if (thing.lane !== world.lane || thing.taken || before < -HIT_DEPTH || thing.z > HIT_DEPTH) continue;
    if (thing.kind === 'shake') {
      thing.taken = true;
      world.bonus += SP_SHAKE;
      events.push({ kind: 'shake', lane: thing.lane });
    } else {
      world.over = true;
      events.push({ kind: 'hit', lane: thing.lane });
      break;
    }
  }
  world.things = world.things.filter((t) => t.z > -6 && !(t.kind === 'shake' && t.taken));
  return events;
}

// ---------- In the canvas ----------

export function createSprint(rng: Rng): ArcadeSim {
  const world = newSprint();
  let size = { w: 1, h: 1 };
  let shownLane = 1;
  let stride = 0;
  // Perspective: z metres ahead → a 0–1 scale; the horizon sits at 28 % of the height.
  const CAM = 9;
  const view = (z: number) => CAM / (Math.max(-CAM * 0.6, z) + CAM);
  const geo = () => {
    const horizon = size.h * 0.28;
    const base = size.h * 0.86;
    const laneW = size.w * 0.3;
    return { horizon, base, laneW };
  };
  const project = (lane: number, z: number) => {
    const { horizon, base, laneW } = geo();
    const s = view(z);
    return { x: size.w / 2 + (lane - 1) * laneW * s, y: horizon + (base - horizon) * s, s };
  };
  return {
    night: true,
    score: () => sprintScore(world),
    over: () => world.over,
    step(dt, fx: Fx, s) {
      size = s;
      shownLane += (world.lane - shownLane) * Math.min(1, dt * 16);
      if (!world.over) stride += dt * world.speed * 0.9;
      for (const e of stepSprint(world, dt, rng)) {
        const p = project(e.lane, 0);
        if (e.kind === 'shake') {
          fx.text(`+${SP_SHAKE}`, p.x, p.y - 70, '#ffd43b', 24);
          fx.burst(p.x, p.y - 30, '#f472b6', 12);
          fx.buzz(10);
        } else {
          fx.shake(16);
          fx.burst(p.x, p.y - 30, '#e5484d', 20);
          fx.buzz([40, 40, 60]);
        }
      }
    },
    press(x, _y, fx) { if (moveLane(world, x < 0.5 ? -1 : 1)) fx.buzz(4); },
    swipe(direction, fx) { if (moveLane(world, direction)) fx.buzz(4); },
    key(key, fx) {
      if (key !== 'ArrowLeft' && key !== 'ArrowRight') return false;
      if (moveLane(world, key === 'ArrowLeft' ? -1 : 1)) fx.buzz(4);
      return true;
    },
    draw(ctx, w, h, theme) {
      size = { w, h };
      const { horizon, base, laneW } = geo();
      const yAt = (sc: number) => horizon + (base - horizon) * sc;
      const far = view(SP_VIEW);
      const near = view(-CAM * 0.6);
      const trackEdge = (side: number, sc: number) => w / 2 + side * laneW * 1.5 * sc;
      // Sky at dusk, warm low down.
      const sky = ctx.createLinearGradient(0, 0, 0, horizon);
      sky.addColorStop(0, '#16203a');
      sky.addColorStop(0.65, '#3b3f6b');
      sky.addColorStop(1, '#e8875f');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, horizon);
      // Floodlights on both sides, with their glow.
      for (const side of [-1, 1]) {
        const x = w / 2 + side * w * 0.38;
        const top = horizon - h * 0.2;
        ctx.strokeStyle = '#0f1424';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x, horizon);
        ctx.lineTo(x, top);
        ctx.stroke();
        const glow = ctx.createRadialGradient(x, top, 0, x, top, w * 0.22);
        glow.addColorStop(0, 'rgba(255,244,214,.55)');
        glow.addColorStop(1, 'rgba(255,244,214,0)');
        ctx.fillStyle = glow;
        ctx.fillRect(x - w * 0.22, top - w * 0.22, w * 0.44, w * 0.44);
        ctx.fillStyle = '#fff6dc';
        roundRect(ctx, x - 13, top - 9, 26, 10, 2);
        ctx.fill();
      }
      // The stands: a dark band at the horizon full of tiny fans.
      const standTop = horizon - h * 0.07;
      ctx.fillStyle = '#232a44';
      ctx.fillRect(0, standTop, w, horizon - standTop);
      const fans = ['#f87171', '#fbbf24', '#60a5fa', '#f1f5f9', '#34d399', '#c084fc'];
      for (let row = 0; row < 4; row++) {
        for (let i = 0; i < 46; i++) {
          const k = (i * 7 + row * 13) % fans.length;
          ctx.fillStyle = fans[k];
          ctx.globalAlpha = 0.55 + ((i * 31 + row * 17) % 10) / 25;
          ctx.fillRect((i + (row % 2) * 0.5) * (w / 45), standTop + 3 + row * ((horizon - standTop - 4) / 4), 2.4, 2.4);
        }
      }
      ctx.globalAlpha = 1;
      // Infield grass, with mowing stripes that run past.
      ctx.fillStyle = '#2f7d43';
      ctx.fillRect(0, horizon, w, h - horizon);
      ctx.fillStyle = 'rgba(255,255,255,.06)';
      for (let m = -(world.distance % 16); m < SP_VIEW; m += 16) {
        const a = view(m);
        const b = view(m + 8);
        ctx.fillRect(0, yAt(b), w, yAt(a) - yAt(b));
      }
      // The track, its outer white lines and lane lines.
      ctx.fillStyle = '#c2533f';
      ctx.beginPath();
      ctx.moveTo(trackEdge(-1.08, far), yAt(far));
      ctx.lineTo(trackEdge(1.08, far), yAt(far));
      ctx.lineTo(trackEdge(1.08, near), yAt(near));
      ctx.lineTo(trackEdge(-1.08, near), yAt(near));
      ctx.closePath();
      ctx.fill();
      // Texture: darker bands across, and a white line every 50 m.
      for (let m = -(world.distance % 10); m < SP_VIEW; m += 10) {
        const a = view(m);
        const b = view(m + 4);
        ctx.fillStyle = 'rgba(0,0,0,.07)';
        ctx.beginPath();
        ctx.moveTo(trackEdge(-1.08, a), yAt(a));
        ctx.lineTo(trackEdge(1.08, a), yAt(a));
        ctx.lineTo(trackEdge(1.08, b), yAt(b));
        ctx.lineTo(trackEdge(-1.08, b), yAt(b));
        ctx.fill();
      }
      for (let m = 50 - (world.distance % 50); m < SP_VIEW; m += 50) {
        const a = view(m);
        ctx.strokeStyle = 'rgba(255,255,255,.8)';
        ctx.lineWidth = Math.max(1, 5 * a);
        ctx.beginPath();
        ctx.moveTo(trackEdge(-1, a), yAt(a));
        ctx.lineTo(trackEdge(1, a), yAt(a));
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(255,255,255,.9)';
      for (const side of [-1.5, -0.5, 0.5, 1.5]) {
        ctx.lineWidth = Math.abs(side) === 1.5 ? 3 : 2;
        ctx.beginPath();
        ctx.moveTo(w / 2 + side * laneW * far, yAt(far));
        ctx.lineTo(w / 2 + side * laneW * near, yAt(near));
        ctx.stroke();
      }
      // Speed streaks on the grass once the pace is up.
      if (world.speed > 18 && !world.over) {
        ctx.strokeStyle = `rgba(255,255,255,${Math.min(0.35, (world.speed - 18) / 40)})`;
        ctx.lineWidth = 2;
        for (let i = 0; i < 6; i++) {
          const m = ((i * 11.3 - world.distance * 1.7) % 60 + 60) % 60;
          const a = view(m);
          const b = view(m + 5);
          const side = i % 2 ? 1 : -1;
          const off = 1.9 + (i % 3) * 0.35;
          ctx.beginPath();
          ctx.moveTo(w / 2 + side * laneW * off * a, yAt(a));
          ctx.lineTo(w / 2 + side * laneW * off * b, yAt(b));
          ctx.stroke();
        }
      }
      // Things, far to near.
      const sorted = [...world.things].sort((a, b) => b.z - a.z);
      const drawThing = (t: Thing) => {
        if (t.z > SP_VIEW) return;
        const p = project(t.lane, t.z);
        const u = laneW * p.s;
        ctx.save();
        ctx.globalAlpha = Math.min(1, (SP_VIEW - t.z) / 10);
        ctx.fillStyle = 'rgba(0,0,0,.28)';
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, u * 0.42, u * 0.07, 0, 0, Math.PI * 2);
        ctx.fill();
        if (t.kind === 'bench') {
          // A gym bench across the lane: steel legs and a padded top with its side showing.
          ctx.fillStyle = '#9aa3b2';
          for (const side of [-1, 1]) {
            ctx.fillRect(p.x + side * u * 0.3 - u * 0.03, p.y - u * 0.3, u * 0.06, u * 0.3);
            ctx.fillRect(p.x + side * u * 0.3 - u * 0.1, p.y - u * 0.04, u * 0.2, u * 0.04);
          }
          roundRect(ctx, p.x - u * 0.42, p.y - u * 0.4, u * 0.84, u * 0.13, u * 0.05);
          ctx.fillStyle = '#1e293b';
          ctx.fill();
          roundRect(ctx, p.x - u * 0.42, p.y - u * 0.46, u * 0.84, u * 0.09, u * 0.05);
          ctx.fillStyle = '#334155';
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,.22)';
          ctx.fillRect(p.x - u * 0.36, p.y - u * 0.445, u * 0.72, u * 0.02);
        } else if (t.kind === 'dumbbell') {
          // A dumbbell lying across: chrome handle and hexagonal plates.
          const bar = ctx.createLinearGradient(0, p.y - u * 0.2, 0, p.y - u * 0.13);
          bar.addColorStop(0, '#e2e8f0');
          bar.addColorStop(1, '#64748b');
          ctx.fillStyle = bar;
          ctx.fillRect(p.x - u * 0.3, p.y - u * 0.2, u * 0.6, u * 0.07);
          for (const side of [-1, 1]) {
            const hx = p.x + side * u * 0.32;
            const hy = p.y - u * 0.17;
            const r = u * 0.17;
            ctx.beginPath();
            for (let k = 0; k < 6; k++) {
              const a = Math.PI / 6 + (k * Math.PI) / 3;
              ctx[k ? 'lineTo' : 'moveTo'](hx + Math.cos(a) * r * 0.62, hy + Math.sin(a) * r);
            }
            ctx.closePath();
            ctx.fillStyle = '#1b1d22';
            ctx.fill();
            ctx.fillStyle = 'rgba(255,255,255,.14)';
            ctx.fillRect(hx - r * 0.3, hy - r * 0.75, r * 0.18, r * 1.1);
          }
        } else {
          // A protein shake to grab: glowing ring, clear bottle with pink shake, black lid.
          const bob = Math.sin(stride * 3 + t.z) * u * 0.04;
          const ring = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, u * 0.35);
          ring.addColorStop(0, 'rgba(244,114,182,.55)');
          ring.addColorStop(1, 'rgba(244,114,182,0)');
          ctx.fillStyle = ring;
          ctx.fillRect(p.x - u * 0.35, p.y - u * 0.2, u * 0.7, u * 0.4);
          const top = p.y - u * 0.62 + bob;
          roundRect(ctx, p.x - u * 0.13, top + u * 0.12, u * 0.26, u * 0.4, u * 0.06);
          ctx.fillStyle = 'rgba(226,232,240,.85)';
          ctx.fill();
          roundRect(ctx, p.x - u * 0.11, top + u * 0.24, u * 0.22, u * 0.26, u * 0.05);
          ctx.fillStyle = '#f472b6';
          ctx.fill();
          ctx.fillStyle = '#111317';
          roundRect(ctx, p.x - u * 0.14, top + u * 0.05, u * 0.28, u * 0.09, u * 0.03);
          ctx.fill();
          ctx.fillRect(p.x - u * 0.03, top, u * 0.06, u * 0.06);
          ctx.fillStyle = 'rgba(255,255,255,.5)';
          ctx.fillRect(p.x - u * 0.09, top + u * 0.16, u * 0.03, u * 0.3);
        }
        ctx.restore();
      };
      for (const t of sorted) if (t.z >= 0.5) drawThing(t);
      drawRunner(ctx, project(shownLane, 0), laneW, theme.day);
      for (const t of sorted) if (t.z < 0.5) drawThing(t);
    },
  };

  // The runner seen from behind: legs and arms in a running cycle, the body bobbing, a race bib on the back.
  function drawRunner(ctx: CanvasRenderingContext2D, at: { x: number; y: number; s: number }, laneW: number, shirt: string): void {
    const u = laneW * at.s;
    const cycle = world.over ? 0 : stride * 2.4;
    const bob = Math.abs(Math.sin(cycle)) * u * 0.035;
    const skin = '#e8b48a';
    const x = at.x;
    const ground = at.y;
    const hip = ground - u * 0.46 - bob;
    const shoulder = hip - u * 0.34;
    ctx.fillStyle = 'rgba(0,0,0,.35)';
    ctx.beginPath();
    ctx.ellipse(x, ground, u * 0.2, u * 0.05, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // Legs: the one pushing off kicks its heel up, showing the sole.
    for (const side of [-1, 1]) {
      const phase = Math.sin(cycle + (side > 0 ? 0 : Math.PI));
      const lift = Math.max(0, phase) * u * 0.2;
      const hx = x + side * u * 0.06;
      const kx = x + side * u * 0.075;
      const ky = hip + u * 0.2 - lift * 0.3;
      const fy = ground - u * 0.04 - lift;
      ctx.strokeStyle = skin;
      ctx.lineWidth = u * 0.075;
      ctx.beginPath();
      ctx.moveTo(hx, hip + u * 0.06);
      ctx.lineTo(kx, ky);
      ctx.lineTo(kx, fy);
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      roundRect(ctx, kx - u * 0.05, fy - u * 0.02, u * 0.1, u * 0.06, u * 0.02);
      ctx.fill();
      ctx.fillStyle = lift > u * 0.05 ? '#64748b' : '#cbd5e1';
      ctx.fillRect(kx - u * 0.045, fy + u * 0.025, u * 0.09, u * 0.015);
    }
    // Shorts.
    ctx.fillStyle = '#111827';
    roundRect(ctx, x - u * 0.12, hip - u * 0.04, u * 0.24, u * 0.13, u * 0.04);
    ctx.fill();
    // Arms swinging, elbows bent, opposite to the legs.
    for (const side of [-1, 1]) {
      const swing = Math.sin(cycle + (side > 0 ? Math.PI : 0)) * u * 0.07;
      const sx = x + side * u * 0.13;
      const sy = shoulder + u * 0.04;
      ctx.strokeStyle = skin;
      ctx.lineWidth = u * 0.06;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + side * u * 0.05, sy + u * 0.15 + swing * 0.4);
      ctx.lineTo(sx + side * u * 0.02, sy + u * 0.1 - swing);
      ctx.stroke();
      ctx.strokeStyle = shirt;
      ctx.lineWidth = u * 0.08;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + side * u * 0.02, sy + u * 0.06);
      ctx.stroke();
    }
    // Vest with a race bib.
    ctx.fillStyle = shirt;
    ctx.beginPath();
    ctx.moveTo(x - u * 0.15, shoulder);
    ctx.lineTo(x + u * 0.15, shoulder);
    ctx.lineTo(x + u * 0.12, hip + u * 0.01);
    ctx.lineTo(x - u * 0.12, hip + u * 0.01);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    roundRect(ctx, x - u * 0.075, shoulder + u * 0.08, u * 0.15, u * 0.11, u * 0.015);
    ctx.fill();
    ctx.fillStyle = '#111827';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 ${Math.max(7, u * 0.08)}px system-ui, sans-serif`;
    ctx.fillText('17', x, shoulder + u * 0.137);
    // Neck, ears and the back of the head.
    ctx.fillStyle = skin;
    ctx.fillRect(x - u * 0.03, shoulder - u * 0.06, u * 0.06, u * 0.07);
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(x + side * u * 0.075, shoulder - u * 0.12, u * 0.022, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#2b2118';
    ctx.beginPath();
    ctx.arc(x, shoulder - u * 0.14, u * 0.078, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.12)';
    ctx.beginPath();
    ctx.arc(x - u * 0.025, shoulder - u * 0.17, u * 0.025, 0, Math.PI * 2);
    ctx.fill();
  }
}
