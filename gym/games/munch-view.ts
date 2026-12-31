// Comecocos on its canvas: a gym at night with padded walls and a speckled rubber floor, another colour each maze.
// The rules are in munch.ts; here the world is only stepped, heard and drawn.

import { roundRect, type ArcadeSim, type Dir, type Fx } from './arcade-run';
import { BANANA, DOOR, EXIT, frightTime, HIT, MAZES, MU_COLS, MU_LIVES, MU_POINTS, MU_ROWS, newMunch, STEP, steerMunch, stepMunch, whereIs, type MunchWorld, type Pillow, type Walker } from './munch';
import type { Rng } from './random';

type Ctx = CanvasRenderingContext2D;

// Floor (lit and in the dark), top of the walls, its padding and their side.
const LOOKS = [
  { floor: ['#2b3a63', '#121830'], top: '#3f78ea', pad: '#6fa0ff', side: '#1d3a80', specks: ['#6d86c6', '#e7c56a', '#46598f'] },
  { floor: ['#164a49', '#0a2024'], top: '#15a88b', pad: '#4fd8bc', side: '#0a5a50', specks: ['#4d9b93', '#f0b45c', '#2b6b68'] },
  { floor: ['#43296b', '#180e2b'], top: '#8d50e6', pad: '#b88cff', side: '#46208c', specks: ['#8a68c4', '#ff9ac6', '#5c4190'] },
  { floor: ['#542b3c', '#200e18'], top: '#ec7836', pad: '#ffac6c', side: '#873a14', specks: ['#a9657a', '#ffd98a', '#7a4356'] },
] as const;
const look = (level: number) => LOOKS[(level - 1) % LOOKS.length];

// Cloth, light, seam and the thing each one wears to bed.
const PILLOWS = [
  { cloth: '#ff8fbd', light: '#ffc9e0', seam: '#b83a76', trim: '#7b5cf0' },
  { cloth: '#6fc6ff', light: '#c0e8ff', seam: '#2674b4', trim: '#27315f' },
  { cloth: '#ffd45e', light: '#fff0b8', seam: '#b57a12', trim: '#ff6f91' },
  { cloth: '#8fe0a0', light: '#d2f7d8', seam: '#2f8a4c', trim: '#ff8a4c' },
] as const;
const SCARED = { cloth: '#6d83d6', light: '#a9b9f5', seam: '#35458f' };
const WAKING = { cloth: '#ffffff', light: '#ffffff', seam: '#e0566b' };
const INK = '#241a35';

const BELL = { light: '#ffb39c', body: '#ff6442', dark: '#bf3218', edge: '#6b190b', shine: 'rgba(255,255,255,.6)' };
const GOLD = { light: '#fff6c4', body: '#ffc62e', dark: '#dd8500', edge: '#7a4400', shine: 'rgba(255,255,255,.85)' };

const dot = (ctx: Ctx, x: number, y: number, r: number, color: string): void => {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
};
const oval = (ctx: Ctx, x: number, y: number, rx: number, ry: number, color: string, turn = 0): void => {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
  ctx.fill();
};
const line = (ctx: Ctx, width: number, color: string): void => { ctx.lineWidth = width; ctx.strokeStyle = color; ctx.stroke(); };
const glow = (ctx: Ctx, x: number, y: number, r: number, rgb: string, alpha: number): void => {
  const light = ctx.createRadialGradient(x, y, 0, x, y, r);
  light.addColorStop(0, `rgba(${rgb},${alpha})`);
  light.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = light;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
};

// ---------- The room ----------

