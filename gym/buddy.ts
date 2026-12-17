// The character out of the menu: it greets you on «¿Qué entrenas hoy?» with a face that follows how the week goes,
// keeps you company in the rest bar, and pulls a face when touched.

import { escapeHtml } from '../shared/html';
import { prefersReducedMotion } from '../shared/motion';
import { DEFAULT_CHARACTER, type Character } from './character';
import { characterSvg, poseSvg, type Pose } from './character-art';
import type { GymData } from './data';
import { thisWeek, weeklyGoal } from './progress';

const DAY_MS = 86_400_000;

// ---------- What it says on the home screen ----------

export interface Greeting { mood: string; text: string }

const startOfDay = (time: number): number => { const d = new Date(time); d.setHours(0, 0, 0, 0); return d.getTime(); };

// Calendar days since the last workout (0: today), or undefined with none.
export function daysSinceLast(data: GymData, now: number): number | undefined {
  const last = data.sessions.reduce<string | undefined>((latest, s) => (!latest || s.date > latest ? s.date : latest), undefined);
  if (!last) return undefined;
  return Math.max(0, Math.round((startOfDay(now) - startOfDay(Date.parse(last))) / DAY_MS));
}

// The face follows the week: glad when it goes well, serious and then sad the longer it has been.
export function greeting(data: GymData, now = Date.now()): Greeting {
  const days = daysSinceLast(data, now);
  if (days === undefined) return { mood: 'guino', text: '¡Hola! ¿Estrenamos la rutina?' };
  const weekDone = thisWeek(data, now).count >= weeklyGoal(data);
  if (days === 0) return weekDone
    ? { mood: 'enamorada', text: '¡Semana completa! Eres una máquina.' }
    : { mood: 'carcajada', text: '¡Hoy ya está! Ahora toca recuperar.' };
  if (weekDone) return { mood: 'picara', text: 'Semana cumplida. Lo de hoy es de propina.' };
  if (days === 1) return { mood: 'sonrisa', text: '¿Seguimos donde lo dejamos?' };
  if (days === 2) return { mood: 'picara', text: 'Dos días de descanso… ¿hoy volvemos?' };
  if (days <= 4) return { mood: 'seria', text: `Llevamos ${days} días sin entrenar.` };
  return { mood: 'triste', text: `Te echo de menos… ${days} días ya.` };
}

// ---------- Drawing ----------

let character: () => Character = () => DEFAULT_CHARACTER;
let name: () => string | undefined = () => undefined;

// `holding`: with its drink or whatever it carries; without, so nothing covers the face.
const draw = (mood: string, view: string, holding: boolean): string => characterSvg({ ...character(), mood }, { view, print: false, shake: holding });

// A button, so touching it is allowed: it pulls a face for a moment (see react).
function buddy(mood: string, view: string, className: string, holding = false): string {
  const who = name() ?? 'Tu Minimi';
  return `<button type="button" class="buddy ${className}" data-buddy data-mood="${mood}" data-view="${view}" ${holding ? 'data-holding' : ''} aria-label="${escapeHtml(who)}">${draw(mood, view, holding)}</button>`;
}

// The whole figure, from the top of a tall hat to the shoes, and only as wide as the body.
const WHOLE = '62 78 76 178';

// The rest bar: sipping its drink while the clock runs, jumping up when it is about to end (.is-ready, see main.ts).
export const restBuddyHtml = (): string => buddy('sonrisa', WHOLE, 'buddy-rest', true);

// ---------- Around «¿Qué entrenas hoy?» ----------

// Each pose: its box (user units), the point that goes on the card's edge, whether it is behind the card,
// its face (none: the week's) and what it says.
interface PoseSpec { view: [number, number, number, number]; anchor: [number, number]; behind?: boolean; mood?: string; line: string }

const POSES: Record<Pose, PoseSpec> = {
  sit: { view: [64, 88, 72, 150], anchor: [100, 197], line: '¿Te guardo el sitio?' },
  peek: { view: [54, 88, 92, 66], anchor: [100, 148], behind: true, mood: 'guino', line: '¡Cucú! ¿Qué toca hoy?' },
  hang: { view: [54, 88, 92, 166], anchor: [100, 106], mood: 'dientes', line: 'Esto cuenta como dominada, ¿no?' },
  lie: { view: [16, 82, 172, 116], anchor: [100, 196], mood: 'cansada', line: 'Cinco minutitos más…' },
};

// Where it goes, one after another with each touch: the pose, the card and how far along it. On top of the
// second card, beside the title (gym.css leaves it that room), or hanging under the last row.
interface Spot { pose: Pose; card: 'second' | 'last' | 'beforeLast'; at: number }
export const SPOTS: Spot[] = [
  { pose: 'sit', card: 'second', at: 0.6 },
  { pose: 'hang', card: 'last', at: 0.72 },
  { pose: 'peek', card: 'second', at: 0.52 },
  { pose: 'hang', card: 'beforeLast', at: 0.3 },
  { pose: 'lie', card: 'second', at: 0.6 },
];

