// Comba infinita: the rope turns; tap to jump so you are in the air when it passes under your feet. Each jump
// cleared scores one; jumping right on time («¡JUSTO!») builds a combo, and five of those in a row start a fever
// in which every jump counts twice, until one is out of time. A ring on the floor closes on the feet to show when.
// The rope speeds up, and every so often it turns faster for a few passes to catch you out. Touch it and it is over.

import { hsl, type ArcadeSim, type Fx } from './arcade-run';
import { FX_FONT } from './parts';

// Seconds in the air, and how high the feet must be when the rope passes (fraction of the jump's peak).
export const RP_AIR = 0.42;
export const RP_CLEAR = 0.35;
// A tap this close to the pass (seconds) is on time.
export const RP_PERFECT = 0.07;
// Jumps on time in a row that start the fever.
export const RP_FEVER = 5;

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
  score: number;
  combo: number;
  over: boolean;
  // When the last jump started, as a phase, to judge its timing at the pass.
  jumpedAt: number;
}

export type RopeEvent = { kind: 'clear'; perfect: boolean; points: number } | { kind: 'trip' } | { kind: 'burst' };

export function newRope(): RopeWorld {
  // The first pass comes a little over a turn in, so there is time to read the rhythm.
  return { phase: 0.02, period: 1.05, air: -1, burst: 0, jumps: 0, score: 0, combo: 0, over: false, jumpedAt: -9 };
}

// Height of the feet as a fraction of the jump's peak (0 on the ground).
export const ropeHeight = (world: RopeWorld): number => (world.air < 0 ? 0 : Math.sin((world.air / RP_AIR) * Math.PI));

export const ropeFever = (world: RopeWorld): boolean => world.combo >= RP_FEVER;

// Seconds until the best moment to jump for the next pass; negative once it is gone.
export const ropeCue = (world: RopeWorld): number => (Math.ceil(world.phase) - world.phase) * world.period - RP_AIR / 2;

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
    const points = ropeFever(world) ? 2 : 1;
    world.score += points;
    events.push({ kind: 'clear', perfect, points });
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

// The heavy bags at the back: where they hang, how big and how they swing.
const BAGS = [{ x: 0.1, s: 0.8, v: 1.1 }, { x: 0.29, s: 0.62, v: 0.9 }, { x: 0.73, s: 0.62, v: 1 }, { x: 0.92, s: 0.8, v: 1.2 }];

