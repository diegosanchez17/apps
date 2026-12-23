// The living plaza: one element that outlives the redraws of main.ts, which only leave a slot for it. Whoever walks
// goes about on their own; a change in the list touches only who changed. Everything stops when it is not in sight.

import './plaza.css';
import { animate, prefersReducedMotion } from '../shared/motion';
import type { FriendsState } from './friends-view';
import { keepIds, labelOf, lineOf, moodOf, statusOf, peopleOf, skyAt, type Person } from './plaza';
import { createClock, type Clock } from './plaza-clock';
import { poseOf, setOff, stepOn, type Pace, type Stride } from './plaza-steps';
import { bubbleHtml, figureArt, figureHtml, fitScene, FLOWER, GRASS, grassFor, headroom, plazaNote, scaleAt, spotsFor, walkTarget, WALK_AREA, type Ground, type Point, type Spot } from './plaza-view';
import { frontAir, parkAir, SCENE, sceneSvg, skyAir } from './plaza-scene';
import { isChristmas } from './character';

export interface PlazaContext {
  me(): Person;
  state(): FriendsState;
  // Opens the sheet of a friend; the focus comes back to `returnFocus` if its Minimi is gone.
  openCard(id: string, returnFocus: () => HTMLElement | null): void;
}

interface Guy {
  person: Person;
  key: string;
  spot?: Spot;
  ground: Ground;
  el: HTMLElement;
  place: Point;
  walk?: Walk;
  off: AbortController;
}

interface Walk { from: Point; to: Point; length: number; pace: Pace; lean: number; stride: Stride; sorted: number; limbs: HTMLElement[]; end(): void }

export const plazaSlot = '<div class="plaza-slot"></div>';

const TOUCH_FACES = ['guino', 'lengua', 'enamorada', 'picara', 'beso'];
const BUBBLE_MS = 6000;
const HOP_MS = 560; // plaza.css: pz-hop
const SIGH_MS = 2200; // plaza.css: pz-sigh
const between = (from: number, to: number): number => from + Math.random() * (to - from);
const pick = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];

let context: PlazaContext | undefined;
let root: HTMLElement | undefined;
let clock: Clock = createClock();
let visit = Math.floor(Date.now() / 86_400_000);
let ids: string[] = [];
let guys = new Map<string, Guy>();
let spots = new Map<string, Spot>();
let onGrass = new Set<string>();
let fit = { k: 1, left: 0, top: 0 };
let insets = { top: 0, bottom: 0 };
let bubble: { guy: Guy; el: HTMLElement; off: AbortController } | undefined;
let focused: Element | null = null;
let leaving = new AbortController();
let paused = false;
let ticking = 0;
let lastFrame = 0;

const people = (): HTMLElement => root!.querySelector('.pz-people')!;
const part = (guy: Guy, name: string): HTMLElement => guy.el.querySelector(`.pz-${name}`)!;

// ---------- Placing ----------

const depth = (guy: Guy, point: Point): number => (guy.spot?.scale ?? scaleAt(point.y)) * fit.k;
const onScreen = (point: Point): Point => ({ x: fit.left + point.x * fit.k, y: fit.top + point.y * fit.k });
const moved = (point: Point): string => { const { x, y } = onScreen(point); return `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`; };
const sized = (guy: Guy, point: Point): string => `scale(${depth(guy, point).toFixed(4)})`;

function put(guy: Guy): void {
  guy.el.style.transform = moved(guy.place);
  guy.el.style.setProperty('--s', depth(guy, guy.place).toFixed(4));
  part(guy, 'fig').style.transform = sized(guy, guy.place);
  if (!isHeld(guy)) sort(guy);
}

// Who is nearer goes in front; resting ones by where their seat meets the ground, or the bar's posts.
function sort(guy: Guy): void {
  const order = String(Math.round(guy.place.y + (guy.spot?.pose === 'sit' ? 30 : guy.spot?.pose === 'hang' ? 124 : 0)));
  if (guy.el.style.zIndex !== order) guy.el.style.zIndex = order;
}

