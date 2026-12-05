// Mi Guía: places written once, filtered by category and mark, each one ready to drop into a day.
import { icon } from '../../shared/icons';
import { fold } from '../data/countries';
import * as repo from '../data/repo';
import { PLACE_CATEGORIES, type Destination, type Place, type PlaceCategory } from '../data/types';
import { addToItinerary, openPlaceCard, openPlaceForm } from '../ui/placecard';
import { cover, emptyState, esc, on, starsView } from './common';

type Mark = 'all' | 'favorite' | 'pending' | 'visited';
const filters = new Map<string, { category: PlaceCategory | 'all'; mark: Mark; query: string }>();

function stateFor(destId: string) {
  if (!filters.has(destId)) filters.set(destId, { category: 'all', mark: 'all', query: '' });
  return filters.get(destId)!;
}

function matches(place: Place, f: ReturnType<typeof stateFor>): boolean {
  if (f.category !== 'all' && place.category !== f.category) return false;
  if (f.mark === 'favorite' && !place.favorite) return false;
  if ((f.mark === 'pending' || f.mark === 'visited') && place.status !== f.mark) return false;
  const q = fold(f.query);
  return !q || fold(`${place.name} ${place.description} ${place.notes} ${place.address}`).includes(q);
}

function placeCard(place: Place): string {
  const info = PLACE_CATEGORIES[place.category];
  return `
    <article class="place-tile" data-place="${place.id}">
      <button type="button" class="place-photo" data-open="${place.id}" style="background:${cover(place.id, place.photoId)}" aria-label="Ver ${esc(place.name)}">
        <span class="badge">${info.emoji} ${esc(info.label)}</span>
        ${place.status === 'visited' ? `<span class="badge corner done">${icon('check')}</span>` : ''}
      </button>
      <div class="place-info">
        <button type="button" class="place-name" data-open="${place.id}">${esc(place.name)}</button>
        <div class="place-meta">${starsView(place.rating)}${place.price ? `<small>${esc(place.price)}</small>` : ''}</div>
        <div class="place-actions">
          <button type="button" class="icon-btn small ${place.favorite ? 'fav' : ''}" data-fav="${place.id}" aria-pressed="${place.favorite}" aria-label="Favorito">${icon('heart')}</button>
          <button type="button" class="btn btn-small" data-add-it="${place.id}">${icon('calendar')} Al itinerario</button>
        </div>
      </div>
    </article>`;
}

export function renderGuide(root: HTMLElement, dest: Destination): void {
  const f = stateFor(dest.id);
  const places = repo.state().places.filter((p) => p.destinationId === dest.id).sort((a, b) => a.name.localeCompare(b.name, 'es'));
  const counts = new Map<PlaceCategory, number>();
  places.forEach((p) => counts.set(p.category, (counts.get(p.category) ?? 0) + 1));
  if (f.category !== 'all' && !counts.has(f.category)) f.category = 'all';

  root.innerHTML = `
    <div class="search" style="margin-top:16px">${icon('search')}<input class="input" type="search" placeholder="Buscar en la guía" aria-label="Buscar en la guía"></div>
    <div class="chips scroll" style="margin-top:12px" role="group" aria-label="Categoría" data-keep-scroll="cats">
      <button class="chip" data-cat="all" aria-pressed="${f.category === 'all'}">Todas <span class="count">${places.length}</span></button>
      ${(Object.keys(PLACE_CATEGORIES) as PlaceCategory[]).filter((c) => counts.has(c)).map((c) => `
        <button class="chip" data-cat="${c}" aria-pressed="${f.category === c}">${PLACE_CATEGORIES[c].emoji} ${PLACE_CATEGORIES[c].label} <span class="count">${counts.get(c)}</span></button>`).join('')}
    </div>
    <div class="chips scroll" style="margin-top:8px" role="group" aria-label="Marcas">
      ${([['all', 'Todo'], ['favorite', '♥ Favoritos'], ['pending', 'Pendientes'], ['visited', 'Visitados']] as [Mark, string][]).map(([value, label]) =>
        `<button class="chip chip-soft" data-mark="${value}" aria-pressed="${f.mark === value}">${label}</button>`).join('')}
    </div>
    <div class="place-grid"></div>
    <button class="fab" data-new-place>${icon('plus')} Nuevo lugar</button>`;

  const input = root.querySelector<HTMLInputElement>('input[type=search]')!;
  const grid = root.querySelector<HTMLElement>('.place-grid')!;
  input.value = f.query;
  const paint = (): void => {
    const list = places.filter((p) => matches(p, f));
    if (list.length) grid.innerHTML = list.map(placeCard).join('');
    else if (!places.length) grid.innerHTML = emptyState('🧭', 'Tu guía de este destino está vacía. Apunta playas, restaurantes, miradores…', { label: 'Añadir lugar', attr: 'data-new-place' });
    else grid.innerHTML = '<p class="muted" style="grid-column:1/-1">Ningún lugar coincide con estos filtros.</p>';
  };
  paint();

  input.addEventListener('input', () => {
    f.query = input.value;
    paint();
  });
  on(root, '[data-cat]', (button) => {
    f.category = button.dataset.cat as PlaceCategory | 'all';
    root.querySelectorAll('[data-cat]').forEach((chip) => chip.setAttribute('aria-pressed', String(chip === button)));
    paint();
  });
  on(root, '[data-mark]', (button) => {
    f.mark = button.dataset.mark as Mark;
    root.querySelectorAll('[data-mark]').forEach((chip) => chip.setAttribute('aria-pressed', String(chip === button)));
    paint();
  });
  on(root, '[data-open]', (button) => openPlaceCard(button.dataset.open!));
  on(root, '[data-fav]', (button) => {
    const place = repo.get('places', button.dataset.fav);
    if (place) void repo.update('places', place.id, { favorite: !place.favorite });
  });
  on(root, '[data-add-it]', (button) => {
    const place = repo.get('places', button.dataset.addIt);
    if (place) void addToItinerary(place);
  });
  on(root, '[data-new-place]', () => openPlaceForm(dest.id, undefined, f.category !== 'all' ? { category: f.category } : {}));
}
