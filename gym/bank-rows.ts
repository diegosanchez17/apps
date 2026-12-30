// Pieces shared by the two lists of the exercise bank (the bank on its own and the routine picker): the fixed
// colours of the bank, the main muscle in a few words, and the small muscle maps drawn as rows scroll in.

import { paintFor } from '../shared/color';
import { muscleThumbSvg } from './muscle-map';
import { bankSheetFor, type BankExercise, type BankIndex } from './bank';
import type { ExerciseDef } from './data';
import { previewOf } from './moves';
import { escapeHtml } from '../shared/html';
import { icon } from '../shared/icons';

// The bank looks the same whatever day or routine is open.
export const BANK_COLOR = '#5b6cf0';

// One colour per muscle group, spread round the wheel so neighbours on the body (glúteo, femoral, cuádriceps…)
// never look alike. Used for the chips, the section titles, the main muscle of each thumbnail and the bank sheet.
export const GROUP_COLORS: Record<string, string> = {
  Pecho: '#ef4444', Espalda: '#3b82f6', Hombro: '#f97316', Trapecio: '#a855f7', Bíceps: '#06b6d4', Tríceps: '#14b8a6',
  Antebrazo: '#84cc16', Abdomen: '#eab308', Lumbar: '#b7791f', Cuádriceps: '#22c55e', Femoral: '#d946ef', Glúteo: '#ec4899',
  'Aductores y abductores': '#8b5cf6', Gemelo: '#0ea5e9',
};

export const groupColor = (group: string): string => GROUP_COLORS[group] ?? BANK_COLOR;

// Inline style giving an element its group's colour (--g) and the text colour that reads on it (--g-on).
export function groupStyle(group: string | undefined): string {
  if (!group || !GROUP_COLORS[group]) return '';
  const color = GROUP_COLORS[group];
  return `--g:${color};--g-on:${paintFor(color).on}`;
}

export function paintBank(element: HTMLElement, color = BANK_COLOR): void {
  const paint = paintFor(color);
  element.style.setProperty('--day', color);
  element.style.setProperty('--day-on', paint.on);
  element.style.setProperty('--day-from', paint.from);
  element.style.setProperty('--day-to', paint.to);
}

// A «Qué trabaja» line standing for each muscle group, to draw its silhouette on the group cards.
export const GROUP_FOCUS: Record<string, string> = {
  Pecho: 'Pectoral mayor', Espalda: 'Dorsal ancho', Hombro: 'Deltoides anterior y deltoides lateral', Trapecio: 'Trapecio: superior, medio e inferior',
  Bíceps: 'Bíceps', Tríceps: 'Tríceps', Antebrazo: 'Flexores de la muñeca', Abdomen: 'Recto abdominal', Lumbar: 'Erectores espinales',
  Cuádriceps: 'Cuádriceps', Femoral: 'Isquiotibiales', Glúteo: 'Glúteo mayor', 'Aductores y abductores': 'Aductores', Gemelo: 'Gemelos',
};

export const groupThumbSvg = (group: string): string => muscleThumbSvg(GROUP_FOCUS[group] ? [GROUP_FOCUS[group]] : []);

// «Pectoral mayor: parte superior (…)» → «Pectoral mayor».
export const mainMuscle = (e: BankExercise): string => (e.focus[0] ?? '').split(/: | \(/)[0];

// How each photo went this session, so redrawing a list (every keystroke) neither fades in again the photos already
// shown nor asks again for the ones that failed.
const photoStates = new Map<string, 'loaded' | 'failed'>();
export const rememberPhoto = (id: string, state: 'loaded' | 'failed'): void => { photoStates.set(id, state); };

const photoImg = (e: BankExercise): string =>
  `<img src="${escapeHtml(previewOf(e))}" alt="" decoding="async" crossorigin="anonymous" />`;

// The place for an exercise's photo: shown at once if it already loaded, the muscle map if it failed, else empty
// until watchPhotos fills it.
export function photoSlot(e: BankExercise, className: string): string {
  const style = groupStyle(e.group);
  const state = photoStates.get(e.id);
  if (state === 'failed') return `<span class="${className} is-loaded is-map" style="${style}">${muscleThumbSvg(e.focus)}</span>`;
  if (state === 'loaded') return `<span class="${className} is-loaded" style="${style}">${photoImg(e)}</span>`;
  return `<span class="${className}" data-bb-photo="${escapeHtml(e.id)}" style="${style}"></span>`;
}

// The picture of an exercise of the person's, for the squares of the workout and of the routine editor (.ex-thumb): a
// custom one shows the picture of its «ficha técnica», the closest in the bank; the dumbbell is only for those with none.
export function exercisePicture(def: ExerciseDef | undefined, bank: BankIndex | undefined): string {
  const sheet = bank && def ? bankSheetFor(def, bank) : undefined;
  return sheet
    ? `<img src="${escapeHtml(previewOf(sheet))}" alt="" loading="lazy" decoding="async" crossorigin="anonymous" />`
    : `<span class="ex-thumb-ph">${icon('dumbbell')}</span>`;
}

// Fills every `[data-bb-photo]` inside `root` with the exercise's picture once it comes near the screen. CORS mode
// so the service worker can keep a copy for offline use; a photo that fails (offline, not kept) becomes the muscle map,
// once. One observer is enough for the carousel too: its tiles off to the side are clipped by its own scroll, so they
// count as visible (and load) only as they slide in.
export function watchPhotos(root: HTMLElement, scroller: HTMLElement | null, bank: BankIndex | undefined): IntersectionObserver | undefined {
  if (!bank) return undefined;
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const slot = entry.target as HTMLElement;
      observer.unobserve(slot);
      const exercise = bank.byId.get(slot.dataset.bbPhoto!);
      if (!exercise) continue;
      const img = new Image();
      img.alt = '';
      img.decoding = 'async';
      img.crossOrigin = 'anonymous';
      img.addEventListener('load', () => { rememberPhoto(exercise.id, 'loaded'); slot.classList.add('is-loaded'); }, { once: true });
      img.addEventListener('error', () => {
        rememberPhoto(exercise.id, 'failed');
        slot.innerHTML = muscleThumbSvg(exercise.focus);
        slot.classList.add('is-loaded', 'is-map');
      }, { once: true });
      img.src = previewOf(exercise);
      slot.replaceChildren(img);
    }
  }, { root: scroller, rootMargin: '300px 0px' });
  root.querySelectorAll('[data-bb-photo]').forEach((slot) => observer.observe(slot));
  return observer;
}

// Fills every `[data-bb-thumb="<bank id>"]` inside `root` with its muscle map once it comes near the screen.
// Returns the observer so the caller can disconnect it before redrawing.
export function watchThumbs(root: HTMLElement, scroller: HTMLElement | null, bank: BankIndex | undefined): IntersectionObserver | undefined {
  if (!bank) return undefined;
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const slot = entry.target as HTMLElement;
      const exercise = bank.byId.get(slot.dataset.bbThumb!);
      if (exercise) slot.innerHTML = muscleThumbSvg(exercise.focus);
      observer.unobserve(slot);
    }
  }, { root: scroller, rootMargin: '300px 0px' });
  root.querySelectorAll('[data-bb-thumb]').forEach((slot) => observer.observe(slot));
  return observer;
}
