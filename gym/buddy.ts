// The character out of the menu: it greets you on «Entreno» with a face that follows how the week goes,
// keeps you company in the rest bar, and pulls a face when touched.

import { escapeHtml } from '../shared/html';
import { prefersReducedMotion } from '../shared/motion';
import { DEFAULT_CHARACTER, type Character } from './character';
import { characterSvg, poseSvg } from './character-art';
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

const GO_ON: Greeting = { mood: 'sonrisa', text: '¿Seguimos donde lo dejamos?' };

// The face follows the week: glad when it goes well, serious and then sad the longer it has been. With a workout begun
// and not finished, that comes first.
export function greeting(data: GymData, now = Date.now(), isUnderWay = false): Greeting {
  if (isUnderWay) return GO_ON;
  const days = daysSinceLast(data, now);
  if (days === undefined) return { mood: 'guino', text: '¡Hola! ¿Estrenamos la rutina?' };
  const weekDone = thisWeek(data, now).count >= weeklyGoal(data);
  if (days === 0) return weekDone
    ? { mood: 'enamorada', text: '¡Semana completa! Eres una máquina.' }
    : { mood: 'carcajada', text: '¡Hoy ya está! Ahora toca recuperar.' };
  if (weekDone) return { mood: 'picara', text: 'Semana cumplida. Lo de hoy es de propina.' };
  if (days === 1) return GO_ON;
  if (days === 2) return { mood: 'picara', text: 'Dos días de descanso… ¿hoy volvemos?' };
  if (days <= 4) return { mood: 'seria', text: `Llevamos ${days} días sin entrenar.` };
  return { mood: 'triste', text: `Te echo de menos… ${days} días ya.` };
}

// ---------- Drawing ----------

let character: () => Character = () => DEFAULT_CHARACTER;
let name: () => string | undefined = () => undefined;

// `holding`: with its drink or whatever it carries; without, so nothing covers the face.
const draw = (mood: string, view: string, holding: boolean): string => (view === SITTING ? poseSvg({ ...character(), mood }, 'sit', SIT_VIEW) : characterSvg({ ...character(), mood }, { view, print: false, shake: holding }));

// A button, so touching it is allowed: it pulls a face for a moment (see react).
function buddy(mood: string, view: string, className: string, holding = false): string {
  const who = name() ?? 'Tu Minimi';
  return `<button type="button" class="buddy ${className}" data-buddy data-mood="${mood}" data-view="${view}" ${holding ? 'data-holding' : ''} aria-label="${escapeHtml(who)}">${draw(mood, view, holding)}</button>`;
}

// The whole figure, from the top of a tall hat to the shoes, and only as wide as the body.
const WHOLE = '62 78 76 178';

// The rest bar: sipping its drink while the clock runs, jumping up when it is about to end (.is-ready, see main.ts).
export const restBuddyHtml = (): string => buddy('sonrisa', WHOLE, 'buddy-rest', true);

// ---------- On «Entreno» (today-home-view.ts) ----------

// Sitting on the edge of the block, its seat 90 px under the top of the drawing (ui.css puts it there).
const SITTING = 'sit';
const SIT_VIEW = '40 80 120 190';

// It sits on the block, with today's phrase beside it.
export function perchHtml(data: GymData, now = Date.now(), isUnderWay = false): string {
  const { mood, text } = greeting(data, now, isUnderWay);
  return `<p class="hm-say"><span>${escapeHtml(text)}</span></p>${buddy(mood, SITTING, 'hm-perch')}`;
}

// On its feet with its drink, beside what was done today.
export const standingHtml = (data: GymData, className: string, now = Date.now()): string => buddy(greeting(data, now).mood, WHOLE, className, true);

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
    const button = target.closest<HTMLElement>('[data-buddy]');
    if (button) react(button);
  });
}
