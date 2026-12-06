// Mi Mundo: the map of where I've been and want to go, with the numbers and what's next.
import { icon } from '../../shared/icons';
import { WORLD_COUNTRIES, countryInfo, searchCountries, worldShare } from '../data/countries';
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

let dialDrawn = false;
const PLANE = 'M20.5 15.5l-7-4.5V5.5a1.5 1.5 0 0 0-3 0V11l-7 4.5V17l7-2v4l-2 1.5V22l3.5-1 3.5 1v-1.5l-2-1.5v-4l7 2z';

/**
 * The world as a dial of 195 ticks, one per country: long pink ones for those visited, orange for the next
 * ones, short sand for the rest. The first time, the ticks light up one after another behind a small plane
 * flying round the dial. The plane circles just outside; the share of the world sits in the middle, well inside the ticks.
 */
function worldDial(visited: number, upcoming: number, share: number): string {
  const total = WORLD_COUNTRIES;
  const seen = Math.min(visited, total);
  const next = Math.min(upcoming, total - seen);
  const sweep = 1300; // ms for the plane to fly over the visited ticks.
  const ticks = Array.from({ length: total }, (_, i) => {
    const kind = i < seen ? 'seen' : i < seen + next ? 'next' : 'rest';
    const inner = kind === 'seen' ? 35 : kind === 'next' ? 38.5 : 42;
    const angle = (i / total) * 360;
    const delay = kind === 'seen' ? Math.round((i / Math.max(1, seen)) * sweep) : kind === 'next' ? sweep + (i - seen) * 12 : 0;
    return `<line class="dial-tick ${kind}" x1="50" y1="${50 - inner}" x2="50" y2="3" transform="rotate(${angle.toFixed(2)} 50 50)" style="--d:${delay}"/>`;
  }).join('');
  const end = (seen / total) * 360;
  const plane = seen ? `<g class="dial-plane" style="--to:${end.toFixed(2)}deg;--t:${sweep}ms">
      <g transform="translate(50 -1.5) rotate(90) translate(-4.8 -4.8) scale(0.4)"><path d="${PLANE}"/></g></g>` : '';
  return `<figure class="dial ${dialDrawn ? '' : 'first'}">
    <div class="dial-chart">
      <svg viewBox="0 0 100 100" aria-hidden="true">${ticks}${plane}</svg>
      <figcaption><b>${share}<small>%</small></b><span>del mundo</span>
        <span class="sr-only">${seen} de ${total} países visitados</span></figcaption>
    </div>
  </figure>`;
}

/**
 * The counts as an airport departures board: a short label with its colour light, and the number on
 * split-flap tiles (always two) that flip into place the first time the screen opens.
 */
function departureBoard(rows: { label: string; value: number; color: string }[]): string {
  return `<dl class="board ${dialDrawn ? '' : 'first'}">${rows.map(({ label, value, color }, row) => {
    const digits = String(Math.min(99, Math.max(0, value))).padStart(2, '0').split('');
    return `<div style="--c:${color}">
      <dt><i aria-hidden="true"></i>${esc(label)}</dt>
      <dd aria-label="${value}">${digits.map((digit, i) => `<span class="flap" aria-hidden="true" style="--d:${(row * 2 + i) * 90 + 250}ms">${digit}</span>`).join('')}</dd>
    </div>`;
  }).join('')}</dl>`;
}

