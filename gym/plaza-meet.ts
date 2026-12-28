// What happens between those in the plaza: who gets together, to do what and where. Pure; plaza-acts.ts plays it.

import { apart, WALK_AREA, type Point } from './plaza-view';

export type SceneKind = 'five' | 'chat' | 'photo' | 'comfort' | 'dance' | 'squats';
// In `comfort`, the first is the sad one.
export interface Scene { kind: SceneKind; ids: string[] }
// Whoever is free to join in. `isCheered`: sad, but somebody has just been with them.
export interface Extra { id: string; isSad: boolean; isCheered: boolean }

// How often each comes up, and how many it takes.
const SCENES: Record<SceneKind, { weight: number; most: number }> = {
  five: { weight: 3, most: 2 }, chat: { weight: 3, most: 2 }, photo: { weight: 2, most: 2 }, comfort: { weight: 3, most: 2 }, dance: { weight: 2, most: 4 }, squats: { weight: 2, most: 3 },
};
// Between one and the next, in units of the scene.
export const GAP: Record<SceneKind, number> = { five: 74, chat: 64, photo: 50, comfort: 50, dance: 68, squats: 64 };

function shuffled<T>(list: readonly T[], random: () => number): T[] {
  const deck = [...list];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

// Never the same twice in a row, unless there is nothing else to do; whoever was not in the last one goes first.
export function pickScene(cast: readonly Extra[], last: Scene | undefined, random: () => number = Math.random): Scene | undefined {
  const deck = shuffled(cast, random).sort((a, b) => Number(!!last?.ids.includes(a.id)) - Number(!!last?.ids.includes(b.id)));
  const happy = deck.filter((one) => !one.isSad);
  const sad = deck.find((one) => one.isSad && !one.isCheered);
  const friend = sad && (happy[0] ?? deck.find((one) => one !== sad && !one.isCheered));
  const can = (Object.keys(SCENES) as SceneKind[]).filter((kind) => (kind === 'comfort' ? !!friend : happy.length >= 2));
  const fresh = can.filter((kind) => kind !== last?.kind);
  const kinds = fresh.length ? fresh : can;
  if (!kinds.length) return undefined;
  let left = random() * kinds.reduce((sum, kind) => sum + SCENES[kind].weight, 0);
  const kind = kinds.find((one) => (left -= SCENES[one].weight) < 0) ?? kinds[0];
  if (kind === 'comfort') return { kind, ids: [sad!.id, friend!.id] };
  const count = 2 + Math.floor(random() * (Math.min(SCENES[kind].most, happy.length) - 1));
  return { kind, ids: happy.slice(0, count).map(({ id }) => id) };
}

// A row for everybody (`from`: where each one is), near them and covering nobody. Whoever comes from the left stands on
// the left, so they do not cross. Undefined when there is no room.
export function meetingAt(from: readonly Point[], gap: number, others: readonly Point[], random: () => number = Math.random): Point[] | undefined {
  const half = ((from.length - 1) * gap) / 2;
  const { left, right, top, bottom } = WALK_AREA;
  const order = from.map((_, i) => i).sort((a, b) => from[a].x - from[b].x);
  let best: Point[] | undefined;
  let least = Infinity;
  for (let i = 0; i < 60; i++) {
    const x = left + half + random() * (right - left - half * 2);
    const y = top + random() * (bottom - top);
    const spots: Point[] = [];
    order.forEach((who, place) => { spots[who] = { x: x - half + place * gap, y }; });
    if (spots.some((spot) => others.some((other) => apart(spot, other) < 1))) continue;
    const way = Math.max(...spots.map((spot, who) => Math.hypot(spot.x - from[who].x, spot.y - from[who].y)));
    if (way < least) { best = spots; least = way; }
  }
  return best;
}

// Beside whoever is sad, who does not move, on the side with more room.
export function besideOf(sad: Point, others: readonly Point[]): Point | undefined {
  const sides = [-1, 1].map((side) => ({ x: sad.x + side * GAP.comfort, y: sad.y })).filter(({ x }) => x >= WALK_AREA.left && x <= WALK_AREA.right);
  const room = (spot: Point): number => Math.min(2, ...others.map((other) => apart(spot, other)));
  const [best] = sides.sort((a, b) => room(b) - room(a) || Math.abs(a.x - 195) - Math.abs(b.x - 195));
  return best && room(best) >= 0.8 ? best : undefined;
}

// The front walls stand between the paving and the grass, with a way through in the middle.
const GATE = { left: 140, right: 250, y: 686 } as const;
export function routeTo(from: Point, to: Point): Point[] {
  if (from.y > GATE.y === to.y > GATE.y) return [to];
  return [{ x: Math.min(GATE.right, Math.max(GATE.left, (from.x + to.x) / 2)), y: GATE.y }, to];
}