// Floor and walls do not change during a maze: drawn once.
function drawRoom(ctx: Ctx, world: MunchWorld, cell: number): void {
  const [w, h] = [cell * MU_COLS, cell * MU_ROWS];
  const paint = look(world.level);
  const maze = MAZES[world.maze];
  const floor = ctx.createRadialGradient(w / 2, h * 0.5, cell, w / 2, h * 0.5, h * 0.66);
  floor.addColorStop(0, paint.floor[0]);
  floor.addColorStop(1, paint.floor[1]);
  ctx.fillStyle = floor;
  ctx.fillRect(0, 0, w, h);
  // Rubber chips, always in the same place.
  for (let i = 0; i < 620; i++) {
    const [a, b] = [(i * 0.754877) % 1, (i * 0.569840) % 1];
    ctx.globalAlpha = 0.16 + ((i * 7) % 10) * 0.025;
    ctx.fillStyle = paint.specks[i % 7 === 0 ? 1 : (i % 2) * 2];
    ctx.fillRect(a * w, b * h, cell * 0.045 * (1 + (i % 3) * 0.5), cell * 0.045);
  }
  ctx.globalAlpha = 1;

  // The pillows' rug, with its fringe.
  const rug = { x: 4.72 * cell, y: 8.66 * cell, w: 3.56 * cell, h: 1.62 * cell };
  roundRect(ctx, rug.x, rug.y, rug.w, rug.h, cell * 0.25);
  ctx.fillStyle = '#8c3f74';
  ctx.fill();
  roundRect(ctx, rug.x + cell * 0.14, rug.y + cell * 0.14, rug.w - cell * 0.28, rug.h - cell * 0.28, cell * 0.16);
  ctx.setLineDash([cell * 0.12, cell * 0.1]);
  line(ctx, cell * 0.06, '#ffc4e2');
  ctx.setLineDash([]);
  for (const x of [5.5, 6.5, 7.5]) {
    dot(ctx, x * cell, 9.5 * cell, cell * 0.17, 'rgba(255,226,140,.55)');
    dot(ctx, (x + 0.08) * cell, 9.44 * cell, cell * 0.14, '#8c3f74');
  }

  const path = new Path2D();
  const seams = new Path2D();
  const isWall = (r: number, c: number): boolean => maze[r]?.[c] === '#';
  for (let r = 0; r < MU_ROWS; r++) {
    for (let c = 0; c < MU_COLS; c++) {
      if (!isWall(r, c)) continue;
      const [x, y] = [(c + 0.5) * cell, (r + 0.5) * cell];
      path.moveTo(x, y);
      path.lineTo(x + 0.01, y);
      if (isWall(r, c + 1)) { path.moveTo(x, y); path.lineTo(x + cell, y); }
      if (isWall(r + 1, c)) { path.moveTo(x, y); path.lineTo(x, y + cell); }
      // Stitched across every other mat, where the wall goes straight on.
      if ((r + c) % 2) continue;
      if (isWall(r, c - 1) && isWall(r, c + 1) && !isWall(r - 1, c) && !isWall(r + 1, c)) { seams.moveTo(x, y - cell * 0.24); seams.lineTo(x, y + cell * 0.24); }
      if (isWall(r - 1, c) && isWall(r + 1, c) && !isWall(r, c - 1) && !isWall(r, c + 1)) { seams.moveTo(x - cell * 0.24, y); seams.lineTo(x + cell * 0.24, y); }
    }
  }
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const layer = (dy: number, width: number, color: string, on = path): void => {
    ctx.save();
    ctx.translate(0, dy * cell);
    ctx.lineWidth = cell * width;
    ctx.strokeStyle = color;
    ctx.stroke(on);
    ctx.restore();
  };
  layer(0.34, 0.66, 'rgba(0,0,0,.22)');
  layer(0.26, 0.6, 'rgba(0,0,0,.35)');
  for (const dy of [0.16, 0.1, 0.04]) layer(dy, 0.58, paint.side);
  layer(-0.06, 0.58, paint.top);
  layer(-0.08, 0.34, paint.pad);
  layer(-0.045, 0.27, paint.top);
  layer(-0.06, 0.05, paint.side, seams);
  layer(-0.2, 0.055, 'rgba(255,255,255,.42)');

  // The bedroom's door: a rail with its curtain.
  const [dx, dy] = [DOOR.c * cell, (DOOR.r + 0.38) * cell];
  roundRect(ctx, dx + cell * 0.04, dy, cell * 0.92, cell * 0.3, cell * 0.08);
  ctx.fillStyle = '#ff9bcb';
  ctx.fill();
  ctx.beginPath();
  for (const k of [0.24, 0.42, 0.6, 0.78]) { ctx.moveTo(dx + k * cell, dy + cell * 0.08); ctx.lineTo(dx + k * cell, dy + cell * 0.26); }
  line(ctx, cell * 0.045, '#c9548f');
  roundRect(ctx, dx, dy - cell * 0.04, cell, cell * 0.1, cell * 0.05);
  ctx.fillStyle = '#ffe08a';
  ctx.fill();

  // The corners stay in the dark.
  const dark = ctx.createRadialGradient(w / 2, h / 2, h * 0.32, w / 2, h / 2, h * 0.72);
  dark.addColorStop(0, 'rgba(6,8,20,0)');
  dark.addColorStop(1, 'rgba(6,8,20,.5)');
  ctx.fillStyle = dark;
  ctx.fillRect(0, 0, w, h);
}

// ---------- What there is to eat ----------

