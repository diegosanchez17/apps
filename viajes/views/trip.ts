// Trip detail: big header, destinations in order (reorderable), the route timeline and, for past trips, the diary.
import Sortable from 'sortablejs';
import { icon } from '../../shared/icons';
import { showToast } from '../../shared/toast';
import { dayCount, formatRange } from '../data/dates';
import * as repo from '../data/repo';
import type { Destination, Trip } from '../data/types';
import { openDestinationForm } from '../ui/destform';
import { navigate } from '../ui/router';
import { confirmDelete } from '../ui/sheet';
import { openTripForm } from '../ui/tripform';
import { baseMap, L, settle } from '../ui/leaflet';
import { cover, countryNames, destinationCard, emptyState, esc, flags, on, openMenu, statusBadge, topbar, tripDates } from './common';
import { renderTripDiary } from './diary';

let reordering = false;
let reorderingTrip = '';

/** Numbered points in visiting order, joined by a dashed line. Destinations without a location are listed below. */
function mountRouteMap(el: HTMLElement, dests: Destination[], note: HTMLElement): () => void {
  const located = dests.map((dest, index) => ({ dest, index })).filter(({ dest }) => dest.lat !== undefined && dest.lng !== undefined);
  const missing = dests.length - located.length;
  if (missing) note.textContent = `${missing} destino${missing === 1 ? '' : 's'} sin ubicación: edítalo${missing === 1 ? '' : 's'} para verlo${missing === 1 ? '' : 's'} en el mapa.`;
  const map = baseMap(el, { scrollWheelZoom: false });
  const points = located.map(({ dest }) => L.latLng(dest.lat!, dest.lng!));
  if (points.length > 1) L.polyline(points, { color: 'currentColor', weight: 2, dashArray: '2 7', opacity: 0.6, lineCap: 'round' }).addTo(map);
  located.forEach(({ dest, index }) => {
    L.marker([dest.lat!, dest.lng!], {
      title: dest.name,
      icon: L.divIcon({ className: 'route-pin', html: `<span>${index + 1}</span>`, iconSize: [28, 28], iconAnchor: [14, 14] }),
    }).bindTooltip(dest.name, { direction: 'top', offset: [0, -14] }).on('click', () => navigate(`/destino/${dest.id}`)).addTo(map);
  });
  if (points.length > 1) map.fitBounds(L.latLngBounds(points), { padding: [30, 30], maxZoom: 10 });
  else if (points.length === 1) map.setView(points[0], 9);
  else map.setView([20, 0], 1);
  settle(map);
  const resize = new ResizeObserver(() => map.invalidateSize());
  resize.observe(el);
  return () => {
    resize.disconnect();
    map.remove();
  };
}

/** Keeps the trip name on one line: starts at the CSS size and shrinks it just enough to fit the width. */
function fitTitle(title: HTMLElement): () => void {
  const fit = (): void => {
    title.style.fontSize = '';
    const max = parseFloat(getComputedStyle(title).fontSize);
    const width = title.clientWidth;
    if (title.scrollWidth > width) title.style.fontSize = `${Math.floor(max * (width / title.scrollWidth) * 10) / 10}px`;
  };
  fit();
  void document.fonts.ready.then(fit);
  const resize = new ResizeObserver(fit);
  resize.observe(title.parentElement!);
  return () => resize.disconnect();
}

function tripMenu(trip: Trip): void {
  openMenu(trip.title, [
    { label: 'Editar viaje', icon: 'edit', run: () => openTripForm(trip) },
    {
      label: 'Borrar viaje', icon: 'trash', danger: true, run: async () => {
        if (!(await confirmDelete(`«${trip.title}»`, repo.cascadeCount('trips', trip.id)))) return;
        await repo.remove('trips', trip.id);
        navigate('/viajes');
        showToast('Viaje borrado', trip.title, { icon: icon('trash') });
      },
    },
  ]);
}

