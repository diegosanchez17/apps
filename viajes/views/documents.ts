// Documents of a trip, grouped by category, plus the summary shown on the trip page above the budget.
import { icon } from '../../shared/icons';
import { formatShort } from '../data/dates';
import { formatSize, kindOf } from '../data/documents';
import * as repo from '../data/repo';
import { DOCUMENT_CATEGORIES, type DocumentCategory, type Trip, type TripDocument } from '../data/types';
import { importDocument, openDocument } from '../ui/documents';
import { emptyState, esc, on, stagger, topbar } from './common';

const KIND_LABEL = { pdf: 'PDF', image: 'Imagen', file: 'Archivo' } as const;

function groups(tripId: string): { category: DocumentCategory; list: TripDocument[] }[] {
  const docs = repo.state().documents.filter((doc) => doc.tripId === tripId)
    .sort((a, b) => a.name.localeCompare(b.name, 'es'));
  return (Object.keys(DOCUMENT_CATEGORIES) as DocumentCategory[])
    .map((category) => ({ category, list: docs.filter((doc) => doc.category === category) }))
    .filter(({ list }) => list.length);
}

function categoryIcon(category: DocumentCategory): string {
  const info = DOCUMENT_CATEGORIES[category];
  return `<span class="doc-icon" style="--c:${info.color}">${icon(info.icon)}</span>`;
}

/** Section for the trip page: what is saved, by category, and the import button. */
export function tripDocumentsSection(trip: Trip): string {
  const byCategory = groups(trip.id);
  const href = `#/viaje/${trip.id}/documentos`;
  return `
    <section class="section">
      <div class="section-head"><h2>Documentos</h2>${byCategory.length ? `<a href="${href}">Ver todos</a>` : ''}</div>
      ${byCategory.length
        ? `<div class="panel doc-list">${byCategory.map(({ category, list }) => `
          <a class="row" href="${href}">${categoryIcon(category)}
            <span class="row-main"><strong>${esc(DOCUMENT_CATEGORIES[category].label)}</strong><small>${list.length} documento${list.length === 1 ? '' : 's'}</small></span>
            ${icon('chevron')}
          </a>`).join('')}</div>`
        : '<p class="field-hint doc-hint">Billetes, reservas, seguros y pasaportes, guardados en tu móvil y a mano sin conexión.</p>'}
      <button class="btn btn-block doc-import" data-import-doc>${icon('upload')} Importar documento</button>
    </section>`;
}

export function bindTripDocuments(root: HTMLElement, trip: Trip): void {
  on(root, '[data-import-doc]', () => void importDocument(trip.id));
}

export function renderDocuments(root: HTMLElement, tripId: string): () => void {
  const trip = repo.get('trips', tripId);
  if (!trip) {
    root.innerHTML = `${topbar('Documentos', { back: '#/viajes' })}<div class="page">${emptyState('file', 'Este viaje ya no existe.')}</div>`;
    return () => undefined;
  }
  const urls: string[] = [];
  const thumb = (doc: TripDocument): string => {
    if (kindOf(doc.blob.type) !== 'image') return categoryIcon(doc.category);
    const url = URL.createObjectURL(doc.blob);
    urls.push(url);
    return `<span class="doc-icon doc-thumb" style="background-image:url('${url}')"></span>`;
  };
  const byCategory = groups(tripId);

  root.innerHTML = `
    ${topbar('', { back: `#/viaje/${trip.id}` })}
    <div class="page">
      <h1 class="page-title">Documentos</h1>
      <p class="muted page-sub">${esc(trip.title)}</p>
      ${byCategory.length ? byCategory.map(({ category, list }) => `
        <section class="section doc-group">
          <div class="section-head"><h2 class="cat-head" style="--c:${DOCUMENT_CATEGORIES[category].color}">${icon(DOCUMENT_CATEGORIES[category].icon)} ${esc(DOCUMENT_CATEGORIES[category].label)}</h2><span class="muted">${list.length}</span></div>
          <div class="panel doc-list">${list.map((doc) => `
            <button type="button" class="row row-btn" data-doc="${doc.id}">${thumb(doc)}
              <span class="row-main"><strong>${esc(doc.name)}</strong><small>${KIND_LABEL[kindOf(doc.blob.type)]} · ${formatSize(doc.size)} · ${formatShort(doc.createdAt.slice(0, 10))}</small></span>
              ${icon('chevron')}
            </button>`).join('')}</div>
        </section>`).join('')
        : `<div style="margin-top:24px">${emptyState('file', 'Guarda aquí billetes, reservas, seguros y pasaportes para tenerlos a mano sin conexión.', { label: 'Importar documento', attr: 'data-import-doc' })}</div>`}
    </div>
    ${byCategory.length ? `<button class="fab" data-import-doc>${icon('plus')} Importar</button>` : ''}`;

  const first = root.querySelector<HTMLElement>('.page');
  if (first) stagger(first, `docs-${tripId}`);
  on(root, '[data-doc]', (button) => {
    const doc = repo.get('documents', button.dataset.doc);
    if (doc) openDocument(doc);
  });
  on(root, '[data-import-doc]', () => void importDocument(tripId));
  return () => urls.forEach((url) => URL.revokeObjectURL(url));
}
