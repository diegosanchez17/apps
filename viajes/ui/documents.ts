// Trip documents: import a PDF or photo, look at it, share it, rename or recategorise it, delete it.
// Files stay on the device (IndexedDB), so tickets and bookings open without connection.
import { icon } from '../../shared/icons';
import { escapeHtml } from '../../shared/html';
import { showToast } from '../../shared/toast';
import { baseName, guessCategory, kindOf } from '../data/documents';
import * as repo from '../data/repo';
import { DOCUMENT_CATEGORIES, type DocumentCategory, type TripDocument } from '../data/types';
import { downloadBlob } from '../data/backup';
import { openFormSheet } from './form';
import { confirmDelete, openSheet } from './sheet';
import { mountPdf, type PdfView } from './pdfview';
import { pinchZoom } from './zoom';

const MAX_MB = 25;
const CATEGORY_OPTIONS = (Object.keys(DOCUMENT_CATEGORIES) as DocumentCategory[])
  .map((value) => ({ value, label: DOCUMENT_CATEGORIES[value].label }));

function chooseFile(): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/pdf,image/*';
    input.addEventListener('change', () => resolve(input.files?.[0] ?? null));
    input.addEventListener('cancel', () => resolve(null));
    input.click();
  });
}

/** Picks a file, suggests a name and category from it, and saves it to the trip. */
export async function importDocument(tripId: string): Promise<void> {
  const file = await chooseFile();
  if (!file) return;
  if (file.size > MAX_MB * 1024 * 1024) {
    showToast('Archivo demasiado grande', `El límite es ${MAX_MB} MB por documento.`, { icon: icon('file'), color: '#d6422b' });
    return;
  }
  openFormSheet({
    title: 'Nuevo documento',
    fields: [
      { key: 'name', label: 'Nombre', type: 'text', required: true },
      { key: 'category', label: 'Categoría', type: 'select', options: CATEGORY_OPTIONS },
    ],
    values: { name: baseName(file.name), category: guessCategory(file.name) },
    createLabel: 'Guardar',
    onCreate: async (values) => {
      const category = values.category as DocumentCategory;
      try {
        await repo.create('documents', { tripId, name: String(values.name).trim(), category, blob: file, size: file.size });
      } catch {
        return false; // The app already shows «No se pudo guardar».
      }
      showToast('Documento guardado', DOCUMENT_CATEGORIES[category].label, { icon: icon(DOCUMENT_CATEGORIES[category].icon) });
      return true;
    },
  });
}

function fileName(doc: TripDocument): string {
  const ext = kindOf(doc.blob.type) === 'pdf' ? '.pdf' : doc.blob.type.startsWith('image/') ? `.${doc.blob.type.slice(6).replace('jpeg', 'jpg')}` : '';
  return `${doc.name}${ext}`;
}

/** Full-height preview with Share (or Download where sharing files is not possible) and Edit. */
export function openDocument(doc: TripDocument): void {
  const url = URL.createObjectURL(doc.blob);
  const kind = kindOf(doc.blob.type);
  const preview = kind === 'image'
    ? `<img class="doc-image" src="${url}" alt="${escapeHtml(doc.name)}">`
    : kind === 'pdf'
      ? '<div class="pdf-view"></div>'
      : `<p class="muted">Este archivo no se puede previsualizar. Compártelo o descárgalo para abrirlo.</p>`;
  const file = new File([doc.blob], fileName(doc), { type: doc.blob.type });
  const canShare = typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] });
  let pdf: PdfView | null = null;
  let unzoom = (): void => undefined;
  const sheet = openSheet({
    title: doc.name,
    body: `<div class="doc-preview">${preview}</div>`,
    tall: true,
    onClose: () => {
      pdf?.stop();
      unzoom();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
    actions: [
      { label: 'Editar', onClick: () => openDocumentForm(doc) },
      {
        label: canShare ? 'Compartir' : 'Descargar',
        primary: true,
        onClick: async () => {
          if (!canShare) downloadBlob(doc.blob, fileName(doc));
          else await navigator.share({ files: [file], title: doc.name }).catch(() => undefined);
          return false;
        },
      },
    ],
  });
  const pdfHost = sheet.body.querySelector<HTMLElement>('.pdf-view');
  if (pdfHost) pdf = mountPdf(pdfHost, doc.blob);
  const zoomable = pdfHost ?? sheet.body.querySelector<HTMLElement>('.doc-image');
  if (zoomable) unzoom = pinchZoom(sheet.body, zoomable, { onSettle: (scale) => pdf?.sharpen(scale) });
}

/** Rename, change category or delete. Changes save as you go. */
export function openDocumentForm(doc: TripDocument): void {
  const footer = document.createElement('div');
  footer.className = 'form-footer';
  footer.innerHTML = `<button type="button" class="btn btn-ghost btn-block danger-text">${icon('trash')} Borrar documento</button>`;
  const sheet = openFormSheet({
    title: 'Documento',
    fields: [
      { key: 'name', label: 'Nombre', type: 'text', required: true },
      { key: 'category', label: 'Categoría', type: 'select', options: CATEGORY_OPTIONS },
    ],
    values: { name: doc.name, category: doc.category },
    onChange: (key, value) => {
      const name = String(value).trim();
      if (key === 'name' && !name) return false;
      return repo.update('documents', doc.id, key === 'name' ? { name } : { category: value as DocumentCategory });
    },
    extra: footer,
  });
  footer.querySelector('button')!.addEventListener('click', async () => {
    if (!(await confirmDelete(`«${doc.name}»`))) return;
    await repo.remove('documents', doc.id);
    sheet.close();
    showToast('Documento borrado', doc.name, { icon: icon('trash') });
  });
}
