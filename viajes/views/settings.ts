// Ajustes: appearance, defaults for new trips, backups (export/import), wiping everything, storage usage and about.
import { icon } from '../../shared/icons';
import { showToast } from '../../shared/toast';
import { downloadBlob, exportBackup, parseBackup } from '../data/backup';
import * as repo from '../data/repo';
import type { Tables } from '../data/types';
import { getPrefs, setPref, type Theme } from '../ui/prefs';
import { confirmDelete } from '../ui/sheet';
import { CURRENCIES } from '../ui/tripform';
import pkg from '../../package.json';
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
    showToast('No se pudo importar', 'No hay espacio suficiente en el navegador. Tus datos siguen como estaban.', { icon: icon('close'), color: '#d6422b' });
    return false;
  }
}

const THEMES: { value: Theme; label: string }[] = [
  { value: 'system', label: 'Automático' },
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Oscuro' },
];

function options(list: readonly { value: string; label: string }[], current: string): string {
  return list.map((o) => `<option value="${esc(o.value)}"${o.value === current ? ' selected' : ''}>${esc(o.label)}</option>`).join('');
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
  const prefs = getPrefs();
  root.innerHTML = `
    ${topbar('Ajustes')}
    <div class="page">
      <h1 class="page-title" style="margin-top:12px">Ajustes</h1>
      <div class="settings-info">
        <p>Tus datos y fotos se guardan solo en este navegador. Tienes ${esc(totals(repo.state()))}.</p>
        <p class="muted storage-use"></p>
      </div>
      ${isIos && !standalone ? `<div class="note" style="margin-top:12px"><small>Importante en iPhone</small>
        <p>Añade la app a la pantalla de inicio (Compartir → «Añadir a pantalla de inicio»). Si no, Safari puede borrar los datos tras 7 días sin abrirla.</p></div>` : ''}

      <section class="section">
        <div class="section-head"><h2>Apariencia</h2></div>
        <div class="panel settings-list">
          <label class="row">${icon('moon')}<span class="row-main"><strong>Tema</strong><small>O el del móvil</small></span>
            <select class="input row-select" data-pref="theme" aria-label="Tema">${options(THEMES, prefs.theme)}</select></label>
          <label class="row toggle-row">${icon('sparkle')}<span class="row-main"><strong>Reducir animaciones</strong><small>Transiciones al instante</small></span>
            <span class="toggle"><input type="checkbox" data-pref="reduceMotion"${prefs.reduceMotion ? ' checked' : ''} /><span class="toggle-track"></span></span></label>
        </div>
      </section>

      <section class="section">
        <div class="section-head"><h2>Viajes nuevos</h2></div>
        <div class="panel settings-list">
          <label class="row">${icon('wallet')}<span class="row-main"><strong>Moneda</strong><small>La de partida en cada viaje</small></span>
            <select class="input row-select" data-pref="currency" aria-label="Moneda por defecto">${options(CURRENCIES, prefs.currency)}</select></label>
        </div>
      </section>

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
          <button class="row row-btn danger-text" data-wipe>${icon('trash')}<span class="row-main"><strong>Borrar todo</strong><small>Viajes, lugares, fotos… de este dispositivo</small></span></button>
        </div>
      </section>

      <section class="section">
        <div class="section-head"><h2>Acerca de</h2></div>
        <div class="panel settings-list">
          <div class="row">${icon('shield')}<span class="row-main"><strong>Privacidad</strong><small>Sin cuentas ni servidores: nada sale de tu dispositivo salvo las copias que exportes</small></span></div>
          <div class="row">${icon('plane')}<span class="row-main"><strong>Mis Viajes</strong><small>Versión ${esc(pkg.version)}</small></span></div>
        </div>
      </section>
    </div>`;

  void navigator.storage?.estimate?.().then(({ usage, quota }) => {
    const el = root.querySelector('.storage-use');
    if (el && usage !== undefined && quota) el.textContent = `Espacio usado: ${megabytes(usage)} de ${megabytes(quota)} disponibles.`;
  });

  root.querySelector<HTMLSelectElement>('[data-pref="theme"]')!.addEventListener('change', (e) => setPref('theme', (e.target as HTMLSelectElement).value as Theme));
  root.querySelector<HTMLSelectElement>('[data-pref="currency"]')!.addEventListener('change', (e) => setPref('currency', (e.target as HTMLSelectElement).value));
  root.querySelector<HTMLInputElement>('[data-pref="reduceMotion"]')!.addEventListener('change', (e) => setPref('reduceMotion', (e.target as HTMLInputElement).checked));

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
      showToast('No se pudo importar', (error as Error).message, { icon: icon('close'), color: '#d6422b' });
      return;
    }
    if (!(await confirmDelete('tus datos actuales', undefined, 'Sustituir', `Se cargarán ${totals(tables)} desde «${file.name}».`))) return;
    if (!(await replaceOrWarn(tables))) return;
    showToast('Copia importada', totals(tables), { icon: icon('upload') });
  });
  on(root, '[data-wipe]', async () => {
    if (!(await confirmDelete('todos tus datos', undefined, 'Borrar todo', `Se borrarán ${totals(repo.state())}.`))) return;
    await repo.clearEverything();
    showToast('Todo borrado', '', { icon: icon('trash') });
  });
}