function layout(): void {
  if (!root?.isConnected) return;
  const { width, height, top } = root.getBoundingClientRect();
  const header = document.querySelector('#app > .top')?.getBoundingClientRect().bottom ?? top;
  const bar = document.querySelector('.tabbar')?.getBoundingClientRect().top ?? top + height;
  insets = { top: header - top, bottom: Math.max(12, top + height - bar + 8) };
  fit = fitScene(width, height, insets.top, insets.bottom);
  root.style.setProperty('--k', String(fit.k));
  const scene = root.querySelector<HTMLElement>('.pz-scene')!;
  Object.assign(scene.style, { left: `${fit.left}px`, top: `${fit.top}px`, width: `${SCENE.width * fit.k}px`, height: `${SCENE.bottom * fit.k}px` });
  for (const air of root.querySelectorAll<HTMLElement>('.pz-air')) Object.assign(air.style, { left: `${fit.left}px`, top: `${fit.top}px` });
  for (const guy of guys.values()) put(guy);
  if (bubble) placeBubble();
}

// ---------- Going about ----------

const act = (guy: Guy, name: string): void => { part(guy, 'fig').dataset.act = name; };
const isHeld = (guy: Guy): boolean => bubble?.guy === guy;
// Until what it says is over.
async function released(guy: Guy): Promise<void> {
  while (isHeld(guy) && !guy.off.signal.aborted) await clock.wait(200, guy.off.signal);
}

// How each one goes about: units per second, how long a step takes and how far the legs swing.
const PACE: Record<'lively' | 'calm' | 'sad', Pace> = { lively: { speed: 46, step: 300, swing: 15 }, calm: { speed: 28, step: 430, swing: 15 }, sad: { speed: 13, step: 720, swing: 9 } };

async function live(guy: Guy, first: number): Promise<void> {
  const { signal } = guy.off;
  const mood = moodOf(guy.person, Date.now());
  const isLively = mood === 'today';
  const isSad = mood === 'sad';
  await clock.wait(first, signal);
  while (!signal.aborted) {
    await released(guy);
    if (signal.aborted) return;
    await walk(guy, PACE[isLively ? 'lively' : isSad ? 'sad' : 'calm']);
    if (signal.aborted) return;
    if (isLively && !isHeld(guy)) {
      act(guy, 'cheer');
      await clock.wait(HOP_MS * 3, signal);
      if (!isHeld(guy)) act(guy, 'idle');
    }
    if (isSad && !isHeld(guy)) {
      act(guy, 'sigh');
      await clock.wait(SIGH_MS, signal);
      if (!isHeld(guy)) act(guy, 'idle');
    }
    await clock.wait(isLively ? between(900, 1800) : between(900, 4200), signal);
  }
}

const limbsOf = (guy: Guy): HTMLElement[] => ['leg-l', 'leg-r', 'body'].map((name) => guy.el.querySelector<HTMLElement>(`.walk-${name}`)!);

function walk(guy: Guy, pace: Pace): Promise<void> {
  const others = [...guys.values()].filter((one) => one !== guy && !one.spot).map((one) => one.walk?.to ?? one.place);
  const from = guy.place;
  const to = walkTarget(others, Math.random, [...spots.values()], guy.ground);
  act(guy, 'walk');
  return new Promise((resolve) => {
    const end = (): void => {
      guy.off.signal.removeEventListener('abort', end);
      guy.walk = undefined;
      resolve();
    };
    guy.off.signal.addEventListener('abort', end);
    guy.walk = {
      from, to, pace, end, length: Math.hypot(to.x - from.x, to.y - from.y), lean: Math.max(-3, Math.min(3, (to.x - from.x) / 30)), stride: setOff(), sorted: 0,
      limbs: limbsOf(guy),
    };
    keepTicking();
  });
}

// One frame for everybody, only while somebody walks and the plaza is in sight.
function keepTicking(): void {
  if (ticking || paused || ![...guys.values()].some((guy) => guy.walk)) return;
  lastFrame = performance.now();
  ticking = requestAnimationFrame(tick);
}

function stopTicking(): void {
  cancelAnimationFrame(ticking);
  ticking = 0;
}

function tick(now: number): void {
  const ms = Math.max(0, now - lastFrame);
  lastFrame = now;
  ticking = 0;
  for (const guy of guys.values()) if (guy.walk) onward(guy, guy.walk, ms);
  if (!paused && [...guys.values()].some((guy) => guy.walk)) ticking = requestAnimationFrame(tick);
}

