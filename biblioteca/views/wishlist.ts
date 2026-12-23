// «Quiero leer»: the order is the priority, and it changes by dragging. Each book has a button to start it and another for
// when it is already read.
import Sortable from 'sortablejs';
import { showToast } from '../../shared/toast';
import { getItem, moveWant, wantItems, withStatus } from '../data/library';
import { commit, getLibrary } from '../data/store';
import { openBookForm } from '../ui/forms';
import { iconButton } from '../ui/icons';
import { bookHref, empty, pageHead, plural, shelf } from '../ui/parts';
import type { View } from './view';

function start(id: string): void {
  const item = getItem(getLibrary(), id);
  if (!item) return;
  commit({ entries: [withStatus(getLibrary(), item.entry, 'reading')] });
  showToast('Leyendo ahora', item.book.title, { action: { label: 'Ver ficha', onClick: () => { location.hash = bookHref(id); } } });
}

function finish(id: string): void {
  const lib = getLibrary();
  const item = getItem(lib, id);
  if (!item) return;
  commit({ entries: [withStatus(lib, item.entry, 'read')] });
  showToast('Marcado como leído', item.book.title, { action: { label: 'Valorar', onClick: () => { location.hash = bookHref(id); } } });
}

export const wishlist = (): View => ({
  title: 'Quiero leer',
  html() {
    const items = wantItems(getLibrary());
    const add = '<button type="button" class="btn" data-action="by-hand">Añadir a mano</button><a class="btn btn-dark" href="#/biblioteca">Buscar un libro</a>';
    if (!items.length) return pageHead('Quiero leer') + empty('Nada pendiente', 'Guarda aquí los libros que te recomienden para no olvidarlos.', `<p class="row">${add}</p>`);
    return `${pageHead('Quiero leer', plural(items.length, 'libro', 'libros'), add)}
      <div class="wish">${shelf(items, {
        eager: 8,
        actions: ({ book }) => `<div class="cell-actions">${iconButton('glasses', 'Lo estoy leyendo', `data-action="start" data-id="${book.id}"`)}${iconButton('check', 'Ya lo he leído', `data-action="done" data-id="${book.id}"`)}</div>`,
      })}</div>`;
  },
  mount(root) {
    const list = root.querySelector<HTMLElement>('.wish .shelf');
    if (!list || list.children.length < 2) return;
    list.addEventListener('dragstart', (event) => event.preventDefault());
    // Touch waits a little, so scrolling over the covers still scrolls.
    Sortable.create(list, {
      animation: 180, easing: 'cubic-bezier(0.23, 1, 0.32, 1)', delay: 220, delayOnTouchOnly: true, touchStartThreshold: 5,
      // Its own drag instead of the browser's, which would drag the link and its address.
      forceFallback: true, fallbackTolerance: 6,
      filter: '.cell-actions', preventOnFilter: false, ghostClass: 'is-ghost', chosenClass: 'is-chosen',
      onEnd: ({ item, newIndex, oldIndex }) => {
        if (newIndex === undefined || newIndex === oldIndex) return;
        commit({ entries: moveWant(getLibrary(), item.dataset.id!, newIndex) });
      },
    });
  },
  actions: {
    start: (target) => start(target.dataset.id!),
    done: (target) => finish(target.dataset.id!),
    'by-hand': () => openBookForm({ status: 'want' }),
  },
});
