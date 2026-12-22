// A book's cover: mine if I chose one, else the catalogue's, else a cloth binding with its title.
import { escapeHtml } from '../../shared/html';
import { safeUrl } from '../data/merge';
import { getCover } from '../data/store';
import type { Item } from '../data/types';

// Muted cloths; the same book always gets the same one.
const CLOTHS = ['#7d8a72', '#a0644a', '#b28d4c', '#6f7f8c', '#8a6a55', '#94756b', '#5f6f63'];

export function hashOf(text: string): number {
  let hash = 0;
  for (const char of text) hash = (hash * 31 + char.codePointAt(0)!) >>> 0;
  return hash;
}
export const clothOf = (text: string): string => CLOTHS[hashOf(text) % CLOTHS.length];

export function coverSrc({ book, entry }: Item): string {
  if (entry.cover?.kind === 'upload') return getCover(book.id) ?? safeUrl(book.coverUrl);
  if (entry.cover?.kind === 'url') return safeUrl(entry.cover.url);
  return safeUrl(book.coverUrl);
}

export function clothCover(title: string, author: string): string {
  const size = title.length > 60 ? 's' : title.length > 28 ? 'm' : 'l';
  return `<span class="cover cloth cloth-${size}" style="--cloth:${clothOf(title)}" aria-hidden="true">
    <span class="cloth-in"><span class="cloth-title">${escapeHtml(title)}</span><span class="cloth-author">${escapeHtml(author)}</span></span></span>`;
}

export function coverImage(src: string, title: string, author: string, eager = false): string {
  if (!src) return clothCover(title, author);
  return `<img class="cover" src="${escapeHtml(src)}" alt="" ${eager ? '' : 'loading="lazy"'} decoding="async" referrerpolicy="no-referrer"
    data-title="${escapeHtml(title)}" data-author="${escapeHtml(author)}" />`;
}

export const cover = (item: Item, eager = false): string => coverImage(coverSrc(item), item.book.title, item.book.author, eager);

// A picture that does not load leaves its place to the cloth binding.
export function watchCovers(): void {
  document.addEventListener('load', (event) => {
    if (event.target instanceof HTMLImageElement && event.target.classList.contains('cover')) event.target.classList.add('is-in');
  }, true);
  document.addEventListener('error', (event) => {
    const image = event.target;
    if (!(image instanceof HTMLImageElement) || !image.classList.contains('cover')) return;
    const holder = document.createElement('template');
    holder.innerHTML = clothCover(image.dataset.title ?? '', image.dataset.author ?? '');
    const cloth = holder.content.firstElementChild as HTMLElement;
    cloth.style.viewTransitionName = image.style.viewTransitionName;
    image.replaceWith(cloth);
  }, true);
}
