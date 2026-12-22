// «Leídos»: one shelf per year.
import { applyFilters, groupByYear, isFiltered, noFilters } from '../data/filter';
import { readItems } from '../data/library';
import { getLibrary } from '../data/store';
import type { Item } from '../data/types';
import { openBookForm } from '../ui/forms';
import { empty, filterBar, noMatches, pageHead, plural, ratingLine, shelf, wireFilters } from '../ui/parts';
import type { View } from './view';

let filters = noFilters('year');

const yearName = (year: number | null): string => (year === null ? 'Sin año' : String(year));

function listHtml(items: Item[]): string {
  const list = applyFilters(items, filters);
  if (!list.length) return noMatches;
  if (filters.sort !== 'year') return shelf(list, { eager: 8, detail: ratingLine });
  return groupByYear(list).map(({ year, items: group }, index) => `
    <section class="year"><h2>${yearName(year)}<span>${plural(group.length, 'libro', 'libros')}</span></h2>${shelf(group, { eager: index ? 0 : 8, detail: ratingLine })}</section>`).join('');
}

function yearTabs(items: Item[]): string {
  const years = groupByYear(items);
  if (years.length < 2) return '';
  const tab = (value: string, label: string): string => `<a href="#/leidos${value ? `/${value}` : ''}" ${filters.year === value ? 'aria-current="true"' : ''}>${label}</a>`;
  return `<nav class="tabs" aria-label="Año de lectura">${tab('', 'Todos')}${years.map(({ year }) => tab(year === null ? 'none' : String(year), yearName(year))).join('')}</nav>`;
}

export function read(year: string): View {
  filters.year = /^(\d{1,4}|none)$/.test(year) ? year : '';
  return {
    title: 'Leídos',
    html() {
      const items = readItems(getLibrary());
      const add = '<button type="button" class="btn" data-action="by-hand">Añadir a mano</button><a class="btn btn-dark" href="#/biblioteca">Buscar un libro</a>';
      if (!items.length) return pageHead('Leídos') + empty('cerrado', 'Todavía no hay lecturas', 'Cuando marques un libro como leído aparecerá aquí, en la balda de su año.', `<p class="row">${add}</p>`);
      return `${pageHead('Leídos', plural(items.length, 'libro', 'libros'), add)}${yearTabs(items)}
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
