// The Minimi at home by day, in «Perfil» and on the sheet of a friend: it strolls about the room and does its things. The
// page is drawn standing still, and that is how it stays for whoever asked for less motion.

import { animate, EASE_OUT, prefersReducedMotion } from '../shared/motion';
import { icon } from '../shared/icons';
import type { Character } from './character';
import { characterSvg, rigSvg, WALK_VIEW } from './character-art';
import { isHolding } from './character-items';
import { createClock } from './plaza-clock';

// What it can be doing (`data-act`, home.css) and for how long, in whole turns of its movement.
const DOINGS = { wave: 2280, curl: 5200, squat: 6800, rope: 5120, stretch: 6800, dance: 6000, look: 2600, cheer: 1680, pet: 3150, sip: 2700 };
export type Doing = keyof typeof DOINGS;

export interface LifeOptions {
  // Whoever trained today goes about faster, and celebrates it.
  isLively: boolean;
  // How much of the height shows, as in the drawing it takes over from.
  stature?: number;
}

const WAIT_MS = 2400; // It comes up and takes its sip first (gym.css).
const BLEND_MS = 260;
const FADE_MS = 160;
const EDGE = 46; // From its middle to the edge of the room; more with the bar on its back, the rope or its arms in the air.
const WIDER: Partial<Record<Doing, number>> = { squat: 84, rope: 66, stretch: 60, dance: 66 };
const FAR = 190;
const DEPTH = 18; // How far up the floor it goes, and how much smaller it gets there.
const SHRINK = 0.07;
const BESIDE = 50; // Between its middle and that of the pet when it strokes it.
const PACE = { lively: { speed: 54, step: 310, swing: 14 }, calm: { speed: 36, step: 420, swing: 12 } };

export interface Place { x: number; depth: number }
// `left` and `right`: how far it goes for what can be touched there, the games and the clothes.
export interface Room { reach: number; pet?: number; left?: number; right?: number }

const between = (from: number, to: number, random: () => number): number => from + random() * (to - from);

const limits = ({ reach, left = -reach, right = reach }: Room): [number, number] => [Math.max(-reach, left), Math.min(reach, right)];

// Somewhere else to go, from `from`: not behind the pet, and far enough to be worth the walk.
export function strollTo(from: Place, room: Room, random: () => number = Math.random): Place {
  const { pet } = room;
  const [low, high] = limits(room);
  const spans = (pet === undefined ? [[low, high]] : [[low, pet - 58], [pet + 58, high]]).filter(([a, b]) => b >= a);
  let best = from.x;
  for (let i = 0; i < 6; i++) {
    const [a, b] = spans.length ? spans[Math.floor(random() * spans.length)] : [low, high];
    const x = between(a, b, random);
    if (Math.abs(x - from.x) > Math.abs(best - from.x)) best = x;
    if (Math.abs(best - from.x) >= 70) break;
  }
  return { x: Math.round(best), depth: random() };
}

// Everything once, in any order, before anything again; never the same twice in a row.
export function dealDoings(options: { holds: boolean; pet: boolean; isLively: boolean }, last?: Doing, random: () => number = Math.random): Doing[] {
  const deck: Doing[] = ['curl', 'squat', 'rope', 'stretch', 'dance', 'look'];
  if (options.holds) deck.push('sip');
  if (options.pet) deck.push('pet');
  if (options.isLively) deck.push('cheer');
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  if (deck[0] === last) deck.push(deck.shift()!);
  return deck;
}

// Where the bubble goes for whoever stands at `x` from the middle of a room: beside the head, on the side with room for it.
// `prefersLeft`: with room on both, on the left, clear of the clothes that hang on the right.
export function saysPlace(x: number, width: number, bubble: number, prefersLeft = false, gap = 38): { left: number; isLeft: boolean } {
  const middle = width / 2 + x;
  const fits = middle + gap + bubble <= width - 8;
  const isLeft = (prefersLeft || !fits) && middle - gap - bubble >= 8;
  const left = isLeft ? middle - gap - bubble : middle + gap;
  return { left: Math.max(8, Math.min(width - 8 - bubble, left)), isLeft };
}

