// Documents of a trip, like a wallet: each one a ticket with its category's stub, grouped by category; plus the
// summary shown on the trip page above the budget.
import { icon } from '../../shared/icons';
import { formatShort } from '../data/dates';
import { formatSize, kindOf } from '../data/documents';
import * as repo from '../data/repo';
import { DOCUMENT_CATEGORIES, type DocumentCategory, type Trip, type TripDocument } from '../data/types';
import { importDocument, openDocument } from '../ui/documents';
import { pdfThumbnail } from '../ui/pdfview';
import { emptyState, esc, on, stagger, topbar } from './common';

const KIND_LABEL = { pdf: 'PDF', image: 'Imagen', file: 'Archivo' } as const;
const CATEGORIES = Object.keys(DOCUMENT_CATEGORIES) as DocumentCategory[];

// First pages of PDFs, drawn once per document while the app is open (a document's file never changes).
const pdfThumbs = new Map<string, Promise<string | null>>();
function pdfThumb(doc: TripDocument): Promise<string | null> {
  let thumb = pdfThumbs.get(doc.id);
  if (!thumb) {
    thumb = pdfThumbnail(doc.blob, 136).then((blob) => (blob ? URL.createObjectURL(blob) : null));
    pdfThumbs.set(doc.id, thumb);
  }
  return thumb;
}

function tripDocs(tripId: string): TripDocument[] {
  return repo.state().documents.filter((doc) => doc.tripId === tripId).sort((a, b) => a.name.localeCompare(b.name, 'es'));
}

function groups(tripId: string): { category: DocumentCategory; list: TripDocument[] }[] {
  const docs = tripDocs(tripId);
  return CATEGORIES.map((category) => ({ category, list: docs.filter((doc) => doc.category === category) })).filter(({ list }) => list.length);
}

/** The category's glyph, white on a small tile of its colour (as in the checklist). */
function catTile(category: DocumentCategory): string {
  const info = DOCUMENT_CATEGORIES[category];
  return `<span class="cat-tile" style="--c:${info.color}">${icon(info.icon)}</span>`;
}

/** One tile per category, to import straight into it. */
function categoryPicker(): string {
  return `<div class="doc-kinds">${CATEGORIES.map((category) => `
    <button type="button" class="doc-kind" data-import-doc="${category}">${catTile(category)}<span>${esc(DOCUMENT_CATEGORIES[category].label)}</span></button>`).join('')}
  </div>`;
}

/** Section for the trip page: how many documents by category, a way in, and the import button. */
export function tripDocumentsSection(trip: Trip): string {
  const byCategory = groups(trip.id);
  const total = byCategory.reduce((sum, { list }) => sum + list.length, 0);
  const href = `#/viaje/${trip.id}/documentos`;
  return `
    <section class="section">
      <div class="section-head"><h2>Documentos</h2>${total ? `<a href="${href}">Ver todos</a>` : ''}</div>
      ${total
        ? `<a class="checklist-summary" href="${href}">
            <span class="checklist-total"><strong>${total} documento${total === 1 ? '' : 's'}</strong>${icon('chevron')}</span>
            <span class="checklist-cats">${byCategory.map(({ category, list }) => `
              <span class="checklist-cat"><i class="cat-dot" style="--c:${DOCUMENT_CATEGORIES[category].color}"></i><span class="checklist-cat-name">${esc(DOCUMENT_CATEGORIES[category].label)}</span><b>${list.length}</b></span>`).join('')}
            </span>
          </a>`
        : '<p class="field-hint doc-hint">Billetes, reservas, seguros y pasaportes, guardados en tu móvil y a mano sin conexión.</p>'}
      <button class="btn btn-block doc-import" data-import-doc>${icon('upload')} Importar documento</button>
    </section>`;
}

export function bindTripDocuments(root: HTMLElement, trip: Trip): void {
  on(root, '[data-import-doc]', (button) => void importDocument(trip.id, (button.dataset.importDoc as DocumentCategory) || undefined));
}

