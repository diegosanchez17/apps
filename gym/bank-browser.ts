// The exercise bank on its own, to look things up: search, filter by muscle group and open any exercise's sheet
// (photos, muscle map, technique). Opened from «Rutinas»; or from any technique sheet; it changes nothing, so it has no «Añadir».
// With nothing typed and no group picked it reads like a catalogue, one section per muscle group. Each row shows
// a small muscle map, drawn only once the row scrolls into view (there are hundreds).

import { icon } from '../shared/icons';
import { escapeHtml } from '../shared/html';
import { animate, EASE_IOS, prefersReducedMotion } from '../shared/motion';
import { openSheet } from './sheet';
import { BANK_GROUPS, bankIfLoaded, bankInGroup, loadBank, type BankExercise, type BankIndex } from './bank';
import { bankInfoBody, watchBankPhotos } from './bank-sheet';
import { groupColor, groupStyle, mainMuscle, paintBank, watchThumbs as watchRowThumbs } from './bank-rows';
import { normalizeName } from './data';

type View = { kind: 'list' } | { kind: 'info'; bankId: string };

// `start`: opened from the sheet of an exercise, so the list shows its muscle group, at its row, and can go back.
export function openBankBrowser(start?: { exercise: BankExercise; back: () => void }): void {
  let bank: BankIndex | undefined = bankIfLoaded();
  let view: View = { kind: 'list' };
  let query = '';
  let group: string | undefined = start?.exercise.group;
  // Scroll of the list, so coming back from an exercise lands where it was.
  let listScroll = 0;
  let body!: HTMLElement;

  const head = (title: string, back?: string): string => `
    <div class="sheet-grab" aria-hidden="true"></div>
    <div class="sheet-head">
      ${back ? `<button type="button" class="ex-back" data-bb-back aria-label="${back}">${icon('back')}</button>` : ''}
      <div class="ex-titles">
        <h2 id="sheet-title">${title}</h2>
      </div>
      <button type="button" class="btn sheet-done" data-sheet-close>Listo</button>
    </div>`;

  function matches(): BankExercise[] {
    if (!bank) return [];
    const key = normalizeName(query);
    const list = group ? bankInGroup(bank, group) : [...bank.list].sort((a, b) => a.name.localeCompare(b.name, 'es'));
    if (!key) return list;
    const rank = (e: BankExercise): number => {
      const n = normalizeName(e.name);
      return n === key ? 0 : n.startsWith(key) ? 1 : 2;
    };
    return list.filter((e) => normalizeName(e.name).includes(key)).sort((a, b) => rank(a) - rank(b));
  }

  const row = (e: BankExercise): string => {
    const meta = [e.equipment === 'Otro' ? '' : e.equipment, mainMuscle(e)].filter(Boolean).join(' · ');
    return `
      <li class="ex-result">
        <button type="button" class="bb-row" data-bb-open="${escapeHtml(e.id)}">
          <span class="bb-thumb" data-bb-thumb="${escapeHtml(e.id)}" style="${groupStyle(e.group)}"></span>
          <span class="bb-text"><b>${escapeHtml(e.name)}</b><small>${escapeHtml(meta)}</small></span>
          ${icon('chevron')}
        </button>
      </li>`;
  };

  function resultsHtml(): string {
    if (!bank) return '<li class="ex-none">Cargando ejercicios…</li>';
    const list = matches();
    if (!list.length) return `<li class="ex-none">${group ? `Ningún ejercicio de ${escapeHtml(group)} con ese nombre.` : 'No hay ejercicios con ese nombre.'}</li>`;
    if (group || normalizeName(query)) return list.map(row).join('');
    // The whole bank: one section per muscle group, in the order of the chips.
    return BANK_GROUPS.map((g) => {
      const items = list.filter((e) => e.group === g);
      return items.length ? `<li class="bb-section" style="${groupStyle(g)}"><h3>${escapeHtml(g)}</h3><span>${items.length}</span></li>${items.map(row).join('')}` : '';
    }).join('');
  }

  const countLabel = (): string => {
    if (!bank) return '';
    const n = matches().length;
    if (!group && !normalizeName(query)) return `${n} ejercicios · técnica, fotos y músculos`;
    return `${n} ${n === 1 ? 'resultado' : 'resultados'}`;
  };

  function listHtml(): string {
    const total = (value: string | undefined): string => {
      if (!bank) return '';
      return String(value ? bank.list.filter((e) => e.group === value).length : bank.list.length);
    };
    const chip = (value: string | undefined, label: string): string =>
      `<button type="button" class="ex-group bb-chip" data-bb-group="${escapeHtml(value ?? '')}" aria-pressed="${group === value}" style="${groupStyle(value)}">${escapeHtml(label)}<small>${total(value)}</small></button>`;
    return `
      ${head('Banco de ejercicios', start && `Volver a ${escapeHtml(start.exercise.name)}`)}
      <div class="ex-top bb-top">
        <div class="ex-search">
          ${icon('search')}
          <input type="search" data-bb-search value="${escapeHtml(query)}" placeholder="Buscar entre todos los ejercicios" autocomplete="off"
                 enterkeyhint="search" maxlength="60" aria-label="Buscar ejercicio" aria-controls="bb-results" />
        </div>
        <div class="ex-groups bb-chips" role="group" aria-label="Grupo muscular">
          ${chip(undefined, 'Todos')}${BANK_GROUPS.map((g) => chip(g, g)).join('')}
        </div>
      </div>
      <p class="bb-count" aria-live="polite">${countLabel()}</p>
      <ul class="ex-results bb-results" id="bb-results" aria-label="Ejercicios">${resultsHtml()}</ul>`;
  }

  // Muscle maps of the rows on screen, drawn as they scroll in.
  let thumbs: IntersectionObserver | undefined;
  function watchThumbs(): void {
    thumbs?.disconnect();
    thumbs = view.kind === 'list' ? watchRowThumbs(body, scroller(), bank) : undefined;
  }

  function infoHtml(bankId: string): string {
    const exercise = bank?.byId.get(bankId);
    return exercise ? head(escapeHtml(exercise.name), 'Volver al banco') + bankInfoBody(exercise) : head('Ejercicio', 'Volver al banco');
  }

  function show(direction?: 'forward' | 'back'): void {
    const exercise = view.kind === 'info' ? bank?.byId.get(view.bankId) : undefined;
    paintBank(body, exercise ? groupColor(exercise.group) : undefined);
    body.innerHTML = view.kind === 'list' ? listHtml() : infoHtml(view.bankId);
    body.classList.toggle('is-picker', view.kind === 'list');
    body.classList.toggle('is-info', view.kind === 'info');
    body.classList.toggle('is-bank', view.kind === 'list');
    watchThumbs();
    if (direction) {
      const x = direction === 'forward' ? 40 : -40;
      animate(body, [{ opacity: 0, transform: `translateX(${x}px)` }, { opacity: 1, transform: 'none' }], { duration: 380, easing: EASE_IOS });
    }
  }

  const scroller = (): HTMLElement | null => body.closest<HTMLElement>('.sheet-panel');

  // The row of an exercise in the middle of the list.
  function reveal(bankId: string): void {
    const row = body.querySelector<HTMLElement>(`[data-bb-open="${CSS.escape(bankId)}"]`);
    row?.scrollIntoView({ block: 'center' });
    row?.focus({ preventScroll: true });
    body.querySelector('[data-bb-group][aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }

  function refresh(): void {
    const list = body.querySelector('.ex-results');
    if (list) list.innerHTML = resultsHtml();
    const count = body.querySelector('.bb-count');
    if (count) count.textContent = countLabel();
    scroller()?.scrollTo({ top: 0 });
    watchThumbs();
  }

  openSheet('', {
    initialFocus: () => (start ? body.querySelector<HTMLElement>(`[data-bb-open="${CSS.escape(start.exercise.id)}"]`) : null),
    onClose: () => thumbs?.disconnect(),
    setup(element) {
      body = element;
      paintBank(body);
      show(start && 'forward');
      if (start) reveal(start.exercise.id);
      if (!bank) {
        void loadBank().then((index) => { bank = index; if (view.kind === 'list') show(); }, () => {
          const list = body.querySelector('.ex-results');
          if (list) list.innerHTML = '<li class="ex-none">Sin conexión: el banco se verá cuando vuelvas a tenerla.</li>';
        });
      }
      watchBankPhotos(body);

      body.addEventListener('click', (event) => {
        const target = event.target as HTMLElement;
        const open = target.closest<HTMLElement>('[data-bb-open]');
        if (open) {
          listScroll = scroller()?.scrollTop ?? 0;
          view = { kind: 'info', bankId: open.dataset.bbOpen! };
          show('forward');
          scroller()?.scrollTo({ top: 0 });
          body.querySelector<HTMLElement>('.ex-back')?.focus({ preventScroll: true });
          return;
        }
        if (target.closest('[data-bb-back]')) {
          if (view.kind === 'list') { start?.back(); return; }
          const from = view.bankId;
          view = { kind: 'list' };
          show('back');
          scroller()?.scrollTo({ top: listScroll });
          body.querySelector<HTMLElement>(`[data-bb-open="${CSS.escape(from)}"]`)?.focus({ preventScroll: true });
          return;
        }
        const chip = target.closest<HTMLElement>('[data-bb-group]');
        if (chip) {
          group = chip.dataset.bbGroup || undefined;
          body.querySelectorAll<HTMLElement>('[data-bb-group]')
            .forEach((item) => item.setAttribute('aria-pressed', String(item === chip)));
          chip.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
          refresh();
        }
      });

      body.addEventListener('input', (event) => {
        const input = event.target as HTMLInputElement;
        if (!input.matches('[data-bb-search]')) return;
        query = input.value;
        refresh();
      });

      body.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter' || !(event.target as HTMLElement).matches('[data-bb-search]')) return;
        event.preventDefault();
        (event.target as HTMLElement).blur();
      });
    },
  });
}
