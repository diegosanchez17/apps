import { escapeHtml } from '../../shared/html';
import { allItems, favoriteItems, getItem, readingItems, readInYear, thisYear, wantItems, withStatus } from '../data/library';
import { commit, getLibrary } from '../data/store';
import type { Item } from '../data/types';
import { bay, divider, facing, spine } from '../ui/bookcase';
import { icon, iconButton } from '../ui/icons';
import { bookHref } from '../ui/parts';
import { paintSpines } from '../ui/spines';
import type { View } from './view';

const MAX_FACING = 8;   // Two shelves of four on a phone.
const MAX_PICKS = 4;
const FIRST_YEAR = 2027;  // The shelf was made ready for 2027 before the year began.

// This year's books, all of them, after the card with the year. On 1 January it starts again.
function yearSpines(items: Item[], year: number): string {
  const card = divider(String(year), `#/leidos${items.length ? `/${year}` : ''}`);
  if (!items.length) return `<li class="spine-slot">${card}</li><li class="bare">Aquí irán los libros que leas en ${year}.</li>`;
  return items.map((item, index) => spine(item, index ? '' : card)).join('');
}

// Nothing being read: the place is kept, and one of the waiting books can take it with a click.
function freePlace(want: Item[]): string {
  return `<section class="on-top is-free"><a class="place" href="#/biblioteca" aria-label="Buscar el libro que estás leyendo">${icon('plus')}</a>
    <div class="now"><h2>¿Qué estás leyendo?</h2>
      ${want.length ? `<p>Elige uno de tu lista o <a href="#/biblioteca">busca otro</a>.</p><ul class="picks">${want.slice(0, MAX_PICKS).map(({ book }) => `
        <li><button type="button" class="start" data-action="start" data-id="${escapeHtml(book.id)}">${escapeHtml(book.title)}</button></li>`).join('')}</ul>`
    : '<p><a href="#/biblioteca">Búscalo</a> y márcalo como «Leyendo».</p>'}</div></section>`;
}

// What is being read stands on top of the bookcase.
function onTop(items: Item[], want: Item[]): string {
  if (!items.length) return freePlace(want);
  return `<section class="on-top ${items.length === 1 ? 'is-one' : ''}"><h2 class="sr">Leyendo ahora</h2><ul>${items.slice(0, 5).map((item) => {
    const id = escapeHtml(item.book.id);
    return facing(item, true, `<div class="now"><p>Leyendo ahora</p><strong>${escapeHtml(item.book.title)}</strong><span>${escapeHtml(item.book.author)}</span>
      ${iconButton('check', `He terminado ${escapeHtml(item.book.title)}`, `data-action="finish" data-id="${id}"`)}</div>`);
  }).join('')}</ul></section>`;
}

function homeHtml(): string {
  const lib = getLibrary();
  const items = allItems(lib);
  if (!items.length) {
    return `<section class="hello"><h1 tabindex="-1">Tu estantería está <mark>vacía</mark></h1>
      <p class="lead">Busca el último libro que has leído y ponlo en la balda. Luego podrás valorarlo, escribir qué te pareció y copiar tus frases favoritas.</p>
      <a class="btn btn-dark" href="#/biblioteca">Buscar mi primer libro</a></section>`;
  }
  const year = Math.max(thisYear(), FIRST_YEAR);
  const want = wantItems(lib);
  const best = favoriteItems(lib).sort((a, b) => (b.entry.rating ?? 0) - (a.entry.rating ?? 0) || b.entry.updatedAt - a.entry.updatedAt);
  const more = (count: number, max: number, text: string): string => (count > max ? `Ver los ${count}` : text);
  const nothing = (text: string): string => `<li class="bare">${text}</li>`;
  return `<h1 class="sr" tabindex="-1">Inicio</h1>${onTop(readingItems(lib), want)}
    <div class="bookcase">
      ${bay({ title: 'Quiero leer', className: 'is-small', link: ['#/quiero-leer', more(want.length, MAX_FACING, 'Ver la lista')], books: want.slice(0, MAX_FACING).map((item) => facing(item, true)).join('') || nothing('Aquí esperan los libros que quieras leer.') })}
      ${bay({ title: 'Leídos', className: 'is-spines', link: ['#/leidos', 'Ver todos'], books: yearSpines(readInYear(lib, year), year) })}
      ${bay({ title: 'Mis favoritos', className: 'is-small', link: ['#/favoritos', more(best.length, MAX_FACING, 'Ver favoritos')], books: best.slice(0, MAX_FACING).map((item) => facing(item)).join('') || nothing('Los libros con cinco estrellas vienen solos a esta balda.') })}
    </div>`;
}

export const home = (): View => ({
  title: 'Inicio',
  // Phones have no room for the backup in the bottom bar.
  html: () => iconButton('download', 'Copia de seguridad', 'data-action="backup"', 'home-backup') + homeHtml(),
  mount: paintSpines,
  actions: {
    start: (target) => {
      const item = getItem(getLibrary(), target.dataset.id!);
      if (!item) return;
      commit({ entries: [withStatus(getLibrary(), item.entry, 'reading')] });
      document.querySelector<HTMLElement>('.on-top a')?.focus({ preventScroll: true });
    },
    finish: (target) => {
      const item = getItem(getLibrary(), target.dataset.id!);
      if (!item) return;
      commit({ entries: [withStatus(getLibrary(), item.entry, 'read')] });
      location.hash = bookHref(item.book.id);
    },
  },
});

