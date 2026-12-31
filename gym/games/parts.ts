// The pieces every effect of the games is made of: sparks, shards, rings, flashes of light and words that jump out.
// It only keeps and paints them; whoever owns a canvas (the arcade runner, the layer over the other games) moves the clock.

export interface Parts {
  sparks(x: number, y: number, color: string, count?: number, power?: number): void;
  shards(x: number, y: number, color: string, count?: number, power?: number): void;
  ring(x: number, y: number, color: string, to?: number, width?: number): void;
  glow(x: number, y: number, color: string, size?: number): void;
  say(text: string, x: number, y: number, color?: string, size?: number): void;
  // All of the above but the words, in one go. `power` 1 is a normal hit; 2, a big one.
  boom(x: number, y: number, color: string, power?: number): void;
  step(dt: number): void;
  draw(ctx: CanvasRenderingContext2D): void;
  alive(): boolean;
  clear(): void;
}

type Kind = 'spark' | 'shard' | 'ring' | 'glow' | 'say';
interface Piece {
  kind: Kind; x: number; y: number; vx: number; vy: number; life: number; full: number; color: string; size: number;
  angle: number; spin: number; to: number; text: string;
}

// More than this at once is noise, and an old phone notices.
const MOST = 360;
const TAU = Math.PI * 2;
export const FX_FONT = '"Archivo Variable", system-ui, sans-serif';

export function createParts(calm = false): Parts {
  let pieces: Piece[] = [];
  const add = (piece: Partial<Piece> & Pick<Piece, 'kind' | 'x' | 'y' | 'life' | 'color' | 'size'>): void => {
    if (pieces.length < MOST) pieces.push({ vx: 0, vy: 0, angle: 0, spin: 0, to: 0, text: '', full: piece.life, ...piece });
  };
  // With reduced motion nothing flies: only the words and a soft light.
  const many = (count: number): number => (calm ? 0 : Math.round(count));

  const parts: Parts = {
    sparks(x, y, color, count = 14, power = 1) {
      for (let i = many(count); i > 0; i--) {
        const a = Math.random() * TAU;
        const v = (120 + Math.random() * 380) * power;
        add({ kind: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.28 + Math.random() * 0.34, color, size: 1.6 + Math.random() * 2.2 });
      }
    },
    shards(x, y, color, count = 10, power = 1) {
      for (let i = many(count); i > 0; i--) {
        const a = Math.random() * TAU;
        const v = (60 + Math.random() * 230) * power;
        add({
          kind: 'shard', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 130 * power, life: 0.6 + Math.random() * 0.5, color,
          size: 4 + Math.random() * 7, angle: a, spin: (Math.random() - 0.5) * 16,
        });
      }
    },
    ring(x, y, color, to = 70, width = 7) {
      if (!calm) add({ kind: 'ring', x, y, life: 0.5, color, size: width, to });
    },
    glow(x, y, color, size = 90) { add({ kind: 'glow', x, y, life: 0.42, color, size }); },
    say(text, x, y, color = '#fff', size = 28) { add({ kind: 'say', x, y, vy: calm ? 0 : -46, life: 1.05, color, size, text }); },
    boom(x, y, color, power = 1) {
      parts.glow(x, y, color, 70 * power);
      parts.ring(x, y, color, 58 * power, 6 * power);
      parts.sparks(x, y, '#ffffff', 5 * power, power);
      parts.sparks(x, y, color, 12 * power, power);
      parts.shards(x, y, color, 7 * power, power);
    },
    step(dt) {
      for (const p of pieces) {
        p.life -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.angle += p.spin * dt;
        if (p.kind === 'spark') { const k = Math.exp(-4.2 * dt); p.vx *= k; p.vy = p.vy * k + 260 * dt; }
        else if (p.kind === 'shard') { p.vx *= Math.exp(-1.4 * dt); p.vy += 780 * dt; }
        else if (p.kind === 'say') p.vy *= Math.exp(-2.4 * dt);
      }
      pieces = pieces.filter((p) => p.life > 0);
    },
    draw(ctx) {
      ctx.save();
      // Light adds up; solid pieces go over it, and the words over everything.
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      for (const p of pieces) {
        const left = p.life / p.full;
        const t = 1 - left;
        if (p.kind === 'spark') {
          ctx.globalAlpha = Math.min(1, left * 1.8);
          ctx.strokeStyle = p.color;
          ctx.lineWidth = p.size * (0.4 + left * 0.6);
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - p.vx * 0.045, p.y - p.vy * 0.045);
          ctx.stroke();
        } else if (p.kind === 'ring') {
          const out = 1 - (1 - t) ** 3;
          ctx.globalAlpha = left;
          ctx.strokeStyle = p.color;
          ctx.lineWidth = Math.max(0.5, p.size * left);
          ctx.beginPath();
          ctx.arc(p.x, p.y, 6 + (p.to - 6) * out, 0, TAU);
          ctx.stroke();
        } else if (p.kind === 'glow') {
          const r = p.size * (0.7 + 0.3 * t);
          const light = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
          light.addColorStop(0, p.color);
          light.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.globalAlpha = left * 0.6;
          ctx.fillStyle = light;
          ctx.fillRect(p.x - r, p.y - r, r * 2, r * 2);
        }
      }
      ctx.globalCompositeOperation = 'source-over';
      for (const p of pieces) {
        if (p.kind !== 'shard') continue;
        const left = p.life / p.full;
        const s = p.size * (0.45 + left * 0.55);
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.globalAlpha = Math.min(1, left * 2.2);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.roundRect(-s / 2, -s / 2, s, s, s * 0.28);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.45)';
        ctx.fillRect(-s * 0.3, -s * 0.36, s * 0.6, s * 0.16);
        ctx.restore();
      }
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      for (const p of pieces) {
        if (p.kind !== 'say') continue;
        const t = p.full - p.life;
        const grow = calm ? 1 : t < 0.1 ? 0.7 + t * 4.8 : 1 + 0.18 * Math.max(0, 1 - (t - 0.1) / 0.14);
        ctx.globalAlpha = Math.min(1, p.life * 3.2);
        ctx.font = `900 ${p.size * grow}px ${FX_FONT}`;
        ctx.strokeStyle = 'rgba(10,4,20,.72)';
        ctx.lineWidth = Math.max(4, p.size * 0.24);
        ctx.strokeText(p.text, p.x, p.y + 1.5);
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, p.x, p.y);
      }
      ctx.restore();
    },
    alive: () => pieces.length > 0,
    clear() { pieces = []; },
  };
  return parts;
}