function drawShake(ctx: Ctx, x: number, y: number, u: number, time: number): void {
  const beat = Math.sin(time * 5);
  glow(ctx, x, y, u * (0.95 + beat * 0.08), '255,110,185', 0.6);
  oval(ctx, x, y + u * 0.42, u * 0.24, u * 0.08, 'rgba(0,0,0,.4)');
  ctx.save();
  ctx.translate(x, y - u * 0.04 + beat * u * 0.04);
  ctx.rotate(0.12);
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-u * 0.25, -u * 0.22);
  ctx.lineTo(u * 0.25, -u * 0.22);
  ctx.lineTo(u * 0.2, u * 0.4);
  ctx.lineTo(-u * 0.2, u * 0.4);
  ctx.closePath();
  line(ctx, u * 0.1, '#5e1440');
  ctx.fillStyle = '#ff5fae';
  ctx.fill();
  ctx.fillStyle = '#ffd9ec';
  ctx.fillRect(-u * 0.22, -u * 0.2, u * 0.44, u * 0.14);
  ctx.fillStyle = 'rgba(255,255,255,.55)';
  ctx.fillRect(-u * 0.17, -u * 0.16, u * 0.07, u * 0.48);
  // A bolt on the label.
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.moveTo(u * 0.08, -u * 0.04);
  ctx.lineTo(-u * 0.06, u * 0.15);
  ctx.lineTo(u * 0.03, u * 0.15);
  ctx.lineTo(-u * 0.02, u * 0.32);
  ctx.lineTo(u * 0.13, u * 0.1);
  ctx.lineTo(u * 0.04, u * 0.1);
  ctx.closePath();
  ctx.fill();
  roundRect(ctx, -u * 0.3, -u * 0.37, u * 0.6, u * 0.18, u * 0.06);
  line(ctx, u * 0.07, '#5e1440');
  ctx.fillStyle = '#f4f6ff';
  ctx.fill();
  roundRect(ctx, -u * 0.02, -u * 0.48, u * 0.2, u * 0.13, u * 0.04);
  ctx.fillStyle = '#ffc62e';
  ctx.fill();
  ctx.restore();
}

function drawBanana(ctx: Ctx, x: number, y: number, u: number, time: number, left: number): void {
  ctx.save();
  ctx.globalAlpha = left < 2 && Math.sin(time * 16) < 0 ? 0.35 : 1;
  glow(ctx, x, y, u * 0.85, '255,214,80', 0.45);
  oval(ctx, x, y + u * 0.42, u * 0.3, u * 0.08, 'rgba(0,0,0,.4)');
  ctx.translate(x, y + Math.sin(time * 5) * u * 0.05);
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-u * 0.36, -u * 0.34);
  ctx.quadraticCurveTo(-u * 0.12, u * 0.12, u * 0.42, u * 0.04);
  ctx.quadraticCurveTo(u * 0.5, u * 0.12, u * 0.4, u * 0.2);
  ctx.quadraticCurveTo(-u * 0.3, u * 0.52, -u * 0.5, -u * 0.26);
  ctx.closePath();
  line(ctx, u * 0.1, '#7a4a06');
  ctx.fillStyle = '#ffd12e';
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-u * 0.38, -u * 0.12);
  ctx.quadraticCurveTo(-u * 0.12, u * 0.26, u * 0.32, u * 0.13);
  ctx.lineCap = 'round';
  line(ctx, u * 0.07, '#fff1a6');
  ctx.beginPath();
  ctx.moveTo(-u * 0.43, -u * 0.3);
  ctx.lineTo(-u * 0.46, -u * 0.44);
  line(ctx, u * 0.12, '#7a4a06');
  ctx.restore();
}

// ---------- The kettlebell ----------