function onward(guy: Guy, walk: Walk, ms: number): void {
  const { from, to, length, pace } = walk;
  walk.stride = stepOn(walk.stride, length, pace, ms, isHeld(guy));
  const { gone } = walk.stride;
  const isThere = gone >= length;
  const done = isThere ? 1 : gone / length;
  guy.place = { x: from.x + (to.x - from.x) * done, y: from.y + (to.y - from.y) * done };
  guy.el.style.transform = moved(guy.place);
  part(guy, 'fig').style.transform = sized(guy, guy.place);
  if (isThere) walk.stride = setOff();
  pose(walk);
  walk.sorted += ms;
  if (walk.sorted > 200 && !isHeld(guy)) { walk.sorted = 0; sort(guy); }
  if (!isThere) return;
  put(guy);
  if (!isHeld(guy)) act(guy, 'idle');
  walk.end();
}

function pose({ stride, pace, lean, limbs: [left, right, body] }: Walk): void {
  const { leg, up } = poseOf(stride, pace);
  left.style.transform = `translateY(${(-3 * up).toFixed(2)}%) rotate(${leg.toFixed(2)}deg)`;
  right.style.transform = `translateY(${(-3 * up).toFixed(2)}%) rotate(${(-leg).toFixed(2)}deg)`;
  body.style.transform = `translateY(${(-2.4 * up).toFixed(2)}%) rotate(${(lean * stride.vigor).toFixed(2)}deg)`;
}

// Another drawing of the same one (a face for a moment, when touched) goes on from the same step.
function redrawn({ walk, ...guy }: Guy): void {
  if (!walk) return;
  walk.limbs = limbsOf(guy);
  pose(walk);
}

// ---------- What it says ----------

function placeBubble(): void {
  const { guy, el } = bubble!;
  const { width, height } = root!.getBoundingClientRect();
  const point = onScreen(guy.place);
  const s = depth(guy, guy.place);
  const pose = guy.spot?.pose ?? 'stand';
  const above = point.y - headroom(pose) * s - el.offsetHeight - 10;
  const isBelow = above < insets.top;
  // Under the name when there is no room over the head.
  const under = point.y + Number(guy.el.style.getPropertyValue('--below')) * s + 34;
  const y = isBelow ? Math.min(under, height - insets.bottom - el.offsetHeight) : above;
  const x = Math.max(10, Math.min(width - el.offsetWidth - 10, point.x - el.offsetWidth / 2));
  el.classList.toggle('is-below', isBelow);
  el.style.left = `${x}px`;
  el.style.top = `${Math.max(insets.top, y)}px`;
  el.style.setProperty('--tail', `${Math.max(18, Math.min(el.offsetWidth - 18, point.x - x))}px`);
}

// `byHand`: touched with a finger or the mouse; from the keyboard or a screen reader it stays until closed.
function openBubble(guy: Guy, byHand: boolean): void {
  closeBubble();
  const now = Date.now();
  const el = document.createElement('div');
  el.className = 'pz-say';
  el.innerHTML = bubbleHtml(guy.person, now);
  guy.el.after(el);
  bubble = { guy, el, off: new AbortController() };
  root!.querySelector('.pz-live')!.textContent = `${guy.person.name}: ${[statusOf(guy.person), lineOf(guy.person, now)].filter(Boolean).join('. ')}`;
  guy.el.style.zIndex = '1000';
  const face = moodOf(guy.person, now) === 'sad' ? 'sonrisa' : pick(TOUCH_FACES);
  part(guy, 'jump').innerHTML = figureArt(guy.person, now, guy.spot, { face });
  redrawn(guy);
  act(guy, guy.spot ? 'idle' : 'hop');
  navigator.vibrate?.(15);
  placeBubble();
  requestAnimationFrame(() => el.classList.add('is-on'));
  if (byHand) void clock.wait(BUBBLE_MS, bubble.off.signal).then((over) => { if (over) closeBubble(); });
}

