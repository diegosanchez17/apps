import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/fraunces/full.css';
import '../shared/base.css';
import './viajes.css';
import './ui/components.css';
import { polyfillCountryFlagEmojis } from 'country-flag-emoji-polyfill';
import flagFontUrl from 'country-flag-emoji-polyfill/dist/TwemojiCountryFlags.woff2?url';
import { icon, type IconName } from '../shared/icons';
import { registerServiceWorker } from '../shared/pwa';
import { showToast } from '../shared/toast';
import * as repo from './data/repo';
import { buildSeed } from './data/seed';
import { onRoute, type Route, type RouteName } from './ui/router';
import { renderCountry } from './views/country';
import { renderDestination } from './views/destination';
import { renderDiary } from './views/diary';
import { renderSearch } from './views/search';
import { renderSettings } from './views/settings';
import { renderTrip } from './views/trip';
import { renderTrips } from './views/trips';
import { renderWishlist } from './views/wishlist';
import { renderWorld } from './views/world';

type Cleanup = (() => void) | void;
type ViewRenderer = (root: HTMLElement, route: Route) => Cleanup;

const TABS: { route: RouteName; path: string; label: string; icon: IconName }[] = [
  { route: 'world', path: '#/', label: 'Mundo', icon: 'globe' },
  { route: 'trips', path: '#/viajes', label: 'Viajes', icon: 'suitcase' },
  { route: 'diary', path: '#/diario', label: 'Diario', icon: 'book' },
  { route: 'wishlist', path: '#/wishlist', label: 'Wishlist', icon: 'heart' },
  { route: 'search', path: '#/buscar', label: 'Buscar', icon: 'search' },
];

// Which bottom tab stays highlighted on detail screens.
const TAB_OF: Record<RouteName, RouteName> = {
  world: 'world', country: 'world', trips: 'trips', trip: 'trips', destination: 'trips',
  diary: 'diary', wishlist: 'wishlist', search: 'search', settings: 'search',
};

const VIEWS: Record<RouteName, ViewRenderer> = {
  world: (root) => renderWorld(root),
  trips: (root) => renderTrips(root),
  trip: (root, route) => renderTrip(root, route.id!),
  country: (root, route) => renderCountry(root, route.id!),
  destination: (root, route) => renderDestination(root, route.id!, route.tab ?? 'itinerario'),
  diary: (root) => renderDiary(root),
  wishlist: (root) => renderWishlist(root),
  search: (root) => renderSearch(root),
  settings: (root) => renderSettings(root),
};

// Windows has no flag emojis: load a small self-hosted flag font there (no third-party request).
polyfillCountryFlagEmojis('Twemoji Country Flags', flagFontUrl);

const app = document.getElementById('app')!;
app.innerHTML = `
  <main id="view"></main>
  <nav class="tabbar" aria-label="Secciones">
    ${TABS.map((tab) => `<a href="${tab.path}" data-tab="${tab.route}">${icon(tab.icon)}<span>${tab.label}</span></a>`).join('')}
  </nav>`;
const viewRoot = app.querySelector<HTMLElement>('#view')!;

let current: Route | null = null;
let cleanup: Cleanup;
let pending = false;

function render(route: Route, entering: boolean): void {
  if (typeof cleanup === 'function') cleanup();
  cleanup = undefined;
  // A fresh container per render, so listeners from the previous render never pile up.
  const screen = document.createElement('div');
  viewRoot.replaceChildren(screen);
  cleanup = VIEWS[route.name](screen, route);
  if (entering) {
    viewRoot.classList.remove('view-enter');
    void viewRoot.offsetWidth;
    viewRoot.classList.add('view-enter');
  }
  app.querySelectorAll<HTMLElement>('[data-tab]').forEach((link) => {
    if (link.dataset.tab === TAB_OF[route.name]) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
}

function isEditing(): boolean {
  const active = document.activeElement as HTMLElement | null;
  return !!active && viewRoot.contains(active) && (active.matches('input, textarea, select, [contenteditable]'));
}

// Data changed: redraw the current screen in place, keeping the scroll position. While the user is typing
// in a field of this screen, wait until they leave it so the redraw never steals the cursor.
function refresh(): void {
  if (!current) return;
  if (isEditing()) {
    if (!pending) {
      pending = true;
      viewRoot.addEventListener('focusout', () => {
        pending = false;
        window.setTimeout(refresh, 0);
      }, { once: true });
    }
    return;
  }
  const keep = { x: window.scrollX, y: window.scrollY };
  const scrollers = [...viewRoot.querySelectorAll<HTMLElement>('[data-keep-scroll]')].map((el) => [el.dataset.keepScroll!, el.scrollLeft] as const);
  render(current, false);
  window.scrollTo(keep.x, keep.y);
  scrollers.forEach(([key, left]) => {
    const el = viewRoot.querySelector<HTMLElement>(`[data-keep-scroll="${key}"]`);
    if (el) el.scrollLeft = left;
  });
}

let queued = false;
repo.subscribe(() => {
  if (queued) return;
  queued = true;
  queueMicrotask(() => {
    queued = false;
    refresh();
  });
});

repo.onPersistError(() => {
  showToast('No se pudo guardar', 'Puede que el almacenamiento esté lleno.', { icon: icon('close'), color: '#b4513f' });
});

async function start(): Promise<void> {
  viewRoot.innerHTML = '<div class="page"><p class="muted" style="padding-top:40vh;text-align:center">Cargando…</p></div>';
  try {
    await repo.initRepo({ seedData: () => buildSeed(new Date()) });
  } catch (error) {
    console.error(error);
    viewRoot.innerHTML = `<div class="page"><h1 class="page-title">No se pueden abrir tus datos</h1>
      <p class="muted">El navegador no permite guardar datos (¿modo privado?). Abre la app en una ventana normal.</p></div>`;
    return;
  }
  // Ask the browser to keep this data even when space runs low.
  navigator.storage?.persist?.().catch(() => undefined);
  onRoute((route) => {
    const sameScreen = current && current.name === route.name && current.id === route.id;
    current = route;
    render(route, !sameScreen);
    if (!sameScreen) window.scrollTo(0, 0);
  });
}

void start();
registerServiceWorker();