export function renderTrip(root: HTMLElement, id: string): (() => void) | void {
  const trip = repo.get('trips', id);
  if (!trip) {
    root.innerHTML = `${topbar('Viaje', { back: '#/viajes' })}<div class="page">${emptyState('map', 'Este viaje ya no existe.')}</div>`;
    return;
  }
  if (reorderingTrip !== id) reordering = false;
  reorderingTrip = id;
  const dests = repo.ordered('destinations', id);
  const { start, end } = tripDates(trip);
  const totalDays = dayCount(start, end);

  root.innerHTML = `
    ${topbar(trip.title, { back: '#/viajes', onPhoto: true, actions: `<button class="icon-btn on-photo" data-menu aria-label="Opciones del viaje">${icon('more')}</button>` })}
    <header class="hero hero-trip" style="background:${cover(trip.id, trip.coverPhotoId)}">
      <div class="hero-inner">
        <h1>${esc(trip.title)}</h1>
        ${statusBadge(trip)}
        <p class="hero-country">${flags(trip.countryCodes)} ${esc(countryNames(trip.countryCodes))}</p>
        <p class="hero-facts"><span>${esc(formatRange(start, end))}</span>${totalDays ? `<span>${totalDays} días</span>` : ''}<span>${dests.length} destino${dests.length === 1 ? '' : 's'}</span></p>
      </div>
    </header>
    <div class="page">
      <section class="section section-dests">
        <div class="section-head section-bar">
          <h2>Destinos</h2>
          ${dests.length > 1 ? `<button class="link-btn" data-reorder>${reordering ? 'Hecho' : 'Reordenar'}</button>` : ''}
        </div>
        ${reordering ? '<p class="field-hint" style="margin:-4px 0 12px">Arrastra desde el asa para cambiar el orden de visita.</p>' : ''}
        <div class="dest-list ${reordering ? 'reordering' : ''}">
          ${dests.map((dest, index) => reordering
            ? `<div class="reorder-row" data-id="${dest.id}"><span class="grip" aria-hidden="true">${icon('grip')}</span><span class="thumb" style="background:${cover(dest.id, dest.coverPhotoId)}"></span><span class="row-main"><strong>${index + 1}. ${esc(dest.name)}</strong><small>${esc(formatRange(dest.startDate, dest.endDate))}</small></span></div>`
            : destinationCard(dest, index + 1)).join('')}
        </div>
        ${dests.length ? '' : emptyState('pin', 'Añade la primera ciudad, isla o región del viaje.')}
        <button class="btn btn-block add-dest" data-add-dest style="margin-top:14px">${icon('plus')} Añadir destino</button>
      </section>

      ${dests.length ? `<section class="section"><div class="section-head"><h2>Recorrido</h2></div><div class="route-map" aria-label="Mapa del recorrido"></div><p class="field-hint route-note"></p></section>` : ''}

      <div class="trip-diary"></div>
    </div>`;

  const unfitTitle = fitTitle(root.querySelector<HTMLElement>('.hero-trip h1')!);
  renderTripDiary(root.querySelector<HTMLElement>('.trip-diary')!, trip);
  const routeEl = root.querySelector<HTMLElement>('.route-map');
  const unmountRoute = routeEl ? mountRouteMap(routeEl, dests, root.querySelector<HTMLElement>('.route-note')!) : () => undefined;

  on(root, '[data-menu]', () => tripMenu(trip));
  on(root, '[data-add-dest]', () => openDestinationForm(id));
  on(root, '[data-reorder]', () => {
    reordering = !reordering;
    navigate(`/viaje/${id}`);
  });

  let sortable: Sortable | null = null;
  if (reordering) {
    sortable = Sortable.create(root.querySelector<HTMLElement>('.dest-list')!, {
      handle: '.grip',
      animation: 180,
      delay: 120,
      delayOnTouchOnly: true,
      ghostClass: 'drag-ghost',
      onEnd: () => {
        const ids = [...root.querySelectorAll<HTMLElement>('.reorder-row')].map((row) => row.dataset.id!);
        void repo.reorder('destinations', ids);
      },
    });
  }
  return () => {
    sortable?.destroy();
    unmountRoute();
    unfitTitle();
  };
}

