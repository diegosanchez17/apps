// The pieces of the celebrations, made as the Minimis and the things of the shop are: flat colours lit from the left, a
// gleam on that side and a soft shade on the other. Each one is painted once per colour and stamped from then on.

import { mix } from '../shared/color';
import { alphaOf, scaleOf, swayOf, type Look, type Piece } from './celebrate-world';

type Ctx = CanvasRenderingContext2D;
type Point = readonly [x: number, y: number];

const darker = (color: string, amount = 0.2): string => mix(color, '#000000', 1 - amount);
const lighter = (color: string, amount = 0.35): string => mix(color, '#ffffff', 1 - amount);

// ---------- Shapes, one unit from the middle to the edge ----------

const round = (value: number): number => Math.round(value * 1000) / 1000;
// A polygon with its corners eased, each by `t` of its sides.
function eased(points: readonly Point[], t: number): string {
  const between = ([ax, ay]: Point, [bx, by]: Point): string => `${round(ax + (bx - ax) * t)} ${round(ay + (by - ay) * t)}`;
  return `${points.map((point, i) => {
    const [before, after] = [points[(i + points.length - 1) % points.length], points[(i + 1) % points.length]];
    return `${i ? 'L' : 'M'}${between(point, before)}Q${round(point[0])} ${round(point[1])} ${between(point, after)}`;
  }).join('')}Z`;
}
const starPoints = (outer: number, inner: number): Point[] => Array.from({ length: 10 }, (_, i) => {
  const angle = (i / 10) * Math.PI * 2 - Math.PI / 2;
  return [Math.cos(angle) * (i % 2 ? inner : outer), Math.sin(angle) * (i % 2 ? inner : outer)] as const;
});
const disc = (r: number, x = 0, y = 0): string => `M${x - r} ${y}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0Z`;
const box = (x: number, y: number, w: number, h: number, r: number): string =>
  `M${x + r} ${y}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - 2 * r}q0 ${r} ${-r} ${r}h${-(w - 2 * r)}q${-r} 0 ${-r} ${-r}v${-(h - 2 * r)}q0 ${-r} ${r} ${-r}Z`;

const STAR = eased(starPoints(1.08, 0.52), 0.24);
const COIN_STAR = eased(starPoints(0.48, 0.21), 0.12);
const HEART = 'M0 .94C-.3 .68-1 .3-1-.3C-1-.72-.72-.92-.46-.92C-.24-.92-.08-.8 0-.6C.08-.8 .24-.92 .46-.92C.72-.92 1-.72 1-.3C1 .3 .3 .68 0 .94Z';
const BALLOON = 'M0-1C.52-1 .84-.6 .84-.12C.84 .42 .36 .84 0 .98C-.36 .84-.84 .42-.84-.12C-.84-.6-.52-1 0-1Z';
const TWINKLE = 'M0-1Q.13-.13 1 0Q.13 .13 0 1Q-.13 .13-1 0Q-.13-.13 0-1Z';
const STEEL = '#cdd5de';
const STEEL_DARK = '#8c97a5';

const fill = (ctx: Ctx, d: string, color: string, opacity = 1): void => {
  ctx.save();
  ctx.globalAlpha *= opacity;
  ctx.fillStyle = color;
  ctx.fill(new Path2D(d));
  ctx.restore();
};
const stroke = (ctx: Ctx, d: string, color: string, width: number, opacity = 1): void => {
  ctx.save();
  ctx.globalAlpha *= opacity;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.stroke(new Path2D(d));
  ctx.restore();
};
// The shape in its colour with the shade on the right and at the bottom: itself again, moved to the light.
function solid(ctx: Ctx, d: string, color: string, by = 0.15): void {
  const path = new Path2D(d);
  ctx.save();
  ctx.clip(path);
  ctx.fillStyle = darker(color);
  ctx.fill(path);
  ctx.translate(-by, -by * 0.8);
  ctx.fillStyle = color;
  ctx.fill(path);
  ctx.restore();
}
const gleam = (ctx: Ctx, d: string, width = 0.15, opacity = 0.75): void => stroke(ctx, d, '#ffffff', width, opacity);

// ---------- Each piece ----------

