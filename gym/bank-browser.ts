// The exercise bank on its own, to look things up: open any exercise's sheet (photos, muscle map, technique).
// Opened from «Rutinas», or from any technique sheet; it changes nothing, so it has no «Añadir».
// It opens on the search, the person's own exercises (last opened here, then the active routine) as a photo
// carousel, and one card per muscle group. Typing swaps that for the results; a group opens its own list, with
// its own search and an equipment filter. Photos load as they come into view (there are hundreds).

import { icon } from '../shared/icons';
import { escapeHtml } from '../shared/html';
import { animate, EASE_IOS } from '../shared/motion';
import { openSheet } from './sheet';
import { bankIfLoaded, bankInGroup, loadBank, type BankExercise, type BankIndex } from './bank';
import { bankInfoBody, watchBankPhotos } from './bank-sheet';
import { groupColor, mainMuscle, paintBank, photoSlot, watchPhotos } from './bank-rows';
import { carouselHtml, equipmentChipsHtml, groupGridHtml, marked, tileHtml } from './bank-views';
import { readRecent, rememberViewed, yourExercises } from './bank-recent';
import { activeRoutine, normalizeName, type GymData } from './data';

type ListView = { kind: 'home' } | { kind: 'group'; group: string };
type View = ListView | { kind: 'info'; bankId: string; from: ListView };