// Drawn looking right with its handle up; it turns with its way. Golden while the shake lasts.
function drawBell(ctx: Ctx, x: number, y: number, u: number, dir: Dir, mouth: number, strong = false): void {
  const paint = strong ? GOLD : BELL;
  ctx.save();
  ctx.translate(x, y);
  if (dir === 'left') ctx.scale(-1, 1);
  if (dir === 'up') ctx.rotate(-Math.PI / 2);
  if (dir === 'down') { ctx.rotate(Math.PI / 2); ctx.scale(1, -1); }
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const cy = u * 0.08;
  const r = u * 0.42;
  ctx.beginPath();
  ctx.moveTo(-u * 0.29, -u * 0.12);
  ctx.bezierCurveTo(-u * 0.45, -u * 0.44, -u * 0.32, -u * 0.55, -u * 0.14, -u * 0.55);
  ctx.lineTo(u * 0.1, -u * 0.55);
  ctx.bezierCurveTo(u * 0.28, -u * 0.55, u * 0.41, -u * 0.44, u * 0.25, -u * 0.12);
  line(ctx, u * 0.2, '#2b3350');
  line(ctx, u * 0.12, '#a3aec6');
  ctx.save();
  ctx.translate(-u * 0.015, -u * 0.025);
  line(ctx, u * 0.045, '#f4f7ff');
  ctx.restore();

  // The mouth is a bite out of the body: dark inside, with its tongue.
  const bite = (): void => { ctx.beginPath(); ctx.moveTo(-u * 0.08, cy + u * 0.03); ctx.arc(0, cy, r, mouth, Math.PI * 2 - mouth); ctx.closePath(); };
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = '#3f0a10';
  ctx.fill();
  ctx.clip();
  oval(ctx, u * 0.2, cy + u * 0.2, u * 0.22, u * 0.12, '#ff7f93', 0.3);
  ctx.restore();
  bite();
  line(ctx, u * 0.075, paint.edge);
  const shade = ctx.createRadialGradient(-u * 0.14, cy - u * 0.18, u * 0.03, -u * 0.02, cy, r * 1.12);
  shade.addColorStop(0, paint.light);
  shade.addColorStop(0.4, paint.body);
  shade.addColorStop(1, paint.dark);
  ctx.fillStyle = shade;
  ctx.fill();
  if (mouth > 0.2) {
    const [a, b] = [Math.cos(mouth), -Math.sin(mouth)];
    ctx.beginPath();
    ctx.moveTo(a * r * 0.5, cy + b * r * 0.5 + u * 0.05);
    ctx.lineTo(a * r * 0.86, cy + b * r * 0.86 + u * 0.045);
    line(ctx, u * 0.075, '#fff');
  }
  // A sweatband under the handle.
  ctx.save();
  bite();
  ctx.clip();
  ctx.beginPath();
  ctx.moveTo(-u * 0.5, cy - u * 0.24);
  ctx.quadraticCurveTo(0, cy - u * 0.38, u * 0.5, cy - u * 0.24);
  line(ctx, u * 0.13, '#fff');
  line(ctx, u * 0.045, strong ? '#ff5fae' : '#2f6bff');
  ctx.restore();
  oval(ctx, -u * 0.24, cy - u * 0.02, u * 0.05, u * 0.1, paint.shine, 0.5);

  dot(ctx, u * 0.05, cy - u * 0.16, u * 0.135, INK);
  dot(ctx, u * 0.05, cy - u * 0.16, u * 0.11, '#fff');
  dot(ctx, u * 0.09, cy - u * 0.15, u * 0.062, INK);
  dot(ctx, u * 0.105, cy - u * 0.175, u * 0.022, '#fff');
  ctx.beginPath();
  ctx.moveTo(-u * 0.07, cy - u * 0.31);
  ctx.lineTo(u * 0.17, cy - u * 0.25);
  line(ctx, u * 0.06, INK);
  ctx.restore();
}

// ---------- The pillows ----------

function drawEyes(ctx: Ctx, u: number, dir: Dir, lid: string | undefined): void {
  const [dy, dx] = STEP[dir];
  for (const side of [-1, 1]) {
    const [x, y] = [side * u * 0.165, u * 0.02];
    dot(ctx, x, y, u * 0.145, INK);
    dot(ctx, x, y, u * 0.12, '#fff');
    dot(ctx, x + dx * u * 0.045, y + dy * u * 0.045 + (lid ? u * 0.025 : 0), u * 0.065, INK);
    if (!lid) continue;
    // Half asleep.
    ctx.fillStyle = lid;
    ctx.beginPath();
    ctx.arc(x, y, u * 0.145, Math.PI * 0.98, Math.PI * 2.02);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - u * 0.145, y);
    ctx.lineTo(x + u * 0.145, y);
    ctx.lineCap = 'round';
    line(ctx, u * 0.04, INK);
  }
}

