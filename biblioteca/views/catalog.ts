// «Biblioteca»: search the catalogue of existing books, and everything already saved, read or not.
import { escapeHtml } from '../../shared/html';
import { searchCatalog, type Found } from '../data/catalog';
import { applyFilters, isFiltered, noFilters } from '../data/filter';
import { allItems, findBook, getItem } from '../data/library';
import { getLibrary } from '../data/store';
import type { Item, Status } from '../data/types';
import { coverImage } from '../ui/cover';
import { addFound, openBookForm, openPreview } from '../ui/forms';
import { icon } from '../ui/icons';
import { bookHref, empty, filterBar, noMatches, pageHead, plural, shelf, STATUS_LABEL, wireFilters } from '../ui/parts';
import type { View } from './view';

const TYPING_MS = 350;
const MIN_LETTERS = 2;

let query = '';
let state: 'idle' | 'loading' | 'done' | 'failed' = 'idle';
let results: Found[] = [];
let abort: AbortController | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
let filters = noFilters('recent');

const statusText = ({ entry }: Item): string =>
  (entry.status === 'read' && entry.yearRead !== null ? `Leído en ${entry.yearRead}` : entry.status === 'want' ? 'En «Quiero leer»' : STATUS_LABEL[entry.status]);

function resultRow(found: Found, index: number): string {
  const mine = findBook(getLibrary(), found);
  const facts = [found.author, found.year, found.genre].filter(Boolean).map((fact) => escapeHtml(String(fact))).join(' · ');
  const text = `${coverImage(found.coverUrl, found.title, found.author)}<span><strong>${escapeHtml(found.title)}</strong><span>${facts}</span></span>`;
  const known = mine && getItem(getLibrary(), mine.id);
  if (known) {
    return `<li><a class="result-main" href="${bookHref(known.book.id)}">${text}</a>
      <div class="result-actions"><span class="owned">${icon('check')}${statusText(known)}</span>
      ${known.entry.status === 'none' ? `<button type="button" class="btn" data-action="add" data-index="${index}" data-status="want">Añadir a mi lista</button>` : ''}</div></li>`;
  }
  return `<li><button type="button" class="result-main" data-action="preview" data-index="${index}" data-focus="result-${index}">${text}</button>
    <div class="result-actions">
      <button type="button" class="btn" data-action="add" data-index="${index}" data-status="want">Añadir a mi lista</button>
      <button type="button" class="btn" data-action="add" data-index="${index}" data-status="read">Ya lo he leído</button>
    </div></li>`;
}

const byHand = `<button type="button" class="btn" data-action="by-hand">Añadir a mano</button>`;

function resultsHtml(): string {
  if (state === 'loading') {
    return `<p class="sr" role="status">Buscando…</p><ul class="results is-loading" aria-hidden="true">${'<li><span class="result-main"><span class="bone bone-cover"></span><span><span class="bone"></span><span class="bone is-short"></span></span></span></li>'.repeat(6)}</ul>`;
  }
  if (state === 'failed') {
    return `<div class="empty is-small"><h2>No se ha podido buscar</h2><p>${navigator.onLine === false ? 'No hay conexión. Puedes añadir el libro a mano.' : 'El catálogo no responde ahora mismo. Prueba otra vez o añade el libro a mano.'}</p>
      <p class="row"><button type="button" class="btn" data-action="retry">Buscar otra vez</button>${byHand}</p></div>`;
  }
  if (!results.length) {
    return `<div class="empty is-small"><h2>No aparece en el catálogo</h2><p>Revisa el título o prueba con el autor. Si no está, puedes añadirlo tú.</p><p>${byHand}</p></div>`;
  }
  return `<p class="sr" role="status">${plural(results.length, 'resultado', 'resultados')}</p><ul class="results">${results.map(resultRow).join('')}</ul>
    <p class="after-results">¿No es ninguno de estos? <button type="button" class="link" data-action="by-hand">Añádelo a mano</button></p>`;
}