function crystal(ctx: Ctx, color: string): void {
  let d = '';
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2 - Math.PI / 2;
    const on = (r: number, turn = 0): string => `${round(Math.cos(angle + turn) * r)} ${round(Math.sin(angle + turn) * r)}`;
    d += `M0 0L${on(0.96)}M${on(0.5)}L${on(0.82, 0.38)}M${on(0.5)}L${on(0.82, -0.38)}`;
  }
  stroke(ctx, d, color, 0.15);
  fill(ctx, disc(0.2), lighter(color, 0.5));
}

function bubble(ctx: Ctx): void {
  const skin = ctx.createRadialGradient(0, 0, 0.35, 0, 0, 0.97);
  skin.addColorStop(0, 'rgb(190 228 255 / .08)');
  skin.addColorStop(0.72, 'rgb(170 214 255 / .2)');
  skin.addColorStop(1, 'rgb(150 196 255 / .5)');
  ctx.fillStyle = skin;
  ctx.fill(new Path2D(disc(0.97)));
  const rim = ctx.createLinearGradient(-0.8, -0.8, 0.8, 0.8);
  [['0', '#8fe3ff'], ['.35', '#6ba8ff'], ['.65', '#d58cff'], ['1', '#ff8fc4']].forEach(([at, color]) => rim.addColorStop(Number(at), color));
  ctx.strokeStyle = rim;
  ctx.lineWidth = 0.09;
  ctx.stroke(new Path2D(disc(0.93)));
  gleam(ctx, 'M-.66-.2A.7 .7 0 0 1-.2-.66', 0.17, 0.95);
  fill(ctx, disc(0.085, 0.06, -0.7), '#ffffff', 0.95);
  stroke(ctx, 'M.7 .16A.72 .72 0 0 1 .16 .7', '#ffd6ec', 0.11, 0.85);
}

function gem(ctx: Ctx, color: string): void {
  fill(ctx, 'M-.58-.66H.58L1-.1L0 .94L-1-.1Z', color);
  fill(ctx, 'M-.58-.66L-1-.1H-.42L-.2-.66Z', lighter(color, 0.3));
  fill(ctx, 'M-.2-.66H.2L.42-.1H-.42Z', lighter(color, 0.6));
  fill(ctx, 'M.58-.66L1-.1H.42L.2-.66Z', darker(color, 0.12));
  fill(ctx, 'M-1-.1H-.42L0 .94Z', lighter(color, 0.12));
  fill(ctx, 'M1-.1H.42L0 .94Z', darker(color, 0.28));
}

function dumbbell(ctx: Ctx, color: string): void {
  fill(ctx, box(-1.12, -0.11, 2.24, 0.22, 0.09), STEEL);
  fill(ctx, box(-1.12, 0.02, 2.24, 0.09, 0.04), STEEL_DARK);
  for (const side of [-1, 1]) {
    const plate = (from: number, width: number, half: number, tone: string): void => solid(ctx, box(side < 0 ? -from - width : from, -half, width, 2 * half, 0.09), tone, 0.08);
    plate(0.38, 0.24, 0.46, darker(color, 0.14));
    plate(0.6, 0.34, 0.68, color);
  }
  gleam(ctx, 'M-.84-.46V.1M.7-.46V.1', 0.09, 0.6);
}

function kettlebell(ctx: Ctx, color: string): void {
  stroke(ctx, 'M-.42-.1C-.66-.7-.46-.88 0-.88S.66-.7 .42-.1', '#4a5463', 0.25);
  stroke(ctx, 'M-.5-.42C-.52-.7-.36-.84-.06-.85', '#8c97a5', 0.08);
  solid(ctx, 'M-.36 .98Q-.78 .8-.78 .28A.78 .74 0 0 1 .78 .28Q.78 .8 .36 .98Z', color);
  fill(ctx, disc(0.3, 0, 0.34), lighter(color, 0.75), 0.9);
  gleam(ctx, 'M-.56 .3Q-.54 .02-.32-.14', 0.12, 0.7);
}

function plate(ctx: Ctx, color: string): void {
  solid(ctx, disc(0.98), color);
  stroke(ctx, disc(0.66), darker(color, 0.3), 0.09);
  fill(ctx, disc(0.27), STEEL);
  fill(ctx, disc(0.12), '#3b4452');
  gleam(ctx, 'M-.8-.18A.82 .82 0 0 1-.18-.8', 0.11, 0.7);
}

