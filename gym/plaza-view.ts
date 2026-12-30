// The drawings of the plaza: the places of the park (plaza-scene.ts), who is in it, what they say and the card that leads there. Only HTML and numbers;
// plaza-stage.ts puts them on the page and moves them.

import { escapeHtml } from '../shared/html';
import { icon } from '../shared/icons';
import { isChristmas, isNewYearsNight, type Character } from './character';
import { characterSvg, poseSvg, pullerSvg, WALK_VIEW, walkerSvg } from './character-art';
import type { FriendsState } from './friends-view';
import { FACE, labelOf, lineOf, moodOf, statusOf, type Mood, type Person, type Sky } from './plaza';
import { boomsSvg, SCENE, sceneSvg, SQUARE } from './plaza-scene';

// ---------- Places ----------

// In units of the scene, 390 wide. (x, y) is where the figure touches: its feet, the seat or the bar.
export interface Point { x: number; y: number }
export interface Spot extends Point { scale: number; pose: 'sit' | 'hang' }

// Where they walk: all the paving between the walls of the back and the front ones and, for the sad ones who keep to
// themselves, the grass in front of everything.
export interface Ground { left: number; right: number; top: number; bottom: number }
export const WALK_AREA: Ground = { left: 38, right: 352, top: 474, bottom: 660 };
export const GRASS: Ground = { left: 40, right: 350, top: 712, bottom: 728 };
const ON_GRASS = 3; // More would not fit: the others mope on the paving.

// Further away, smaller.
export const scaleAt = (y: number): number => 0.6 + 0.3 * Math.min(1, Math.max(0, (y - 340) / 390));

const at = (pose: Spot['pose'], y: number, scale: number, ...xs: number[]): Spot[] => xs.map((x) => ({ x, y, scale, pose }));
const BAR = at('hang', 224, 0.62, 70, 138);
// Whoever has the first place does pull-ups; the other one just hangs.
const isPulling = (spot?: Spot): boolean => spot === BAR[0];
const BENCH = at('sit', 310, 0.62, 270, 338);
const WALLS = [...at('sit', 432, 0.67, 296, 94, 354, 36), ...at('sit', 676, 0.88, 296, 94, 354, 36)];

// The places each state looks for, in order. Who walks has none.
const PLACES: Record<Mood, Spot[]> = { today: BAR, recent: [], resting: [...BENCH, ...WALLS], sad: [], unknown: [] };

// Whoever was already in a place that is still theirs (`before`) stays there.
export function spotsFor(people: Person[], now: number, before: ReadonlyMap<string, Spot> = new Map()): Map<string, Spot> {
  const wanted = (person: Person): Spot[] => (person.isMe && moodOf(person, now) === 'today' ? [] : PLACES[moodOf(person, now)]);
  const spots = new Map<string, Spot>();
  const taken = new Set<Spot>();
  for (const person of people) {
    const old = before.get(person.id);
    if (!old || !wanted(person).includes(old)) continue;
    spots.set(person.id, old);
    taken.add(old);
  }
  for (const person of people) {
    const free = spots.has(person.id) ? undefined : wanted(person).find((spot) => !taken.has(spot));
    if (!free) continue;
    spots.set(person.id, free);
    taken.add(free);
  }
  return spots;
}

// The first sad ones go to the grass. Whoever was there (`before`) and is still sad stays.
export function grassFor(people: Person[], now: number, before: ReadonlySet<string> = new Set()): Set<string> {
  const sad = people.filter((person) => moodOf(person, now) === 'sad').map(({ id }) => id);
  return new Set([...sad.filter((id) => before.has(id)), ...sad.filter((id) => !before.has(id))].slice(0, ON_GRASS));
}