const zoomOf = (stage: HTMLElement): number => stage.getBoundingClientRect().width / stage.offsetWidth || 1;

// A jump of the pet and a few hearts over it.
export function pleasePet(pet: Element): void {
  const art = pet.matches('svg') ? pet : pet.querySelector('.pet');
  // `add`: on the cards it is the drawing itself that is put in its place with a transform.
  animate(art, [{ transform: 'none' }, { transform: 'scale(1.06, .9)', offset: 0.15 }, { transform: 'translateY(-20%) scale(.96, 1.05)', offset: 0.45 }, { transform: 'scale(1.05, .93)', offset: 0.8 }, { transform: 'none' }], { duration: 520, composite: 'add' });
  const stage = pet.closest<HTMLElement>('.pf-stage, .fr-stage');
  if (!stage || prefersReducedMotion()) return;
  const box = pet.getBoundingClientRect();
  const frame = stage.getBoundingClientRect();
  const zoom = zoomOf(stage);
  for (let i = 0; i < 3; i++) {
    const heart = document.createElement('i');
    heart.className = 'hm-heart';
    heart.innerHTML = icon('heart');
    heart.style.left = `${(box.left - frame.left + box.width / 2) / zoom}px`;
    heart.style.top = `${(box.top - frame.top) / zoom}px`;
    stage.append(heart);
    const x = (i - 1) * 20;
    heart.animate([{ transform: `translate(${x / 2}px, 6px) scale(.7)`, opacity: 0 }, { opacity: 1, offset: 0.25 }, { transform: `translate(${x}px, ${-34 - (i % 2) * 10}px) scale(1)`, opacity: 0 }],
      { duration: 900, delay: i * 90, easing: EASE_OUT, fill: 'both' }).finished.finally(() => heart.remove());
  }
}

let current: { stage: HTMLElement; settle(): void } | undefined;
// The bubble has been drawn again: back beside whoever says it.
export const settleSays = (): void => current?.settle();

