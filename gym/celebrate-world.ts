// What a celebration is made of and how it moves: pieces that fly, sway, turn over, bounce and pop. No canvas here, so it
// is tested on its own; celebrate-shows.ts says what each celebration throws and celebrate-art.ts how it looks.
// Lengths in px, times in seconds.

export type Look =
  | 'spark' | 'glow' | 'paper' | 'ribbon' | 'ring' | 'puff'
  | 'star' | 'twinkle' | 'heart' | 'coin' | 'gem' | 'bubble' | 'crystal' | 'fluff' | 'balloon' | 'dumbbell' | 'kettlebell' | 'plate';

export interface Piece {
  look: Look;
  color: string;
  x: number; y: number;
  vx: number; vy: number;
  // From the middle to the edge.
  size: number;
  // What is further goes first, under the rest.
  z: number;
  // Below zero it is still waiting for its turn.
  age: number;
  life: number;
  fadeIn: number; fadeOut: number;
  // Seconds it takes to open up when it appears.
  grow: number;
  gravity: number;
  // How much speed the air takes away, per second.
  drag: number;
  rot: number; spin: number;
  // Turning over: paper and coins.
  turn: number; turning: number;
  // From side to side: how far, times a second, where it starts and how much it leans with it.
  sway: number; swing: number; phase: number; lean: number;
  beats: boolean;
  twinkles: boolean;
  // Seconds of its way still seen behind it.
  tail: number;
  // Bounces on it, keeping that much of its speed, and ends up lying down in one of the ways it can: so many radians apart.
  floor?: number; bounce: number; hits: number; isDown: boolean; rests: number;
  // It ends on getting up here.
  ceiling?: number;
  onLand?(piece: Piece): void;
  onEnd?(piece: Piece): void;
}

export type Throw = Partial<Piece> & Pick<Piece, 'look' | 'color' | 'x' | 'y' | 'size'>;

export interface World {
  readonly width: number;
  readonly height: number;
  readonly pieces: readonly Piece[];
  random(): number;
  add(piece: Throw): void;
  // Runs it that many seconds after the start.
  at(seconds: number, run: () => void): void;
  step(seconds: number): void;
  isOver(): boolean;
}

// How long what has fallen stays on the floor, and how fast it has to hit it to bounce again.
const LYING = 1.1;
const LAST_BOUNCE = 90;

export function createWorld(width: number, height: number, random: () => number = Math.random): World {
  let now = 0;
  let pieces: Piece[] = [];
  let plan: { at: number; run(): void }[] = [];
  let fresh: Piece[] = [];

  const land = (piece: Piece, floor: number): void => {
    piece.y = floor;
    piece.hits++;
    if (piece.hits === 1) piece.onLand?.(piece);
    if (piece.vy > LAST_BOUNCE && piece.hits < 4) {
      piece.vy *= -piece.bounce;
      piece.vx *= 0.7;
      piece.spin *= -0.45;
      return;
    }
    piece.isDown = true;
    piece.vx = piece.vy = piece.gravity = piece.spin = piece.turning = 0;
    piece.life = Math.min(piece.life, piece.age + LYING);
  };

  // Whether it goes on.
  const move = (piece: Piece, dt: number): boolean => {
    piece.age += dt;
    if (piece.age < 0) return true;
    const air = Math.exp(-piece.drag * dt);
    piece.vx *= air;
    piece.vy = piece.vy * air + piece.gravity * dt;
    piece.x += piece.vx * dt;
    piece.y += piece.vy * dt;
    piece.rot += piece.spin * dt;
    piece.turn += piece.turning * dt;
    if (piece.floor !== undefined && !piece.isDown && piece.vy > 0 && piece.y > piece.floor) land(piece, piece.floor);
    if (piece.isDown) {
      const settle = 1 - Math.exp(-14 * dt);
      piece.rot += (Math.round(piece.rot / piece.rests) * piece.rests - piece.rot) * settle;
      piece.turn += (Math.round(piece.turn / Math.PI) * Math.PI - piece.turn) * settle;
    }
    return piece.age < piece.life && !(piece.ceiling !== undefined && piece.y < piece.ceiling);
  };

  const world: World = {
    width, height, random,
    get pieces() { return pieces; },
    add(piece) {
      fresh.push({
        vx: 0, vy: 0, z: 0, age: 0, life: 3, fadeIn: 0, fadeOut: 0.5, grow: 0, gravity: 0, drag: 0, rot: 0, spin: 0, turn: 0, turning: 0,
        sway: 0, swing: 0, phase: 0, lean: 0, beats: false, twinkles: false, tail: 0, bounce: 0, hits: 0, isDown: false, rests: Math.PI, ...piece,
      });
    },
    at(seconds, run) { plan.push({ at: seconds, run }); },
    step(seconds) {
      now += seconds;
      const due = plan.filter((item) => item.at <= now);
      plan = plan.filter((item) => item.at > now);
      due.forEach((item) => item.run());
      pieces = pieces.filter((piece) => {
        const goesOn = move(piece, seconds);
        if (!goesOn) piece.onEnd?.(piece);
        return goesOn;
      });
      if (!fresh.length) return;
      pieces = [...pieces, ...fresh].sort((a, b) => a.z - b.z);
      fresh = [];
    },
    isOver: () => !plan.length && !pieces.length && !fresh.length,
  };
  return world;
}

// Where it is drawn, once it sways.
export const swayOf = (piece: Piece): number => Math.sin(piece.phase + piece.age * piece.swing * Math.PI * 2);

export function alphaOf(piece: Piece): number {
  if (piece.age < 0) return 0;
  const open = piece.fadeIn ? Math.min(1, piece.age / piece.fadeIn) : 1;
  const close = piece.fadeOut ? Math.min(1, (piece.life - piece.age) / piece.fadeOut) : 1;
  return Math.max(0, Math.min(open, close));
}

// Its size right now: it opens past its size and comes back, and a heart beats twice in a row.
export function scaleOf(piece: Piece): number {
  const t = piece.grow ? Math.min(1, piece.age / piece.grow) : 1;
  const open = t < 1 ? 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2 : 1;
  if (!piece.beats) return Math.max(0, open);
  const beat = (piece.age * 1.15 + piece.phase) % 1;
  const pulse = (at: number): number => Math.exp(-(((beat - at) / 0.06) ** 2));
  return Math.max(0, open) * (1 + 0.13 * pulse(0.12) + 0.09 * pulse(0.32));
}
