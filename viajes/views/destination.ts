// Destination page: header plus three tabs — Mi Itinerario, Checklist and the map.
import { icon } from '../../shared/icons';
import { showToast } from '../../shared/toast';
import { countryInfo } from '../data/countries';
import { dayCount, formatRange } from '../data/dates';
import * as repo from '../data/repo';
import { DESTINATION_KINDS, type Destination } from '../data/types';
import { openDestinationForm } from '../ui/destform';
import { pickAndSavePhoto } from '../ui/photos';
import './destination.css';
import { navigate, type DestinationTab } from '../ui/router';
import { confirmDelete } from '../ui/sheet';
import { cover, emptyState, esc, on, openMenu, topbar } from './common';
import { renderDestinationMap } from './destmap';
import { renderGuide } from './guide';
import { renderItinerary } from './itinerary';

const TABS: { id: DestinationTab; label: string }[] = [
  { id: 'itinerario', label: 'Mi itinerario' },
  { id: 'guia', label: 'Checklist' },
  { id: 'mapa', label: 'Mapa' },
];

let lastTab = -1;

/** Starts the pill where the previous tab was and lets CSS slide it to the current one. */
function slidePill(pill: HTMLElement, index: number): void {
  pill.style.setProperty('--tab', String(lastTab >= 0 ? lastTab : index));
  const from = lastTab;
  lastTab = index;
  if (from < 0 || from === index) return;
  requestAnimationFrame(() => requestAnimationFrame(() => {
    pill.classList.add('moving');
    pill.style.setProperty('--tab', String(index));
  }));
}

function destinationMenu(dest: Destination): void {
  openMenu(dest.name, [
    { label: 'Editar destino', icon: 'edit', run: () => openDestinationForm(dest.tripId, dest) },
    {
      label: 'Cambiar foto', icon: 'image', run: async () => {
        const old = dest.coverPhotoId;
        const photo = await pickAndSavePhoto('destination', dest.id);
        if (!photo) return;
        await repo.update('destinations', dest.id, { coverPhotoId: photo.id });
        if (old) await repo.remove('photos', old);
      },
    },
    { label: 'Ver el viaje', icon: 'suitcase', run: () => navigate(`/viaje/${dest.tripId}`) },
    {
      label: 'Borrar destino', icon: 'trash', danger: true, run: async () => {
        if (!(await confirmDelete(`«${dest.name}»`, repo.cascadeCount('destinations', dest.id)))) return;
        await repo.remove('destinations', dest.id);
        navigate(`/viaje/${dest.tripId}`);
        showToast('Destino borrado', dest.name, { icon: icon('trash') });
      },
    },
  ]);
}

export function renderDestination(root: HTMLElement, id: string, tab: DestinationTab): (() => void) | void {
  const dest = repo.get('destinations', id);
  if (!dest) {
    root.innerHTML = `${topbar('Destino', { back: '#/viajes' })}<div class="page">${emptyState('pin', 'Este destino ya no existe.')}</div>`;
    return;
  }
  const trip = repo.get('trips', dest.tripId);
  const days = dayCount(dest.startDate, dest.endDate);
  const country = countryInfo(dest.countryCode);
  const siblings = repo.ordered('destinations', dest.tripId);
  const order = siblings.findIndex((d) => d.id === id);

  root.innerHTML = `
    ${topbar(dest.name, { back: `#/viaje/${dest.tripId}`, onPhoto: true, actions: `<button class="icon-btn on-photo" data-menu aria-label="Opciones del destino">${icon('more')}</button>` })}
    <header class="hero hero-short" style="background:${cover(dest.id, dest.coverPhotoId)}">
      <div class="hero-inner">
        <div class="hero-glass">
          <span class="hero-kind">${country.flag} ${esc(country.name)} · ${esc(DESTINATION_KINDS[dest.kind])}</span>
          <h1>${esc(dest.name)}</h1>
          <p>${esc(formatRange(dest.startDate, dest.endDate))}${days ? ` · ${days} día${days === 1 ? '' : 's'}` : ''}</p>
          ${trip ? `<p class="hero-sub">${order + 1}.ª parada de <a href="#/viaje/${trip.id}">${esc(trip.title)}</a></p>` : ''}
        </div>
      </div>
    </header>
    <div class="page">
      <nav class="tabs dest-tabs" aria-label="Secciones del destino">
        <span class="tab-pill" aria-hidden="true"></span>
        ${TABS.map((t) => `<a href="#/destino/${id}${t.id === 'itinerario' ? '' : `/${t.id}`}" ${t.id === tab ? 'aria-current="page"' : ''}>${t.label}</a>`).join('')}
      </nav>
      <div class="dest-content"></div>
    </div>`;

  on(root, '[data-menu]', () => destinationMenu(dest));
  slidePill(root.querySelector<HTMLElement>('.tab-pill')!, TABS.findIndex((t) => t.id === tab));
  const content = root.querySelector<HTMLElement>('.dest-content')!;
  if (tab === 'guia') return renderGuide(content, dest);
  if (tab === 'mapa') return renderDestinationMap(content, dest);
  return renderItinerary(content, dest);
}
