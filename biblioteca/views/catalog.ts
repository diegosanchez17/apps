// «Biblioteca»: search the catalogue of existing books, by name or only with filters, and everything already saved.
import { escapeHtml } from '../../shared/html';
import { anyBook, browseCatalog, isWanted, searchCatalog, type Found, type Wanted } from '../data/catalog';
import { applyFilters, distinct, isFiltered, noFilters } from '../data/filter';
import { GENRES } from '../data/genres';
import { allItems, findBook, getItem, sameBook, thisYear, withStatus } from '../data/library';
import { commit, getLibrary } from '../data/store';
import type { Item, Status } from '../data/types';
import { cover, coverImage } from '../ui/cover';
import { addFound, openBookForm, openPreview } from '../ui/forms';
import { icon } from '../ui/icons';
import { bookHref, clearButton, empty, findField, noMatches, numberText, pageHead, plural, select, shelf, statusText, wireFilters } from '../ui/parts';
import { openQuiz } from './recommend';
import type { View } from './view';

const TYPING_MS = 350;
const MIN_LETTERS = 2;

let query = '';
let state: 'idle' | 'loading' | 'done' | 'failed' = 'idle';
let wanted = anyBook();
let results: Found[] = [];
let next: number | null = null;   // The page «Ver más libros» would bring.
let abort: AbortController | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
let filters = noFilters('recent');

const rowText = (picture: string, title: string, facts: unknown[]): string =>
  `${picture}<span><strong>${escapeHtml(title)}</strong><span>${facts.filter(Boolean).map((fact) => escapeHtml(String(fact))).join(' · ')}</span></span>`;

// What is already saved and matches, at once and before the catalogue answers.
const MAX_OWN = 6;
const ownItems = (): Item[] => (isWanted(wanted) || !named() ? [] : applyFilters(allItems(getLibrary()), { ...noFilters('title'), text: query }).slice(0, MAX_OWN));

function ownRow(item: Item): string {
  const { book, entry } = item;
  return `<li><a class="result-main" href="${bookHref(book.id)}">${rowText(cover(item, true), book.title, [book.author, book.year, book.genre])}</a>
    <div class="result-actions"><span class="owned">${icon('check')}${statusText(item)}</span>
    ${entry.status === 'none' ? `<button type="button" class="btn btn-dark" data-action="want" data-id="${escapeHtml(book.id)}">Añadir a mi lista</button>` : ''}</div></li>`;
}

function resultRow(found: Found, index: number, own: Set<string>): string {
  const mine = findBook(getLibrary(), found);
  if (mine && own.has(mine.id)) return '';
  const known = mine && getItem(getLibrary(), mine.id);
  if (known) return ownRow(known);
  return `<li><button type="button" class="result-main" data-action="preview" data-index="${index}" data-focus="result-${index}">${rowText(coverImage(found.coverUrl, found.title, found.author), found.title, [found.author, found.year, found.genre, found.stars !== null && `${numberText(found.stars)}\u00a0de\u00a05`])}</button>
    <div class="result-actions">
      <button type="button" class="btn btn-dark" data-action="add" data-index="${index}" data-status="want">Añadir a mi lista</button>
      <button type="button" class="btn" data-action="add" data-index="${index}" data-status="read">Ya lo he leído</button>
    </div></li>`;
}

const byHand = `<button type="button" class="btn" data-action="by-hand">Añadir a mano</button>`;

const ownHtml = (): string => {
  const own = ownItems();
  return own.length ? `<ul class="results">${own.map(ownRow).join('')}</ul>` : '';
};

function resultsHtml(): string {
  const own = new Set(ownItems().map(({ book }) => book.id));
  if (state === 'loading' || state === 'idle') {
    return `<p class="sr" role="status">Buscando…</p><ul class="results is-loading" aria-hidden="true">${'<li><span class="result-main"><span class="bone bone-cover"></span><span><span class="bone"></span><span class="bone is-short"></span></span></span></li>'.repeat(6)}</ul>`;
  }
  if (state === 'failed') {
    return `<div class="empty"><h2>No se ha podido buscar</h2><p>${navigator.onLine === false ? 'No hay conexión. Puedes añadir el libro a mano.' : 'El catálogo no responde ahora mismo. Prueba otra vez o añade el libro a mano.'}</p>
      <p class="row"><button type="button" class="btn" data-action="retry">Buscar otra vez</button>${byHand}</p></div>`;
  }
  if (!results.length && isWanted(wanted)) {
    return `<div class="empty"><h2>Ningún libro con esos filtros</h2><p>Prueba a quitar alguno.</p><button type="button" class="btn" data-action="any-book">Quitar filtros</button></div>`;
  }
  if (!results.length) {
    return `<div class="empty"><h2>No aparece en el catálogo</h2><p>Revisa el título o prueba con el autor. Si no está, puedes añadirlo tú.</p><p>${byHand}</p></div>`;
  }
  return `<p class="sr" role="status">${plural(results.length, 'resultado', 'resultados')}</p>
    ${isWanted(wanted) ? '<p class="before-results"><button type="button" class="link" data-action="any-book">Quitar filtros</button></p>' : ''}
    <ul class="results">${results.map((found, index) => resultRow(found, index, own)).join('')}</ul>${afterResults()}`;
}

