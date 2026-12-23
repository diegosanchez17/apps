// Comba infinita: the rope turns; tap to jump so you are in the air when it passes under your feet. Each jump
// cleared scores one; jumping right on time («¡JUSTO!») builds a combo. The rope speeds up, and every so
// often it turns faster for a few passes to catch you out. Touch the rope and the run is over.

import { hsl, type ArcadeSim, type Fx } from './arcade-run';

// Seconds in the air, and how high the feet must be when the rope passes (fraction of the jump's peak).
export const RP_AIR = 0.42;
export const RP_CLEAR = 0.35;
// A tap this close to the pass (seconds) is on time.
export const RP_PERFECT = 0.07;

export interface RopeWorld {
  // Turn of the rope: the rope passes under the feet each time `phase` crosses a whole number.
  phase: number;
  // Seconds per turn now.
  period: number;
  // Seconds since the feet left the ground; -1 on the ground.
  air: number;
  // Turns left of a fast burst.
  burst: number;
  jumps: number;
  combo: number;
  over: boolean;
  // When the last jump started, as a phase, to judge its timing at the pass.
  jumpedAt: number;
}

export type RopeEvent = { kind: 'clear'; perfect: boolean } | { kind: 'trip' } | { kind: 'burst' };

export function newRope(): RopeWorld {
  // The first pass comes a little over a turn in, so there is time to read the rhythm.
  return { phase: 0.02, period: 1.05, air: -1, burst: 0, jumps: 0, combo: 0, over: false, jumpedAt: -9 };
}

// Height of the feet as a fraction of the jump's peak (0 on the ground).
export const ropeHeight = (world: RopeWorld): number => (world.air < 0 ? 0 : Math.sin((world.air / RP_AIR) * Math.PI));

export function basePeriod(jumps: number): number {
  return Math.max(0.56, 1.05 - 0.017 * jumps);
}

// A tap: jumps if on the ground or coming down (the last stretch of a jump can be chained).
export function jumpRope(world: RopeWorld): boolean {
  if (world.over) return false;
  if (world.air >= 0 && world.air < RP_AIR * 0.72) return false;
  world.air = 0;
  world.jumpedAt = world.phase;
  return true;
}

export function stepRope(world: RopeWorld, dt: number): RopeEvent[] {
  const events: RopeEvent[] = [];
  if (world.over) return events;
  if (world.air >= 0) {
    world.air += dt;
    if (world.air >= RP_AIR) world.air = -1;
  }
  const before = world.phase;
  world.phase += dt / world.period;
  if (Math.floor(world.phase) > Math.floor(before)) {
    // The rope is under the feet now.
    if (ropeHeight(world) < RP_CLEAR) {
      world.over = true;
      events.push({ kind: 'trip' });
      return events;
    }
    world.jumps++;
    // On time: the jump started so the pass falls near the top of it.
    const ideal = Math.floor(world.phase) - (RP_AIR / 2) / world.period;
    const perfect = Math.abs(world.jumpedAt - ideal) * world.period <= RP_PERFECT;
    world.combo = perfect ? world.combo + 1 : 0;
    events.push({ kind: 'clear', perfect });
    if (world.burst > 0) world.burst--;
    else if (world.jumps >= 8 && world.jumps % 9 === 0) {
      world.burst = 3;
      events.push({ kind: 'burst' });
    }
    world.period = world.burst > 0 ? Math.max(0.5, basePeriod(world.jumps) * 0.72) : basePeriod(world.jumps);
  }
  return events;
}

// ---------- In the canvas ----------

