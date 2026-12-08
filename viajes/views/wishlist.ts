// Wishlist: the places and experiences I dream of. Their countries show on the map.
import { icon } from '../../shared/icons';
import { showToast } from '../../shared/toast';
import { countryInfo } from '../data/countries';
import * as repo from '../data/repo';
import type { WishItem } from '../data/types';
import { openFormSheet, withoutPhoto, type Field } from '../ui/form';
import { coverStyle } from '../ui/cover';
import { bindGallery, galleryHtml } from '../ui/gallery';
import { changeEntityPhoto, savePhoto } from '../ui/photos';
import { navigate } from '../ui/router';
import { replaceEntityPhoto } from '../data/photorefs';
import { confirmDelete, openSheet } from '../ui/sheet';
import { navigate as transition } from '../../shared/motion';
import { cover, emptyState, esc, isSmallView, on, setSmallView, topbar, zoomButton } from './common';
import { getPrefs } from '../ui/prefs';

function fields(): Field[] {
  return [
    { key: 'name', label: 'Nombre', type: 'text', required: true, placeholder: 'Ver auroras boreales' },
    { key: 'countryCode', label: 'País', type: 'country' },
    { key: 'notes', label: 'Notas', type: 'textarea' },
    { key: 'coverPhotoId', label: 'Foto de portada', type: 'photo' },
  ];
}

/** The card's picture: its own cover; older wishes used their first photo. */
function wishCover(item: WishItem): string | undefined {
  return item.coverPhotoId ?? repo.ordered('photos', item.id)[0]?.id;
}

function openWishForm(item?: WishItem): void {
  if (!item) {
    openFormSheet({
      title: 'Nuevo deseo',
      fields: fields(),
      values: {},
      createLabel: 'Guardar',
      onCreate: async (values) => {
        const code = (values.countryCode as string) || undefined;
        const name = String(values.name).trim();
        const created = await repo.create('wishItems', { kind: 'lugar', name, countryCode: code, links: [], notes: String(values.notes ?? ''), photoIds: [] });
        if (code) await repo.ensureCountry(code, countryInfo(code));
        if (values.coverPhotoId instanceof Blob) {
          const photo = await savePhoto('wishItem', created.id, values.coverPhotoId);
          if (photo) await repo.update('wishItems', created.id, { coverPhotoId: photo.id });
        }
      },
    });
    return;
  }
  openFormSheet({
    title: 'Editar deseo',
    fields: withoutPhoto(fields()),
    values: { ...item },
    onChange: async (key, value) => {
      if (key === 'name' && !String(value).trim()) return;
      if (key === 'coverPhotoId') {
        const blob = value instanceof Blob ? value : null;
        return replaceEntityPhoto('wishItems', item.id, 'coverPhotoId', blob ? () => savePhoto('wishItem', item.id, blob) : null);
      }
      if (key === 'countryCode' && value) await repo.ensureCountry(String(value), countryInfo(String(value)));
      await repo.update('wishItems', item.id, { [key]: value || (key === 'countryCode' ? undefined : value) } as Partial<WishItem>);
    },
  });
}

async function makeTrip(item: WishItem): Promise<void> {
  const codes = item.countryCode ? [item.countryCode] : [];
  const trip = await repo.create('trips', {
    title: item.kind === 'pais' ? item.name : `Viaje a ${item.name}`, countryCodes: codes, status: 'planning',
    currency: getPrefs().currency, memories: '', rating: 0,
  });
  if ((item.kind === 'ciudad' || item.kind === 'isla') && item.countryCode) {
    await repo.create('destinations', { tripId: trip.id, countryCode: item.countryCode, name: item.name, kind: item.kind === 'isla' ? 'island' : 'city', status: 'planned' } as never);
  }
  showToast('Viaje creado', 'Sigue en tu wishlist hasta que lo borres.', { icon: icon('suitcase') });
  navigate(`/viaje/${trip.id}`);
}

