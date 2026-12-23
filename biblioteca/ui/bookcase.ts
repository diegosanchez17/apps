// Inicio's bookcase: bays with a title, and in them books facing out or showing their spine.
import { escapeHtml } from '../../shared/html';
import type { Item } from '../data/types';
import { clothOf, cover, hashOf } from './cover';
import { bookHref } from './parts';
import { spineSrc } from './spines';

export interface Bay { title: string; link?: [href: string, text: string]; books: string; className?: string }

export const bay = ({ title, link, books, className = '' }: Bay): string => `
  <section class="bay ${className}"><header class="bay-head"><h2>${title}</h2>${link ? `<a class="link" href="${link[0]}">${link[1]}</a>` : ''}</header>
    <ul class="rack">${books}</ul></section>`;

const nameOf = ({ book }: Item): string => escapeHtml(`${book.title}, ${book.author}`);

export const facing = (item: Item, eager = false, extra = ''): string => `<li class="facing" data-id="${escapeHtml(item.book.id)}">
  <a href="${bookHref(item.book.id)}" aria-label="${nameOf(item)}" title="${nameOf(item)}">${cover(item, eager)}</a>${extra}</li>`;

const MAX_TITLE = 42;
// Room a title takes along the spine; Chinese or Japanese characters are twice as wide.
const roomOf = (text: string): number => [...text].reduce((sum, char) => sum + (char > '\u2e80' ? 2 : 1), 0);
const shorten = (title: string): string => (title.length <= MAX_TITLE ? title : `${title.slice(0, MAX_TITLE).replace(/\s+\S*$/, '')}…`);

// Thickness, height and lettering come from the title, so a book is always the same one on the shelf. Its colours
// come from the cover (paintSpines); without a cover it is bound in cloth. `before` is a card that must not be left
// alone at the end of a row.
export function spine(item: Item, before = ''): string {
  const { id, title, author } = item.book;
  const text = shorten(title);
  const hash = hashOf(`${title}/${author}`);
  const room = roomOf(text);
  const lines = room <= 14 ? 1 : room <= 26 ? 2 : 3;
  const letters = ['light', 'bold', room <= 11 ? 'caps' : 'light'][(hash >>> 9) % 3];
  const width = 25 + lines * 16 + (hash % 4) * 2;
  const height = 82 + ((hash >>> 4) % 5) * 4;
  const src = spineSrc(item);
  return `<li class="spine-slot" data-id="${escapeHtml(id)}">${before}<a class="spine in-${letters}" href="${bookHref(id)}" aria-label="${nameOf(item)}" title="${nameOf(item)}"
    ${src ? `data-spine="${escapeHtml(src)}"` : ''} style="--cloth:${clothOf(title)};width:${width}px;height:${height}%"><span><b>${escapeHtml(text)}</b><small>${escapeHtml(author)}</small></span></a></li>`;
}

// A card between the books, as in a library: here starts another year.
export const divider = (label: string, href: string): string => `<a class="divider" href="${href}">${label}</a>`;
