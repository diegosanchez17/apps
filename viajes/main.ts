import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/montserrat';
import '../shared/base.css';
import './viajes.css';
import './ui/components.css';
import { polyfillCountryFlagEmojis } from 'country-flag-emoji-polyfill';
import flagFontUrl from 'country-flag-emoji-polyfill/dist/TwemojiCountryFlags.woff2?url';
import { icon, type IconName } from '../shared/icons';
import { registerServiceWorker } from '../shared/pwa';
import { applyPrefs } from './ui/prefs';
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

// Each section keeps a colour in the side menu: the map's pink and orange, then the app's own tones.
const TABS: { route: RouteName; path: string; label: string; icon: IconName; tint: string }[] = [
  { route: 'world', path: '#/', label: 'Mundo', icon: 'globe', tint: 'var(--done)' },
  { route: 'trips', path: '#/viajes', label: 'Viajes', icon: 'plane', tint: 'var(--next)' },
  { route: 'diary', path: '#/diario', label: 'Diario', icon: 'book', tint: 'var(--accent)' },
  { route: 'wishlist', path: '#/wishlist', label: 'Wishlist', icon: 'heart', tint: '#e5576f' },
  { route: 'search', path: '#/buscar', label: 'Buscar', icon: 'search', tint: 'var(--muted)' },
];

// Which drawer entry stays highlighted on detail screens.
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
app.innerHTML = `
  <main id="view"></main>
  <div class="drawer-layer">
    <div class="drawer-backdrop" data-drawer-close></div>
    <nav class="drawer" id="drawer" aria-label="Secciones">
      <div class="drawer-window">
        <div class="drawer-pane">
          <div class="drawer-sky" aria-hidden="true"><i class="drawer-stars"></i><i class="drawer-sun"></i><i class="drawer-streak"></i><i class="drawer-streak"></i><i class="drawer-streak"></i><i class="drawer-cloudsea"></i></div>
          <div class="drawer-menu">
            <div class="drawer-links">
              ${TABS.map((tab, i) => `<a href="${tab.path}" data-tab="${tab.route}" style="--i:${i}"><span class="drawer-word"><span>${tab.label}</span></span></a>`).join('')}
            </div>
          </div>
          <div class="drawer-glass" aria-hidden="true"></div>
          <div class="drawer-shade" aria-hidden="true"></div>
        </div>
      </div>
      <a class="drawer-settings" href="#/ajustes" data-tab="settings" aria-label="Ajustes">${icon('gear')}</a>
      <button type="button" class="drawer-close" data-drawer-close aria-label="Cerrar el menú">${icon('close')}</button>
    </nav>
  </div>`;
const viewRoot = app.querySelector<HTMLElement>('#view')!;
setupDrawer();

/**
 * Menu: a panel hanging from the top-left corner in the app's colours, with an aeroplane window in it whose blind goes up on the sky of the
 * hour (dawn, day, sunset or night) over a sea of clouds, and the sections inside it. Closes on a link, the cross, outside it, Escape or a swipe left.
 */
/** The sky out of the menu's window, as it is outside at this hour. */
function skyNow(hour = new Date().getHours()): 'dawn' | 'day' | 'sunset' | 'night' {
  if (hour >= 6 && hour < 9) return 'dawn';
  if (hour >= 9 && hour < 18) return 'day';
  if (hour >= 18 && hour < 21) return 'sunset';
  return 'night';
}

function setupDrawer(): void {
  const layer = app.querySelector<HTMLElement>('.drawer-layer')!;
  const drawer = layer.querySelector<HTMLElement>('.drawer')!;
  drawer.inert = true;
  let opener: HTMLElement | null = null;
  const setOpen = (open: boolean): void => {
    if (layer.classList.contains('open') === open) return;
    if (open) {
      drawer.dataset.sky = skyNow();
      // The circle grows from the button that opened it; the cross sits where that button was.
      const rect = opener?.getBoundingClientRect();
      if (rect) {
        drawer.style.setProperty('--ox', `${rect.left + rect.width / 2}px`);
        drawer.style.setProperty('--oy', `${rect.top + rect.height / 2}px`);
      }
    }
    layer.classList.toggle('open', open);
    drawer.inert = !open;
    document.body.classList.toggle('drawer-open', open);
    if (open) drawer.querySelector<HTMLElement>('[aria-current="page"]')?.focus({ preventScroll: true });
    else opener?.focus({ preventScroll: true });
  };
  document.addEventListener('click', (event) => {
    const target = event.target as Element;
    const button = target.closest<HTMLElement>('[data-drawer]');
    if (button) {
      opener = button;
      setOpen(true);
    } else if (target.closest('[data-drawer-close], .drawer a')) {
      opener = null;
      setOpen(false);
    }
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') setOpen(false);
  });
  // Going back with the menu open (or any other way of changing screen) closes it too.
  window.addEventListener('hashchange', () => setOpen(false));

  // Swipe left to close, following the finger.
  let startX = 0;
  let lastX = 0;
  let lastT = 0;
  let velocity = 0;
  let dragging = false;
  drawer.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse') return;
    dragging = true;
    startX = lastX = event.clientX;
    lastT = event.timeStamp;
    velocity = 0;
  });
  drawer.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    const dx = Math.min(0, event.clientX - startX);
    if (dx < -6) {
      drawer.style.transition = 'none';
      drawer.style.transform = `translateX(${dx}px)`;
    }
    const dt = event.timeStamp - lastT;
    if (dt > 0) velocity = (event.clientX - lastX) / dt;
    lastX = event.clientX;
    lastT = event.timeStamp;
  });
  const release = (): void => {
    if (!dragging) return;
    dragging = false;
    const dx = lastX - startX;
    drawer.style.transition = '';
    drawer.style.transform = '';
    if (dx < -drawer.offsetWidth / 3 || (dx < -20 && velocity < -0.5)) setOpen(false);
  };
  drawer.addEventListener('pointerup', release);
  drawer.addEventListener('pointercancel', release);
}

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
  showToast('No se pudo guardar', 'Puede que el almacenamiento esté lleno.', { icon: icon('close'), color: '#d6422b' });
});

/** Opening screen (index.html): once the first screen is drawn, the plane zooms in and lets the app through. */
function hideSplash(): void {
  const splash = document.getElementById('splash');
  if (!splash) return;
  // At least one full lap of the plane, and then only at the end of a lap: the plane is out at the side of
  // the globe, not crossing it, when everything fades.
  const LAP = 1700;
  const lap = splash.querySelector('.splash-plane')?.getAnimations()[0];
  const now = typeof lap?.currentTime === 'number' ? lap.currentTime : performance.now();
  const wait = Math.max(LAP, Math.ceil(now / LAP) * LAP) - now;
  window.setTimeout(() => {
    splash.classList.add('out');
    const remove = (): void => splash.remove();
    splash.addEventListener('animationend', (event) => { if (event.target === splash) remove(); });
    window.setTimeout(remove, 2600);
  }, wait);
}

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
