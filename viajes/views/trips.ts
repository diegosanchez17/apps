// Mis Viajes: every trip as a big photo card, with status filters and search.
import { icon } from '../../shared/icons';
import { fold } from '../data/countries';
import * as repo from '../data/repo';
import type { Trip, TripStatus } from '../data/types';
import { openTripForm } from '../ui/tripform';
import { todayIso } from '../data/dates';
import { navigate as transition } from '../../shared/motion';
import {
  countryNames, emptyState, fitTitleLines, isSmallView, on, setSmallView, stagger, topbar, tripCard, tripDates, tripDestinations,
  zoomButton,
} from './common';

let filter: TripStatus | 'all' = 'all';
/** Large: one trip per row, like the next trip. Small: two per row. */
const SIZE_KEY = 'trips-size';
let query = '';

function matches(trip: Trip, q: string): boolean {
  if (!q) return true;
  const text = [trip.title, countryNames(trip.countryCodes), ...tripDestinations(trip.id).map((d) => d.name)].join(' ');
  return fold(text).includes(q);
}

/** Newest first; undated trips (still dreams) at the end. */
function byDate(a: Trip, b: Trip): number {
  const da = tripDates(a).start ?? '';
  const db = tripDates(b).start ?? '';
  if (!da || !db) return da ? -1 : db ? 1 : b.createdAt.localeCompare(a.createdAt);
  return db.localeCompare(da);
}

/** Soonest first, for upcoming trips; undated ones at the end. */
function bySoonest(a: Trip, b: Trip): number {
  const da = tripDates(a).start ?? '';
  const db = tripDates(b).start ?? '';
  if (!da || !db) return da ? -1 : db ? 1 : a.createdAt.localeCompare(b.createdAt);
  return da.localeCompare(db);
}

/** The upcoming trip that starts soonest (dated ones first). */
function nextTrip(list: Trip[]): Trip | undefined {
  const today = todayIso();
  return list
    .filter((trip) => trip.status === 'planning')
    .map((trip) => ({ trip, start: tripDates(trip).start }))
    .filter(({ start }) => !start || start >= today)
    .sort((a, b) => (a.start ?? '9999').localeCompare(b.start ?? '9999'))[0]?.trip;
}

export function renderTrips(root: HTMLElement): () => void {
  const all = [...repo.state().trips].sort(byDate);
  const counts: Record<TripStatus | 'all', number> = { all: all.length, done: 0, planning: 0 };
  all.forEach((trip) => counts[trip.status]++);
  const labels: Record<TripStatus | 'all', string> = { all: 'Todos', planning: 'Próximos', done: 'Realizados' };

  root.innerHTML = `
    ${topbar('', { actions: all.length ? zoomButton(isSmallView(SIZE_KEY, true)) : undefined })}
    <div class="page">
      <h1 class="page-title">Mis viajes</h1>
      <div class="search" style="margin-top:18px">${icon('search')}<input class="input" type="search" placeholder="Buscar por viaje, país o destino" aria-label="Buscar viajes"></div>
      <div class="chips scroll" style="margin-top:12px" role="group" aria-label="Filtrar por estado" data-keep-scroll="filters">
        ${(['all', 'planning', 'done'] as const).map((key) => `
          <button class="chip" data-filter="${key}" aria-pressed="${filter === key}">
            ${labels[key]} <span class="count">${counts[key]}</span>
          </button>`).join('')}
      </div>
      <div class="card-grid trips-grid" style="margin-top:18px"></div>
    </div>
    <button class="fab" data-new>${icon('plus')} Nuevo viaje</button>`;

  const input = root.querySelector<HTMLInputElement>('input[type=search]')!;
  const grid = root.querySelector<HTMLElement>('.trips-grid')!;
  input.value = query;

  // Long words shrink the title instead of being split across lines.
  let unfit: (() => void)[] = [];
  const paint = (): void => {
    unfit.forEach((stop) => stop());
    unfit = [];
    const q = fold(query);
    const small = isSmallView(SIZE_KEY, true);
    grid.classList.toggle('is-large', !small);
    const list = all.filter((trip) => (filter === 'all' || trip.status === filter) && matches(trip, q));
    if (filter === 'planning') list.sort(bySoonest);
    // Under «Todos», the closest upcoming trip leads, big, above the rest. «Próximos» and «Realizados» are
    // plain lists of their own trips.
    const next = filter === 'all' && !q ? nextTrip(list) : undefined;
    const rest = list.filter((trip) => trip !== next);
    if (list.length) {
      grid.innerHTML = (next ? tripCard(next, false, true) : '')
        + (next && rest.length ? '<p class="grid-label">Todos tus viajes</p>' : '')
        + rest.map((trip) => tripCard(trip, small)).join('');
      stagger(grid, 'trips');
      unfit = [...grid.querySelectorAll<HTMLElement>('.photo-card h3')].map((h3) => fitTitleLines(h3, 5));
    }
    else if (!all.length) grid.innerHTML = emptyState('compass', 'Aún no hay viajes. Empieza por el primero.', { label: 'Nuevo viaje', attr: 'data-new' });
    else grid.innerHTML = `<p class="muted">Ningún viaje coincide${query ? ` con «${query.replace(/[<>&]/g, '')}»` : ''}.</p>`;
  };
  paint();

  input.addEventListener('input', () => {
    query = input.value;
    paint();
  });
  on(root, '[data-filter]', (button) => {
    filter = button.dataset.filter as typeof filter;
    root.querySelectorAll('[data-filter]').forEach((chip) => chip.setAttribute('aria-pressed', String(chip === button)));
    paint();
  });
  on(root, '[data-new]', () => openTripForm());
  on(root, '[data-zoom]', (button) => {
    const small = !isSmallView(SIZE_KEY, true);
    setSmallView(SIZE_KEY, small);
    transition('fade', () => {
      button.outerHTML = zoomButton(small);
      paint();
    });
  });
  return () => unfit.forEach((stop) => stop());
}