export function createRope(): ArcadeSim {
  const world = newRope();
  let size = { w: 1, h: 1 };
  let pulse = 0;
  return {
    night: true,
    score: () => world.jumps,
    over: () => world.over,
    step(dt, fx: Fx, s) {
      size = s;
      pulse = Math.max(0, pulse - dt * 3);
      for (const e of stepRope(world, dt)) {
        const fy = size.h * 0.78;
        if (e.kind === 'clear') {
          if (e.perfect) {
            pulse = 1;
            fx.text(world.combo >= 2 ? `¡JUSTO! x${world.combo}` : '¡JUSTO!', size.w / 2, size.h * 0.3, '#ffd43b', 24);
            fx.burst(size.w / 2, fy, '#ffd43b', 10);
            fx.buzz(12);
          }
        } else if (e.kind === 'burst') {
          fx.text('¡MÁS RÁPIDO!', size.w / 2, size.h * 0.42, '#ff6b6b', 22);
          fx.buzz([10, 30, 10]);
        } else {
          fx.shake(14);
          fx.burst(size.w / 2, fy, '#e5484d', 18);
          fx.buzz([40, 40, 60]);
        }
      }
    },
    press(_x, _y, fx) { if (jumpRope(world)) fx.buzz(4); },
    draw(ctx, w, h, theme) {
      const hue = 200 + world.jumps * 6;
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, hsl(hue, 60, 20 + pulse * 8));
      bg.addColorStop(1, hsl(hue + 30, 55, 9));
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      const ground = h * 0.84;
      ctx.fillStyle = 'rgba(255,255,255,.07)';
      ctx.fillRect(0, ground, w, h - ground);
      const cx = w / 2;
      const u = Math.min(w, h) / 7;
      const air = ropeHeight(world);
      const feet = ground - air * u * 1.5;
      // Body, from the feet up (a slim figure about 3.4 units tall).
      const hip = feet - u * 1.25;
      const shoulder = hip - u * 1.05;
      const headY = shoulder - u * 0.5;
      const headR = u * 0.3;
      const tuck = air * u * 0.35;
      const handsY = hip - u * 0.02;
      const handX = u * 0.82;
      // Shadow on the floor, smaller the higher the jump.
      ctx.fillStyle = 'rgba(0,0,0,.35)';
      ctx.beginPath();
      ctx.ellipse(cx, ground + 3, u * (0.75 - air * 0.3), u * 0.13, 0, 0, Math.PI * 2);
      ctx.fill();
      // The rope turns around the hands: over the head at the top, brushing the floor at the bottom.
      const angle = (world.phase % 1) * Math.PI * 2;
      const c = Math.cos(angle);
      const top = headY - headR - u * 0.45;
      const bottom = ground + u * 0.04;
      const ropeY = c > 0 ? handsY + c * (bottom - handsY) : handsY + c * (handsY - top);
      // A turning rope looks wider at the top and bottom of its turn.
      const bulge = u * (0.2 + 0.25 * Math.abs(c));
      const drawRope = () => {
        const ctrl = (ropeY - 0.25 * handsY) / 0.75;
        ctx.strokeStyle = '#ffd43b';
        ctx.lineWidth = Math.max(3, u * 0.09);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx - handX, handsY);
        ctx.bezierCurveTo(cx - handX - bulge, ctrl, cx + handX + bulge, ctrl, cx + handX, handsY);
        ctx.stroke();
      };
      const behind = c < 0;
      if (behind) drawRope();
      const skin = '#f0c29b';
      const shirt = theme.day;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      // Legs: thighs in shorts, shins bending up when in the air, white trainers.
      for (const side of [-1, 1]) {
        const hx = cx + side * u * 0.14;
        const kx = cx + side * u * 0.2;
        const ky = hip + u * 0.62 - tuck * 0.4;
        const fx = cx + side * u * 0.16;
        const fy = feet - tuck;
        ctx.strokeStyle = skin;
        ctx.lineWidth = u * 0.2;
        ctx.beginPath();
        ctx.moveTo(kx, ky);
        ctx.lineTo(fx, fy - u * 0.08);
        ctx.stroke();
        ctx.strokeStyle = '#1f2937';
        ctx.lineWidth = u * 0.27;
        ctx.beginPath();
        ctx.moveTo(hx, hip);
        ctx.lineTo(kx, ky);
        ctx.stroke();
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.roundRect(fx - u * 0.13 + side * u * 0.03, fy - u * 0.12, u * 0.3, u * 0.14, u * 0.06);
        ctx.fill();
      }
      // Shorts over the hips.
      ctx.fillStyle = '#1f2937';
      ctx.beginPath();
      ctx.roundRect(cx - u * 0.3, hip - u * 0.12, u * 0.6, u * 0.38, u * 0.1);
      ctx.fill();
      // Arms: elbows in at the sides, forearms out to the hands at hip height.
      for (const side of [-1, 1]) {
        const sx = cx + side * u * 0.3;
        const sy = shoulder + u * 0.1;
        const ex = cx + side * u * 0.46;
        const ey = shoulder + u * 0.58;
        ctx.strokeStyle = skin;
        ctx.lineWidth = u * 0.15;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(ex, ey);
        ctx.lineTo(cx + side * handX, handsY);
        ctx.stroke();
        // Short sleeve.
        ctx.strokeStyle = shirt;
        ctx.lineWidth = u * 0.2;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + (ex - sx) * 0.4, sy + (ey - sy) * 0.4);
        ctx.stroke();
      }
      // Torso: a T-shirt, narrower at the waist, with a light fold.
      ctx.fillStyle = shirt;
      ctx.beginPath();
      ctx.moveTo(cx - u * 0.34, shoulder + u * 0.06);
      ctx.quadraticCurveTo(cx - u * 0.36, shoulder - u * 0.04, cx - u * 0.2, shoulder - u * 0.05);
      ctx.lineTo(cx + u * 0.2, shoulder - u * 0.05);
      ctx.quadraticCurveTo(cx + u * 0.36, shoulder - u * 0.04, cx + u * 0.34, shoulder + u * 0.06);
      ctx.lineTo(cx + u * 0.28, hip);
      ctx.lineTo(cx - u * 0.28, hip);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.16)';
      ctx.fillRect(cx - u * 0.26, shoulder + u * 0.02, u * 0.12, hip - shoulder - u * 0.08);
      // Neck and head: hair on top, ears, eyes and a small smile, a touch of cheek.
      ctx.fillStyle = skin;
      ctx.fillRect(cx - u * 0.07, shoulder - u * 0.2, u * 0.14, u * 0.18);
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(cx + side * headR * 0.98, headY + u * 0.03, u * 0.07, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(cx, headY, headR, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2b2118';
      ctx.beginPath();
      ctx.arc(cx, headY - u * 0.02, headR * 1.03, Math.PI * 1.02, Math.PI * 1.98);
      ctx.quadraticCurveTo(cx + headR * 0.2, headY - headR * 0.45, cx - headR * 1.0, headY - u * 0.02);
      ctx.fill();
      ctx.fillStyle = '#1b1d22';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(cx + side * headR * 0.36, headY + u * 0.04, u * 0.035, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = '#7a3e2a';
      ctx.lineWidth = Math.max(1.2, u * 0.035);
      ctx.beginPath();
      ctx.arc(cx, headY + u * 0.1, headR * 0.3, Math.PI * 0.2, Math.PI * 0.8);
      ctx.stroke();
      ctx.fillStyle = 'rgba(239,68,68,.25)';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(cx + side * headR * 0.55, headY + u * 0.13, u * 0.05, 0, Math.PI * 2);
        ctx.fill();
      }
      // Handles in the hands.
      for (const side of [-1, 1]) {
        ctx.fillStyle = '#e5484d';
        ctx.beginPath();
        ctx.roundRect(cx + side * handX - u * 0.07, handsY - u * 0.24, u * 0.14, u * 0.34, u * 0.06);
        ctx.fill();
        ctx.fillStyle = skin;
        ctx.beginPath();
        ctx.arc(cx + side * handX, handsY, u * 0.09, 0, Math.PI * 2);
        ctx.fill();
      }
      if (!behind) drawRope();
    },
  };
}