const SCALE = 0.9; // px per unit

// How far the poses on top of a card rise over its edge, at most (the nap, with its Zs), plus a little air.
const ABOVE = Math.max(...Object.entries(POSES).filter(([pose]) => pose !== 'hang').map(([, s]) => s.anchor[1] - s.view[1])) * SCALE + 6;

// Room over the first row for the head and hat: on a wide screen the title takes one line and would leave too
// little. The room goes over the title, which stays down by the cards, level with the character sitting there.
function makeRoom(list: HTMLElement): void {
  const section = list.parentElement!;
  const title = section.querySelector<HTMLElement>('.chooser-title');
  const extra = Number(list.dataset.extra ?? 0);
  const room = list.getBoundingClientRect().top - section.getBoundingClientRect().top - extra;
  const need = Math.max(0, Math.ceil(ABOVE - room));
  if (need === extra) return;
  list.dataset.extra = String(need);
  if (title) title.style.marginTop = need ? `${10 + need}px` : '';
  else list.style.marginTop = need ? `${16 + need}px` : '';
}
let spot = 0;
let said = false;

// Sits among the cards (gym.css: .chooser-list); main.ts puts it after them. Placed once it is on the page.
export function perchHtml(data: GymData, now = Date.now()): string {
  const { mood, text } = greeting(data, now);
  return `<button type="button" class="perch" data-perch data-mood="${mood}" data-text="${escapeHtml(text)}" aria-label="${escapeHtml(name() ?? 'Tu Minimi')}"></button>
    <p class="perch-say" role="status" aria-live="polite"></p>`;
}

// Where the title's text ends, from the list's left edge: the poses on top of a card go to its right.
function titleEnd(list: HTMLElement): number {
  const title = list.parentElement!.querySelector('.chooser-title');
  if (!title) return 0;
  const range = document.createRange();
  range.selectNodeContents(title);
  return range.getBoundingClientRect().right - list.getBoundingClientRect().left;
}

// Puts it at the current spot, or at the next one that fits. On top of a card it goes between the end of the
// title and the card's right edge, a little smaller if it must; a pose too wide for that (the nap, on a narrow
// phone) is skipped.
function place(guy: HTMLElement): void {
  const list = guy.parentElement!;
  const cards = [...list.querySelectorAll<HTMLElement>('.pick-day')];
  if (cards.length === 0) return;
  makeRoom(list);
  const end = titleEnd(list);
  for (let tries = 0; tries < SPOTS.length; tries++, spot = (spot + 1) % SPOTS.length) {
    const { pose, card, at } = SPOTS[spot];
    const last = cards[cards.length - 1];
    const before = cards[cards.length - 2];
    const target = card === 'second' ? (cards[1]?.offsetTop === cards[0].offsetTop ? cards[1] : cards[0])
      : card === 'beforeLast' && before?.offsetTop === last.offsetTop ? before : last;
    const spec = POSES[pose];
    const [vx, vy, vw, vh] = spec.view;
    const onTop = pose !== 'hang';
    let scale = SCALE;
    let middle = target.offsetLeft + target.offsetWidth * at;
    if (onTop) {
      const from = Math.max(target.offsetLeft, end + 8);
      const to = target.offsetLeft + target.offsetWidth;
      scale = Math.min(SCALE, (to - from) / vw);
      if (scale < SCALE * 0.8) continue;
      middle = Math.min(Math.max(middle, from + (vw * scale) / 2), to - (vw * scale) / 2);
    }
    const edge = target.offsetTop + (onTop ? 0 : target.offsetHeight);
    // The figure's own middle is not the anchor's: keep the box centred where it was worked out.
    const left = middle - (vw * scale) / 2;
    const top = edge - (spec.anchor[1] - vy) * scale;
    guy.innerHTML = poseSvg({ ...character(), mood: spec.mood ?? guy.dataset.mood! }, pose, spec.view.join(' '));
    guy.className = `perch is-${pose}${spec.behind ? ' is-behind' : ''}`;
    Object.assign(guy.style, {
      left: `${left}px`, top: `${top}px`, width: `${vw * scale}px`, height: `${vh * scale}px`,
      transformOrigin: `${(spec.anchor[0] - vx) * scale}px ${(spec.anchor[1] - vy) * scale}px`,
    });
    guy.dataset.placed = '';
    return;
  }
}

