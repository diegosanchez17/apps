// Checklist: every place and activity saved for the destination, grouped by category, each ready to drop into a day.
// No filters here on purpose: the global search already finds things.
import { icon } from '../../shared/icons';
import * as repo from '../data/repo';
import { PLACE_CATEGORIES, type Destination, type Place, type PlaceCategory } from '../data/types';
import { addToItinerary, openPlaceCard, openPlaceForm } from '../ui/placecard';
import { cover, emptyState, esc, on, stagger, starsView } from './common';

function placeCard(place: Place, days: number[]): string {
  const info = PLACE_CATEGORIES[place.category];
  return `
    <article class="place-tile" data-place="${place.id}">
      <button type="button" class="place-photo" data-open="${place.id}" style="background:${cover(place.id, place.photoId)}" aria-label="Ver ${esc(place.name)}">
        <span class="badge">${icon(info.icon)} ${esc(info.label)}</span>
        ${days.length ? `<span class="badge corner" title="En el itinerario">${icon('calendar')} ${days.join(', ')}</span>` : ''}
      </button>
      <div class="place-info">
        <button type="button" class="place-name" data-open="${place.id}">${esc(place.name)}</button>
        <div class="place-meta">${starsView(place.rating)}${place.price ? `<small>${esc(place.price)}</small>` : ''}</div>
        <div class="place-actions">
          <button type="button" class="btn btn-small" data-add-it="${place.id}">${icon('calendar')} Al itinerario</button>
        </div>
      </div>
    </article>`;
}

export function renderGuide(root: HTMLElement, dest: Destination): void {
  const places = repo.state().places.filter((p) => p.destinationId === dest.id).sort((a, b) => a.name.localeCompare(b.name, 'es'));
  const dayIds = repo.ordered('days', dest.id).map((d) => d.id);
  const daysOf = (place: Place): number[] => [...new Set(repo.state().activities.filter((a) => a.placeId === place.id)
    .map((a) => dayIds.indexOf(a.dayId) + 1).filter((n) => n > 0))].sort((a, b) => a - b);
  const groups = (Object.keys(PLACE_CATEGORIES) as PlaceCategory[])
    .map((category) => ({ category, list: places.filter((p) => p.category === category) }))
    .filter(({ list }) => list.length);

  root.innerHTML = `
    ${places.length ? groups.map(({ category, list }) => `
      <section class="section checklist-group">
        <div class="section-head"><h2 class="cat-head" style="--c:${PLACE_CATEGORIES[category].color}">${icon(PLACE_CATEGORIES[category].icon)} ${esc(PLACE_CATEGORIES[category].label)}</h2><span class="muted">${list.length}</span></div>
        <div class="place-grid">${list.map((p) => placeCard(p, daysOf(p))).join('')}</div>
      </section>`).join('')
    : `<div style="margin-top:20px">${emptyState('compass', 'Tu checklist de este destino está vacía. Apunta playas, restaurantes, miradores, excursiones…', { label: 'Añadir lugar', attr: 'data-new-place' })}</div>`}
    <button class="fab" data-new-place>${icon('plus')} Nuevo lugar</button>`;

  const first = root.querySelector<HTMLElement>('.place-grid');
  if (first) stagger(first, `guide-${dest.id}`);
  on(root, '[data-open]', (button) => openPlaceCard(button.dataset.open!));
  on(root, '[data-add-it]', (button) => {
    const place = repo.get('places', button.dataset.addIt);
    if (place) void addToItinerary(place);
  });
  on(root, '[data-new-place]', () => openPlaceForm(dest.id));
}