export function createRope(): ArcadeSim {
  const world = newRope();
  let size = { w: 1, h: 1 };
  let time = 0;
  let pulse = 0;
  let heat = 0;
  let landed = 0;
  let wasUp = false;

  // The gym at night: brick, a window with the street's light, bags on their chains and the ropes of the ring.
  function scenery(ctx: CanvasRenderingContext2D, w: number, h: number, ground: number): void {
    const hue = 212 - heat * 186;
    const wall = ctx.createLinearGradient(0, 0, 0, ground);
    wall.addColorStop(0, hsl(hue, 62, 10 + pulse * 5));
    wall.addColorStop(1, hsl(hue + 14, 66, 25 + pulse * 10 + heat * 6));
    ctx.fillStyle = wall;
    ctx.fillRect(-20, -20, w + 40, ground + 20);
    const bh = 17;
    ctx.strokeStyle = 'rgba(0,0,0,.2)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let y = 0; y < ground; y += bh) {
      ctx.moveTo(-10, y);
      ctx.lineTo(w + 10, y);
      for (let x = (Math.round(y / bh) % 2) * 21 - 10; x < w + 10; x += 42) { ctx.moveTo(x, y); ctx.lineTo(x, y + bh); }
    }
    ctx.stroke();
    // A spotlight on the jumper.
    const spot = ctx.createLinearGradient(0, 0, 0, ground);
    spot.addColorStop(0, `rgba(255,244,214,${0.3 + pulse * 0.2})`);
    spot.addColorStop(1, 'rgba(255,244,214,.05)');
    ctx.fillStyle = spot;
    ctx.beginPath();
    ctx.moveTo(w * 0.42, -20);
    ctx.lineTo(w * 0.58, -20);
    ctx.lineTo(w * 0.92, ground + 8);
    ctx.lineTo(w * 0.08, ground + 8);
    ctx.fill();
    for (const bag of BAGS) {
      const x = bag.x * w;
      const [bw, bl] = [w * 0.135 * bag.s, h * 0.27 * bag.s];
      const top = h * 0.24;
      ctx.save();
      ctx.translate(x, -10);
      ctx.rotate(Math.sin(time * bag.v + bag.x * 9) * 0.035);
      ctx.strokeStyle = 'rgba(200,214,236,.4)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, top - 6);
      ctx.moveTo(0, top - 20);
      ctx.lineTo(-bw * 0.4, top + 4);
      ctx.moveTo(0, top - 20);
      ctx.lineTo(bw * 0.4, top + 4);
      ctx.stroke();
      const leather = ctx.createLinearGradient(-bw / 2, 0, bw / 2, 0);
      leather.addColorStop(0, '#5d141c');
      leather.addColorStop(0.32, '#c93a45');
      leather.addColorStop(1, '#3f0c13');
      ctx.globalAlpha = 0.55 + bag.s * 0.25;
      ctx.fillStyle = leather;
      ctx.beginPath();
      ctx.roundRect(-bw / 2, top, bw, bl, bw * 0.28);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.75)';
      ctx.fillRect(-bw / 2, top + bl * 0.2, bw, bl * 0.045);
      ctx.fillRect(-bw / 2, top + bl * 0.74, bw, bl * 0.045);
      ctx.restore();
    }
    // The canvas floor, lit in the middle, and the ring's ropes behind.
    const floor = ctx.createLinearGradient(0, ground - 6, 0, h);
    floor.addColorStop(0, hsl(hue + 6, 48, 46 + heat * 8));
    floor.addColorStop(1, hsl(hue + 10, 60, 17));
    ctx.fillStyle = floor;
    ctx.fillRect(-20, ground - 34, w + 40, h - ground + 54);
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    ctx.fillRect(-20, ground - 34, w + 40, 2);
    for (const [i, color] of ['#f43f5e', '#f8fafc', '#38bdf8'].entries()) {
      const y = ground - 58 - i * 34;
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(0,0,0,.3)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(-10, y + 3);
      ctx.quadraticCurveTo(w / 2, y + 9, w + 10, y + 3);
      ctx.stroke();
      ctx.strokeStyle = color;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(-10, y);
      ctx.quadraticCurveTo(w / 2, y + 6, w + 10, y);
      ctx.stroke();
    }
  }

  // Five lamps that light up with each jump on time; all of them, the fever.
  function lamps(ctx: CanvasRenderingContext2D, w: number): void {
    const fever = ropeFever(world);
    for (let i = 0; i < RP_FEVER; i++) {
      const on = world.combo > i;
      const x = w / 2 + (i - (RP_FEVER - 1) / 2) * 20;
      ctx.beginPath();
      ctx.arc(x, 93, on ? 6 : 5, 0, Math.PI * 2);
      ctx.fillStyle = on ? '#ffd43b' : 'rgba(0,0,0,.45)';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = on ? '#fff3bf' : 'rgba(255,255,255,.35)';
      ctx.stroke();
    }
    if (!fever) return;
    ctx.save();
    ctx.translate(w / 2, 122);
    const beat = 1 + Math.sin(time * 12) * 0.05;
    ctx.scale(beat, beat);
    ctx.font = `900 20px ${FX_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#4a1500';
    ctx.strokeText('¡FIEBRE! x2', 0, 0);
    ctx.fillStyle = '#ffd43b';
    ctx.fillText('¡FIEBRE! x2', 0, 0);
    ctx.restore();
  }

  return {
    score: () => world.score,
    over: () => world.over,
    step(dt, fx: Fx, s) {
      size = s;
      time += dt;
      pulse = Math.max(0, pulse - dt * 3);
      landed = Math.max(0, landed - dt * 5);
      heat += ((ropeFever(world) ? 1 : 0) - heat) * Math.min(1, dt * 4);
      const fy = size.h * 0.84;
      for (const e of stepRope(world, dt)) {
        if (e.kind === 'clear') {
          if (e.perfect) {
            pulse = 1;
            const fever = world.combo === RP_FEVER;
            // In the fever only the count, to one side and the other: the words would cover the jumper.
            if (world.combo > RP_FEVER) fx.text(`x${world.combo}`, size.w * (world.combo % 2 ? 0.17 : 0.83), size.h * 0.52, '#ffd43b', 34);
            else fx.text(fever ? '¡FIEBRE!' : world.combo >= 2 ? `¡JUSTO! x${world.combo}` : '¡JUSTO!', size.w / 2, size.h * 0.3, '#ffd43b', fever ? 44 : 26);
            fx.boom(size.w / 2, fy, '#ffd43b', fever ? 2.2 : 0.8);
            if (fever) { fx.flash('#ffb020', 0.4); fx.punch(0.05); }
            fx.buzz(fever ? [15, 25, 30] : 12);
          } else fx.text(`+${e.points}`, size.w * 0.83, size.h * 0.52, '#fff', 24);
        } else if (e.kind === 'burst') {
          fx.text('¡MÁS RÁPIDO!', size.w / 2, size.h * 0.42, '#ff8a8a', 28);
          fx.buzz([10, 30, 10]);
        } else {
          fx.shake(18);
          fx.slow(0.35, 0.5);
          fx.boom(size.w / 2, fy, '#ff5a67', 1.6);
          fx.buzz([40, 40, 60]);
        }
      }
      const up = world.air >= 0;
      if (wasUp && !up) { landed = 1; fx.burst(size.w / 2, fy, 'rgba(255,255,255,.7)', 4); }
      wasUp = up;
    },
    press(_x, _y, fx) { if (jumpRope(world)) fx.buzz(4); },
    draw(ctx, w, h, theme, playing) {
      size = { w, h };
      const ground = h * 0.84;
      scenery(ctx, w, h, ground);
      const cx = w / 2;
      const u = Math.min(w / 5, h / 8.6);
      const air = ropeHeight(world);
      const squash = Math.sin(landed * Math.PI) * u * 0.1;
      const feet = ground - air * u * 1.35;
      // Body, from the feet up (a slim figure about 3.4 units tall).
      const hip = feet - u * 1.25 + squash;
      const shoulder = hip - u * 1.05 + squash * 0.4;
      const headY = shoulder - u * 0.5;
      const headR = u * 0.3;
      const tuck = air * u * 0.35;
      const handsY = hip - u * 0.02;
      const handX = u * 0.82;
      // Shadow on the floor, smaller the higher the jump.
      ctx.fillStyle = 'rgba(0,0,0,.4)';
      ctx.beginPath();
      ctx.ellipse(cx, ground + 3, u * (0.75 - air * 0.3), u * 0.13, 0, 0, Math.PI * 2);
      ctx.fill();
      // The ring that closes on the feet: jump when it touches the mark.
      if (playing && !world.over) {
        const cue = ropeCue(world);
        const mark = u * 0.86;
        const now = Math.abs(cue) <= RP_PERFECT;
        ctx.lineWidth = 3;
        ctx.strokeStyle = now ? '#ffd43b' : 'rgba(255,255,255,.5)';
        ctx.beginPath();
        ctx.ellipse(cx, ground + 3, mark, mark * 0.24, 0, 0, Math.PI * 2);
        ctx.stroke();
        if (cue > -RP_PERFECT && cue < world.period) {
          const far = Math.max(0, cue) / world.period;
          const r = mark * (1 + far * 1.7);
          ctx.globalAlpha = 1 - far * 0.85;
          ctx.lineWidth = 6 - far * 3;
          ctx.strokeStyle = now ? '#ffd43b' : '#7fe0ff';
          ctx.beginPath();
          ctx.ellipse(cx, ground + 3, r, r * 0.24, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
      }
      // The rope turns around the hands: over the head at the top, brushing the floor at the bottom. It leaves a trail.
      const rope = (phase: number, alpha: number, width: number, color: string) => {
        const c = Math.cos((((phase % 1) + 1) % 1) * Math.PI * 2);
        const top = headY - headR - u * 0.45;
        const bottom = ground + u * 0.04;
        const ropeY = c > 0 ? handsY + c * (bottom - handsY) : handsY + c * (handsY - top);
        // A turning rope looks wider at the top and bottom of its turn.
        const bulge = u * (0.2 + 0.25 * Math.abs(c));
        const ctrl = (ropeY - 0.25 * handsY) / 0.75;
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx - handX, handsY);
        ctx.bezierCurveTo(cx - handX - bulge, ctrl, cx + handX + bulge, ctrl, cx + handX, handsY);
        ctx.stroke();
        ctx.globalAlpha = 1;
      };
      const drawRope = () => {
        const thick = Math.max(4, u * 0.09);
        const color = heat > 0.5 ? '#ff8a1f' : '#ffd43b';
        if (!world.over) for (let i = 5; i > 0; i--) rope(world.phase - i * 0.022, 0.3 - i * 0.05, thick * 1.5, color);
        rope(world.phase, 0.3, thick * 2.6, color);
        rope(world.phase, 1, thick, color);
        rope(world.phase, 0.7, thick * 0.35, '#fffbe6');
      };
      const behind = Math.cos((world.phase % 1) * Math.PI * 2) < 0;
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
      if (playing) lamps(ctx, w);
    },
  };
}
