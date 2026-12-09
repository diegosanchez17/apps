// A country: its status, the trips and destinations there, and what's on the wishlist for it.
import { icon } from '../../shared/icons';
import { countryInfo } from '../data/countries';
import { countryPhoto } from '../data/countryphotos';
import { formatRange } from '../data/dates';
import * as repo from '../data/repo';
import { WISH_KINDS, type CountryStatus } from '../data/types';
import { coverColor, coverStyle, FADE } from '../ui/cover';
import { photoCornerHtml, pickAndSavePhoto } from '../ui/photos';
import { cover, emptyState, esc, on, topbar, tripCard } from './common';

const STATUS_LABEL: Record<CountryStatus, string> = { visited: 'Visitado', wished: 'Próximo', none: 'Sin marcar' };

export function renderCountry(root: HTMLElement, code: string): void {
  const info = countryInfo(code);
  const status = repo.countryStatus(code);
  const country = repo.get('countries', code);
  const state = repo.state();
  const trips = state.trips.filter((trip) => trip.countryCodes.includes(code));
  const dests = state.destinations.filter((dest) => dest.countryCode === code)
    .sort((a, b) => (a.startDate ?? '9999').localeCompare(b.startDate ?? '9999'));
  const wishes = state.wishItems.filter((item) => item.countryCode === code);
  // Your own photo if you chose one; otherwise a travel photo of the country from Wikimedia Commons.
  // A wide banner (7:1) fills the height and shows its middle.
  const own = repo.photoUrl(country?.coverPhotoId);
  const photo = own ? undefined : countryPhoto(code);
  const background = esc(photo?.wide
    ? `${FADE}, url("${photo.url}") 0% 50% / auto 100% no-repeat, ${coverColor(code)}`
    : coverStyle(code, own ?? photo?.url));

  root.innerHTML = `
    ${topbar(info.name, { back: '#/', onPhoto: true })}
    <header class="hero country-hero${photo?.wide ? ' is-wide' : ''}" style="background:${background}">
      <div class="hero-inner">
        <span class="hero-flag">${info.flag}</span>
        <h1>${esc(info.name)}</h1>
      </div>
      ${photoCornerHtml()}
    </header>
    <div class="page">
      <div class="segmented" role="radiogroup" aria-label="Estado del país" style="margin-top:18px">
        ${(['visited', 'wished', 'none'] as CountryStatus[]).map((s) => `<button type="button" role="radio" aria-checked="${s === status}" data-status="${s}">${STATUS_LABEL[s]}</button>`).join('')}
      </div>
      <section class="section">
        <div class="section-head"><h2>Viajes</h2></div>
        ${trips.length ? `<div class="card-grid">${trips.map((trip) => tripCard(trip, true)).join('')}</div>` : emptyState('suitcase', `Aún no hay viajes a ${info.name}.`)}
      </section>
      ${dests.length ? `<section class="section"><div class="section-head"><h2>Destinos</h2></div><div class="panel">${dests.map((dest) => `
        <a class="row" href="#/destino/${dest.id}">
          <span class="thumb" style="background:${cover(dest.id, dest.coverPhotoId)}"></span>
          <span class="row-main"><strong>${esc(dest.name)}</strong><small>${esc(formatRange(dest.startDate, dest.endDate))}</small></span>${icon('chevron')}
        </a>`).join('')}</div></section>` : ''}
      ${wishes.length ? `<section class="section"><div class="section-head"><h2>En mi wishlist</h2><a href="#/wishlist">Ver</a></div><div class="panel">${wishes.map((item) => `
        <div class="row"><span class="thumb">${icon(WISH_KINDS[item.kind].icon)}</span><span class="row-main"><strong>${esc(item.name)}</strong><small>${esc(item.notes)}</small></span></div>`).join('')}</div></section>` : ''}
    </div>`;
  const title = root.querySelector<HTMLElement>('.country-hero h1');
  requestAnimationFrame(() => fitTitle(title));
  void document.fonts.ready.then(() => fitTitle(title));

  on(root, '[data-status]', async (button) => {
    await repo.setCountryStatus(code, button.dataset.status as CountryStatus, info);
  });
  on(root, '[data-change-photo]', async () => {
    await repo.ensureCountry(code, info);
    const old = repo.get('countries', code)?.coverPhotoId;
    const photo = await pickAndSavePhoto('country', code);
    if (!photo) return;
    await repo.update('countries', code, { coverPhotoId: photo.id });
    if (old) await repo.remove('photos', old);
  });
}

/** Shrinks the name until its longest word fits on one line, so no word is split across two. */
function fitTitle(title: HTMLElement | null): void {
  if (!title?.isConnected) return;
  title.style.fontSize = '';
  if (title.scrollWidth <= title.clientWidth) return;
  const size = parseFloat(getComputedStyle(title).fontSize);
  title.style.fontSize = `${Math.floor(size * title.clientWidth / title.scrollWidth)}px`;
}