// `start`: opened from the sheet of an exercise, so it shows its muscle group, at its row, and can go back.
export function openBankBrowser(data: GymData, start?: { exercise: BankExercise; back: () => void }): void {
  let bank: BankIndex | undefined = bankIfLoaded();
  let view: View = start ? { kind: 'group', group: start.exercise.group } : { kind: 'home' };
  let query = '';
  let equipment: string | undefined;
  // Scroll of each list, so coming back lands where it was.
  const scrolls = { home: 0, group: 0 };
  let body!: HTMLElement;

  const head = (title: string, back?: string): string => `
    <div class="sheet-grab" aria-hidden="true"></div>
    <div class="sheet-head">
      ${back ? `<button type="button" class="ex-back" data-bb-back aria-label="${back}">${icon('back')}</button>` : ''}
      <div class="ex-titles">
        <h2 id="sheet-title">${title}</h2>
      </div>
      <button type="button" class="sheet-x" data-sheet-close aria-label="Cerrar">${icon('close')}</button>
    </div>`;

  const search = (placeholder: string): string => `
    <div class="ex-search">
      ${icon('search')}
      <input type="search" data-bb-search value="${escapeHtml(query)}" placeholder="${escapeHtml(placeholder)}" autocomplete="off"
             enterkeyhint="search" maxlength="60" aria-label="Buscar ejercicio" aria-controls="bb-results" />
    </div>`;

  const currentGroup = (): string | undefined => (view.kind === 'group' ? view.group : undefined);

  function matches(): BankExercise[] {
    if (!bank) return [];
    const group = currentGroup();
    const key = normalizeName(query);
    let list = group ? bankInGroup(bank, group) : [...bank.list].sort((a, b) => a.name.localeCompare(b.name, 'es'));
    if (group && equipment) list = list.filter((e) => e.equipment === equipment);
    if (!key) return list;
    const rank = (e: BankExercise): number => {
      const n = normalizeName(e.name);
      return n === key ? 0 : n.startsWith(key) ? 1 : 2;
    };
    return list.filter((e) => normalizeName(e.name).includes(key)).sort((a, b) => rank(a) - rank(b));
  }

  const row = (e: BankExercise): string => {
    const where = currentGroup() ? mainMuscle(e) : e.group;
    const meta = [e.equipment === 'Otro' ? '' : e.equipment, where].filter(Boolean).join(' · ');
    return `
      <li>
        <button type="button" class="bb-row" data-bb-open="${escapeHtml(e.id)}">
          ${photoSlot(e, 'bb-photo')}
          <span class="bb-text"><b>${marked(e.name, normalizeName(query))}</b><small>${escapeHtml(meta)}</small></span>
          ${icon('chevron')}
        </button>
      </li>`;
  };

  function rowsHtml(): string {
    const list = matches();
    const group = currentGroup();
    const count = `<p class="bb-count" aria-live="polite">${list.length} ${list.length === 1 ? 'resultado' : 'resultados'}</p>`;
    if (!list.length) {
      return `${count}<p class="ex-none">${group ? `Ningún ejercicio de ${escapeHtml(group)} con ese nombre.` : 'No hay ejercicios con ese nombre.'}</p>`;
    }
    return `${normalizeName(query) ? count : ''}<ul class="ex-results bb-list" aria-label="Ejercicios">${list.map(row).join('')}</ul>`;
  }

  function homeContent(): string {
    if (!bank) return '<p class="ex-none">Cargando ejercicios…</p>';
    const tiles = yourExercises(data, bank, readRecent()).map((e) => tileHtml(e, { attrs: `data-bb-open="${escapeHtml(e.id)}"` }));
    return carouselHtml(activeRoutine(data).name, tiles) + groupGridHtml(bank);
  }

  // What goes under the search: results while typing, else the view's own content.
  function resultsHtml(): string {
    if (!bank) return '<p class="ex-none">Cargando ejercicios…</p>';
    return view.kind === 'home' && !normalizeName(query) ? homeContent() : rowsHtml();
  }

  function listHtml(): string {
    const group = currentGroup();
    if (!group) {
      return `${head('Banco de ejercicios')}
        <div class="ex-top bb-search">${search(bank ? `Buscar entre ${bank.list.length} ejercicios` : 'Buscar ejercicio')}</div>
        <div class="bb-scroll"><div class="bb-body" id="bb-results">${resultsHtml()}</div></div>`;
    }
    const chips = bank ? equipmentChipsHtml(bank, group, equipment) : '';
    return `${head(escapeHtml(group), start ? `Volver a ${escapeHtml(start.exercise.name)}` : 'Volver al banco')}
      <div class="ex-top bb-search">${search(`Buscar en ${group}`)}${chips}</div>
      <div class="bb-scroll"><div class="bb-body" id="bb-results">${resultsHtml()}</div></div>`;
  }

  let photos: IntersectionObserver | undefined;
  function watch(): void {
    photos?.disconnect();
    photos = view.kind === 'info' ? undefined : watchPhotos(body, scroller(), bank);
  }

  function infoHtml(bankId: string): string {
    const exercise = bank?.byId.get(bankId);
    return exercise
      ? `${head(escapeHtml(exercise.name), 'Volver')}<div class="bb-scroll">${bankInfoBody(exercise)}</div>`
      : head('Ejercicio', 'Volver');
  }

  function show(direction?: 'forward' | 'back'): void {
    const color = view.kind === 'info' ? bank?.byId.get(view.bankId)?.group : currentGroup();
    paintBank(body, color ? groupColor(color) : undefined);
    body.innerHTML = view.kind === 'info' ? infoHtml(view.bankId) : listHtml();
    body.classList.toggle('is-picker', view.kind !== 'info');
    body.classList.toggle('is-bank', view.kind !== 'info');
    body.classList.toggle('is-info', view.kind === 'info');
    watch();
    if (direction) {
      const x = direction === 'forward' ? 40 : -40;
      animate(body, [{ opacity: 0, transform: `translateX(${x}px)` }, { opacity: 1, transform: 'none' }], { duration: 380, easing: EASE_IOS });
    }
  }

  // Only what is under the title bar and search scrolls (see .is-pinned in gym.css).
  const scroller = (): HTMLElement | null => body.querySelector<HTMLElement>('.bb-scroll');

  function refresh(): void {
    const results = body.querySelector('#bb-results');
    if (results) results.innerHTML = resultsHtml();
    scroller()?.scrollTo({ top: 0 });
    watch();
  }

  function openList(next: ListView, direction: 'forward' | 'back'): void {
    view = next;
    show(direction);
    scroller()?.scrollTo({ top: scrolls[next.kind] });
  }

  openSheet('', {
    initialFocus: () => (start ? body.querySelector<HTMLElement>(`[data-bb-open="${CSS.escape(start.exercise.id)}"]`) : null),
    onClose: () => photos?.disconnect(),
    setup(element) {
      body = element;
      body.classList.add('is-pinned');
      paintBank(body);
      show(start && 'forward');
      if (start) body.querySelector(`[data-bb-open="${CSS.escape(start.exercise.id)}"]`)?.scrollIntoView({ block: 'center' });
      if (!bank) {
        void loadBank().then((index) => {
          // Closed or replaced meanwhile: nothing to draw.
          if (!body.isConnected) return;
          bank = index;
          if (view.kind === 'info') return;
          // Someone already typing keeps the field (and the keyboard): only what is under it changes.
          const field = body.querySelector<HTMLInputElement>('[data-bb-search]');
          if (field && document.activeElement === field) {
            if (view.kind === 'home') field.placeholder = `Buscar entre ${index.list.length} ejercicios`;
            refresh();
          } else {
            show();
          }
        }, () => {
          const results = body.querySelector('#bb-results');
          if (results) results.innerHTML = '<p class="ex-none">Sin conexión: el banco se verá cuando vuelvas a tenerla.</p>';
        });
      }
      watchBankPhotos(body);

      body.addEventListener('click', (event) => {
        const target = event.target as HTMLElement;
        const open = target.closest<HTMLElement>('[data-bb-open]');
        if (open && view.kind !== 'info') {
          scrolls[view.kind] = scroller()?.scrollTop ?? 0;
          const bankId = open.dataset.bbOpen!;
          rememberViewed(bankId);
          view = { kind: 'info', bankId, from: view };
          show('forward');
          scroller()?.scrollTo({ top: 0 });
          body.querySelector<HTMLElement>('.ex-back')?.focus({ preventScroll: true });
          return;
        }
        const card = target.closest<HTMLElement>('[data-bb-group]');
        if (card) {
          scrolls.home = scroller()?.scrollTop ?? 0;
          scrolls.group = 0;
          query = '';
          equipment = undefined;
          openList({ kind: 'group', group: card.dataset.bbGroup! }, 'forward');
          body.querySelector<HTMLElement>('.ex-back')?.focus({ preventScroll: true });
          return;
        }
        if (target.closest('[data-bb-back]')) {
          if (view.kind === 'info') {
            const from = view.bankId;
            openList(view.from, 'back');
            body.querySelector<HTMLElement>(`[data-bb-open="${CSS.escape(from)}"]`)?.focus({ preventScroll: true });
          } else if (view.kind === 'group') {
            // The sheet that comes back replaces this one without closing it: let go of the photos first.
            if (start) { photos?.disconnect(); start.back(); return; }
            const group = view.group;
            query = '';
            equipment = undefined;
            openList({ kind: 'home' }, 'back');
            body.querySelector<HTMLElement>(`[data-bb-group="${CSS.escape(group)}"]`)?.focus({ preventScroll: true });
          }
          return;
        }
        const chip = target.closest<HTMLElement>('[data-bb-equipment]');
        if (chip) {
          equipment = chip.dataset.bbEquipment || undefined;
          body.querySelectorAll<HTMLElement>('[data-bb-equipment]')
            .forEach((item) => item.setAttribute('aria-pressed', String(item === chip)));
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