const DRAW: Partial<Record<Look, (ctx: Ctx, color: string) => void>> = {
  star(ctx, color) { solid(ctx, STAR, color); gleam(ctx, 'M-.5-.24L-.24-.3L-.12-.54', 0.12); },
  heart(ctx, color) { solid(ctx, HEART, color); gleam(ctx, 'M-.72-.28Q-.7-.56-.46-.64', 0.16); },
  coin(ctx) {
    fill(ctx, disc(1), '#f6c533');
    fill(ctx, disc(0.76), '#fcd54e');
    stroke(ctx, disc(0.74), '#d99a12', 0.09);
    fill(ctx, COIN_STAR, '#a8680a');
    stroke(ctx, 'M-.86-.24A.89 .89 0 0 1-.24-.86', '#fff4c2', 0.12);
  },
  balloon(ctx, color) {
    fill(ctx, 'M0 .9L-.16 1.16Q0 1.08 .16 1.16Z', darker(color));
    solid(ctx, BALLOON, color, 0.17);
    gleam(ctx, 'M-.54-.24Q-.5-.58-.24-.72', 0.15);
    fill(ctx, disc(0.07, -0.55, 0.02), '#ffffff', 0.75);
  },
  twinkle(ctx, color) {
    fill(ctx, TWINKLE, color);
    ctx.scale(0.55, 0.55);
    fill(ctx, TWINKLE, lighter(color, 0.75));
  },
  glow(ctx, color) {
    const light = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    light.addColorStop(0, `${lighter(color, 0.6)}d9`);
    light.addColorStop(0.35, `${color}66`);
    light.addColorStop(1, `${color}00`);
    ctx.fillStyle = light;
    ctx.fill(new Path2D(disc(1)));
  },
  fluff(ctx, color) {
    const soft = ctx.createRadialGradient(0, 0, 0.2, 0, 0, 1);
    soft.addColorStop(0, color);
    soft.addColorStop(1, `${color}00`);
    ctx.fillStyle = soft;
    ctx.fill(new Path2D(disc(1)));
  },
  bubble, crystal, gem, dumbbell, kettlebell, plate,
};

// ---------- Stamps ----------

// Painted at this size, in px, with room around for what sticks out.
const STAMP = 34;
const ROOM = 1.25;
export type Stamps = Map<string, HTMLCanvasElement>;

function stamp(stamps: Stamps, look: Look, color: string, ratio: number): HTMLCanvasElement {
  const key = look + color;
  const known = stamps.get(key);
  if (known) return known;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = Math.ceil(STAMP * ROOM * 2 * ratio);
  const ctx = canvas.getContext('2d')!;
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.scale(STAMP * ratio, STAMP * ratio);
  DRAW[look]!(ctx, color);
  stamps.set(key, canvas);
  return canvas;
}

// ---------- On the canvas ----------

const easeOut = (t: number): number => 1 - (1 - t) ** 3;

// A strip that curls as it falls, seen on one side and the other in turns.
function ribbon(ctx: Ctx, piece: Piece): void {
  const [front, back] = [piece.color, darker(piece.color, 0.28)];
  const step = piece.size * 0.34;
  const at = (i: number): Point => [Math.sin(piece.phase + piece.age * 5 + i * 0.75) * piece.size * 0.36, (i - 7) * step];
  ctx.lineWidth = piece.size * 0.3;
  ctx.lineCap = 'round';
  for (const side of [back, front]) {
    ctx.strokeStyle = side;
    ctx.beginPath();
    for (let i = 0; i < 14; i++) {
      if ((Math.cos(piece.phase + piece.age * 5 + (i + 0.5) * 0.75) > 0) !== (side === front)) continue;
      ctx.moveTo(...at(i));
      ctx.lineTo(...at(i + 1));
    }
    ctx.stroke();
  }
}

// The way it has come, thinner the further back.
function tail(ctx: Ctx, piece: Piece, x: number, y: number, alpha: number): void {
  const length = Math.hypot(piece.vx, piece.vy) * piece.tail;
  if (length < 1) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.atan2(piece.vy, piece.vx));
  const half = piece.size * (piece.look === 'spark' ? 1 : 0.62);
  if (piece.look === 'spark') ctx.fillStyle = piece.color;
  else {
    const fade = ctx.createLinearGradient(0, 0, -length, 0);
    fade.addColorStop(0, `${piece.color}b3`);
    fade.addColorStop(1, `${piece.color}00`);
    ctx.fillStyle = fade;
  }
  ctx.globalAlpha = alpha * (piece.look === 'spark' ? 0.6 : 1);
  ctx.beginPath();
  ctx.moveTo(0, -half);
  ctx.lineTo(-length, 0);
  ctx.lineTo(0, half);
  ctx.fill();
  ctx.restore();
}

