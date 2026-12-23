import { applyFilters, noFilters } from '../data/filter';
import { favoriteItems, getItem, toggleFavorite } from '../data/library';
import { commit, getLibrary } from '../data/store';
import type { Item } from '../data/types';
import { showToast } from '../../shared/toast';
import { iconButton } from '../ui/icons';
import { empty, filterBar, noMatches, pageHead, plural, shelf, stars, wireFilters } from '../ui/parts';
import { openTones, toneButton, toneStyle } from '../ui/tones';
import type { View } from './view';

let filters = noFilters('rating');

const listHtml = (items: Item[]): string => {
  const list = applyFilters(items, filters);
  return list.length ? shelf(list, {
    className: 'arches', style: toneStyle, eager: 8,
    detail: ({ entry }) => `<p class="cell-detail">${entry.rating === null ? 'Sin valorar' : stars(entry.rating)}</p>`,
    actions: (item) => `<div class="cell-actions">${iconButton('heart', 'Quitar de favoritos', `data-action="unfavorite" data-id="${item.book.id}" data-focus="fav-${item.book.id}"`, 'is-on')}${toneButton(item)}</div>`,
  }) : noMatches;
};

export const favorites = (): View => ({
  title: 'Mis favoritos',
  html() {
    const items = favoriteItems(getLibrary());
    if (!items.length) return pageHead('Mis favoritos') + empty('Tus mejores lecturas', 'Los libros con 5 estrellas llegan aquí solos. También puedes marcar cualquier otro con el corazón de su ficha.');
    return `${pageHead('Mis favoritos', plural(items.length, 'libro', 'libros'))}
      ${items.length > 4 ? filterBar(items, filters, { sorts: ['rating', 'title', 'author', 'genre', 'year'] }) : ''}<div class="list">${listHtml(items)}</div>`;
  },
  mount(root) {
    if (!root.querySelector('.filters')) filters = noFilters(filters.sort);
    wireFilters(root, filters, () => { root.querySelector('.list')!.innerHTML = listHtml(favoriteItems(getLibrary())); });
  },
  actions: {
    tone: openTones,
    unfavorite: (target) => {
      const item = getItem(getLibrary(), target.dataset.id!);
      if (!item) return;
      commit({ entries: [toggleFavorite(item.entry)] });
      showToast('Fuera de favoritos', item.book.title, {
        action: { label: 'Deshacer', onClick: () => { const now = getItem(getLibrary(), item.book.id); if (now) commit({ entries: [toggleFavorite(now.entry)] }); } },
      });
    },
    'clear-filters': () => { filters = noFilters(filters.sort); document.dispatchEvent(new Event('biblioteca:redraw')); },
  },
});