// Brings to life whoever is standing on `stage`; asleep or in low spirits it is left as it is. Returns how to stop it.
export function liveAtHome(stage: HTMLElement | null | undefined, character: Character, { isLively, stature = 0 }: LifeOptions): () => void {
  const guy = stage && settleIn(stage, character, stature);
  if (!stage || !guy) return () => {};
  const { mover, rig, calm } = guy;
  const off = new AbortController();
  const { signal } = off;
  const clock = createClock();
  const pace = PACE[isLively ? 'lively' : 'calm'];
  const joints = [...rig.querySelectorAll<SVGGElement>('[class^="rg-"]')];
  let place: Place = { x: 0, depth: 0 };
  let moves: Animation[] = [];
  let paused = false;

  const pet = (): Element | null => stage.querySelector('.hm-pet');
  const says = (): HTMLElement | null => stage.querySelector('.hm-says');
  const hasClothesRight = (): boolean => {
    const clothes = stage.querySelector<HTMLElement>('.pf-clothes');
    return !!clothes && clothes.offsetLeft > stage.clientWidth / 2;
  };
  const room = (edge = EDGE): Room => {
    const frame = stage.getBoundingClientRect();
    const box = pet()?.getBoundingClientRect();
    // In «Minimi» the stage is drawn to another size: back to its own pixels.
    const zoom = zoomOf(stage);
    const at = (x: number): number => (x - frame.left - frame.width / 2) / zoom;
    // What can be touched in the house: it stops at the TV, in front of it, and short of what it would hide behind it.
    let left: number | undefined;
    let right: number | undefined;
    for (const thing of stage.querySelectorAll('.pf-games, .pf-clothes')) {
      const spot = thing.getBoundingClientRect();
      const gap = thing.matches('.pf-games:not(.is-arcade)') ? 0 : 24;
      if (at(spot.left) < 0) left = Math.max(left ?? -Infinity, at(spot.right) + gap);
      else right = Math.min(right ?? Infinity, at(spot.left) - gap);
    }
    return { reach: Math.min(FAR, Math.max(0, frame.width / zoom / 2 - edge)), pet: box && at(box.left + box.width / 2), left, right };
  };
  const spot = ({ x, depth }: Place): { translate: string; scale: string } => ({ translate: `${x}px ${(-depth * DEPTH).toFixed(1)}px`, scale: (1 - depth * SHRINK).toFixed(3) });
  const put = (): void => { Object.assign(mover.style, spot(place)); };

  // From however it is to the next thing it does, without a jump: every joint blends from where it was caught.
  const act = (name: string): void => {
    if (rig.dataset.act === name) return;
    const caught = joints.map((joint) => getComputedStyle(joint).transform);
    rig.dataset.act = name;
    joints.forEach((joint, i) => joint.animate([{ transform: caught[i], offset: 0 }], { duration: BLEND_MS, easing: 'ease-out' }));
  };

  // Its drink is in the drawing of the calm pose: one fades over the other, in the same place.
  const swap = async (toCalm: boolean): Promise<void> => {
    calm!.classList.remove('is-away');
    await rig.animate([{ opacity: toCalm ? 1 : 0 }, { opacity: toCalm ? 0 : 1 }], { duration: FADE_MS, fill: 'forwards' }).finished.then((fade) => {
      rig.style.opacity = toCalm ? '0' : '1';
      fade.cancel();
    }, () => {});
    calm!.classList.toggle('is-away', !toCalm);
  };

  const settle = (x = place.x): void => {
    const bubble = says();
    if (!bubble) return;
    const { left, isLeft } = saysPlace(x, stage.clientWidth, bubble.offsetWidth, hasClothesRight());
    bubble.classList.toggle('is-left', isLeft);
    bubble.style.translate = `${(left - bubble.offsetLeft).toFixed(1)}px`;
  };

  async function walk(to: Place): Promise<void> {
    const from = place;
    const timing: KeyframeAnimationOptions = { duration: Math.max(500, (Math.hypot(to.x - from.x, (to.depth - from.depth) * DEPTH) / pace.speed) * 1000), easing: 'cubic-bezier(.35, .1, .65, .9)', fill: 'forwards' };
    rig.style.setProperty('--step', `${pace.step}ms`);
    rig.style.setProperty('--swing', `${pace.swing}deg`);
    rig.style.setProperty('--lean', `${Math.max(-3, Math.min(3, (to.x - from.x) / 25)).toFixed(1)}deg`);
    act('walk');
    moves = [mover.animate([spot(from), spot(to)], timing)];
    // What it says goes along; if it has to change sides, it comes back when it stops.
    const bubble = says();
    if (bubble) {
      const next = saysPlace(to.x, stage!.clientWidth, bubble.offsetWidth, hasClothesRight());
      if (next.isLeft === bubble.classList.contains('is-left')) moves.push(bubble.animate({ translate: `${(next.left - bubble.offsetLeft).toFixed(1)}px` }, timing));
      else bubble.classList.add('is-hushed');
    }
    if (paused) moves.forEach((move) => move.pause());
    const arrived = await moves[0].finished.then(() => true, () => false);
    if (!arrived) return;
    place = to;
    put();
    settle();
    says()?.classList.remove('is-hushed');
    moves.forEach((move) => move.cancel());
    moves = [];
    act('idle');
  }

  async function doIt(doing: Doing): Promise<void> {
    if (doing === 'pet') {
      const friend = pet();
      const at = room().pet;
      if (!friend || at === undefined) return;
      await walk({ x: Math.round(at - BESIDE), depth: 0.1 });
      if (signal.aborted) return;
      act('pet');
      await clock.wait(700, signal);
      if (!signal.aborted) pleasePet(friend);
      await clock.wait(DOINGS.pet - 700, signal);
    } else if (doing === 'sip') {
      await swap(true);
      await clock.wait(DOINGS.sip, signal);
      if (!signal.aborted) await swap(false);
    } else {
      const bubble = says();
      rig.classList.toggle('is-lefty', !!bubble && !bubble.classList.contains('is-left'));
      act(doing);
      await clock.wait(DOINGS[doing], signal);
    }
    if (!signal.aborted) act('idle');
  }

  async function live(): Promise<void> {
    await clock.wait(WAIT_MS, signal);
    if (signal.aborted) return;
    if (calm) await swap(false);
    else rig.style.opacity = '1';
    await doIt(isLively ? 'cheer' : 'wave');
    let deck: Doing[] = [];
    let last: Doing | undefined;
    while (!signal.aborted) {
      await clock.wait(between(500, 1400, Math.random), signal);
      if (signal.aborted) return;
      if (!deck.length) deck = dealDoings({ holds: isHolding(character.item), pet: !!pet(), isLively }, last);
      last = deck.shift()!;
      // To its pet it goes straight.
      if (last !== 'pet') {
        await walk(strollTo(place, room(WIDER[last])));
        await clock.wait(between(250, 700, Math.random), signal);
        if (signal.aborted) return;
      }
      await doIt(last);
    }
  }

  const pause = (still: boolean): void => {
    if (still === paused) return;
    paused = still;
    stage.toggleAttribute('data-paused', still);
    if (still) clock.pause(); else clock.resume();
    for (const move of moves) if (still) move.pause(); else move.play();
  };
  let inSight = true;
  const look = (): void => pause(!inSight || document.hidden);
  const sight = new IntersectionObserver(([entry]) => { inSight = entry.isIntersecting; look(); });
  sight.observe(stage);
  document.addEventListener('visibilitychange', look, { signal });
  // A narrower room: nobody is left outside.
  const size = new ResizeObserver(() => {
    if (moves.length) return;
    const [low, high] = limits(room());
    place = { ...place, x: Math.max(low, Math.min(high, place.x)) };
    put();
    settle();
  });
  size.observe(stage);

  current = { stage, settle: () => settle() };
  void live();
  return () => {
    off.abort();
    sight.disconnect();
    size.disconnect();
    moves.forEach((move) => move.cancel());
    if (current?.stage === stage) current = undefined;
  };
}

