import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/montserrat';
import '../shared/base.css';
import './viajes.css';
import './ui/components.css';
import { polyfillCountryFlagEmojis } from 'country-flag-emoji-polyfill';
import flagFontUrl from 'country-flag-emoji-polyfill/dist/TwemojiCountryFlags.woff2?url';
import { icon } from '../shared/icons';
import { registerServiceWorker } from '../shared/pwa';
import { mountDrawer } from './ui/drawer';
import { applyPrefs } from './ui/prefs';
import { hideSplash } from './ui/splash';
import { showToast } from '../shared/toast';
import * as repo from './data/repo';
import { buildSeed } from './data/seed';
import { onRoute, type Route, type RouteName } from './ui/router';
import { navigate as transition, type NavKind } from '../shared/motion';
import { renderCountry } from './views/country';
import { renderDestination } from './views/destination';
import { renderDiary } from './views/diary';
import { renderChecklist } from './views/guide';
import { renderDocuments } from './views/documents';
import { renderSearch } from './views/search';
import { renderSettings } from './views/settings';
import { renderTrip } from './views/trip';
import { renderTrips } from './views/trips';
import { renderWishlist } from './views/wishlist';
import { renderWorld } from './views/world';

type Cleanup = (() => void) | void;
type ViewRenderer = (root: HTMLElement, route: Route) => Cleanup;

// Which menu section stays highlighted on detail screens.
const TAB_OF: Record<RouteName, RouteName> = {
  world: 'world', country: 'world', trips: 'trips', trip: 'trips', documents: 'trips', checklist: 'trips', destination: 'trips',
  diary: 'diary', wishlist: 'wishlist', search: 'search', settings: 'settings',
};

const VIEWS: Record<RouteName, ViewRenderer> = {
  world: (root) => renderWorld(root),
  trips: (root) => renderTrips(root),
  trip: (root, route) => renderTrip(root, route.id!),
  documents: (root, route) => renderDocuments(root, route.id!),
  checklist: (root, route) => renderChecklist(root, route.id!),
  country: (root, route) => renderCountry(root, route.id!),
  destination: (root, route) => renderDestination(root, route.id!, route.tab ?? 'itinerario'),
  diary: (root) => renderDiary(root),
  wishlist: (root) => renderWishlist(root),
  search: (root) => renderSearch(root),
  settings: (root) => renderSettings(root),
};

// Windows has no flag emojis: load a small self-hosted flag font there (no third-party request).
polyfillCountryFlagEmojis('Twemoji Country Flags', flagFontUrl);

applyPrefs();
const app = document.getElementById('app')!;
app.innerHTML = '<main id="view"></main>';
const viewRoot = app.querySelector<HTMLElement>('#view')!;
const drawer = mountDrawer(app);

// How deep each screen sits: going deeper pushes in from the right, coming back pops, sections cross-fade.
const DEPTH: Record<RouteName, number> = {
  world: 0, trips: 0, diary: 0, wishlist: 0, search: 0, settings: 0,
  trip: 1, country: 1, destination: 2, documents: 2, checklist: 2,
};

function navKind(from: Route, to: Route): NavKind {
  const a = DEPTH[from.name];
  const b = DEPTH[to.name];
  if (b > a) return 'push';
  if (b < a) return 'pop';
  return 'fade';
}

const fitWatch = new ResizeObserver(() => syncFit());
let current: Route | null = null;
let cleanup: Cleanup;
// Where each screen was scrolled to when left, so coming back lands in the same spot (like iOS).
const scrollOf = new Map<string, number>();
const screenKey = (route: Route): string => `${route.name}:${route.id ?? ''}`;
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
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
  drawer.setCurrent(TAB_OF[route.name]);
  fitWatch.disconnect();
  const page = viewRoot.querySelector('.page');
  if (page) fitWatch.observe(page);
}

// A screen that fits whole, with nothing under the floating «+», drops the margin at its end so it doesn't scroll.
function syncFit(): void {
  const page = viewRoot.querySelector<HTMLElement>('.page');
  if (!page) return;
  const bottomOf = (el: Element): number => el.getBoundingClientRect().bottom + window.scrollY;
  const fab = viewRoot.querySelector<HTMLElement>('.fab');
  const covered = !!fab && [...page.querySelectorAll('a, button, .panel, .place-tile')].some((el) => {
    const box = el.getBoundingClientRect();
    return bottomOf(el) > fab.offsetTop && box.right > fab.offsetLeft && box.left < fab.offsetLeft + fab.offsetWidth;
  });
  const end = Math.max(0, ...[...page.children].map(bottomOf));
  page.classList.toggle('fits', !covered && end <= window.innerHeight);
}
window.addEventListener('resize', syncFit);

// Screens with a photo on top: their bar is see-through over it and turns solid once it has scrolled away.
function syncTopbar(animate: boolean): void {
  const bar = viewRoot.querySelector<HTMLElement>('.topbar-photo');
  const hero = bar && viewRoot.querySelector<HTMLElement>('.hero');
  if (!bar || !hero) return;
  bar.classList.toggle('animate', animate);
  bar.classList.toggle('is-past', hero.getBoundingClientRect().bottom < bar.offsetHeight);
}
window.addEventListener('scroll', () => syncTopbar(true), { passive: true });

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
  syncTopbar(false);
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
  showToast('No se pudo guardar', 'Puede que el almacenamiento esté lleno.', { icon: icon('close'), color: '#d6422b' });
});

async function start(): Promise<void> {
  viewRoot.innerHTML = '<div class="page"><p class="muted" style="padding-top:40vh;text-align:center">Cargando…</p></div>';
  try {
    await repo.initRepo({ seedData: () => buildSeed(new Date()) });
  } catch (error) {
    console.error(error);
    hideSplash();
    viewRoot.innerHTML = `<div class="page"><h1 class="page-title">No se pueden abrir tus datos</h1>
      <p class="muted">El navegador no permite guardar datos (¿modo privado?). Abre la app en una ventana normal.</p></div>`;
    return;
  }
  // Ask the browser to keep this data even when space runs low.
  navigator.storage?.persist?.().catch(() => undefined);
  onRoute((route, info) => {
    const previous = current;
    const sameScreen = previous && previous.name === route.name && previous.id === route.id;
    if (previous && !sameScreen) scrollOf.set(screenKey(previous), window.scrollY);
    // Back to a shallower screen or to another section: where it was left. Going deeper: from the top.
    const back = previous && !sameScreen && navKind(previous, route) !== 'push';
    const show = (enter: boolean): void => {
      current = route;
      render(route, enter);
      if (!sameScreen) window.scrollTo(0, back ? scrollOf.get(screenKey(route)) ?? 0 : 0);
    };
    // First screen, a tab inside the same screen, or a section picked in the side menu (which is sliding away
    // on its own): no screen transition, at most the gentle entry.
    // A swipe back (or forward) that the browser has already slid across: just show the screen, or it would slide twice.
    if (!previous || sameScreen || info.browserAnimated || document.body.classList.contains('drawer-open')) {
      show(!sameScreen && !info.browserAnimated);
      return;
    }
    // iOS-style push/pop/fade through view transitions; without them, the entry animation instead.
    transition(navKind(previous, route), (animated) => show(!animated));
  });
  hideSplash();
}

void start();
registerServiceWorker();