// What each one took from bed: a nightcap, a sleeping mask, curlers or a blanket (behind it).
function drawBlanket(ctx: Ctx, u: number, sway: number): void {
  ctx.beginPath();
  ctx.moveTo(-u * 0.5, -u * 0.3);
  ctx.lineTo(u * 0.5, -u * 0.3);
  ctx.lineTo(u * (0.62 + sway * 0.05), u * 0.54);
  ctx.quadraticCurveTo(0, u * 0.68, -u * (0.62 - sway * 0.05), u * 0.54);
  ctx.closePath();
  line(ctx, u * 0.08, '#8a3d10');
  ctx.fillStyle = PILLOWS[3].trim;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-u * 0.58, u * 0.44);
  ctx.quadraticCurveTo(0, u * 0.58, u * 0.58, u * 0.44);
  line(ctx, u * 0.07, '#fff0cf');
}
function drawNightwear(ctx: Ctx, kind: number, u: number, away: number, sway: number): void {
  const { trim } = PILLOWS[kind];
  ctx.lineJoin = 'round';
  if (kind === 0) {
    // Its tip hangs behind.
    ctx.scale(away, 1);
    const tip = u * 0.52;
    ctx.beginPath();
    ctx.moveTo(-u * 0.36, -u * 0.36);
    ctx.quadraticCurveTo(-u * 0.2, -u * 0.86, u * 0.18, -u * 0.8);
    ctx.quadraticCurveTo(u * 0.5, -u * 0.76, tip, -u * (0.42 + sway * 0.05));
    ctx.quadraticCurveTo(u * 0.3, -u * 0.58, u * 0.36, -u * 0.36);
    ctx.closePath();
    line(ctx, u * 0.08, '#37237f');
    ctx.fillStyle = trim;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-u * 0.38, -u * 0.36);
    ctx.quadraticCurveTo(0, -u * 0.46, u * 0.38, -u * 0.36);
    ctx.lineCap = 'round';
    line(ctx, u * 0.16, '#37237f');
    line(ctx, u * 0.1, '#fff6dd');
    dot(ctx, tip, -u * (0.4 + sway * 0.05), u * 0.12, '#37237f');
    dot(ctx, tip, -u * (0.4 + sway * 0.05), u * 0.085, '#fff6dd');
  }
  if (kind === 1) {
    ctx.beginPath();
    ctx.moveTo(-u * 0.46, -u * 0.26);
    ctx.lineTo(u * 0.46, -u * 0.26);
    line(ctx, u * 0.06, trim);
    roundRect(ctx, -u * 0.34, -u * 0.4, u * 0.68, u * 0.25, u * 0.11);
    ctx.fillStyle = trim;
    ctx.fill();
    ctx.beginPath();
    for (const side of [-1, 1]) { ctx.moveTo(side * u * 0.17 - u * 0.08, -u * 0.28); ctx.quadraticCurveTo(side * u * 0.17, -u * 0.2, side * u * 0.17 + u * 0.08, -u * 0.28); }
    ctx.lineCap = 'round';
    line(ctx, u * 0.045, '#cfe0ff');
  }
  if (kind === 2) for (const side of [-1, 0, 1]) {
    ctx.save();
    ctx.translate(side * u * 0.25, -u * (side ? 0.42 : 0.5));
    ctx.rotate(side * 0.2);
    roundRect(ctx, -u * 0.12, -u * 0.11, u * 0.24, u * 0.22, u * 0.07);
    line(ctx, u * 0.07, '#8d2142');
    ctx.fillStyle = trim;
    ctx.fill();
    ctx.beginPath();
    for (const k of [-0.045, 0.045]) { ctx.moveTo(-u * 0.09, k * u); ctx.lineTo(u * 0.09, k * u); }
    line(ctx, u * 0.03, '#ffd0db');
    ctx.restore();
  }
}

