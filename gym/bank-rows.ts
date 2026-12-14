// Pieces shared by the two lists of the exercise bank (the bank on its own and the routine picker): the fixed
// colours of the bank, the main muscle in a few words, and the small muscle maps drawn as rows scroll in.

import { paintFor } from '../shared/color';
import { muscleThumbSvg } from './muscle-map';
import type { BankExercise, BankIndex } from './bank';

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

// «Pectoral mayor: parte superior (…)» → «Pectoral mayor».
export const mainMuscle = (e: BankExercise): string => (e.focus[0] ?? '').split(/: | \(/)[0];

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