// How far apart two of them are, as they are seen: from 1 on, neither covers the other's face or name. They are much
// taller than wide, so side by side they need less room than one behind the other.
export const apart = (a: Point, b: Point): number => Math.max(Math.abs(a.x - b.x) / 50, Math.abs(a.y - b.y) / 135);
// Where the feet of who sits on a wall are.
const SHINS = 30;
export const seatedOn = (spots: readonly Spot[]): Point[] => spots.filter((spot) => WALLS.includes(spot)).map(({ x, y }) => ({ x, y: y + SHINS }));
// How far under its spot the ground is, for whoever sits or hangs.
export const floorOf = (spot?: Spot): number => (spot ? BOX[spot.pose].below * spot.scale : 0);

// Somewhere to walk to: of a few tries, the first where nobody is covered or, with the square full, the clearest.
export function walkTarget(taken: readonly Point[], random: () => number, spots: readonly Spot[] = [], ground = WALK_AREA): Point {
  const others = [...taken, ...seatedOn(spots)];
  let best: Point = { x: 0, y: 0 };
  let room = -1;
  for (let i = 0; i < 80 && room < 1; i++) {
    const point = { x: ground.left + random() * (ground.right - ground.left), y: ground.top + random() * (ground.bottom - ground.top) };
    const nearest = Math.min(1, ...others.map((one) => apart(one, point)));
    if (nearest > room) { best = point; room = nearest; }
  }
  return best;
}

// Pixels per unit and where the scene starts, so all of it is seen between the header and the tab bar. On a wide window it
// only grows past its size as long as the sky still fits, instead of filling the width like a zoom.
export function fitScene(width: number, height: number, topInset: number, bottomInset: number): { k: number; left: number; top: number } {
  const room = height - topInset - bottomInset;
  const k = Math.max(0.1, Math.min(width / SCENE.width, Math.max(Math.min(1, room / (SCENE.bottom - SCENE.top)), room / (SCENE.bottom - SCENE.sky))));
  return { k, left: (width - SCENE.width * k) / 2, top: height - bottomInset - SCENE.bottom * k };
}

// ---------- Who is in it ----------

// Each pose: its box in the drawing and the point of it that goes on the spot.
const BOX: Record<Spot['pose'] | 'stand', { view: readonly number[]; anchor: [number, number]; below: number }> = {
  stand: { view: WALK_VIEW, anchor: [100, 253], below: 0 },
  hang: { view: [54, 88, 92, 166], anchor: [100, 106], below: 148 },
  sit: { view: [64, 88, 72, 150], anchor: [100, 197], below: 41 },
};

// How far over the spot the figure reaches, for what it says; pulling up, with the chin over the bar.
export const headroom = (spot?: Spot): number => (isPulling(spot) ? 56 : { stand: 172, hang: 20, sit: 114 }[spot?.pose ?? 'stand']);

// Another `face` is for a moment, when touched: whoever was sad cheers up, and the cloud goes.
export function figureArt(person: Person, now: number, spot?: Spot, options: { face?: string; armsUp?: boolean } = {}): string {
  const state = moodOf(person, now);
  const look = { ...person.character, mood: options.face ?? FACE[state] };
  if (isPulling(spot)) return pullerSvg(look, BOX.hang.view.join(' '));
  return spot ? poseSvg(look, spot.pose, BOX[spot.pose].view.join(' '), { print: true }) : walkerSvg(look, { armsUp: options.armsUp, sad: state === 'sad' && !options.face });
}

// Without a spot it is on its feet. The sizes are in units: plaza-stage.ts sets --pz-s, the pixels per unit at that depth.
export function figureHtml(person: Person, now: number, spot?: Spot): string {
  const { view: [x, y, width, height], anchor, below } = BOX[spot?.pose ?? 'stand'];
  const box = `--x:${x - anchor[0]};--y:${y - anchor[1]};--w:${width};--h:${height};--below:${below}`;
  return `<button type="button" class="pz-guy is-${spot?.pose ?? 'stand'}${isPulling(spot) ? ' is-pulling' : ''}${spot && BENCH.includes(spot) ? ' is-bench' : ''}${person.isMe ? ' is-me' : ''}${moodOf(person, now) === 'sad' ? ' is-sad' : ''}" data-plaza-guy="${escapeHtml(person.id)}" aria-label="${escapeHtml(labelOf(person, now))}" style="${box}">
      <span class="pz-hit"></span>
      <span class="pz-fig">${spot ? '' : '<span class="pz-shade"></span>'}<span class="pz-jump">${figureArt(person, now, spot)}</span></span>
      <span class="pz-tag" aria-hidden="true">${escapeHtml(person.name)}</span>
    </button>`;
}