function drawPillow(ctx: Ctx, pillow: Pillow, x: number, y: number, u: number, time: number, fright: number): void {
  const step = Math.sin(time * 9 + pillow.kind * 2);
  const hop = pillow.mode === 'home' ? 0 : Math.abs(step) * u * 0.07;
  ctx.save();
  if (pillow.mode === 'home') {
    // Only its eyes go back to bed, with two feathers behind.
    ctx.translate(x, y);
    const [dy, dx] = STEP[pillow.dir];
    for (const k of [1, 2]) oval(ctx, -dx * k * u * 0.36 + Math.sin(time * 8 + k) * u * 0.08, -dy * k * u * 0.36 + Math.cos(time * 7 + k) * u * 0.08, u * 0.12, u * 0.045, 'rgba(255,255,255,.7)', time * 3 + k);
    drawEyes(ctx, u, pillow.dir, undefined);
    ctx.restore();
    return;
  }
  oval(ctx, x, y + u * 0.47, u * (0.42 - hop / u), u * 0.1, 'rgba(0,0,0,.42)');
  ctx.translate(x + (pillow.scared ? Math.sin(time * 50 + pillow.kind) * u * 0.03 : 0), y - hop);
  ctx.scale(1 + step * 0.03, 1 - step * 0.03);
  const waking = pillow.scared && fright < 1.8 && Math.sin(time * 18) > 0;
  const paint = waking ? WAKING : pillow.scared ? SCARED : PILLOWS[pillow.kind];
  const sway = Math.sin(time * 4 + pillow.kind);
  if (!pillow.scared && pillow.kind === 3) drawBlanket(ctx, u, sway);
  // Four pointed corners and a plump middle.
  const k = u * 0.48;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-k, -k * 0.92);
  ctx.quadraticCurveTo(-k * 0.4, -k * 0.74, 0, -k * 0.78);
  ctx.quadraticCurveTo(k * 0.4, -k * 0.74, k, -k * 0.92);
  ctx.quadraticCurveTo(k * 0.8, 0, k, k * 0.98);
  ctx.quadraticCurveTo(k * 0.4, k * 0.84, 0, k * 0.88);
  ctx.quadraticCurveTo(-k * 0.4, k * 0.84, -k, k * 0.98);
  ctx.quadraticCurveTo(-k * 0.8, 0, -k, -k * 0.92);
  ctx.closePath();
  line(ctx, u * 0.11, paint.seam);
  const plump = ctx.createRadialGradient(-k * 0.3, -k * 0.35, k * 0.1, 0, 0, k * 1.25);
  plump.addColorStop(0, paint.light);
  plump.addColorStop(0.55, paint.cloth);
  plump.addColorStop(1, paint.seam);
  ctx.fillStyle = plump;
  ctx.fill();
  ctx.lineCap = 'round';
  if (pillow.scared) {
    // Wide-eyed, in a cold sweat and with a trembling mouth.
    const ink = waking ? '#c23a50' : '#f0f3ff';
    for (const side of [-1, 1]) {
      dot(ctx, side * u * 0.16, -u * 0.05, u * 0.105, ink);
      dot(ctx, side * u * 0.16, -u * 0.05, u * 0.045, waking ? '#fff' : INK);
    }
    ctx.beginPath();
    ctx.moveTo(-u * 0.2, u * 0.22);
    for (let i = 1; i <= 4; i++) ctx.lineTo(-u * 0.2 + i * u * 0.1, u * (i % 2 ? 0.15 : 0.22));
    line(ctx, u * 0.06, ink);
    const fall = (time * 1.6 + pillow.kind * 0.3) % 1;
    oval(ctx, u * 0.38, -u * (0.3 - fall * 0.3), u * 0.05, u * 0.08, `rgba(150,225,255,${1 - fall})`);
  } else {
    for (const side of [-1, 1]) oval(ctx, side * u * 0.3, u * 0.17, u * 0.07, u * 0.045, 'rgba(255,80,110,.4)');
    drawEyes(ctx, u, pillow.dir, paint.cloth);
    // It yawns now and then.
    const yawn = Math.max(0, Math.sin(time * 1.3 + pillow.kind * 1.7) - 0.55) / 0.45;
    oval(ctx, 0, u * 0.27, u * (0.05 + yawn * 0.045), u * (0.035 + yawn * 0.085), '#4a1430');
    drawNightwear(ctx, pillow.kind, u, STEP[pillow.dir][1] > 0 ? -1 : 1, sway);
  }
  ctx.restore();
}

// ---------- The game ----------

const HUD = 66;
const TRAIL = 7;

