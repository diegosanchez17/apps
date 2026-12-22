// Small render helpers shared by every screen.
import { icon, type IconName } from '../../shared/icons';
import { escapeHtml } from '../../shared/html';
import { countryInfo } from '../data/countries';
import { dayCount, formatRange, yearOf } from '../data/dates';
import * as repo from '../data/repo';
import { TRIP_STATUS, type Destination, type Trip } from '../data/types';
import { coverStyle } from '../ui/cover';
import { openSheet } from '../ui/sheet';

export const esc = escapeHtml;

export function cover(seed: string, photoId?: string): string {
  return esc(coverStyle(seed, repo.photoUrl(photoId)));
}

export function flags(codes: string[]): string {
  return codes.map((code) => countryInfo(code).flag).join(' ');
}

export function countryNames(codes: string[]): string {
  return codes.map((code) => countryInfo(code).name).join(', ');
}

export function starsView(value: number): string {
  if (!value) return '';
  return `<span class="stars" aria-label="${value} de 5">${[1, 2, 3, 4, 5].map((n) =>
    `<span class="${n <= value ? '' : 'off'}">${icon('star')}</span>`).join('')}</span>`;
}

export function tripDestinations(tripId: string): Destination[] {
  return repo.ordered('destinations', tripId);
}

/** A trip's dates: its own, or the span of its destinations. */
export function tripDates(trip: Trip): { start?: string; end?: string } {
  const dests = tripDestinations(trip.id);
  const starts = dests.map((d) => d.startDate).filter(Boolean) as string[];
  const ends = dests.map((d) => d.endDate).filter(Boolean) as string[];
  return {
    start: trip.startDate || starts.sort()[0],
    end: trip.endDate || ends.sort().at(-1),
  };
}

export function statusBadge(trip: Trip): string {
  return `<span class="badge ${trip.status}">${esc(TRIP_STATUS[trip.status])}</span>`;
}

export function tripCard(trip: Trip, small = false, featured = false): string {
  const { start, end } = tripDates(trip);
  const year = yearOf(start);
  const count = tripDestinations(trip.id).length;
  return `
    <a class="photo-card ${small ? 'small' : ''} ${featured ? 'featured' : ''}" href="#/viaje/${trip.id}" style="background:${cover(trip.id, trip.coverPhotoId)}">
      ${statusBadge(trip)}
      ${year ? `<span class="badge corner">${year}</span>` : ''}
      ${featured ? '<p class="featured-kicker">Tu próximo viaje</p>' : ''}
      <h3>${esc(trip.title || 'Viaje sin título')}</h3>
      <div class="meta">
        <span>${flags(trip.countryCodes)} ${esc(countryNames(trip.countryCodes))}</span>
        <span>${esc(formatRange(start, end))}</span>
        <span>${count} destino${count === 1 ? '' : 's'}</span>
      </div>
    </a>`;
}

export function destinationCard(dest: Destination, order?: number): string {
  const days = dayCount(dest.startDate, dest.endDate);
  return `
    <a class="photo-card small dest-card" href="#/destino/${dest.id}" data-id="${dest.id}" style="background:${cover(dest.id, dest.coverPhotoId)}">
      ${order !== undefined ? `<span class="badge order">${order}</span>` : ''}
      <span class="badge corner">${countryInfo(dest.countryCode).flag} ${days ? `${days} día${days === 1 ? '' : 's'}` : 'Sin fechas'}</span>
      <h3>${esc(dest.name)}</h3>
      <div class="meta"><span>${esc(formatRange(dest.startDate, dest.endDate))}</span></div>
    </a>`;
}

/**
 * Keeps a title on one line: starts at its CSS size and shrinks it just enough to fit the width
 * (the CSS sets `white-space: nowrap`). Re-fits when `watch` (the parent by default) changes size.
 * `room` gives the width it may take when that is not simply its own box (a title in a panel that hugs its content).
 */
export function fitTitle(title: HTMLElement, watch: HTMLElement = title.parentElement!, room?: () => number): () => void {
  return observeFit(watch, () => {
    title.style.fontSize = '';
    const max = parseFloat(getComputedStyle(title).fontSize);
    const width = room ? room() : title.clientWidth;
    // Never below 16px: a name too long even for that ends in an ellipsis (CSS text-overflow) instead.
    if (title.scrollWidth > width) title.style.fontSize = `${Math.max(16, Math.floor(max * (width / title.scrollWidth) * 10) / 10)}px`;
  });
}

/**
 * Lets a title wrap onto up to `lines` lines, between words only (the CSS turns hyphens off), shrinking it
 * when it would need more lines or one word is wider than the box. Never below 16px.
 */
export function fitTitleLines(title: HTMLElement, lines = 2, watch: HTMLElement = title.parentElement!): () => void {
  return observeFit(watch, () => {
    title.style.fontSize = '';
    let size = parseFloat(getComputedStyle(title).fontSize);
    const tooBig = (): boolean => {
      const lineHeight = parseFloat(getComputedStyle(title).lineHeight) || size * 1.1;
      return title.scrollWidth > title.clientWidth + 1 || title.clientHeight > lineHeight * lines + 2;
    };
    while (size > 16 && tooBig()) {
      size = Math.max(16, size - 1);
      title.style.fontSize = `${size}px`;
    }
  });
}

