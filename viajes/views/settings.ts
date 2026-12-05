// Ajustes: backups (export/import), sample data, wiping everything and storage usage.
import { icon } from '../../shared/icons';
import { showToast } from '../../shared/toast';
import { downloadBlob, exportBackup, parseBackup } from '../data/backup';
import * as repo from '../data/repo';
import { buildSeed } from '../data/seed';
import { TABLE_NAMES, type Tables } from '../data/types';
import { confirmDelete } from '../ui/sheet';
import { esc, on, topbar } from './common';

function megabytes(bytes: number): string {
  return `${(bytes / 1024 / 1024).toLocaleString('es-ES', { maximumFractionDigits: 1 })} MB`;
}

function totals(tables: Readonly<Tables>): string {
  return `${tables.trips.length} viajes, ${tables.destinations.length} destinos, ${tables.places.length} lugares y ${tables.photos.length} fotos`;
}

/** Replaces everything; on failure (storage full) the old data stays and the user is told. */
async function replaceOrWarn(tables: Tables): Promise<boolean> {
  try {
    await repo.replaceAll(tables);
    return true;
  } catch {
    showToast('No se pudo importar', 'No hay espacio suficiente en el navegador. Tus datos siguen como estaban.', { icon: icon('close'), color: '#b4513f' });
    return false;
  }
}

function pickFile(): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json,.json';
    input.addEventListener('change', () => resolve(input.files?.[0] ?? null));
    input.addEventListener('cancel', () => resolve(null));
    input.click();
  });
}

export function renderSettings(root: HTMLElement): void {
  const isIos = /iPhone|iPad|iPod/.test(navigator.userAgent);
  const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
  root.innerHTML = `
    ${topbar('Ajustes', { back: '#/', actions: '<span style="width:44px"></span>' })}
    <div class="page">
      <h1 class="page-title" style="margin-top:12px">Ajustes</h1>
      <p class="muted">Tus datos y fotos se guardan solo en este navegador. Tienes ${esc(totals(repo.state()))}.</p>
      <p class="muted storage-use"></p>
      ${isIos && !standalone ? `<div class="note" style="margin-top:12px"><small>Importante en iPhone</small>
        <p>Añade la app a la pantalla de inicio (Compartir → «Añadir a pantalla de inicio»). Si no, Safari puede borrar los datos tras 7 días sin abrirla.</p></div>` : ''}

      <section class="section">
        <div class="section-head"><h2>Copia de seguridad</h2></div>
        <div class="panel settings-list">
          <button class="row row-btn" data-export>${icon('download')}<span class="row-main"><strong>Exportar copia</strong><small>Un archivo con todos tus datos y fotos</small></span></button>
          <button class="row row-btn" data-import>${icon('upload')}<span class="row-main"><strong>Importar copia</strong><small>Sustituye lo que hay en este dispositivo</small></span></button>
        </div>
        <p class="field-hint" style="margin-top:8px">Para pasar tus viajes a otro móvil: exporta aquí y abre el archivo en «Importar» del otro.</p>
      </section>

      <section class="section">
        <div class="section-head"><h2>Datos</h2></div>
        <div class="panel settings-list">
          <button class="row row-btn" data-sample>${icon('compass')}<span class="row-main"><strong>Cargar datos de ejemplo</strong><small>Tailandia, Portugal y una wishlist</small></span></button>
          <button class="row row-btn danger-text" data-wipe>${icon('trash')}<span class="row-main"><strong>Borrar todo</strong><small>Viajes, lugares, fotos… de este dispositivo</small></span></button>
        </div>
      </section>
    </div>`;

  void navigator.storage?.estimate?.().then(({ usage, quota }) => {
    const el = root.querySelector('.storage-use');
    if (el && usage !== undefined && quota) el.textContent = `Espacio usado: ${megabytes(usage)} de ${megabytes(quota)} disponibles.`;
  });

  on(root, '[data-export]', async () => {
    const blob = await exportBackup(repo.state() as Tables);
    downloadBlob(blob, `mis-viajes-${new Date().toISOString().slice(0, 10)}.json`);
    showToast('Copia exportada', megabytes(blob.size), { icon: icon('download') });
  });
  on(root, '[data-import]', async () => {
    const file = await pickFile();
    if (!file) return;
    let tables: Tables;
    try {
      tables = await parseBackup(await file.text());
    } catch (error) {
      showToast('No se pudo importar', (error as Error).message, { icon: icon('close'), color: '#b4513f' });
      return;
    }
    if (!(await confirmDelete('tus datos actuales', undefined, 'Sustituir', `Se cargarán ${totals(tables)} desde «${file.name}».`))) return;
    if (!(await replaceOrWarn(tables))) return;
    showToast('Copia importada', totals(tables), { icon: icon('upload') });
  });
  on(root, '[data-sample]', async () => {
    const empty = TABLE_NAMES.every((t) => repo.state()[t].length === 0);
    if (!empty && !(await confirmDelete('tus datos actuales', undefined, 'Sustituir', 'Los datos de ejemplo sustituyen todo lo que hay ahora. Exporta una copia antes si quieres conservarlo.'))) return;
    if (!(await replaceOrWarn(buildSeed(new Date())))) return;
    showToast('Datos de ejemplo cargados', '', { icon: icon('compass') });
  });
  on(root, '[data-wipe]', async () => {
    if (!(await confirmDelete('todos tus datos', undefined, 'Borrar todo', `Se borrarán ${totals(repo.state())}.`))) return;
    await repo.clearEverything();
    showToast('Todo borrado', '', { icon: icon('trash') });
  });
}