export function createMunch(rng: Rng, world = newMunch(rng)): ArcadeSim {
  let size = { w: 1, h: 1 };
  let time = 0;
  let room: { key: string; canvas: HTMLCanvasElement } | undefined;
  let pellet: HTMLCanvasElement | undefined;
  // Where the kettlebell has just been, in cells, for its trail.
  let trail: { r: number; c: number }[] = [];
  let mark = 0;

  // The board takes what the score leaves free, as big as it fits.
  const geo = () => {
    const cell = Math.min(size.w / MU_COLS, (size.h - HUD - 6) / MU_ROWS);
    return { cell, x0: (size.w - cell * MU_COLS) / 2, y0: HUD + (size.h - HUD - 6 - cell * MU_ROWS) / 2 };
  };
  const place = (r: number, c: number) => {
    const { cell, x0, y0 } = geo();
    return { x: x0 + (c + 0.5) * cell, y: y0 + (r + 0.5) * cell };
  };

  function roomFor(cell: number): HTMLCanvasElement {
    const dpr = Math.min(3, devicePixelRatio || 1);
    const key = `${world.maze} ${world.level} ${cell} ${dpr}`;
    if (room?.key === key) return room.canvas;
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(cell * MU_COLS * dpr);
    canvas.height = Math.ceil(cell * MU_ROWS * dpr);
    const ctx = canvas.getContext('2d')!;
    ctx.scale(dpr, dpr);
    drawRoom(ctx, world, cell);
    room = { key, canvas };
    return canvas;
  }

  // There are a hundred of them: one drawing, stamped.
  function pelletFor(cell: number): HTMLCanvasElement {
    const side = Math.ceil((cell / 2) * Math.min(3, devicePixelRatio || 1));
    if (pellet?.width === side) return pellet;
    pellet = document.createElement('canvas');
    pellet.width = pellet.height = side;
    const ctx = pellet.getContext('2d')!;
    ctx.scale(side * 2, side * 2);
    ctx.translate(0.25, 0.25);
    dot(ctx, 0.02, 0.09, 0.12, 'rgba(0,0,0,.4)');
    dot(ctx, 0, 0, 0.13, '#e59a2b');
    dot(ctx, -0.01, -0.015, 0.1, '#ffd98a');
    dot(ctx, -0.035, -0.045, 0.035, '#fffdf0');
    return pellet;
  }

  // Lives on the left of the score, the level on the right, and under it how much of the maze is eaten.
  function drawHud(ctx: Ctx, x0: number, width: number): void {
    const paint = look(world.level);
    const lives = world.pause?.why === 'hit' ? world.lives + 1 : world.lives;
    for (let i = 0; i < MU_LIVES; i++) {
      ctx.globalAlpha = i < lives ? 1 : 0.2;
      drawBell(ctx, x0 + 22 + i * 27, 33, 25, 'right', 0.45);
    }
    ctx.globalAlpha = 1;
    ctx.font = '800 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const label = `Nivel ${world.level}`;
    const wide = ctx.measureText(label).width + 22;
    roundRect(ctx, x0 + width - wide - 10, 19, wide, 27, 13.5);
    ctx.fillStyle = paint.side;
    ctx.fill();
    line(ctx, 1.5, paint.pad);
    ctx.fillStyle = '#fff';
    ctx.fillText(label, x0 + width - 10 - wide / 2, 33);
    const [bx, bw] = [x0 + 12, width - 24];
    roundRect(ctx, bx, 59, bw, 5, 2.5);
    ctx.fillStyle = 'rgba(255,255,255,.14)';
    ctx.fill();
    const eaten = 1 - world.left / world.total;
    if (eaten) {
      roundRect(ctx, bx, 59, Math.max(5, bw * eaten), 5, 2.5);
      ctx.fillStyle = '#ffd36b';
      ctx.fill();
    }
  }

  return {
    ownBar: true,
    score: () => world.score,
    over: () => world.over,
    step(dt, fx: Fx, s) {
      size = s;
      time += dt;
      const { cell } = geo();
      for (const e of stepMunch(world, dt, rng)) {
        const p = place(e.r, e.c);
        if (e.kind === 'dot') fx.buzz(3);
        else if (e.kind === 'shake') { fx.burst(p.x, p.y, '#ff79bb', 14); fx.burst(p.x, p.y, GOLD.body, 8); fx.buzz(20); }
        else if (e.kind === 'banana') { fx.text(`+${MU_POINTS.banana}`, p.x, p.y, '#ffd23f', 22); fx.burst(p.x, p.y, '#ffd23f', 10); fx.buzz(15); }
        else if (e.kind === 'pillow') { fx.text(`+${e.points}`, p.x, p.y, '#fff', 24); fx.burst(p.x, p.y, '#ffffff', 22); fx.burst(p.x, p.y, PILLOWS[e.pillow].cloth, 8); fx.buzz([15, 20, 25]); }
        else if (e.kind === 'hit') { fx.shake(12); fx.buzz([50, 40, 80]); }
        else if (e.kind === 'clear') { fx.text('¡Limpio!', size.w / 2, size.h / 2, '#ffd23f', 34); for (let i = 0; i < 5; i++) fx.burst(size.w * (0.15 + i * 0.175), size.h * 0.45, LOOKS[i % LOOKS.length].pad, 10); fx.buzz([20, 30, 40]); }
        else if (world.lives === MU_LIVES || world.left === world.total) fx.text(`Nivel ${world.level}`, size.w / 2, place(EXIT.r, 0).y + cell * 4, '#fff', 26);
      }
      mark += dt;
      if (world.pause) trail = [];
      else if (mark > 0.045) { mark = 0; trail = [whereIs(world.player), ...trail].slice(0, TRAIL); }
    },
    steer(dir) { steerMunch(world, dir); },
    key(key) {
      const dir = ({ ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right' } as Record<string, Dir>)[key];
      if (dir) steerMunch(world, dir);
      return !!dir;
    },
    draw(ctx, w, h) {
      size = { w, h };
      const { cell, x0, y0 } = geo();
      const [wide, tall] = [cell * MU_COLS, cell * MU_ROWS];
      ctx.fillStyle = look(world.level).floor[1];
      ctx.fillRect(-20, -20, w + 40, h + 40);
      ctx.fillStyle = 'rgba(0,0,0,.35)';
      ctx.fillRect(-20, -20, w + 40, h + 40);
      drawHud(ctx, x0, wide);

      ctx.drawImage(roomFor(cell), x0, y0, wide, tall);
      // The maze lights up when it is clean.
      const clean = world.pause?.why === 'clear';
      if (clean) { ctx.fillStyle = `rgba(255,240,190,${0.16 + 0.16 * Math.sin(time * 14)})`; ctx.fillRect(x0, y0, wide, tall); }

      ctx.save();
      ctx.beginPath();
      ctx.rect(x0, y0 - 4, wide, tall + 8);
      ctx.clip();
      const { player } = world;
      const strong = world.fright > 0;
      const now = whereIs(player);
      const here = place(now.r, now.c);
      // Its own light over the floor, stronger with the shake.
      if (strong) { ctx.fillStyle = 'rgba(255,70,160,.1)'; ctx.fillRect(x0, y0, wide, tall); }
      glow(ctx, here.x, here.y, cell * (strong ? 4 : 3), strong ? '255,205,90' : '255,236,200', strong ? 0.38 : 0.2);

      const pellet = pelletFor(cell);
      world.food.forEach((food, i) => {
        if (!food) return;
        const p = place(Math.floor(i / MU_COLS), i % MU_COLS);
        if (food === 1) ctx.drawImage(pellet, p.x - cell / 4, p.y - cell / 4, cell / 2, cell / 2);
        else drawShake(ctx, p.x, p.y, cell * 1.1, time + i);
      });
      if (world.banana) { const p = place(BANANA.r, BANANA.c); drawBanana(ctx, p.x, p.y, cell * 1.1, time, world.banana); }

      // Whoever goes out by one side is already coming in by the other.
      const twice = (walker: Walker, draw: (x: number, y: number) => void): void => {
        const { r, c } = whereIs(walker);
        for (const shift of c < 0.5 ? [0, MU_COLS] : c > MU_COLS - 1.5 ? [0, -MU_COLS] : [0]) { const p = place(r, c + shift); draw(p.x, p.y); }
      };
      const hit = world.pause?.why === 'hit' ? 1 - world.pause.left / HIT : world.over ? 1 : 0;
      trail.forEach((spot, i) => {
        const p = place(spot.r, spot.c);
        dot(ctx, p.x, p.y + cell * 0.1, cell * 0.36 * (1 - i / TRAIL), strong ? 'rgba(255,198,46,.16)' : 'rgba(255,120,84,.1)');
      });
      if (!clean && !hit) for (const pillow of world.pillows) twice(pillow, (x, y) => drawPillow(ctx, pillow, x, y, cell * 1.12, time, world.fright));
      const chew = player.moving && !world.pause ? 0.12 + Math.abs(Math.sin(time * 15)) * 0.62 : 0.35;
      twice(player, (x, y) => {
        if (hit >= 1) return;
        if (!hit) oval(ctx, x, y + cell * 0.52, cell * 0.4, cell * 0.1, 'rgba(0,0,0,.42)');
        if (strong) {
          // How long the shake still lasts.
          ctx.beginPath();
          ctx.arc(x, y, cell * 0.8, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, world.fright / frightTime(world.level)));
          ctx.lineCap = 'round';
          line(ctx, cell * 0.17, 'rgba(94,20,64,.75)');
          line(ctx, cell * 0.09, '#ff8cc6');
        }
        ctx.save();
        ctx.translate(x, y);
        // Caught: it spins, shrinks and is gone.
        if (hit > 0.2) { const k = (hit - 0.2) / 0.8; ctx.rotate(k * k * 9); ctx.scale(1 - k, 1 - k); }
        drawBell(ctx, 0, 0, cell * 1.22, player.dir, hit ? 0.1 : chew, strong);
        ctx.restore();
      });
      ctx.restore();
    },
  };
}
