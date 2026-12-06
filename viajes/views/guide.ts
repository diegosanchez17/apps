// Checklist of the whole trip: every place saved in any of its destinations, grouped by category, each ready to
// drop into a day. Places still belong to a destination (that is where their days and map are); with more than
// one destination each tile says which. No filters on purpose: the global search already finds things.
import { icon } from '../../shared/icons';
import { formatRange } from '../data/dates';
import * as repo from '../data/repo';
import { PLACE_CATEGORIES, type Place, type PlaceCategory, type Trip } from '../data/types';
import { addToItinerary, openPlaceCard, openPlaceForm } from '../ui/placecard';
import { pickOption } from '../ui/sheet';
import { cover, emptyState, esc, on, stagger, starsView, topbar } from './common';

function placeCard(place: Place, days: number[], destName: string): string {
  const info = PLACE_CATEGORIES[place.category];
  return `
    <article class="place-tile" data-place="${place.id}">
      <button type="button" class="place-photo" data-open="${place.id}" style="background:${cover(place.id, place.photoId)}" aria-label="Ver ${esc(place.name)}">
        <span class="badge">${icon(info.icon)} ${esc(info.label)}</span>
        ${days.length ? `<span class="badge corner" title="En el itinerario">${icon('calendar')} ${days.join(', ')}</span>` : ''}
      </button>
      <div class="place-info">
        <button type="button" class="place-name" data-open="${place.id}">${esc(place.name)}</button>
        ${destName ? `<small class="place-dest">${icon('pin')} ${esc(destName)}</small>` : ''}
        <div class="place-meta">${starsView(place.rating)}${place.price ? `<small>${esc(place.price)}</small>` : ''}</div>
        <div class="place-actions">
          <button type="button" class="btn btn-small" data-add-it="${place.id}">${icon('calendar')} Al itinerario</button>
        </div>
      </div>
    </article>`;
}

function tripPlaces(tripId: string): Place[] {
  const destIds = new Set(repo.ordered('destinations', tripId).map((d) => d.id));
  return repo.state().places.filter((p) => destIds.has(p.destinationId)).sort((a, b) => a.name.localeCompare(b.name, 'es'));
}

function groups(places: Place[]): { category: PlaceCategory; list: Place[] }[] {
  return (Object.keys(PLACE_CATEGORIES) as PlaceCategory[])
    .map((category) => ({ category, list: places.filter((p) => p.category === category) }))
    .filter(({ list }) => list.length);
}

/** New place: straight into the only destination, or asks which one first. */
async function newPlace(tripId: string): Promise<void> {
  const dests = repo.ordered('destinations', tripId);
  if (dests.length === 1) return openPlaceForm(dests[0].id);
  const destId = await pickOption('¿En qué destino está?', dests.map((d, i) => ({
    value: d.id, label: `${i + 1}. ${d.name}`, detail: formatRange(d.startDate, d.endDate),
  })));
  if (destId) openPlaceForm(destId);
}

/** Section for the trip page: how many places by category, a way in, and the add button. */
export function tripChecklistSection(trip: Trip): string {
  if (!repo.ordered('destinations', trip.id).length) return '';
  const places = tripPlaces(trip.id);
  const total = places.length;
  const byCategory = groups(places);
  const href = `#/viaje/${trip.id}/checklist`;
  return `
    <section class="section">
      <div class="section-head"><h2>Checklist</h2>${byCategory.length ? `<a href="${href}">Ver todo</a>` : ''}</div>
      ${byCategory.length
        ? `<a class="checklist-summary" href="${href}">
            <span class="checklist-total"><strong>${total} lugar${total === 1 ? '' : 'es'}</strong>${icon('chevron')}</span>
            <span class="checklist-cats">${byCategory.map(({ category, list }) => `
              <span class="checklist-cat" style="--c:${PLACE_CATEGORIES[category].color}">${icon(PLACE_CATEGORIES[category].icon)} ${esc(PLACE_CATEGORIES[category].label)} <b>${list.length}</b></span>`).join('')}
            </span>
          </a>`
        : '<p class="field-hint doc-hint">Apunta playas, restaurantes, miradores o pueblos que no te quieres perder, y luego llévalos a un día.</p>'}
      <button class="btn btn-block doc-import" data-new-place>${icon('plus')} Nuevo lugar</button>
    </section>`;
}

export function bindTripChecklist(root: HTMLElement, trip: Trip): void {
  on(root, '[data-new-place]', () => void newPlace(trip.id));
}

export function renderChecklist(root: HTMLElement, tripId: string): void {
  const trip = repo.get('trips', tripId);
  if (!trip) {
    root.innerHTML = `${topbar('Checklist', { back: '#/viajes' })}<div class="page">${emptyState('compass', 'Este viaje ya no existe.')}</div>`;
    return;
  }
  const dests = repo.ordered('destinations', tripId);
  const destName = new Map(dests.map((d) => [d.id, d.name]));
  const places = tripPlaces(tripId);
  // Day numbers are per destination, as in its itinerary.
  const daysOf = (place: Place): number[] => {
    const dayIds = repo.ordered('days', place.destinationId).map((d) => d.id);
    return [...new Set(repo.state().activities.filter((a) => a.placeId === place.id)
      .map((a) => dayIds.indexOf(a.dayId) + 1).filter((n) => n > 0))].sort((a, b) => a - b);
  };

  root.innerHTML = `
    ${topbar('', { back: `#/viaje/${trip.id}` })}
    <div class="page">
      <h1 class="page-title">Checklist</h1>
      <p class="muted page-sub">${esc(trip.title)}</p>
      ${!dests.length
        ? `<div style="margin-top:24px">${emptyState('pin', 'Añade primero un destino al viaje: cada lugar se guarda en el destino donde está.')}</div>`
        : places.length ? groups(places).map(({ category, list }) => `
          <section class="section checklist-group">
            <div class="section-head"><h2 class="cat-head" style="--c:${PLACE_CATEGORIES[category].color}">${icon(PLACE_CATEGORIES[category].icon)} ${esc(PLACE_CATEGORIES[category].label)}</h2><span class="muted">${list.length}</span></div>
            <div class="place-grid">${list.map((p) => placeCard(p, daysOf(p), dests.length > 1 ? destName.get(p.destinationId) ?? '' : '')).join('')}</div>
          </section>`).join('')
        : `<div style="margin-top:24px">${emptyState('compass', 'Tu checklist está vacía. Apunta playas, restaurantes, miradores, pueblos, excursiones…', { label: 'Añadir lugar', attr: 'data-new-place' })}</div>`}
    </div>
    ${dests.length ? `<button class="fab" data-new-place>${icon('plus')} Nuevo lugar</button>` : ''}`;

  const first = root.querySelector<HTMLElement>('.place-grid');
  if (first) stagger(first, `checklist-${tripId}`);
  on(root, '[data-open]', (button) => openPlaceCard(button.dataset.open!));
  on(root, '[data-add-it]', (button) => {
    const place = repo.get('places', button.dataset.addIt);
    if (place) void addToItinerary(place);
  });
  on(root, '[data-new-place]', () => void newPlace(tripId));
}
