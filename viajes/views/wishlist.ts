// Wishlist: countries, cities, islands, places, experiences and activities I dream of. Countries show on the map.
import { icon } from '../../shared/icons';
import { showToast } from '../../shared/toast';
import { countryInfo } from '../data/countries';
import { normalizeUrl } from '../data/links';
import * as repo from '../data/repo';
import { WISH_KINDS, type WishItem, type WishKind } from '../data/types';
import { openFormSheet, type Field } from '../ui/form';
import { coverStyle } from '../ui/cover';
import { bindGallery, galleryHtml } from '../ui/gallery';
import { savePhoto } from '../ui/photos';
import { navigate } from '../ui/router';
import { confirmDelete, openSheet } from '../ui/sheet';
import { cover, emptyState, esc, on, topbar } from './common';

let kindFilter: WishKind | 'all' = 'all';

function fields(): Field[] {
  return [
    { key: 'kind', label: 'Tipo', type: 'segmented', options: (Object.keys(WISH_KINDS) as WishKind[]).map((value) => ({ value, label: `${WISH_KINDS[value].emoji} ${WISH_KINDS[value].label}` })) },
    { key: 'name', label: 'Nombre', type: 'text', required: true, placeholder: 'Ver auroras boreales' },
    { key: 'countryCode', label: 'País', type: 'country', hint: 'Si es un país, se marcará como «deseado» en tu mapa.' },
    { key: 'links', label: 'Enlaces', type: 'textarea', placeholder: 'Uno por línea' },
    { key: 'notes', label: 'Notas', type: 'textarea' },
  ];
}

function parseLinks(text: unknown): string[] {
  return String(text ?? '').split(/\s*\n\s*/).map(normalizeUrl).filter(Boolean);
}

function firstPhoto(item: WishItem): string | undefined {
  return repo.ordered('photos', item.id)[0]?.id;
}

function openWishForm(item?: WishItem): void {
  if (!item) {
    openFormSheet({
      title: 'Nuevo deseo',
      fields: [...fields(), { key: 'photo', label: 'Foto', type: 'photo' }],
      values: { kind: kindFilter === 'all' ? 'lugar' : kindFilter },
      createLabel: 'Guardar',
      onCreate: async (values) => {
        const kind = values.kind as WishKind;
        const code = (values.countryCode as string) || undefined;
        const name = String(values.name).trim();
        const created = await repo.create('wishItems', { kind, name, countryCode: code, links: parseLinks(values.links), notes: String(values.notes ?? ''), photoIds: [] });
        if (code) await repo.ensureCountry(code, countryInfo(code));
        if (values.photo instanceof Blob) await savePhoto('wishItem', created.id, values.photo);
      },
    });
    return;
  }
  openFormSheet({
    title: 'Editar deseo',
    fields: fields(),
    values: { ...item, links: item.links.join('\n') },
    onChange: async (key, value) => {
      if (key === 'name' && !String(value).trim()) return;
      if (key === 'links') return void repo.update('wishItems', item.id, { links: parseLinks(value) });
      if (key === 'countryCode' && value) await repo.ensureCountry(String(value), countryInfo(String(value)));
      await repo.update('wishItems', item.id, { [key]: value || (key === 'countryCode' ? undefined : value) } as Partial<WishItem>);
    },
  });
}

async function makeTrip(item: WishItem): Promise<void> {
  const codes = item.countryCode ? [item.countryCode] : [];
  const trip = await repo.create('trips', {
    title: item.kind === 'pais' ? item.name : `Viaje a ${item.name}`, countryCodes: codes, status: 'pending',
    currency: 'EUR', memories: '', rating: 0,
  });
  if ((item.kind === 'ciudad' || item.kind === 'isla') && item.countryCode) {
    await repo.create('destinations', { tripId: trip.id, countryCode: item.countryCode, name: item.name, kind: item.kind === 'isla' ? 'island' : 'city', status: 'planned' } as never);
  }
  showToast('Viaje creado', 'Sigue en tu wishlist hasta que lo borres.', { icon: icon('suitcase') });
  navigate(`/viaje/${trip.id}`);
}

