// Mi Mundo: the map of where I've been and want to go, with the numbers and what's next.
import { icon } from '../../shared/icons';
import { countryInfo, worldShare } from '../data/countries';
import { formatRange, todayIso } from '../data/dates';
import * as repo from '../data/repo';
import type { CountryStatus, Trip } from '../data/types';
import { navigate } from '../ui/router';
import { openTripForm } from '../ui/tripform';
import { openSheet } from '../ui/sheet';
import { mountWorldMap, type WorldMap } from '../ui/worldmap';
import { countryNames, cover, emptyState, esc, flags, on, stagger, topbar, tripDates, tripDestinations } from './common';

/** Map colours, shared with the world map: pastel pink for visited, pastel orange for upcoming. */
export const VISITED_COLOR = 'var(--done)';
export const UPCOMING_COLOR = 'var(--next)';

export function worldStats(): { countries: number; upcoming: number; share: number; trips: number; doneTrips: number } {
  const { trips, destinations, countries } = repo.state();
  const codes = new Set([...countries.map((c) => c.id), ...trips.flatMap((t) => t.countryCodes), ...destinations.map((d) => d.countryCode)]);
  const statuses = [...codes].filter(Boolean).map((code) => repo.countryStatus(code));
  const visited = statuses.filter((s) => s === 'visited').length;
  return {
    countries: visited,
    upcoming: statuses.filter((s) => s === 'wished').length,
    share: worldShare(visited),
    trips: trips.length,
    doneTrips: trips.filter((t) => t.status === 'done').length,
  };
}

let ringsDrawn = false;

/** A donut made of coloured arcs over a sand track, with a number in the middle. */
function ring(parts: { value: number; color: string }[], total: number, center: string, label: string): string {
  const r = 40;
  const length = 2 * Math.PI * r;
  let offset = 0;
  const arcs = parts.map(({ value, color }) => {
    const size = total > 0 ? (Math.max(0, value) / total) * length : 0;
    const dash = `${size.toFixed(2)} ${(length - size).toFixed(2)}`;
    const arc = size > 0 ? `<circle data-arc="${dash}" r="${r}" cx="50" cy="50" fill="none" style="stroke:${color}" stroke-width="9"
      stroke-dasharray="${ringsDrawn ? dash : `0 ${length.toFixed(2)}`}" stroke-dashoffset="${(-offset).toFixed(2)}" />` : '';
    offset += size;
    return arc;
  }).join('');
  return `<figure class="ring">
    <div class="ring-chart"><svg viewBox="0 0 100 100" aria-hidden="true"><g transform="rotate(-90 50 50)">
      <circle r="${r}" cx="50" cy="50" fill="none" style="stroke:var(--sand-2)" stroke-width="9" />${arcs}</g></svg>
    <figcaption><b>${center}</b><span class="sr-only">${label}</span></figcaption></div>
  </figure>`;
}