const afterResults = (): string => `<div class="after-results">${next ? '<button type="button" class="btn" data-action="more" data-focus="more">Ver más libros</button>' : ''}
  <p>¿No es ninguno de estos? <button type="button" class="link" data-action="by-hand">Añádelo a mano</button></p></div>`;

// First published. The last years one by one; before, in longer stretches.
function yearOptions(): [string, string][] {
  const now = thisYear();
  const decade = Math.floor(now / 10) * 10;
  const recent = Array.from({ length: 3 }, (_, i): [string, string] => [`${now - i}-${now - i}`, String(now - i)]);
  const decades = [0, 1, 2].map((i): [string, string] => { const from = decade - i * 10; const to = Math.min(now, from + 9); return [`${from}-${to}`, `${from} a ${to}`]; });
  return [['', 'Año'], ...recent, ...decades, [`1950-${decade - 21}`, `1950 a ${decade - 21}`], ['1900-1949', '1900 a 1949'], ['-1899', 'Antes de 1900']];
}

const catalogFilters = (): string => `<form class="filters catalog-filters" aria-label="Filtrar todos los libros">
  ${select('genre', 'Género', wanted.genre, [['', 'Género'], ...GENRES.map((name): [string, string] => [name, name])])}
  <label class="pick is-text ${wanted.author ? 'is-on' : ''}"><span class="sr">Autor</span>
    <input name="author" list="authors" value="${escapeHtml(wanted.author)}" placeholder="Autor" autocomplete="off" enterkeyhint="search" data-focus="wanted-author" />${clearButton}</label>
  <datalist id="authors">${distinct(allItems(getLibrary()).map(({ book }) => book.author)).map((name) => `<option value="${escapeHtml(name)}"></option>`).join('')}</datalist>
  ${select('year', 'Año de publicación', wanted.year, yearOptions())}
  ${select('rating', 'Valoración de los lectores', wanted.rating, [['', 'Valoración'], ['4.5', '4,5 o más'], ['4', '4 o más'], ['3.5', '3,5 o más'], ['3', '3 o más']])}
  ${select('sort', 'Ordenar', wanted.sort, [['', 'Orden'], ['readinglog', 'Orden: más leídos'], ['rating', 'Orden: mejor valorados'], ['new', 'Orden: más nuevos']])}
</form>`;

function mineHtml(): string {
  const items = allItems(getLibrary());
  if (!items.length) return empty('Aquí irán tus libros', 'Busca uno arriba o añádelo a mano si no aparece en el catálogo.');
  const list = applyFilters(items, filters);
  return `<div class="list">${listHtml(list)}</div>`;
}

const listHtml = (list: Item[]): string => (list.length
  ? shelf(list, { eager: 8, detail: (item) => `<p class="cell-detail">${statusText(item)}</p>` })
  : noMatches);

const named = (): boolean => query.trim().length >= MIN_LETTERS;
const searching = (): boolean => named() || isWanted(wanted);