function closeBubble(): void {
  if (!bubble) return;
  const { guy, el, off } = bubble;
  bubble = undefined;
  off.abort();
  if (el.contains(document.activeElement)) (guy.el.isConnected ? guy.el : root)?.focus({ preventScroll: true });
  el.classList.remove('is-on');
  window.setTimeout(() => el.remove(), 180);
  root!.querySelector('.pz-live')!.textContent = '';
  if (guy.off.signal.aborted) return;
  part(guy, 'jump').innerHTML = guy.spot ? figureArt(guy.person, Date.now(), guy.spot) : standing(guy.person);
  redrawn(guy);
  act(guy, guy.walk ? 'walk' : 'idle');
  sort(guy);
}

function onClick(event: MouseEvent): void {
  const target = event.target as HTMLElement;
  const card = target.closest<HTMLElement>('[data-plaza-card]');
  if (card) {
    const id = card.dataset.plazaCard!;
    closeBubble();
    guys.get(id)?.el.focus({ preventScroll: true });
    context?.openCard(id, () => guys.get(id)?.el ?? root ?? null);
    return;
  }
  const guy = guys.get(target.closest<HTMLElement>('[data-plaza-guy]')?.dataset.plazaGuy ?? '');
  if (guy && !isHeld(guy)) openBubble(guy, event.detail > 0);
  else if (guy || !target.closest('.pz-say')) closeBubble();
}

// ---------- Coming and going ----------

// Whoever trained today has both drawings ready, so lifting the arms never waits for one.
const standing = (person: Person): string => (moodOf(person, Date.now()) === 'today' && !prefersReducedMotion()
  ? `<span class="pz-down">${figureArt(person, Date.now())}</span><span class="pz-up">${figureArt(person, Date.now(), undefined, { armsUp: true })}</span>`
  : figureArt(person, Date.now()));

function arrive(person: Person, key: string, spot: Spot | undefined, ground: Ground, before: Guy | undefined): Guy {
  const holder = document.createElement('div');
  holder.innerHTML = figureHtml(person, Date.now(), spot);
  const el = holder.firstElementChild as HTMLElement;
  const walkers = [...guys.values()].filter((one) => !one.spot).map((one) => one.walk?.to ?? one.place);
  const place = spot ?? (before && !before.spot && before.ground === ground ? before.place : walkTarget(walkers, Math.random, [...spots.values()], ground));
  const guy: Guy = { person, key, spot, ground, el, place, off: new AbortController() };
  if (!spot) part(guy, 'jump').innerHTML = standing(person);
  act(guy, 'idle');
  put(guy);
  return guy;
}

function send(guy: Guy): void {
  if (isHeld(guy)) closeBubble();
  guy.off.abort();
  guy.el.remove();
}

// The list, the day or my own training changed: only who is different is drawn again.
export function updatePlaza(): void {
  if (!root || !context) return;
  const now = Date.now();
  const state = context.state();
  ids = keepIds(ids, state.friends, visit);
  const cast = peopleOf(context.me(), state.friends, ids);
  spots = spotsFor(cast, now, spots);
  onGrass = grassFor(cast, now, onGrass);
  const held = root.contains(document.activeElement) ? document.activeElement : null;
  const next = new Map<string, Guy>();
  const box = people();
  let last: Element | null = null;
  for (const person of cast) {
    const spot = spots.get(person.id);
    const ground = onGrass.has(person.id) ? GRASS : WALK_AREA;
    const key = JSON.stringify([person.name, person.character, moodOf(person, now), spot, ground, !person.card]);
    const old = guys.get(person.id);
    let guy = old;
    if (!old || old.key !== key) {
      guy = arrive(person, key, spot, ground, old);
      if (old) send(old);
      guys.set(person.id, guy);
      // After whoever goes before, so the tab order never changes; nobody else is moved, or their steps would start again.
      if (last) last.after(guy.el); else box.prepend(guy.el);
      if (!spot && !prefersReducedMotion()) void live(guy, between(0, 1500));
    } else {
      old.person = person;
      old.el.setAttribute('aria-label', labelOf(person, now));
    }
    next.set(person.id, guy!);
    last = isHeld(guy!) ? bubble!.el : guy!.el;
  }
  for (const [id, guy] of guys) if (!next.has(id)) send(guy);
  guys = next;
  root.dataset.sky = skyAt(now);
  const note = root.querySelector<HTMLElement>('.pz-note')!;
  const words = plazaNote(state);
  if (note.dataset.words !== words) { note.dataset.words = words; note.innerHTML = words; }
  if (held && !held.isConnected) (guys.get((held as HTMLElement).dataset?.plazaGuy ?? '')?.el ?? root).focus({ preventScroll: true });
}