export function paintPiece(ctx: Ctx, piece: Piece, stamps: Stamps, ratio: number): void {
  let alpha = alphaOf(piece);
  if (alpha <= 0) return;
  if (piece.twinkles && piece.life - piece.age < piece.life * 0.5) alpha *= 0.35 + 0.65 * Math.abs(Math.sin(piece.phase + piece.age * 22));
  const swing = swayOf(piece);
  const [x, y] = [piece.x + swing * piece.sway, piece.y];
  const { look, color } = piece;

  if (piece.tail) tail(ctx, piece, x, y, alpha);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  if (look === 'spark') {
    ctx.fillStyle = color;
    ctx.beginPath();
    // It burns out.
    ctx.arc(0, 0, piece.size * (1 - 0.6 * (piece.age / piece.life)), 0, Math.PI * 2);
    ctx.fill();
  } else if (look === 'ring' || look === 'puff') {
    const open = easeOut(piece.age / piece.life);
    ctx.beginPath();
    ctx.arc(0, 0, piece.size * (0.35 + 0.65 * open), 0, Math.PI * 2);
    if (look === 'puff') { ctx.globalAlpha = 0.4 * (1 - open); ctx.fillStyle = color; ctx.fill(); }
    else { ctx.globalAlpha = 1 - open; ctx.lineWidth = 2.4 * (1 - open) + 0.4; ctx.strokeStyle = color; ctx.stroke(); }
  } else if (look === 'paper') {
    const side = Math.cos(piece.turn);
    ctx.rotate(piece.rot);
    ctx.fillStyle = side > 0 ? color : darker(color, 0.26);
    ctx.fillRect(-piece.size, -piece.size * 0.62 * Math.abs(side), piece.size * 2, piece.size * 1.24 * Math.abs(side) + 0.6);
  } else if (look === 'ribbon') {
    ctx.rotate(piece.rot);
    ribbon(ctx, piece);
  } else {
    if (look === 'balloon') {
      // The string follows a little late.
      const s = piece.size;
      const late = Math.sin(piece.phase + piece.age * piece.swing * Math.PI * 2 - 1.1);
      ctx.strokeStyle = darker(color, 0.35);
      ctx.lineWidth = Math.max(1, s * 0.05);
      ctx.beginPath();
      ctx.moveTo(-Math.sin(swing * piece.lean) * s * 1.1, s * 1.08);
      ctx.bezierCurveTo(late * s * 0.45, s * 1.6, -late * s * 0.5, s * 2.1, late * s * 0.3, s * 2.7);
      ctx.stroke();
    }
    ctx.rotate(piece.rot + swing * piece.lean);
    const size = (piece.size * scaleOf(piece)) / STAMP;
    const picture = stamp(stamps, look, color, ratio);
    const half = STAMP * ROOM;
    const put = (dx = 0, dy = 0, of = picture): void => ctx.drawImage(of, dx - half, dy - half, half * 2, half * 2);
    if (look === 'coin') {
      // Thick: its edge shows on one side as it turns, and under it once it lies down.
      const edge = STAMP * 0.17;
      const lies = piece.isDown ? 0.5 : 1;
      ctx.scale(size, size * lies);
      const side = Math.sin(piece.turn) * edge;
      const width = Math.max(0.06, Math.abs(Math.cos(piece.turn)));
      const drop = piece.isDown ? edge * 1.7 : 0;
      ctx.fillStyle = '#b8790f';
      for (const part of [1, 0.5]) {
        ctx.beginPath();
        ctx.ellipse(side * part, drop * part, STAMP * width, STAMP, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.scale(width, 1);
      put();
    } else {
      // A bubble is never quite round.
      const soft = look === 'bubble' ? 0.045 * Math.sin(piece.phase + piece.age * 7) : 0;
      ctx.scale(size * (1 + soft), size * (1 - soft));
      put();
    }
  }
  ctx.restore();
}