/** Upcoming trip: the name above the photo, all of it framed in the upcoming colour. */
function nextTripCard(trip: Trip): string {
  const { start, end } = tripDates(trip);
  const count = tripDestinations(trip.id).length;
  return `
    <a class="next-card" href="#/viaje/${trip.id}">
      <h3>${esc(trip.title || 'Viaje sin título')}</h3>
      <span class="next-photo" style="background:${cover(trip.id, trip.coverPhotoId)}"></span>
      <span class="next-meta">
        <span>${flags(trip.countryCodes)} ${esc(countryNames(trip.countryCodes))}</span>
        <span>${esc(formatRange(start, end))}</span>
        <span>${count} destino${count === 1 ? '' : 's'}</span>
      </span>
    </a>`;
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

  root.innerHTML = `
    ${topbar('')}
    <div class="page">
      <h1 class="page-title">${stats.countries ? `${stats.countries} ${stats.countries === 1 ? 'país' : 'países'} y contando` : 'Tu mapa empieza aquí'}</h1>
      <div class="map-panel">
        <div class="world-map" aria-label="Mapa de países visitados y próximos"></div>
        <button type="button" class="icon-btn map-full-btn" data-map-full aria-pressed="false" aria-label="Ver el mapa a pantalla completa">${icon('expand')}</button>
        <div class="map-legend">
          <span><i style="background:${VISITED_COLOR}"></i>Visitados</span>
          <span><i style="background:${UPCOMING_COLOR}"></i>Próximos</span>
        </div>
      </div>
      <div class="world-stats">
        ${ring([{ value: stats.share, color: VISITED_COLOR }], 100, `${stats.share}%`, 'del mundo visto')}
        <dl class="stat-lines">
          <div style="--c:${VISITED_COLOR}"><dt>${stats.countries === 1 ? 'País visitado' : 'Países visitados'}</dt><dd>${stats.countries}</dd></div>
          <div style="--c:${UPCOMING_COLOR}"><dt>${stats.upcoming === 1 ? 'País próximo' : 'Países próximos'}</dt><dd>${stats.upcoming}</dd></div>
          <div style="--c:var(--text)"><dt>${stats.trips === 1 ? 'Viaje en total' : 'Viajes en total'}</dt><dd>${stats.trips}</dd></div>
        </dl>
      </div>

      <section class="section section-next">
        <div class="section-head"><h2>Próximos viajes</h2><a href="#/viajes">Ver todos</a></div>
        ${upcoming.length ? `<div class="carousel next-carousel">${upcoming.map(nextTripCard).join('')}</div>`
          : emptyState('suitcase', 'No hay viajes en el horizonte.', { label: 'Planear un viaje', attr: 'data-new-trip' })}
      </section>

    </div>`;

  on(root, '[data-new-trip]', () => openTripForm());
  if (!ringsDrawn) {
    ringsDrawn = true;
    // Two frames so the empty arcs are painted before they grow.
    requestAnimationFrame(() => requestAnimationFrame(() => {
      root.querySelectorAll<SVGCircleElement>('circle[data-arc]').forEach((arc) => arc.setAttribute('stroke-dasharray', arc.dataset.arc!));
    }));
  }
  const carousel = root.querySelector<HTMLElement>('.carousel');
  if (carousel) stagger(carousel, 'world');
  const worldMap = mountWorldMap(root.querySelector<HTMLElement>('.world-map')!, (code) => repo.countryStatus(code), openCountrySheet);
  const unfull = setupFullMap(root.querySelector<HTMLElement>('.map-panel')!, worldMap);
  return () => {
    unfull();
    worldMap.destroy();
  };
}

/** The corner button blows the map up to the whole screen to pan and zoom freely; the same button or Esc brings it back. */
function setupFullMap(panel: HTMLElement, worldMap: WorldMap): () => void {
  const button = panel.querySelector<HTMLButtonElement>('[data-map-full]')!;
  const setFull = (full: boolean): void => {
    panel.classList.toggle('is-full', full);
    document.body.classList.toggle('map-full-open', full);
    button.setAttribute('aria-pressed', String(full));
    button.setAttribute('aria-label', full ? 'Salir de pantalla completa' : 'Ver el mapa a pantalla completa');
    button.innerHTML = icon(full ? 'close' : 'expand');
    // Leaflet notices the new size through its ResizeObserver; wait a frame so the world fits the new box.
    if (!full) requestAnimationFrame(() => worldMap.fitWorld());
  };
  button.addEventListener('click', () => setFull(!panel.classList.contains('is-full')));
  const onKey = (event: KeyboardEvent): void => {
    if (event.key === 'Escape' && panel.classList.contains('is-full')) setFull(false);
  };
  document.addEventListener('keydown', onKey);
  return () => {
    document.removeEventListener('keydown', onKey);
    document.body.classList.remove('map-full-open');
  };
}

const STATUS_LABEL: Record<CountryStatus, string> = { visited: 'Visitado', wished: 'Próximo', none: 'Sin marcar' };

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
    ${status !== repo.get('countries', code)?.status && status !== 'none' ? '<p class="field-hint" style="margin-top:10px">El estado sale de tus viajes.</p>' : ''}`;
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