function openWish(item: WishItem): void {
  const info = WISH_KINDS[item.kind];
  const country = item.countryCode ? countryInfo(item.countryCode) : null;
  const body = document.createElement('div');
  body.innerHTML = `
    <p class="muted">${info.emoji} ${esc(info.label)}${country ? ` · ${country.flag} ${esc(country.name)}` : ''}</p>
    ${item.notes ? `<p style="white-space:pre-line">${esc(item.notes)}</p>` : ''}
    ${item.links.length ? `<div class="link-row">${item.links.map((link) => {
      let host = link;
      try { host = new URL(link).hostname.replace(/^www\./, ''); } catch { /* keep text */ }
      return `<a class="btn btn-small" href="${esc(link)}" target="_blank" rel="noopener noreferrer">${icon('link')} ${esc(host)}</a>`;
    }).join('')}</div>` : ''}
    <h3 style="margin:18px 0 10px">Fotos</h3>
    ${galleryHtml(item.id)}
    <div class="form-footer">
      <button type="button" class="btn" data-trip>${icon('suitcase')} Convertir en viaje</button>
      <button type="button" class="btn btn-ghost danger-text" data-delete>${icon('trash')} Borrar</button>
    </div>`;
  let off = (): void => undefined;
  const sheet = openSheet({
    title: item.name,
    hero: coverStyle(item.id, repo.photoUrl(firstPhoto(item))),
    onClose: () => off(),
    body,
    tall: true,
    actions: [{ label: 'Editar', onClick: () => openWishForm(item) }, { label: 'Cerrar', primary: true, onClick: () => undefined }],
  });
  bindGallery(body, 'wishItem', item.id);
  // New photos arrive through the repo; refresh the gallery in place.
  off = repo.subscribe(() => {
    const gallery = body.querySelector('.gallery');
    if (gallery) gallery.outerHTML = galleryHtml(item.id);
  });
  body.querySelector('[data-trip]')!.addEventListener('click', async () => {
    sheet.close();
    await makeTrip(item);
  });
  body.querySelector('[data-delete]')!.addEventListener('click', async () => {
    if (!(await confirmDelete(`«${item.name}»`, repo.cascadeCount('wishItems', item.id)))) return;
    await repo.remove('wishItems', item.id);
    sheet.close();
  });
}

export function renderWishlist(root: HTMLElement): void {
  const items = [...repo.state().wishItems].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const counts = new Map<WishKind, number>();
  items.forEach((item) => counts.set(item.kind, (counts.get(item.kind) ?? 0) + 1));
  if (kindFilter !== 'all' && !counts.has(kindFilter)) kindFilter = 'all';
  const list = items.filter((item) => kindFilter === 'all' || item.kind === kindFilter);

  root.innerHTML = `
    ${topbar('')}
    <div class="page">
      <p class="page-kicker">Wishlist</p>
      <h1 class="page-title">Algún día…</h1>
      <div class="chips scroll" style="margin-top:18px" role="group" aria-label="Tipo" data-keep-scroll="kinds">
        <button class="chip" data-kind="all" aria-pressed="${kindFilter === 'all'}">Todo <span class="count">${items.length}</span></button>
        ${(Object.keys(WISH_KINDS) as WishKind[]).filter((k) => counts.has(k)).map((k) => `
          <button class="chip" data-kind="${k}" aria-pressed="${kindFilter === k}">${WISH_KINDS[k].emoji} ${WISH_KINDS[k].label} <span class="count">${counts.get(k)}</span></button>`).join('')}
      </div>
      <div class="wish-grid">
        ${list.length ? list.map((item) => {
          const country = item.countryCode ? countryInfo(item.countryCode) : null;
          return `<button type="button" class="photo-card small wish-card" data-wish="${item.id}" style="background:${cover(item.id, firstPhoto(item))}">
            <span class="badge">${WISH_KINDS[item.kind].emoji} ${esc(WISH_KINDS[item.kind].label)}</span>
            <h3>${esc(item.name)}</h3>
            <div class="meta">${country ? `<span>${country.flag} ${esc(country.name)}</span>` : ''}${item.notes ? `<span class="wish-note">${esc(item.notes)}</span>` : ''}</div>
          </button>`;
        }).join('') : emptyState('✨', 'Apunta aquí los sitios y experiencias con los que sueñas.', { label: 'Añadir deseo', attr: 'data-new' })}
      </div>
    </div>
    <button class="fab" data-new>${icon('plus')} Nuevo deseo</button>`;

  on(root, '[data-kind]', (button) => {
    kindFilter = button.dataset.kind as typeof kindFilter;
    navigate('/wishlist');
  });
  on(root, '[data-wish]', (button) => {
    const item = repo.get('wishItems', button.dataset.wish);
    if (item) openWish(item);
  });
  on(root, '[data-new]', () => openWishForm());
}