/** The heading: a big count of countries; before the first one, an invitation instead. */
function worldHeading(count: number): string {
  if (!count) {
    return `<header class="world-hero"><p class="world-kicker">Tu mapa</p><h1 class="world-count"><span class="world-unit">empieza aquí</span></h1></header>`;
  }
  return `<header class="world-hero">
    <p class="world-kicker">Has estado en</p>
    <h1 class="world-count"><span class="world-num">${count}</span><span class="world-side"><span class="world-unit">${count === 1 ? 'país' : 'países'}</span><span class="world-counting">y contando</span></span></h1>
  </header>`;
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
      ${worldHeading(stats.countries)}
      <div class="map-panel">
        <div class="map-tools">
          <form class="map-search" role="search">
            <button type="button" class="icon-btn map-search-btn" data-map-search aria-expanded="false" aria-label="Buscar un país">${icon('search')}</button>
            <input type="search" placeholder="Buscar un país" aria-label="Buscar un país en el mapa" autocomplete="off" enterkeyhint="search"
              role="combobox" aria-expanded="false" aria-controls="map-search-results">
            <ul class="map-search-results" id="map-search-results" role="listbox" hidden></ul>
          </form>
          <button type="button" class="icon-btn map-full-btn map-world-btn" data-map-world aria-label="Ver el mundo entero" hidden>${icon('globe')}</button>
          <button type="button" class="icon-btn map-full-btn" data-map-full aria-pressed="false" aria-label="Ver el mapa a pantalla completa">${icon('expand')}</button>
        </div>
        <div class="world-map" aria-label="Mapa de países visitados y próximos"></div>
      </div>
      <div class="world-stats">
        ${worldDial(stats.countries, stats.upcoming, stats.share)}
        ${departureBoard([
          { label: 'Visitados', value: stats.countries, color: VISITED_COLOR },
          { label: 'Próximos', value: stats.upcoming, color: UPCOMING_COLOR },
          { label: 'Viajes', value: stats.trips, color: 'var(--text)' },
        ])}
      </div>

      <section class="section section-next">
        <div class="section-head"><h2>Próximos viajes</h2><a href="#/viajes">Ver todos</a></div>
        ${upcoming.length ? `<div class="carousel next-carousel">${upcoming.map(nextTripCard).join('')}</div>`
          : emptyState('suitcase', 'No hay viajes en el horizonte.', { label: 'Planear un viaje', attr: 'data-new-trip' })}
      </section>

    </div>`;

  on(root, '[data-new-trip]', () => openTripForm());
  dialDrawn = true;
  const carousel = root.querySelector<HTMLElement>('.carousel');
  if (carousel) stagger(carousel, 'world');
  const worldMap = mountWorldMap(root.querySelector<HTMLElement>('.world-map')!, (code) => repo.countryStatus(code), openCountrySheet);
  const unfull = setupFullMap(root.querySelector<HTMLElement>('.map-panel')!, worldMap);
  setupMapSearch(root.querySelector<HTMLFormElement>('.map-search')!, worldMap);
  // Zoomed into a country: a globe button brings the whole world back.
  const worldBtn = root.querySelector<HTMLButtonElement>('[data-map-world]')!;
  worldMap.onZoomed((zoomedIn) => { worldBtn.hidden = !zoomedIn; });
  worldBtn.addEventListener('click', () => worldMap.fitWorld());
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
    requestAnimationFrame(() => worldMap.fitWorld());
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

const STATUS_COLOR: Record<CountryStatus, string> = { visited: VISITED_COLOR, wished: UPCOMING_COLOR, none: 'var(--sand-3)' };

/** Type a country, pick it: the map flies there and its sheet opens to mark it. */
function setupMapSearch(form: HTMLFormElement, worldMap: WorldMap): void {
  const input = form.querySelector('input')!;
  const list = form.querySelector<HTMLUListElement>('.map-search-results')!;
  let found: string[] = [];
  let active = 0;
  const paint = (): void => {
    list.hidden = !found.length;
    input.setAttribute('aria-expanded', String(!list.hidden));
    list.innerHTML = found.map((code, i) => {
      const info = countryInfo(code);
      const status = repo.countryStatus(code);
      return `<li role="option" id="map-opt-${i}" aria-selected="${i === active}" data-code="${code}">
        <span class="map-opt-flag">${info.flag}</span><span class="map-opt-name">${esc(info.name)}</span>
        <i style="background:${STATUS_COLOR[status]}" title="${STATUS_LABEL[status]}"></i></li>`;
    }).join('');
    if (found.length) input.setAttribute('aria-activedescendant', `map-opt-${active}`);
    else input.removeAttribute('aria-activedescendant');
  };
  const close = (): void => { found = []; paint(); };
  // A magnifier button that opens into the field towards the left; empty and unfocused, it folds back.
  const toggle = form.querySelector<HTMLButtonElement>('[data-map-search]')!;
  const setOpen = (open: boolean): void => {
    form.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    input.tabIndex = open ? 0 : -1;
    if (open) input.focus({ preventScroll: true });
  };
  input.tabIndex = -1;
  toggle.addEventListener('click', () => {
    if (!form.classList.contains('open')) setOpen(true);
    else if (!input.value) setOpen(false);
    else input.focus();
  });
  const pick = (code: string): void => {
    input.value = '';
    close();
    input.blur();
    setOpen(false);
    worldMap.focus(code);
    openCountrySheet(code);
  };
  input.addEventListener('input', () => {
    found = input.value.trim() ? searchCountries(input.value).slice(0, 6).map((c) => c.code) : [];
    active = 0;
    paint();
  });
  input.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (!found.length) return;
      event.preventDefault();
      active = (active + (event.key === 'ArrowDown' ? 1 : found.length - 1)) % found.length;
      paint();
    } else if (event.key === 'Escape') {
      input.value = '';
      close();
      setOpen(false);
      toggle.focus();
    }
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (found[active]) pick(found[active]);
  });
  // pointerdown so the pick lands before the input's blur closes the list.
  list.addEventListener('pointerdown', (event) => {
    const option = (event.target as HTMLElement).closest<HTMLElement>('[data-code]');
    if (!option) return;
    event.preventDefault();
    pick(option.dataset.code!);
  });
  input.addEventListener('blur', () => window.setTimeout(() => {
    close();
    if (!input.value && document.activeElement !== toggle) setOpen(false);
  }, 120));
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