export function catalog(): View {
  let root: HTMLElement;
  const paint = (): void => {
    paintOwn();
    root.querySelector('.from-catalog')!.innerHTML = searching() ? resultsHtml() : '';
  };
  const paintOwn = (): void => {
    root.querySelector('.from-mine')!.innerHTML = searching() ? ownHtml() : '';
    root.querySelector<HTMLElement>('.mine')!.hidden = searching();
  };
  const search = async (): Promise<void> => {
    abort?.abort();
    const mine = abort = new AbortController();
    state = 'loading';
    next = null;
    paint();
    const signal = AbortSignal.any([mine.signal, AbortSignal.timeout(20_000)]);
    try {
      const page = isWanted(wanted) ? await browseCatalog(named() ? query : '', wanted, 1, signal) : {
        next: null,
        found: await searchCatalog(query.trim(), signal, (early) => {
          if (mine.signal.aborted) return;
          results = early;
          state = 'done';
          if (root.isConnected && root.querySelector('.from-catalog')) paint();
        }),
      };
      if (mine.signal.aborted) return;
      results = page.found;
      next = page.next;
      state = 'done';
    } catch {
      if (mine.signal.aborted) return;
      state = 'failed';
    }
    // The answer may arrive after moving to another screen.
    if (root.isConnected && root.querySelector('.from-catalog')) paint();
  };
  // Adds the next page below what is already there, which does not move.
  const more = async (button: HTMLButtonElement): Promise<void> => {
    if (!next || !abort || button.disabled) return;
    const mine = abort;
    button.disabled = true;
    button.textContent = 'Buscando…';
    try {
      const page = await browseCatalog(named() ? query : '', wanted, next, AbortSignal.any([mine.signal, AbortSignal.timeout(20_000)]));
      if (mine.signal.aborted) return;
      const from = results.length;
      results = [...results, ...page.found.filter((found) => !results.some((other) => sameBook(other, found)))];
      next = page.next;
      const list = root.isConnected && root.querySelector('.from-catalog .results');
      if (!list) return;
      list.insertAdjacentHTML('beforeend', results.slice(from).map((found, index) => resultRow(found, from + index, new Set())).join(''));
      root.querySelector('.after-results')!.outerHTML = afterResults();
      list.children[from]?.querySelector<HTMLElement>('.result-main')?.focus({ preventScroll: true });
    } catch {
      if (mine.signal.aborted) return;
      button.disabled = false;
      button.textContent = 'No ha respondido. Probar otra vez';
    }
  };
  // Something written or a filter has changed. `wait` while typing.
  const changed = (wait: boolean): void => {
    clearTimeout(timer);
    if (!searching()) { abort?.abort(); state = 'idle'; results = []; next = null; paint(); return; }
    if (state === 'idle') paint();
    else paintOwn();
    if (wait) timer = setTimeout(() => void search(), TYPING_MS);
    else void search();
  };
  return {
    title: 'Biblioteca',
    html() {
      const items = allItems(getLibrary());
      return `${pageHead('Biblioteca', '', `${byHand}<button type="button" class="btn btn-dark" data-action="quiz" data-focus="quiz">No sé qué leer</button>`)}
        <form class="catalog-search" role="search"><label><span class="sr">Buscar un libro en el catálogo</span>${icon('search')}
          <input type="search" name="q" value="${escapeHtml(query)}" placeholder="Busca un libro por título o autor" autocomplete="off" enterkeyhint="search" data-focus="catalog" />${clearButton}</label></form>
        ${catalogFilters()}
        <section class="found" aria-label="Resultados"><div class="from-mine">${searching() ? ownHtml() : ''}</div><div class="from-catalog">${searching() ? resultsHtml() : ''}</div></section>
        <section class="mine" ${searching() ? 'hidden' : ''}>
          ${items.length ? `<div class="block-head"><h2>En tu biblioteca</h2><p class="page-note">${plural(items.length, 'libro', 'libros')}</p></div><form class="filters" role="search">${findField(filters, 'Buscar entre mis libros')}</form>` : ''}
          ${mineHtml()}</section>`;
    },
    mount(element) {
      root = element;
      const input = root.querySelector<HTMLInputElement>('.catalog-search input')!;
      input.addEventListener('input', () => {
        query = input.value;
        changed(true);
      });
      const form = root.querySelector<HTMLFormElement>('.catalog-filters')!;
      form.addEventListener('input', (event) => {
        const field = event.target as HTMLInputElement | HTMLSelectElement;
        wanted = { ...wanted, [field.name as keyof Wanted]: field.value };
        field.closest('.pick')!.classList.toggle('is-on', !!field.value && field.name !== 'sort');
        changed(field.name === 'author');
      });
      form.addEventListener('submit', (event) => { event.preventDefault(); if (searching()) changed(false); });
      root.querySelector('.catalog-search')!.addEventListener('submit', (event) => {
        event.preventDefault();
        clearTimeout(timer);
        if (searching()) void search();
      });
      wireFilters(root.querySelector('.mine')!, filters, () => { root.querySelector('.list')!.innerHTML = listHtml(applyFilters(allItems(getLibrary()), filters)); });
      // Nothing to look at yet: straight to typing. Phones would open the keyboard over the screen.
      if (matchMedia('(pointer: fine)').matches && !searching() && !isFiltered(filters) && !root.contains(document.activeElement)) setTimeout(() => { if (input.isConnected && (document.activeElement === document.body || document.activeElement?.tagName === 'H1')) input.focus({ preventScroll: true }); });
    },
    actions: {
      add: (target) => addFound(results[Number(target.dataset.index)], target.dataset.status as Status),
      want: (target) => {
        const item = getItem(getLibrary(), target.dataset.id!);
        if (item) commit({ entries: [withStatus(getLibrary(), item.entry, 'want')] });
      },
      more: (target) => void more(target as HTMLButtonElement),
      'any-book': () => {
        wanted = anyBook();
        changed(false);
        document.dispatchEvent(new Event('biblioteca:redraw'));
        root.querySelector<HTMLElement>('.catalog-filters select')?.focus({ preventScroll: true });
      },
      preview: (target) => openPreview(results[Number(target.dataset.index)]),
      quiz: openQuiz,
      retry: () => void search(),
      'by-hand': () => openBookForm({ title: searching() && !results.length ? query.trim() : '' }),
      'clear-filters': () => { filters = noFilters(filters.sort); document.dispatchEvent(new Event('biblioteca:redraw')); },
    },
  };
}
