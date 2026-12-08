// Checklist of the whole trip: places saved first, without a destination, grouped by category. The destination
// comes when a place is added to a day; with more than one destination each tile then says which.
// No filters on purpose: the global search already finds things.
import { icon } from '../../shared/icons';
import * as repo from '../data/repo';
import { PLACE_CATEGORIES, type Place, type PlaceCategory, type Trip } from '../data/types';
import { addToItinerary, openPlaceCard, openPlaceForm } from '../ui/placecard';
import { cover, emptyState, esc, on, stagger, starsView, topbar } from './common';

function placeCard(place: Place, days: string, destName: string): string {
  return `
    <article class="place-tile" data-place="${place.id}">
      <button type="button" class="place-photo" data-open="${place.id}" style="background:${cover(place.id, place.photoId)}" aria-label="Ver ${esc(place.name)}">
        ${days ? `<span class="badge corner" title="En el itinerario">${icon('calendar')} ${esc(days)}</span>` : ''}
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

/** The category's glyph, white on a small tile of its colour. */
function catTile(category: PlaceCategory): string {
  const info = PLACE_CATEGORIES[category];
  return `<span class="cat-tile" style="--c:${info.color}">${icon(info.icon)}</span>`;
}

function groups(places: Place[]): { category: PlaceCategory; list: Place[] }[] {
  return (Object.keys(PLACE_CATEGORIES) as PlaceCategory[])
    .map((category) => ({ category, list: places.filter((p) => p.category === category) }))
    .filter(({ list }) => list.length);
}

/** Section for the trip page: how many places by category, a way in, and the add button. */
export function tripChecklistSection(trip: Trip): string {
  const places = repo.tripPlaces(trip.id);
  const total = places.length;
  const byCategory = groups(places);
  const href = `#/viaje/${trip.id}/checklist`;
  return `
    <section class="section">
      <div class="section-head"><h2>Checklist</h2>${byCategory.length ? `<a href="${href}">Ver todo</a>` : ''}</div>
      ${byCategory.length
        ? `<a class="checklist-summary" href="${href}">
            <span class="checklist-total"><strong>${total} lugar${total === 1 ? '' : 'es'}</strong>${icon('chevron')}</span>
            <span class="checklist-bar" aria-hidden="true">${byCategory.map(({ category, list }) => `<i style="--c:${PLACE_CATEGORIES[category].color};flex-grow:${list.length}"></i>`).join('')}</span>
            <span class="checklist-cats">${byCategory.map(({ category, list }) => `
              <span class="checklist-cat"><i class="cat-dot" style="--c:${PLACE_CATEGORIES[category].color}"></i><span class="checklist-cat-name">${esc(PLACE_CATEGORIES[category].label)}</span><b>${list.length}</b></span>`).join('')}
            </span>
          </a>`
        : '<p class="field-hint doc-hint">Apunta playas, restaurantes, miradores o pueblos que no te quieres perder, y luego llévalos a un día.</p>'}
      <button class="btn btn-block doc-import" data-new-place>${icon('plus')} Nuevo lugar</button>
    </section>`;
}

export function bindTripChecklist(root: HTMLElement, trip: Trip): void {
  on(root, '[data-new-place]', () => openPlaceForm(trip.id));
}

export function renderChecklist(root: HTMLElement, tripId: string): void {
  const trip = repo.get('trips', tripId);
  if (!trip) {
    root.innerHTML = `${topbar('Checklist', { back: '#/viajes' })}<div class="page">${emptyState('compass', 'Este viaje ya no existe.')}</div>`;
    return;
  }
  const many = repo.ordered('destinations', tripId).length > 1;
  const places = repo.tripPlaces(tripId);
  // Day numbers are per destination, as in its itinerary; the destination name goes on its own line.
  const daysOf = (place: Place): string => [...new Set(repo.placeDays(place).map(({ number }) => number))].sort((a, b) => a - b).join(', ');
  const destOf = (place: Place): string => (many ? repo.placeDestinations(place).map((d) => d.name).join(' · ') : '');

  root.innerHTML = `
    ${topbar('', { back: `#/viaje/${trip.id}` })}
    <div class="page">
      <h1 class="page-title">Checklist</h1>
      <p class="muted page-sub">${esc(trip.title)}</p>
      ${places.length ? groups(places).map(({ category, list }) => `
          <section class="section checklist-group">
            <div class="section-head"><h2 class="cat-head">${catTile(category)} ${esc(PLACE_CATEGORIES[category].label)}</h2><span class="cat-count">${list.length}</span></div>
            <div class="place-grid">${list.map((p) => placeCard(p, daysOf(p), destOf(p))).join('')}</div>
          </section>`).join('')
        : `<div style="margin-top:24px">${emptyState('compass', 'Tu checklist está vacía. Apunta playas, restaurantes, miradores, pueblos, excursiones…', { label: 'Añadir lugar', attr: 'data-new-place' })}</div>`}
    </div>
    <button class="fab" data-new-place>${icon('plus')} Nuevo lugar</button>`;

  const first = root.querySelector<HTMLElement>('.place-grid');
  if (first) stagger(first, `checklist-${tripId}`);
  on(root, '[data-open]', (button) => openPlaceCard(button.dataset.open!));
  on(root, '[data-add-it]', (button) => {
    const place = repo.get('places', button.dataset.addIt);
    if (place) void addToItinerary(place);
  });
  on(root, '[data-new-place]', () => openPlaceForm(tripId));
}
