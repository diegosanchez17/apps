// What the two makers of routine-maker-sheet.ts share, and the two screens only a whole routine has: what is asked for it
// and the days proposed. A day, on its own or inside a routine, is drawn there.

import { escapeHtml } from '../shared/html';
import { icon } from '../shared/icons';
import type { BankIndex } from './bank';
import { photoSlot } from './bank-rows';
import { DAY_COLORS } from './data';
import { KITS, type Kit } from './routine-pool';
import { availableGroups, focusOfDay, ROUTINE_DAYS, TIMES, titleOf, weekOf, type Made } from './routine-maker';

// A guess, so in round numbers.
export const about = (minutes: number): string => `unos ${Math.max(5, Math.round(minutes / 5) * 5)} min`;
export const exercisesOf = (count: number): string => (count === 1 ? 'ejercicio' : 'ejercicios');
export const lowerList = (groups: readonly string[]): string => {
  const names = groups.map((group) => group.toLowerCase());
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} y ${names[names.length - 1]}` : names.join('');
};
export const colorOfDay = (at: number): string => DAY_COLORS[at % DAY_COLORS.length];

export const makerHead = (title: string, back?: string): string => `
    <div class="sheet-grab" aria-hidden="true"></div>
    <div class="sheet-head">
      ${back ? `<button type="button" class="ex-back" data-rm="back" aria-label="${back}">${icon('back')}</button>` : ''}
      <div class="ex-titles"><h2 id="sheet-title">${escapeHtml(title)}</h2></div>
      <button type="button" class="sheet-x" data-sheet-close aria-label="Cerrar">${icon('close')}</button>
    </div>`;

const radios = (name: string, label: string, items: { value: string; text: string }[]): string => `
    <div class="ex-chips" role="radiogroup" ${label}>
      ${items.map((item) => `<button type="button" class="ex-chip" role="radio" data-rm-${name}="${item.value}">${item.text}</button>`).join('')}
    </div>`;
export const timeRadios = (label: string): string => radios('time', label, TIMES.map((time) => ({ value: String(time), text: `${time} min` })));
export const kitRadios = (label: string): string => radios('kit', label, (Object.keys(KITS) as Kit[]).map((value) => ({ value, text: KITS[value].label })));

const question = (id: string, text: string, answers: (label: string) => string): string => `
      <div class="bb-label"><h3 id="${id}">${text}</h3></div>
      ${answers(`aria-labelledby="${id}"`)}`;

export const routineAskHtml = (): string => `
    ${makerHead('Nueva rutina')}
    <div class="bb-scroll">
      ${question('rm-days', '¿Cuántos días entrenas?', (label) => radios('days', label, ROUTINE_DAYS.map((days) => ({ value: String(days), text: String(days) }))))}
      ${question('rm-time', '¿Cuánto tiempo cada día?', timeRadios)}
      ${question('rm-kit', '¿Con qué?', kitRadios)}
      <p class="rm-hint" aria-live="polite"></p>
      <div class="bb-label"><h3>Así se reparte</h3></div>
      <ul class="rm-week" aria-live="polite"></ul>
    </div>
    <div class="rm-foot"><button type="button" class="btn-finish" data-rm="make">Ver propuesta</button></div>`;

// The days that answer gives, last on the screen: more or fewer of them move nothing that can be tapped.
export const weekNamesHtml = (days: number, kit: Kit): string =>
  weekOf(days, kit).map(({ title }, at) => `<li style="--g:${colorOfDay(at)}">${title}</li>`).join('');

export function kitHint(kit: Kit): string {
  const can = availableGroups(kit);
  const lost = ['Pecho', 'Espalda', 'Hombro', 'Bíceps', 'Tríceps', 'Abdomen', 'Cuádriceps', 'Femoral', 'Glúteo'].filter((group) => !can.includes(group));
  return KITS[kit].hint + (lost.length ? ` ${lost.length > 1 ? 'Quedan' : 'Queda'} fuera ${lowerList(lost)}: ${lost.length > 1 ? 'necesitan' : 'necesita'} material.` : '');
}

export function weekHtml(days: readonly Made[], bank: BankIndex): string {
  const minutes = days.reduce((sum, day) => sum + day.minutes, 0) / days.length;
  const row = (day: Made, at: number): string => {
    const count = day.exercises.length;
    return `
        <li><button type="button" class="li rt-line" data-rm-day="${at}">
          ${photoSlot(bank.byId.get(day.exercises[0].bankId)!, 'bb-photo')}
          <span class="li-main"><i class="hm-dot" style="background:${colorOfDay(at)}"></i><b>${escapeHtml(titleOf(day))}</b><small>${escapeHtml([focusOfDay(day), `${count} ${exercisesOf(count)}`].filter(Boolean).join(', '))}</small></span>${icon('chevron')}
        </button></li>`;
  };
  return `
    ${makerHead('Tu rutina', 'Volver a elegir')}
    <div class="bb-scroll">
      <p class="rm-sum">${days.length} ${days.length === 1 ? 'día' : 'días'}, ${about(minutes)} cada uno. Toca un día para cambiarlo.</p>
      <ul class="hm-list" aria-label="Días de la rutina">${days.map(row).join('')}</ul>
      <button type="button" class="btn rm-again" data-rm="again">${icon('restart')} Otra propuesta</button>
    </div>
    <div class="rm-foot"><button type="button" class="btn-finish" data-rm="keep">Crear rutina</button></div>`;
}