function observeFit(watch: HTMLElement, fit: () => void): () => void {
  fit();
  void document.fonts.ready.then(fit);
  // Width changes only: shrinking the font changes the height, which must not fit again.
  let width = watch.clientWidth;
  const resize = new ResizeObserver(() => {
    if (watch.clientWidth === width) return;
    width = watch.clientWidth;
    fit();
  });
  resize.observe(watch);
  return () => resize.disconnect();
}

export function emptyState(name: IconName, text: string, action?: { label: string; attr: string }): string {
  return `<div class="empty"><span class="empty-icon">${icon(name)}</span><p>${esc(text)}</p>
    ${action ? `<button class="btn btn-primary" ${action.attr}>${icon('plus')} ${esc(action.label)}</button>` : ''}</div>`;
}

export function topbar(title: string, options: { back?: string; actions?: string; onPhoto?: boolean } = {}): string {
  const cls = options.onPhoto ? 'icon-btn on-photo' : 'icon-btn';
  // The side menu is on every screen; deeper screens add the back arrow before it.
  return `<header class="topbar ${options.onPhoto ? 'topbar-photo' : ''}">
    <div class="topbar-side">
      ${options.back ? `<a class="${cls}" href="${options.back}" data-back aria-label="Volver">${icon('back')}</a>` : ''}
      <button type="button" class="${cls}" data-drawer aria-controls="drawer" aria-label="Abrir menú">${icon('menu')}</button>
    </div>
    <p class="topbar-title">${esc(title)}</p>
    <div class="topbar-side topbar-actions">${options.actions ?? ''}</div>
  </header>`;
}

/** The screen's «+», floating at the bottom right: `attr` is what the screen listens for. */
export function addButton(label: string, attr: string): string {
  return `<button type="button" class="fab" ${attr} aria-label="${esc(label)}">${icon('plus')}</button>`;
}

export interface MenuItem {
  label: string;
  icon: IconName;
  danger?: boolean;
  run: () => void;
}

export function openMenu(title: string, items: MenuItem[]): void {
  const list = document.createElement('div');
  list.className = 'menu-list';
  const sheet = openSheet({ title, body: list });
  for (const item of items) {
    const button = document.createElement('button');
    button.type = 'button';
    if (item.danger) button.className = 'danger';
    button.innerHTML = `${icon(item.icon)}<span></span>`;
    button.querySelector('span')!.textContent = item.label;
    button.addEventListener('click', () => {
      sheet.close();
      item.run();
    });
    list.appendChild(button);
  }
}

/** Delegated click handling: `on(root, '[data-x]', (el) => …)`. */
export function on(root: HTMLElement, selector: string, handler: (el: HTMLElement, event: Event) => void): void {
  root.addEventListener('click', (event) => {
    const target = (event.target as HTMLElement).closest<HTMLElement>(selector);
    if (target && root.contains(target)) handler(target, event);
  });
}

export function money(amount: number | undefined, currency = 'EUR'): string {
  if (amount === undefined || amount === null || Number.isNaN(amount)) return '—';
  try {
    return new Intl.NumberFormat('es-ES', { style: 'currency', currency, maximumFractionDigits: 0 }).format(amount);
  } catch {
    return `${amount} ${currency}`;
  }
}

const staggered = new Set<string>();

/** Lists rise in one after another, only the first time a screen is shown in this session. */
export function stagger(container: HTMLElement, key: string): void {
  if (staggered.has(key)) return;
  staggered.add(key);
  [...container.children].slice(0, 8).forEach((child, index) => {
    (child as HTMLElement).style.setProperty('--i', String(index));
    child.classList.add('rise');
  });
}

// Large or small view of a list of photo cards (diary, trips, wishlist), like the zoom in a photo gallery.
// Kept on this device between visits.
const zoomKey = (list: string): string => `apps:viajes-${list}-zoom`;
/** Whether the list shows small; `fallback` until the person picks a size. */
export function isSmallView(list: string, fallback = false): boolean {
  const stored = localStorage.getItem(zoomKey(list));
  return stored ? stored === 'small' : fallback;
}
export function setSmallView(list: string, small: boolean): void {
  localStorage.setItem(zoomKey(list), small ? 'small' : 'large');
}

/** The top-right button that switches between the two sizes. */
export function zoomButton(small: boolean): string {
  return `<button type="button" class="icon-btn" data-zoom aria-label="${small ? 'Ver en grande' : 'Ver en pequeño'}">${icon(small ? 'rows' : 'grid')}</button>`;
}

/** A small square cover with its title, for the small view. `attrs` makes it a link (href) or a button. */
export function photoTile(attrs: string, background: string, title: string): string {
  const tag = attrs.includes('href=') ? 'a' : 'button';
  return `<${tag} ${tag === 'button' ? 'type="button" ' : ''}class="journal-tile" ${attrs} style="background:${background}" aria-label="${esc(title)}">
    <span>${esc(title)}</span>
  </${tag}>`;
}
