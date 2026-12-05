// Mi Mundo: the map of where I've been and want to go, with the numbers and what's next.
import { icon } from '../../shared/icons';
import { countryInfo } from '../data/countries';
import { formatRange, todayIso } from '../data/dates';
import * as repo from '../data/repo';
import type { CountryStatus } from '../data/types';
import { navigate } from '../ui/router';
import { openTripForm } from '../ui/tripform';
import { openSheet } from '../ui/sheet';
import { mountWorldMap } from '../ui/worldmap';
import { cover, emptyState, esc, on, topbar, tripCard, tripDates } from './common';

export function worldStats(): { countries: number; places: number; trips: number } {
  const { trips, destinations, countries, wishItems } = repo.state();
  const codes = new Set([...countries.map((c) => c.id), ...trips.flatMap((t) => t.countryCodes), ...destinations.map((d) => d.countryCode), ...wishItems.map((w) => w.countryCode ?? '')]);
  const visitedCountries = [...codes].filter((code) => code && repo.countryStatus(code) === 'visited').length;
  const doneTrips = new Set(trips.filter((t) => t.status === 'done').map((t) => t.id));
  const places = new Set(destinations.filter((d) => d.status === 'visited' || doneTrips.has(d.tripId)).map((d) => `${d.countryCode}:${d.name.trim().toLowerCase()}`));
  return { countries: visitedCountries, places: places.size, trips: trips.length };
}

export function renderWorld(root: HTMLElement): () => void {
  const state = repo.state();
  const stats = worldStats();
  const today = todayIso();
  const upcoming = state.trips
    .filter((trip) => trip.status !== 'done')
    .map((trip) => ({ trip, start: tripDates(trip).start }))
    .filter(({ start }) => !start || start >= today)
    .sort((a, b) => (a.start ?? '9999').localeCompare(b.start ?? '9999'))
    .map(({ trip }) => trip);
  const latest = [...state.destinations].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5);
  const wishes = state.wishItems.length;

  root.innerHTML = `
    ${topbar('')}
    <div class="page">
      <p class="page-kicker">Mi mundo</p>
      <h1 class="page-title">${stats.countries ? `${stats.countries} ${stats.countries === 1 ? 'país' : 'países'} y contando` : 'Tu mapa empieza aquí'}</h1>
      <div class="world-map" aria-label="Mapa de países visitados y deseados"></div>
      <div class="map-legend">
        <span><i style="background:#5f7f6a"></i>Visitados</span>
        <span><i style="background:#8fb0c6"></i>Deseados</span>
        <span class="muted">Toca un país para marcarlo</span>
      </div>
      <div class="stats">
        <div class="stat"><b>${stats.countries}</b><span>${stats.countries === 1 ? 'país visitado' : 'países visitados'}</span></div>
        <div class="stat"><b>${stats.places}</b><span>${stats.places === 1 ? 'ciudad o isla visitada' : 'ciudades e islas visitadas'}</span></div>
        <div class="stat"><b>${stats.trips}</b><span>${stats.trips === 1 ? 'viaje en total' : 'viajes en total'}</span></div>
      </div>

      <section class="section">
        <div class="section-head"><h2>Próximos viajes</h2><a href="#/viajes">Ver todos</a></div>
        ${upcoming.length ? `<div class="carousel">${upcoming.map((trip) => tripCard(trip, true)).join('')}</div>`
          : emptyState('🧳', 'No hay viajes en el horizonte.', { label: 'Planear un viaje', attr: 'data-new-trip' })}
      </section>

      <section class="section">
        <div class="section-head"><h2>Últimos destinos</h2></div>
        ${latest.length ? `<div class="panel">${latest.map((dest) => `
          <a class="row" href="#/destino/${dest.id}">
            <span class="thumb" style="background:${cover(dest.id, dest.coverPhotoId)}"></span>
            <span class="row-main"><strong>${esc(dest.name)}</strong><small>${countryInfo(dest.countryCode).flag} ${esc(countryInfo(dest.countryCode).name)} · ${esc(formatRange(dest.startDate, dest.endDate))}</small></span>
            ${icon('chevron')}
          </a>`).join('')}</div>` : '<p class="muted">Aún no has añadido destinos.</p>'}
      </section>

      <a class="wish-banner" href="#/wishlist">
        <span class="wish-emoji">✨</span>
        <span><strong>Mi wishlist</strong><small>${wishes ? `${wishes} sueño${wishes === 1 ? '' : 's'} por cumplir` : 'Apunta los sitios con los que sueñas'}</small></span>
        ${icon('chevron')}
      </a>
    </div>`;

  on(root, '[data-new-trip]', () => openTripForm());
  return mountWorldMap(root.querySelector<HTMLElement>('.world-map')!, (code) => repo.countryStatus(code), openCountrySheet);
}

const STATUS_LABEL: Record<CountryStatus, string> = { visited: 'Visitado', wished: 'Deseado', none: 'Sin marcar' };

export function openCountrySheet(code: string): void {
  const info = countryInfo(code);
  const status = repo.countryStatus(code);
  const trips = repo.state().trips.filter((t) => t.countryCodes.includes(code)).length;
  const body = document.createElement('div');
  body.innerHTML = `
    <p class="muted">${esc(STATUS_LABEL[status])}${trips ? ` · ${trips} viaje${trips === 1 ? '' : 's'}` : ''}</p>
    <div class="segmented" role="radiogroup" aria-label="Estado">
      ${(['visited', 'wished', 'none'] as CountryStatus[]).map((s) => `<button type="button" role="radio" aria-checked="${s === status}" data-status="${s}">${STATUS_LABEL[s]}</button>`).join('')}
    </div>
    ${status !== repo.get('countries', code)?.status && status !== 'none' ? '<p class="field-hint" style="margin-top:10px">El estado sale de tus viajes o tu wishlist.</p>' : ''}`;
  const sheet = openSheet({
    title: `${info.flag} ${info.name}`,
    body,
    actions: [{ label: 'Ver país', primary: true, onClick: () => navigate(`/pais/${code}`) }],
  });
  body.addEventListener('click', async (event) => {
    const button = (event.target as HTMLElement).closest<HTMLElement>('[data-status]');
    if (!button) return;
    await repo.setCountryStatus(code, button.dataset.status as CountryStatus, info);
    sheet.close();
  });
}
