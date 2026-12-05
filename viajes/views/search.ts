// Global search across trips, destinations, guide places and the wishlist, accent-insensitive.
import { icon } from '../../shared/icons';
import { countryInfo, fold } from '../data/countries';
import { formatRange } from '../data/dates';
import * as repo from '../data/repo';
import { PLACE_CATEGORIES, WISH_KINDS, type PlaceCategory } from '../data/types';
import { openPlaceCard } from '../ui/placecard';
import { cover, esc, on, topbar } from './common';

let query = '';
let category: PlaceCategory | 'all' = 'all';

function hit(text: string, q: string): boolean {
  return fold(text).includes(q);
}

export function renderSearch(root: HTMLElement): void {
  root.innerHTML = `
    ${topbar('')}
    <div class="page">
      <p class="page-kicker">Buscar</p>
      <h1 class="page-title">¿Qué buscas?</h1>
      <div class="search" style="margin-top:18px">${icon('search')}<input class="input" type="search" placeholder="Playas, Bangkok, ramen…" aria-label="Buscar en todo" enterkeyhint="search"></div>
      <div class="chips scroll" style="margin-top:12px" role="group" aria-label="Categoría de lugar" data-keep-scroll="searchcats">
        <button class="chip chip-soft" data-scat="all" aria-pressed="${category === 'all'}">Todo</button>
        ${(Object.keys(PLACE_CATEGORIES) as PlaceCategory[]).map((c) => `<button class="chip chip-soft" data-scat="${c}" aria-pressed="${category === c}">${icon(PLACE_CATEGORIES[c].icon)} ${PLACE_CATEGORIES[c].label}</button>`).join('')}
      </div>
      <div class="results" aria-live="polite"></div>
    </div>`;

  const input = root.querySelector<HTMLInputElement>('input')!;
  const results = root.querySelector<HTMLElement>('.results')!;
  input.value = query;

  const paint = (): void => {
    const q = fold(query);
    const state = repo.state();
    if (!q && category === 'all') {
      results.innerHTML = '<p class="muted" style="margin-top:20px">Busca entre tus viajes, destinos, lugares de tus checklists y tu wishlist. O elige una categoría para ver todos tus lugares de ese tipo.</p>';
      return;
    }
    const destName = (id: string): string => repo.get('destinations', id)?.name ?? '';
    const trips = category === 'all' ? state.trips.filter((t) => hit(`${t.title} ${t.countryCodes.map((c) => countryInfo(c).name).join(' ')}`, q)) : [];
    const dests = category === 'all' ? state.destinations.filter((d) => hit(`${d.name} ${countryInfo(d.countryCode).name}`, q)) : [];
    const places = state.places.filter((p) => (category === 'all' || p.category === category)
      && (!q || hit(`${p.name} ${p.description} ${p.notes} ${p.address} ${destName(p.destinationId)}`, q)));
    const wishes = category === 'all' ? state.wishItems.filter((w) => hit(`${w.name} ${w.notes} ${w.countryCode ? countryInfo(w.countryCode).name : ''}`, q)) : [];
    const groups = [
      trips.length && `<section class="section"><div class="section-head"><h2>Viajes</h2></div><div class="panel">${trips.map((t) => `
        <a class="row" href="#/viaje/${t.id}"><span class="thumb" style="background:${cover(t.id, t.coverPhotoId)}"></span>
        <span class="row-main"><strong>${esc(t.title)}</strong><small>${t.countryCodes.map((c) => countryInfo(c).flag).join(' ')} ${esc(formatRange(t.startDate, t.endDate))}</small></span>${icon('chevron')}</a>`).join('')}</div></section>`,
      dests.length && `<section class="section"><div class="section-head"><h2>Destinos</h2></div><div class="panel">${dests.map((d) => `
        <a class="row" href="#/destino/${d.id}"><span class="thumb" style="background:${cover(d.id, d.coverPhotoId)}"></span>
        <span class="row-main"><strong>${esc(d.name)}</strong><small>${countryInfo(d.countryCode).flag} ${esc(formatRange(d.startDate, d.endDate))}</small></span>${icon('chevron')}</a>`).join('')}</div></section>`,
      places.length && `<section class="section"><div class="section-head"><h2>Lugares</h2></div><div class="panel">${places.map((p) => `
        <button type="button" class="row row-btn" data-place="${p.id}"><span class="thumb" style="background:${cover(p.id, p.photoId)}">${p.photoId ? '' : icon(PLACE_CATEGORIES[p.category].icon)}</span>
        <span class="row-main"><strong>${esc(p.name)}</strong><small>${esc(PLACE_CATEGORIES[p.category].label)} · ${esc(destName(p.destinationId))}</small></span>${icon('chevron')}</button>`).join('')}</div></section>`,
      wishes.length && `<section class="section"><div class="section-head"><h2>Wishlist</h2></div><div class="panel">${wishes.map((w) => `
        <a class="row" href="#/wishlist"><span class="thumb">${icon(WISH_KINDS[w.kind].icon)}</span>
        <span class="row-main"><strong>${esc(w.name)}</strong><small>${esc(WISH_KINDS[w.kind].label)}</small></span>${icon('chevron')}</a>`).join('')}</div></section>`,
    ].filter(Boolean);
    results.innerHTML = groups.length ? groups.join('') : `<p class="muted" style="margin-top:20px">Nada coincide${query ? ` con «${esc(query)}»` : ''}.</p>`;
  };
  paint();

  input.addEventListener('input', () => {
    query = input.value;
    paint();
  });
  on(root, '[data-scat]', (button) => {
    category = button.dataset.scat as typeof category;
    root.querySelectorAll('[data-scat]').forEach((chip) => chip.setAttribute('aria-pressed', String(chip === button)));
    paint();
  });
  on(root, '[data-place]', (button) => openPlaceCard(button.dataset.place!));
}