export const bubbleHtml = (person: Person, now: number): string => `
    <b>${escapeHtml(person.name)}</b>${statusOf(person) ? `<span class="pz-status">${escapeHtml(statusOf(person)!)}</span>` : ''}<span>${escapeHtml(lineOf(person, now))}</span>
    ${person.isMe ? '' : `<button type="button" class="pz-more" data-plaza-card="${escapeHtml(person.id)}">Ver ficha</button>`}`;

// Why there is nobody else, if so.
export function plazaNote(state: FriendsState): string {
  if (state.status === 'failed') {
    return '<p>No se ha podido cargar a tus amigos. Revisa la conexión.</p><button type="button" class="btn" data-friend-act="retry">Reintentar</button>';
  }
  if (state.status === 'loading' || state.friends.some((friend) => friend.kind === 'friend')) return '';
  return '<p>Invita a alguien para llenar la plaza</p><button type="button" class="btn" data-action="plaza">Ir a Amigos</button>';
}

export const PLAZA_NAME = 'Plaza Minimi';

// What the way in shows of the park, in units of the scene: from the sky over the lights to the front walls.
const CARD = { top: 108, height: 514 } as const;
// Where they stand in it, by how many they are, from the back to the front: you, in the middle or beside the only friend.
const CARD_SPOTS: readonly (readonly (readonly [x: number, y: number])[])[] = [
  [], [[195, 572]], [[148, 570], [242, 570]], [[195, 580], [106, 552], [284, 552]], [[195, 584], [110, 562], [280, 562], [195, 508]], [[195, 586], [116, 566], [274, 566], [58, 540], [332, 540]],
];

// The middle of the paving: what the way in and out of the plaza turns around.
export const FLOWER: Point = { x: SQUARE.x, y: SQUARE.y };
// Where it is on the screen, in the card.
export function flowerInCard(card: HTMLElement): Point {
  const { left, top, width, height } = card.querySelector('.pz-card-park')!.getBoundingClientRect();
  return { x: left + (width * FLOWER.x) / 390, y: top + (height * (FLOWER.y - CARD.top)) / CARD.height };
}

// The way in, first thing in «Amigos»: the park from side to side with you and your friends in its middle, standing still.
export function plazaCard(people: Character[], sky: Sky): string {
  const shown = people.slice(0, 5);
  const figures = shown.map((one, i) => ({ one, x: CARD_SPOTS[shown.length][i][0], y: CARD_SPOTS[shown.length][i][1] })).sort((a, b) => a.y - b.y);
  const view = `0 ${CARD.top} 390 ${CARD.height}`;
  return `
    <button type="button" class="plaza-card" data-action="plaza" data-sky="${sky}"${isChristmas(new Date()) ? ' data-snow' : ''}>
      <span class="pz-card-park">${isNewYearsNight(new Date()) ? boomsSvg(view) : ''}${sceneSvg(view)}
        ${figures.map(({ one, x, y }) => `<span class="pz-card-one" aria-hidden="true" style="left:${(x / 3.9).toFixed(1)}%;top:${((y - CARD.top) / CARD.height * 100).toFixed(1)}%;--size:${(scaleAt(y) * 1.24).toFixed(2)}">${characterSvg(one, { view: '58 78 84 178', shake: false, print: false })}</span>`).join('')}
      </span>
      <span class="pz-card-text"><b class="x">${PLAZA_NAME}</b>${icon('chevron')}</span>
    </button>`;
}