export function renderDocuments(root: HTMLElement, tripId: string): () => void {
  const trip = repo.get('trips', tripId);
  if (!trip) {
    root.innerHTML = `${topbar('Documentos', { back: '#/viajes' })}<div class="page">${emptyState('file', 'Este viaje ya no existe.')}</div>`;
    return () => undefined;
  }
  const urls: string[] = [];
  /** The ticket's stub: a preview for photos, the category's glyph for the rest. */
  const stub = (doc: TripDocument): string => {
    if (kindOf(doc.blob.type) === 'pdf') return `<span class="doc-stub" data-pdf-thumb="${doc.id}">${icon(DOCUMENT_CATEGORIES[doc.category].icon)}</span>`;
    if (kindOf(doc.blob.type) !== 'image') return `<span class="doc-stub">${icon(DOCUMENT_CATEGORIES[doc.category].icon)}</span>`;
    const url = URL.createObjectURL(doc.blob);
    urls.push(url);
    return `<span class="doc-stub has-thumb" style="background-image:url('${url}')"></span>`;
  };
  const byCategory = groups(tripId);
  const total = byCategory.reduce((sum, { list }) => sum + list.length, 0);

  root.innerHTML = `
    ${topbar('', { back: `#/viaje/${trip.id}` })}
    <div class="page">
      <h1 class="page-title">Documentos</h1>
      <p class="muted page-sub">${esc(trip.title)}${total ? ` · ${total} guardado${total === 1 ? '' : 's'}` : ''}</p>
      ${byCategory.length ? byCategory.map(({ category, list }) => `
        <section class="section doc-group">
          <div class="section-head"><h2 class="cat-head">${catTile(category)} ${esc(DOCUMENT_CATEGORIES[category].label)}</h2><span class="cat-count">${list.length}</span></div>
          <div class="doc-tickets">${list.map((doc) => `
            <button type="button" class="doc-ticket" style="--c:${DOCUMENT_CATEGORIES[doc.category].color}" data-doc="${doc.id}">
              ${stub(doc)}
              <span class="doc-main"><strong>${esc(doc.name)}</strong><small>${KIND_LABEL[kindOf(doc.blob.type)]} · ${formatSize(doc.size)} · ${formatShort(doc.createdAt.slice(0, 10))}</small></span>
              ${icon('chevron')}
            </button>`).join('')}</div>
        </section>`).join('')
        : `<div class="doc-empty">
            <p>Guarda aquí billetes, reservas, seguros y pasaportes. Quedan en tu móvil y se abren sin conexión.</p>
            <h2>¿Qué quieres guardar?</h2>
            ${categoryPicker()}
          </div>`}
    </div>
    ${byCategory.length ? `<button class="fab" data-import-doc>${icon('plus')} Importar</button>` : ''}`;

  const first = root.querySelector<HTMLElement>('.page');
  if (first) stagger(first, `docs-${tripId}`);
  // PDFs show the category's glyph until their first page is drawn, then the page.
  root.querySelectorAll<HTMLElement>('[data-pdf-thumb]').forEach((el) => {
    const doc = repo.get('documents', el.dataset.pdfThumb);
    if (!doc) return;
    void pdfThumb(doc).then((url) => {
      if (!url || !el.isConnected) return;
      el.classList.add('has-thumb', 'is-page');
      el.style.backgroundImage = `url('${url}')`;
      el.replaceChildren();
    });
  });
  on(root, '[data-doc]', (button) => {
    const doc = repo.get('documents', button.dataset.doc);
    if (doc) openDocument(doc);
  });
  on(root, '[data-import-doc]', (button) => void importDocument(tripId, (button.dataset.importDoc as DocumentCategory) || undefined));
  return () => urls.forEach((url) => URL.revokeObjectURL(url));
}