// What it says, gone after a while: beside it, on whichever side has more room, or under it, on the card, so
// the title stays clear.
function say(guy: HTMLElement, text: string): void {
  const bubble = guy.nextElementSibling as HTMLElement;
  const list = guy.parentElement!;
  bubble.textContent = text;
  bubble.className = 'perch-say';
  Object.assign(bubble.style, { top: '', left: '', right: '' });
  bubble.style.removeProperty('--tail');
  const pose = SPOTS[spot].pose;
  const anchor = guy.offsetTop + parseFloat(guy.style.transformOrigin.split(' ')[1]);
  if (pose === 'hang' || pose === 'sit') {
    const left = guy.offsetLeft > list.clientWidth - guy.offsetLeft - guy.offsetWidth;
    bubble.classList.add(left ? 'is-left' : 'is-right');
    // Sitting: beside its shins, in the empty top of the card.
    bubble.style.top = `${pose === 'sit' ? anchor + 4 : guy.offsetTop + Math.min(24, guy.offsetHeight / 3)}px`;
    if (left) bubble.style.right = `${list.clientWidth - guy.offsetLeft + 10}px`;
    else bubble.style.left = `${guy.offsetLeft + guy.offsetWidth + 10}px`;
  } else {
    const below = guy.classList.contains('is-behind') || guy.classList.contains('is-lie') ? anchor : guy.offsetTop + guy.offsetHeight;
    const middle = guy.offsetLeft + guy.offsetWidth / 2;
    const left = Math.max(0, Math.min(list.clientWidth - bubble.offsetWidth, middle - bubble.offsetWidth / 2));
    bubble.classList.add('is-below');
    bubble.style.top = `${below + 10}px`;
    bubble.style.left = `${left}px`;
    bubble.style.setProperty('--tail', `${middle - left}px`);
  }
  bubble.classList.add('is-on');
  window.clearTimeout(Number(bubble.dataset.timer));
  bubble.dataset.timer = String(window.setTimeout(() => bubble.classList.remove('is-on'), 3200));
}

// Touched: off it goes, to the next spot and pose, and says something there.
async function hop(guy: HTMLElement): Promise<void> {
  if (guy.dataset.busy) return;
  guy.dataset.busy = '';
  (guy.nextElementSibling as HTMLElement).classList.remove('is-on');
  navigator.vibrate?.(15);
  const still = prefersReducedMotion();
  // Cancelled when the screen changes under it: then it just carries on.
  const leave = still ? undefined : guy.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.5)' }], { duration: 150, easing: 'cubic-bezier(.5, 0, .75, 0)', fill: 'forwards' });
  await leave?.finished.catch(() => undefined);
  spot = (spot + 1) % SPOTS.length;
  place(guy);
  leave?.cancel();
  if (!still) await guy.animate([{ opacity: 0, transform: 'translateY(10px) scale(.6)' }, { opacity: 1, transform: 'none' }], { duration: 460, easing: 'cubic-bezier(.34, 1.56, .64, 1)' }).finished.catch(() => undefined);
  say(guy, said ? POSES[SPOTS[spot].pose].line : guy.dataset.text!);
  said = true;
  delete guy.dataset.busy;
}

// ---------- Touching it ----------

const FACES = ['guino', 'carcajada', 'lengua', 'beso', 'enamorada', 'picara', 'sorprendida'];

function react(button: HTMLElement): void {
  const view = button.dataset.view!;
  const base = button.dataset.mood!;
  const faces = FACES.filter((face) => face !== base && face !== button.dataset.face);
  const face = faces[Math.floor(Math.random() * faces.length)];
  button.dataset.face = face;
  const holding = button.hasAttribute('data-holding');
  button.innerHTML = draw(face, view, holding);
  button.classList.remove('is-hop');
  void button.offsetWidth;
  if (!prefersReducedMotion()) button.classList.add('is-hop');
  navigator.vibrate?.(15);
  window.clearTimeout(Number(button.dataset.timer));
  button.dataset.timer = String(window.setTimeout(() => {
    delete button.dataset.face;
    button.classList.remove('is-hop');
    button.innerHTML = draw(base, view, holding);
  }, 1400));
}

// Once, from main.ts: where the character and its name come from, and the touches anywhere on the page.
export function enableBuddies(getCharacter: () => Character, getName: () => string | undefined): void {
  character = getCharacter;
  name = getName;
  document.addEventListener('click', (event) => {
    const target = event.target as HTMLElement;
    const perch = target.closest<HTMLElement>('[data-perch]');
    if (perch) void hop(perch);
    const button = target.closest<HTMLElement>('[data-buddy]');
    if (button) react(button);
  });
  // Placed as soon as it is on the page, and again once the screen has settled (its entrance, the title's final
  // width), unless it is already on its way somewhere else.
  const settle = (guy: HTMLElement): void => { if (guy.isConnected && !guy.dataset.busy) place(guy); };
  const placeNew = (): void => document.querySelectorAll<HTMLElement>('[data-perch]:not([data-placed])').forEach((guy) => {
    place(guy);
    requestAnimationFrame(() => settle(guy));
    window.setTimeout(() => settle(guy), 500);
  });
  new MutationObserver(placeNew).observe(document.body, { childList: true, subtree: true });
  window.addEventListener('resize', () => document.querySelectorAll<HTMLElement>('[data-perch]').forEach(place));
  placeNew();
}
