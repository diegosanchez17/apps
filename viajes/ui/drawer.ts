// The side menu: the sections as the stops of a route, on a panel sliding in from the left edge; a small plane is
// parked at the current one and flies to the next. Settings is a gear in the corner, off the route. Closes on a link, the cross, outside it, Escape or a swipe left.
import { icon } from '../../shared/icons';
import type { RouteName } from './router';

// The plane takes the colour of the stop it is at.
const STOPS: { route: RouteName; path: string; label: string; tint: string }[] = [
  { route: 'world', path: '#/', label: 'Mi mundo', tint: 'var(--done)' },
  { route: 'trips', path: '#/viajes', label: 'Viajes', tint: 'var(--next)' },
  { route: 'diary', path: '#/diario', label: 'Diario', tint: 'var(--accent)' },
  { route: 'wishlist', path: '#/wishlist', label: 'Wishlist', tint: '#e5576f' },
  { route: 'search', path: '#/buscar', label: 'Buscar', tint: 'var(--blue)' },
];

export interface Drawer {
  /** Marks the current section and flies the plane to it. */
  setCurrent: (route: RouteName) => void;
}

/** Any [data-drawer] button on the page opens it. */
export function mountDrawer(app: HTMLElement): Drawer {
  app.insertAdjacentHTML('beforeend', `
    <div class="drawer-layer">
      <div class="drawer-backdrop" data-drawer-close></div>
      <nav class="drawer" id="drawer" aria-label="Secciones">
        <button type="button" class="icon-btn drawer-close" data-drawer-close aria-label="Cerrar el menú">${icon('close')}</button>
        <a href="#/ajustes" class="icon-btn drawer-settings" data-tab="settings" aria-label="Ajustes">${icon('gear')}</a>
        <div class="drawer-links">
          ${STOPS.map((stop) => `<a href="${stop.path}" data-tab="${stop.route}">${stop.label}</a>`).join('')}
          <span class="drawer-plane" aria-hidden="true">${icon('plane')}</span>
        </div>
      </nav>
    </div>`);
  const layer = app.querySelector<HTMLElement>('.drawer-layer')!;
  const drawer = layer.querySelector<HTMLElement>('.drawer')!;
  const plane = layer.querySelector<HTMLElement>('.drawer-plane')!;
  drawer.inert = true;
  let opener: HTMLElement | null = null;
  const setOpen = (open: boolean): void => {
    if (layer.classList.contains('open') === open) return;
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

  return {
    setCurrent: (route) => {
      const at = STOPS.findIndex((stop) => stop.route === route);
      // In settings it is at no stop: hidden, and left where it was.
      plane.classList.toggle('is-away', at < 0);
      if (at >= 0) {
        plane.style.setProperty('--at', String(at));
        plane.style.color = STOPS[at].tint;
      }
      drawer.querySelectorAll<HTMLElement>('[data-tab]').forEach((link) => {
        if (link.dataset.tab === route) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
      });
    },
  };
}