// The app is behind another one, a sheet is over it or it is off the page.
function syncPause(): void {
  const next = document.hidden || !!document.getElementById('app')?.inert || !root?.isConnected;
  if (next === paused) return;
  paused = next;
  root?.toggleAttribute('data-paused', paused);
  if (paused) { clock.pause(); stopTicking(); } else { clock.resume(); keepTicking(); }
  if (!paused) updatePlaza();
}

// A new visit: who comes out is chosen now and stays until it ends.
export function enterPlaza(given: PlazaContext): void {
  leavePlaza();
  context = given;
  visit++;
  leaving = new AbortController();
  const { signal } = leaving;
  root = document.createElement('div');
  root.className = 'pz';
  root.tabIndex = -1;
  root.setAttribute('role', 'group');
  root.setAttribute('aria-label', 'Plaza');
  const snows = isChristmas(new Date());
  root.toggleAttribute('data-snow', snows);
  root.innerHTML = `<div class="pz-world">${skyAir()}${sceneSvg()}${parkAir()}<div class="pz-people"></div>${frontAir(snows)}</div><div class="pz-note"></div><p class="pz-live sr-only" role="status"></p>`;
  root.addEventListener('click', onClick, { signal });
  root.addEventListener('focusin', (event) => { focused = event.target as Element; }, { signal });
  root.addEventListener('focusout', () => { focused = null; }, { signal });
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && !paused) closeBubble(); }, { signal });
  document.addEventListener('visibilitychange', syncPause, { signal });
  const watchApp = new MutationObserver(syncPause);
  watchApp.observe(document.getElementById('app')!, { attributes: true, attributeFilter: ['inert'] });
  const watchSize = new ResizeObserver(layout);
  watchSize.observe(root);
  // The sky and the days move on by themselves, midnight included.
  const minute = window.setInterval(() => { if (!paused) updatePlaza(); }, 30_000);
  signal.addEventListener('abort', () => { watchApp.disconnect(); watchSize.disconnect(); window.clearInterval(minute); });
  updatePlaza();
}

// After each redraw of the app: back into its slot, as it was.
export function mountPlaza(app: HTMLElement): void {
  const slot = app.querySelector('.plaza-slot');
  if (!slot || !root || root.parentElement === slot) return;
  const held = focused;
  slot.replaceChildren(root);
  layout();
  syncPause();
  if (held?.isConnected && document.activeElement === document.body) (held as HTMLElement).focus({ preventScroll: true });
}

// Where the middle of the mosaic is on the screen.
export function flowerInPlaza(): Point {
  const { left, top } = root!.getBoundingClientRect();
  const { x, y } = onScreen(FLOWER);
  return { x: left + x, y: top + y };
}

// The camera goes in: the park comes near from where its card had it. The sky behind does not move, and the drawing is
// wider than the screen, so no edge is ever seen. The old screen goes by meanwhile (plaza.css, «dive»).
export function comeNear(from: Point): void {
  const to = flowerInPlaza();
  const { x, y } = onScreen(FLOWER);
  const world = root!.querySelector<HTMLElement>('.pz-world')!;
  world.style.transformOrigin = `${x}px ${y}px`;
  animate(world, [{ transform: `translate(${from.x - to.x}px, ${from.y - to.y}px) scale(.7)` }, { transform: 'none' }], { duration: 950, easing: 'cubic-bezier(.45, 0, .2, 1)' });
}

export function leavePlaza(): void {
  if (!root) return;
  closeBubble();
  leaving.abort();
  stopTicking();
  for (const guy of guys.values()) send(guy);
  guys = new Map();
  spots = new Map();
  onGrass = new Set();
  ids = [];
  root.remove();
  root = undefined;
  context = undefined;
  focused = null;
  clock = createClock();
  paused = false;
}