/** Country and notes of a wish, at the top of its sheet. */
function wishInfo(item: WishItem): string {
  const country = item.countryCode ? countryInfo(item.countryCode) : null;
  return `${country ? `<p class="muted">${country.flag} ${esc(country.name)}</p>` : ''}
    ${item.notes ? `<p style="white-space:pre-line">${esc(item.notes)}</p>` : ''}`;
}

function openWish(item: WishItem): void {
  const current = (): WishItem => repo.get('wishItems', item.id) ?? item;
  const body = document.createElement('div');
  body.innerHTML = `
    <div class="wish-info">${wishInfo(item)}</div>
    <h3 style="margin:18px 0 10px">Más fotos</h3>
    ${galleryHtml(item.id)}
`;
  let off = (): void => undefined;
  const sheet = openSheet({
    title: item.name,
    hero: coverStyle(item.id, repo.photoUrl(wishCover(item))),
    onHeroPhoto: async (hero) => {
      const id = await changeEntityPhoto('wishItems', item.id, 'coverPhotoId', 'wishItem');
      if (id) hero.style.background = coverStyle(item.id, repo.photoUrl(id));
    },
    onClose: () => off(),
    body,
    tall: true,
    actions: [
      {
        label: 'Borrar', danger: true, quiet: true, onClick: async () => {
          if (!(await confirmDelete(`«${current().name}»`, repo.cascadeCount('wishItems', item.id)))) return false;
          await repo.remove('wishItems', item.id);
        },
      },
      {
        label: 'Editar', onClick: () => {
          openWishForm(current());
          return false; // The wish stays open under the form.
        },
      },
      { label: 'Cerrar', primary: true, onClick: () => undefined },
      { label: 'Convertir en viaje', icon: icon('suitcase'), wide: true, onClick: () => void makeTrip(current()) },
    ],
  });
  bindGallery(body, 'wishItem', item.id);
  // Edits and new photos arrive through the repo; refresh the sheet in place.
  off = repo.subscribe(() => {
    const fresh = repo.get('wishItems', item.id);
    if (!fresh) return;
    sheet.el.querySelector('.sheet-head h2')!.textContent = fresh.name;
    body.querySelector('.wish-info')!.innerHTML = wishInfo(fresh);
    const gallery = body.querySelector('.gallery');
    if (gallery) gallery.outerHTML = galleryHtml(item.id);
  });
}

export function renderWishlist(root: HTMLElement): void {
  const items = [...repo.state().wishItems].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const list = items;

  // Large: one wish per row. Small (the default): two per row. Switching redraws the page, not the handlers:
  // they are delegated on `root` and bound once below.
  const draw = (): void => {
    const small = isSmallView('wishlist-size', true);
    root.innerHTML = `
      ${topbar('', { actions: list.length ? zoomButton(small) : undefined })}
      <div class="page">
        <h1 class="page-title">Algún día…</h1>
        <div class="wish-grid ${small ? '' : 'is-large'}">
          ${list.length ? list.map((item) => {
            const country = item.countryCode ? countryInfo(item.countryCode) : null;
            return `<button type="button" class="photo-card ${small ? 'small' : ''} wish-card" data-wish="${item.id}" style="background:${cover(item.id, wishCover(item))}">
              <h3>${esc(item.name)}</h3>
              <div class="meta">${country ? `<span>${country.flag} ${esc(country.name)}</span>` : ''}${item.notes ? `<span class="wish-note">${esc(item.notes)}</span>` : ''}</div>
            </button>`;
          }).join('') : emptyState('sparkle', 'Apunta aquí los sitios y experiencias con los que sueñas.', { label: 'Añadir deseo', attr: 'data-new' })}
        </div>
      </div>
      <button class="fab" data-new>${icon('plus')} Nuevo deseo</button>`;
  };
  draw();

  on(root, '[data-wish]', (button) => {
    const item = repo.get('wishItems', button.dataset.wish);
    if (item) openWish(item);
  });
  on(root, '[data-new]', () => openWishForm());
  on(root, '[data-zoom]', () => {
    setSmallView('wishlist-size', !isSmallView('wishlist-size', true));
    transition('fade', draw);
  });
}