// The puppet, over the still drawing. In «Perfil» it is the button that goes about; on a sheet, a box of its own.
function settleIn(stage: HTMLElement, character: Character, stature: number): { mover: HTMLElement; rig: SVGSVGElement; calm: Element | null } | undefined {
  if (prefersReducedMotion() || !('animate' in stage) || stage.querySelector('.in-bed, .hm-pace, .hm-rig')) return undefined;
  let mover = stage.querySelector<HTMLElement>('.pf-me');
  if (!mover) {
    const still = [...stage.querySelectorAll('.fr-fig > .chr')];
    if (!still.length) return undefined;
    mover = document.createElement('span');
    mover.className = 'hm-live';
    mover.innerHTML = isHolding(character.item) ? characterSvg(character, { view: WALK_VIEW.join(' '), className: 'hm-calm is-away' }) : '';
    still[0].before(mover);
    still.forEach((drawing) => drawing.remove());
  }
  const calm = mover.querySelector('.hm-calm');
  mover.insertAdjacentHTML('beforeend', rigSvg(character, 'hm-rig', stature));
  const rig = mover.querySelector<SVGSVGElement>('.hm-rig')!;
  // On a sheet the still drawing is already gone.
  if (stage.matches('.pf-stage')) rig.style.opacity = '0';
  return { mover, rig, calm };
}
