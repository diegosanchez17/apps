import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/fraunces/full.css';
import '../shared/base.css';
import './viajes.css';
import './ui/components.css';
import { icon, type IconName } from '../shared/icons';
import { registerServiceWorker } from '../shared/pwa';
import { onRoute, type Route, type RouteName } from './ui/router';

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

const VIEWS: Partial<Record<RouteName, ViewRenderer>> = {};

const app = document.getElementById('app')!;
app.innerHTML = `
  <main id="view"></main>
  <nav class="tabbar" aria-label="Secciones">
    ${TABS.map((tab) => `<a href="${tab.path}" data-tab="${tab.route}">${icon(tab.icon)}<span>${tab.label}</span></a>`).join('')}
  </nav>`;
const viewRoot = app.querySelector<HTMLElement>('#view')!;

let current: Route = { name: 'world' };
let cleanup: Cleanup;

function render(route: Route, entering: boolean): void {
  if (typeof cleanup === 'function') cleanup();
  const renderer = VIEWS[route.name];
  viewRoot.innerHTML = '';
  cleanup = renderer ? renderer(viewRoot, route) : placeholder(viewRoot, route);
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

function placeholder(root: HTMLElement, route: Route): void {
  root.innerHTML = `<div class="page"><h1>${route.name}</h1></div>`;
}

onRoute((route) => {
  current = route;
  render(current, true);
  window.scrollTo(0, 0);
});

registerServiceWorker();
