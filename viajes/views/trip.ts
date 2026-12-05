// Trip detail: big header, destinations in order (reorderable), the route timeline and, for past trips, the diary.
import Sortable from 'sortablejs';
import { icon } from '../../shared/icons';
import { showToast } from '../../shared/toast';
import { countryInfo } from '../data/countries';
import { dayCount, formatRange, formatShort } from '../data/dates';
import * as repo from '../data/repo';
import { DESTINATION_KINDS, TRIP_STATUS, type Destination, type Trip, type TripStatus } from '../data/types';
import { openDestinationForm } from '../ui/destform';
import { pickAndSavePhoto } from '../ui/photos';
import { navigate } from '../ui/router';
import { confirmDelete, pickOption } from '../ui/sheet';
import { openTripForm } from '../ui/tripform';
import { cover, countryNames, destinationCard, emptyState, esc, flags, on, openMenu, statusBadge, topbar, tripDates } from './common';
import { renderTripDiary } from './diary';

let reordering = false;
let reorderingTrip = '';

export function timeline(dests: Destination[]): string {
  if (!dests.length) return '';
  return `<ol class="timeline">${dests.map((dest, index) => {
    const days = dayCount(dest.startDate, dest.endDate);
    const nights = Math.max(0, days - 1);
    const label = index === 0 ? 'Inicio' : index === dests.length - 1 ? 'Final' : `Parada ${index + 1}`;
    return `<li>
      <span class="tl-dot">${index + 1}</span>
      <a class="tl-body" href="#/destino/${dest.id}">
        <small>${label} · ${dest.startDate ? esc(formatShort(dest.startDate)) : 'sin fecha'}${dest.endDate && dest.endDate !== dest.startDate ? ` → ${esc(formatShort(dest.endDate))}` : ''}</small>
        <strong>${countryInfo(dest.countryCode).flag} ${esc(dest.name)}</strong>
        <span class="muted">${esc(DESTINATION_KINDS[dest.kind])}${days ? ` · ${days} día${days === 1 ? '' : 's'}${nights ? `, ${nights} noche${nights === 1 ? '' : 's'}` : ''}` : ''}</span>
      </a>
    </li>`;
  }).join('')}</ol>`;
}

function tripMenu(trip: Trip): void {
  openMenu(trip.title, [
    { label: 'Editar viaje', icon: 'edit', run: () => openTripForm(trip) },
    {
      label: 'Cambiar foto de portada', icon: 'image', run: async () => {
        const old = trip.coverPhotoId;
        const photo = await pickAndSavePhoto('trip', trip.id);
        if (!photo) return;
        await repo.update('trips', trip.id, { coverPhotoId: photo.id });
        if (old) await repo.remove('photos', old);
      },
    },
    {
      label: 'Cambiar estado', icon: 'suitcase', run: async () => {
        const status = await pickOption<TripStatus>('Estado del viaje', (Object.keys(TRIP_STATUS) as TripStatus[]).map((value) => ({ value, label: TRIP_STATUS[value] })));
        if (status) await repo.update('trips', trip.id, { status });
      },
    },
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
    root.innerHTML = `${topbar('Viaje', { back: '#/viajes' })}<div class="page">${emptyState('🗺️', 'Este viaje ya no existe.')}</div>`;
    return;
  }
  if (reorderingTrip !== id) reordering = false;
  reorderingTrip = id;
  const dests = repo.ordered('destinations', id);
  const { start, end } = tripDates(trip);
  const totalDays = dayCount(start, end);

  root.innerHTML = `
    ${topbar(trip.title, { back: '#/viajes', onPhoto: true, actions: `<button class="icon-btn on-photo" data-menu aria-label="Opciones del viaje">${icon('more')}</button>` })}
    <header class="hero" style="background:${cover(trip.id, trip.coverPhotoId)}">
      <div class="hero-inner">
        ${statusBadge(trip)}
        <h1>${esc(trip.title)}</h1>
        <p>${flags(trip.countryCodes)} ${esc(countryNames(trip.countryCodes))}</p>
        <p>${esc(formatRange(start, end))}${totalDays ? ` · ${totalDays} días` : ''} · ${dests.length} destino${dests.length === 1 ? '' : 's'}</p>
      </div>
    </header>
    <div class="page">
      <section class="section">
        <div class="section-head">
          <h2>Destinos</h2>
          ${dests.length > 1 ? `<button class="link-btn" data-reorder>${reordering ? 'Hecho' : 'Reordenar'}</button>` : ''}
        </div>
        ${reordering ? '<p class="field-hint" style="margin:-4px 0 12px">Arrastra desde el asa para cambiar el orden de visita.</p>' : ''}
        <div class="dest-list ${reordering ? 'reordering' : ''}">
          ${dests.map((dest, index) => reordering
            ? `<div class="reorder-row" data-id="${dest.id}"><span class="grip" aria-hidden="true">${icon('grip')}</span><span class="thumb" style="background:${cover(dest.id, dest.coverPhotoId)}"></span><span class="row-main"><strong>${index + 1}. ${esc(dest.name)}</strong><small>${esc(formatRange(dest.startDate, dest.endDate))}</small></span></div>`
            : destinationCard(dest, index + 1)).join('')}
        </div>
        ${dests.length ? '' : emptyState('📍', 'Añade la primera ciudad, isla o región del viaje.')}
        <button class="btn btn-block add-dest" data-add-dest style="margin-top:14px">${icon('plus')} Añadir destino</button>
      </section>

      ${dests.length ? `<section class="section"><div class="section-head"><h2>Recorrido</h2></div>${timeline(dests)}</section>` : ''}

      <div class="trip-diary"></div>
    </div>`;

  renderTripDiary(root.querySelector<HTMLElement>('.trip-diary')!, trip);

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
  };
}

