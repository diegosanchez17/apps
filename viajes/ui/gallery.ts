// Photo gallery for any entity: grid, multi-upload, full-screen swipe viewer with caption and delete.
import { icon } from '../../shared/icons';
import { escapeHtml } from '../../shared/html';
import * as repo from '../data/repo';
import type { EntityType, Photo } from '../data/types';
import { choosePhotos, savePhoto } from './photos';
import { confirmDelete } from './sheet';

export function galleryHtml(entityId: string, limit?: number): string {
  const photos = repo.ordered('photos', entityId).filter((photo) => !isCover(photo));
  const shown = limit ? photos.slice(0, limit) : photos;
  return `<div class="gallery">
    ${shown.map((photo, index) => `<button type="button" class="gallery-item" data-photo-index="${index}" style="background-image:url('${repo.photoUrl(photo.id)}')" aria-label="Ver foto ${index + 1}"></button>`).join('')}
    <button type="button" class="gallery-add" data-gallery-add aria-label="Añadir fotos">${icon('plus')}<span>Añadir fotos</span></button>
  </div>`;
}

/** Covers and place/activity photos live in their own field; the gallery shows the rest. */
function isCover(photo: Photo): boolean {
  const { trips, destinations, countries, places, activities, wishItems } = repo.state();
  return [...trips, ...destinations, ...countries, ...wishItems].some((row) => row.coverPhotoId === photo.id)
    || [...places, ...activities].some((row) => row.photoId === photo.id);
}

export function bindGallery(root: HTMLElement, entityType: EntityType, entityId: string): void {
  root.addEventListener('click', async (event) => {
    const target = event.target as HTMLElement;
    if (target.closest('[data-gallery-add]')) {
      const files = await choosePhotos(true);
      for (const file of files) {
        if (!(await savePhoto(entityType, entityId, file))) break;
      }
      return;
    }
    const item = target.closest<HTMLElement>('[data-photo-index]');
    if (item) openViewer(entityId, Number(item.dataset.photoIndex));
  });
}

export function openViewer(entityId: string, start: number): void {
  const photos = repo.ordered('photos', entityId).filter((photo) => !isCover(photo));
  if (!photos.length) return;
  const layer = document.createElement('div');
  layer.className = 'viewer';
  layer.setAttribute('role', 'dialog');
  layer.setAttribute('aria-modal', 'true');
  layer.setAttribute('aria-label', 'Fotos');
  layer.innerHTML = `
    <div class="viewer-track">${photos.map((photo) => `
      <figure class="viewer-slide" data-id="${photo.id}">
        <img src="${repo.photoUrl(photo.id)}" alt="${escapeHtml(photo.caption)}">
      </figure>`).join('')}</div>
    <div class="viewer-bar">
      <button class="icon-btn" data-close aria-label="Cerrar">${icon('close')}</button>
      <span class="viewer-count"></span>
      <button class="icon-btn" data-delete aria-label="Borrar foto">${icon('trash')}</button>
    </div>
    <input class="viewer-caption" placeholder="Añade un pie de foto" aria-label="Pie de foto">`;
  document.body.appendChild(layer);
  document.body.classList.add('sheet-open');
  const track = layer.querySelector<HTMLElement>('.viewer-track')!;
  const caption = layer.querySelector<HTMLInputElement>('.viewer-caption')!;
  const count = layer.querySelector<HTMLElement>('.viewer-count')!;
  let index = start;

  const sync = (): void => {
    index = Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
    const photo = photos[index];
    count.textContent = `${index + 1} / ${photos.length}`;
    if (document.activeElement !== caption) caption.value = photo?.caption ?? '';
  };
  requestAnimationFrame(() => {
    track.scrollLeft = start * track.clientWidth;
    sync();
  });
  track.addEventListener('scroll', () => window.requestAnimationFrame(sync), { passive: true });

  let timer = 0;
  caption.addEventListener('input', () => {
    const photo = photos[index];
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      photo.caption = caption.value;
      void repo.update('photos', photo.id, { caption: caption.value });
    }, 400);
  });

  const close = (): void => {
    caption.blur();
    layer.remove();
    document.body.classList.remove('sheet-open');
    document.removeEventListener('keydown', onKey);
  };
  const onKey = (event: KeyboardEvent): void => {
    if (event.key === 'Escape') close();
    if (event.key === 'ArrowRight') track.scrollBy({ left: track.clientWidth, behavior: 'smooth' });
    if (event.key === 'ArrowLeft') track.scrollBy({ left: -track.clientWidth, behavior: 'smooth' });
  };
  document.addEventListener('keydown', onKey);
  layer.querySelector('[data-close]')!.addEventListener('click', close);
  layer.querySelector('[data-delete]')!.addEventListener('click', async () => {
    const photo = photos[index];
    if (!photo || !(await confirmDelete('esta foto'))) return;
    await repo.remove('photos', photo.id);
    close();
  });
}
