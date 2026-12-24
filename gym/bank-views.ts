// Pieces of markup shared by the bank on its own (bank-browser.ts) and the routine picker (exercise-sheet.ts):
// the «Tu rutina» and «Vistos hace poco» carousels, the muscle-group cards, the equipment chips and the typed text marked in a name.

import { escapeHtml } from '../shared/html';
import { icon } from '../shared/icons';
import { BANK_GROUPS, bankInGroup, equipmentInGroup, type BankExercise, type BankIndex } from './bank';
import { groupStyle, groupThumbSvg, photoSlot } from './bank-rows';
import type { YourExercises } from './bank-recent';
import { moveFor } from './moves';
import { searchWords } from './exercise-search';
import { normalizeName } from './data';

// Characters of a name, each lower case and without its accent, so a match found among them marks the same
// characters of the name as written.
const folded = (chars: string[]): string[] => chars.map((c) => normalizeName(c) || c);

// The name with the part matching `key` (already normalised) in <mark>; else, the start of each word typed.
export function marked(name: string, key: string): string {
  const chars = [...name];
  const keyChars = [...key];
  if (!keyChars.length) return escapeHtml(name);
  const text = folded(chars);
  let at = -1;
  for (let i = 0; i + keyChars.length <= text.length && at < 0; i++) {
    if (keyChars.every((c, j) => text[i + j] === c)) at = i;
  }
  const part = (from: number, to?: number): string => escapeHtml(chars.slice(from, to).join(''));
  if (at < 0) {
    const typed = searchWords(key).sort((a, b) => b.length - a.length);
    let out = '';
    for (let i = 0; i < chars.length;) {
      const starts = i === 0 || !/[\p{L}\p{N}]/u.test(text[i - 1]);
      const word = starts ? typed.find((w) => text.slice(i, i + w.length).join('') === w) : undefined;
      out += word ? `<mark>${part(i, i + word.length)}</mark>` : part(i, i + 1);
      i += word?.length ?? 1;
    }
    return out;
  }
  return `${part(0, at)}<mark>${part(at, at + keyChars.length)}</mark>${part(at + keyChars.length)}`;
}

// One card of the carousel. `attrs` say what a tap does (open, tick or pick); `tick` goes over the photo.
export function tileHtml(e: BankExercise, { attrs, tick = '', disabled = false }: { attrs: string; tick?: string; disabled?: boolean }): string {
  return `
    <li>
      <button type="button" class="bb-tile" ${attrs} style="${groupStyle(e.group)}"${disabled ? ' disabled' : ''}>
        <span class="bb-tile-media">${photoSlot(e, 'bb-tile-photo')}${tick}</span>
        <span class="bb-tile-name">${escapeHtml(e.name)}</span>
      </button>
    </li>`;
}

// The way into the bank: what it is, how many it has (once loaded) and one of its figures.
export const bankCount = (count: number | undefined): string => `${count ? `${count}, con` : 'Con'} vídeo y técnica`;

export function bankEntryHtml(count: number | undefined, picture = moveFor('Barbell_Squat')?.views.front?.poster): string {
  return `
    <button type="button" class="hm-bank" data-action="rt-bank" aria-haspopup="dialog">
      <span><b>Banco de ejercicios</b><small data-bank-count>${bankCount(count)}</small></span>
      ${picture ? `<span class="hm-bank-art" aria-hidden="true"><img src="${escapeHtml(picture)}" alt="" width="720" height="720" decoding="async"></span>` : icon('chevron')}
    </button>`;
}

// «Tu rutina», with the active routine's name beside it, then «Vistos hace poco»; a row with no tiles is left out.
export function yoursHtml(routineName: string, tiles: YourExercises<string>): string {
  const row = (id: string, title: string, items: string[], note = ''): string => (items.length ? `
    <section class="bb-mine" aria-labelledby="${id}">
      <div class="bb-label"><h3 id="${id}">${title}</h3>${note ? `<span>${escapeHtml(note)}</span>` : ''}</div>
      <ul class="bb-carousel">${items.join('')}</ul>
    </section>` : '');
  return row('bb-routine-title', 'Tu rutina', tiles.routine, routineName) + row('bb-recent-title', 'Vistos hace poco', tiles.recent);
}

// «Por grupo»: one card per muscle group with its number of exercises, then `extra` cards (already <li>).
export function groupGridHtml(bank: BankIndex, extra = ''): string {
  const card = (g: string): string => `
    <li>
      <button type="button" class="bb-group" data-bb-group="${escapeHtml(g)}" style="${groupStyle(g)}">
        <span class="bb-group-text"><b>${escapeHtml(g)}</b><small>${bankInGroup(bank, g).length}</small></span>
        <span class="bb-group-art" aria-hidden="true">${groupThumbSvg(g)}</span>
      </button>
    </li>`;
  return `
    <section aria-labelledby="bb-groups-title">
      <div class="bb-label"><h3 id="bb-groups-title">Por grupo</h3></div>
      <ul class="bb-groups">${BANK_GROUPS.map(card).join('')}${extra}</ul>
    </section>`;
}

// Equipment filter of a group: «Todos» and each kind it has, with their numbers. Nothing when there is only one kind.
export function equipmentChipsHtml(bank: BankIndex, group: string, picked: string | undefined): string {
  const kinds = equipmentInGroup(bank, group);
  if (kinds.length < 2) return '';
  const chip = (value: string | undefined, label: string, count: number): string =>
    `<button type="button" class="ex-group bb-chip" data-bb-equipment="${escapeHtml(value ?? '')}" aria-pressed="${picked === value}">${escapeHtml(label)}<small>${count}</small></button>`;
  return `
    <div class="ex-groups bb-chips" role="group" aria-label="Material">
      ${chip(undefined, 'Todos', bankInGroup(bank, group).length)}${kinds.map((k) => chip(k.equipment, k.equipment, k.count)).join('')}
    </div>`;
}
