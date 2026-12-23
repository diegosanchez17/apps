// «Leídos»: one shelf per year, and a place with the quotes of every book.
import { escapeHtml } from '../../shared/html';
import { applyFilters, groupByYear, isFiltered, noFilters } from '../data/filter';
import { quotesByBook, readItems, type BookQuotes } from '../data/library';
import { getLibrary } from '../data/store';
import type { Item } from '../data/types';
import { cover } from '../ui/cover';
import { openBookForm } from '../ui/forms';
import { bookHref, empty, filterBar, noMatches, pageHead, plural, quoteFigure, ratingLine, shelf, wireFilters } from '../ui/parts';
import type { View } from './view';

const QUOTES = 'frases';
let filters = noFilters('year');

const yearName = (year: number | null): string => (year === null ? 'Sin año' : String(year));

function listHtml(items: Item[]): string {
  const list = applyFilters(items, filters);
  if (!list.length) return noMatches;
  if (filters.sort !== 'year') return shelf(list, { eager: 8, detail: ratingLine });
  return groupByYear(list).map(({ year, items: group }, index) => `
    <section class="year"><h2>${yearName(year)}<span>${plural(group.length, 'libro', 'libros')}</span></h2>${shelf(group, { eager: index ? 0 : 8, detail: ratingLine })}</section>`).join('');
}

function tabs(items: Item[], current: string): string {
  const years = groupByYear(items);
  const tab = (value: string, label: string): string => `<a href="#/leidos${value ? `/${value}` : ''}" ${current === value ? 'aria-current="true"' : ''}>${label}</a>`;
  return `<nav class="tabs" aria-label="Apartados de Leídos">${tab('', 'Todos')}${years.length > 1 ? years.map(({ year }) => tab(year === null ? 'none' : String(year), yearName(year))).join('') : ''}${tab(QUOTES, 'Frases')}</nav>`;
}

const quotesOf = ({ item, quotes }: BookQuotes): string => {
  const { id, title, author } = item.book;
  return `<section class="said" data-id="${escapeHtml(id)}">
    <a class="said-book" href="${bookHref(id)}">${cover(item)}<span><strong>${escapeHtml(title)}</strong><span>${escapeHtml(author)}</span></span></a>
    <ul>${quotes.map((quote) => `<li>${quoteFigure(quote)}</li>`).join('')}</ul></section>`;
};

function quotesView(): View {
  return {
    title: 'Frases',
    html() {
      const groups = quotesByBook(getLibrary());
      const count = groups.reduce((sum, { quotes }) => sum + quotes.length, 0);
      return `${pageHead('Leídos', count ? plural(count, 'frase', 'frases') : '')}${tabs(readItems(getLibrary()), QUOTES)}
        ${count ? groups.map(quotesOf).join('') : empty('Todavía no hay frases', 'Abre la ficha de un libro y pulsa «Añadir frase». Aquí se juntarán las de todos.')}`;
    },
  };
}

export function read(year: string): View {
  if (year === QUOTES) return quotesView();
  filters.year = /^(\d{1,4}|none)$/.test(year) ? year : '';
  return {
    title: 'Leídos',
    html() {
      const items = readItems(getLibrary());
      const add = '<button type="button" class="btn" data-action="by-hand">Añadir a mano</button><a class="btn btn-dark" href="#/biblioteca">Buscar un libro</a>';
      if (!items.length) return pageHead('Leídos') + tabs(items, '') + empty('Todavía no hay lecturas', 'Cuando marques un libro como leído aparecerá aquí, en la balda de su año.', `<p class="row">${add}</p>`);
      return `${pageHead('Leídos', plural(items.length, 'libro', 'libros'), add)}${tabs(items, filters.year)}
        ${filterBar(items, filters, { sorts: ['year', 'title', 'author', 'genre', 'rating'] })}<div class="list">${listHtml(items)}</div>`;
    },
    mount(root) {
      wireFilters(root, filters, () => { root.querySelector('.list')!.innerHTML = listHtml(readItems(getLibrary())); });
    },
    actions: {
      'by-hand': () => openBookForm({ status: 'read' }),
      'clear-filters': () => {
        const filtered = isFiltered({ ...filters, year: '' });
        filters = { ...noFilters(filters.sort), year: filtered ? filters.year : '' };
        if (!filtered) location.hash = '#/leidos';
        else document.dispatchEvent(new Event('biblioteca:redraw'));
      },
    },
  };
}