function mineHtml(): string {
  const items = allItems(getLibrary());
  if (!items.length) return empty('abierto', 'Aquí irán tus libros', 'Busca uno arriba o añádelo a mano si no aparece en el catálogo.');
  const list = applyFilters(items, filters);
  return `<div class="list">${listHtml(list)}</div>`;
}

const listHtml = (list: Item[]): string => (list.length
  ? shelf(list, { eager: 8, detail: (item) => `<p class="cell-detail">${statusText(item)}</p>` })
  : noMatches);

const searching = (): boolean => query.trim().length >= MIN_LETTERS;

export function catalog(): View {
  let root: HTMLElement;
  const paint = (): void => {
    root.querySelector('.found')!.innerHTML = searching() ? resultsHtml() : '';
    root.querySelector<HTMLElement>('.mine')!.hidden = searching();
  };
  const search = async (): Promise<void> => {
    abort?.abort();
    const mine = abort = new AbortController();
    state = 'loading';
    paint();
    try {
      const found = await searchCatalog(query.trim(), AbortSignal.any([mine.signal, AbortSignal.timeout(20_000)]));
      if (mine.signal.aborted) return;
      results = found;
      state = 'done';
    } catch {
      if (mine.signal.aborted) return;
      state = 'failed';
    }
    // The answer may arrive after moving to another screen.
    if (root.isConnected && root.querySelector('.found')) paint();
  };
  return {
    title: 'Biblioteca',
    html() {
      const items = allItems(getLibrary());
      return `${pageHead('Biblioteca', '', byHand)}
        <form class="catalog-search" role="search"><label><span class="sr">Buscar un libro en el catálogo</span>${icon('search')}
          <input type="search" name="q" value="${escapeHtml(query)}" placeholder="Busca un libro por título o autor" autocomplete="off" enterkeyhint="search" data-focus="catalog" /></label></form>
        <section class="found" aria-label="Resultados del catálogo">${searching() ? resultsHtml() : ''}</section>
        <section class="mine" ${searching() ? 'hidden' : ''}>
          ${items.length ? `<div class="block-head"><h2>En tu biblioteca</h2><p class="page-note">${plural(items.length, 'libro', 'libros')}</p></div>${filterBar(items, filters, { sorts: ['recent', 'title', 'author', 'genre', 'rating', 'year'], status: true, year: true })}` : ''}
          ${mineHtml()}</section>`;
    },
    mount(element) {
      root = element;
      const input = root.querySelector<HTMLInputElement>('.catalog-search input')!;
      input.addEventListener('input', () => {
        query = input.value;
        clearTimeout(timer);
        if (!searching()) { abort?.abort(); state = 'idle'; results = []; paint(); return; }
        timer = setTimeout(() => void search(), TYPING_MS);
      });
      root.querySelector('.catalog-search')!.addEventListener('submit', (event) => {
        event.preventDefault();
        clearTimeout(timer);
        if (searching()) void search();
      });
      wireFilters(root, filters, () => { root.querySelector('.list')!.innerHTML = listHtml(applyFilters(allItems(getLibrary()), filters)); });
      // Nothing to look at yet: straight to typing. Phones would open the keyboard over the screen.
      if (matchMedia('(pointer: fine)').matches && !searching() && !isFiltered(filters) && !root.contains(document.activeElement)) setTimeout(() => { if (input.isConnected && (document.activeElement === document.body || document.activeElement?.tagName === 'H1')) input.focus({ preventScroll: true }); });
    },
    actions: {
      add: (target) => addFound(results[Number(target.dataset.index)], target.dataset.status as Status),
      preview: (target) => openPreview(results[Number(target.dataset.index)]),
      retry: () => void search(),
      'by-hand': () => openBookForm({ title: searching() && !results.length ? query.trim() : '' }),
      'clear-filters': () => { filters = noFilters(filters.sort); document.dispatchEvent(new Event('biblioteca:redraw')); },
    },
  };
}
