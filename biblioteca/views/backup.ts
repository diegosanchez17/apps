// «Copia de seguridad»: the books live only in this browser, so this is how they are kept safe or moved.
import { showToast } from '../../shared/toast';
import { changesFromBackup, cleanLibrary, isImageData } from '../data/merge';
import * as store from '../data/store';
import type { CoverImage } from '../data/types';
import { openDialog } from '../ui/dialog';
import { icon } from '../ui/icons';
import { plural } from '../ui/parts';

export function openBackup(): void {
  const dialog = openDialog('Copia de seguridad', `
    <p class="sheet-text">Tus libros se guardan solo en este navegador. Descarga una copia de vez en cuando: sirve para recuperarlos si borras sus datos y para llevarlos a otro dispositivo.</p>
    <p class="row"><button type="button" class="btn" data-do="export">${icon('download')}Descargar copia</button>
      <label class="btn file"><input type="file" accept="application/json,.json" />${icon('upload')}Recuperar copia</label></p>`);
  dialog.body.querySelector('[data-do="export"]')!.addEventListener('click', exportBackup);
  dialog.body.querySelector('input[type="file"]')!.addEventListener('change', async (event) => {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (file && await importBackup(file)) dialog.close();
  });
}

function exportBackup(): void {
  const data = { app: 'biblioteca', version: 1, library: store.getLibrary(), covers: Object.fromEntries(store.allCovers()) };
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }));
  link.download = `mi-biblioteca-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

async function importBackup(file: File): Promise<boolean> {
  try {
    const data = JSON.parse(await file.text()) as { app?: unknown; library?: unknown; covers?: Record<string, CoverImage> };
    if (data.app !== 'biblioteca') throw new Error('other');
    const changes = changesFromBackup(store.getLibrary(), cleanLibrary(data.library));
    store.commit(changes);
    const covers = new Map(Object.entries(data.covers ?? {}).filter(([, image]) => typeof image?.rev === 'number' && isImageData(image.dataUrl)));
    await store.importCovers(covers);
    showToast('Copia recuperada', plural(changes.books?.length ?? 0, 'libro recuperado', 'libros recuperados'));
    return true;
  } catch {
    showToast('No se pudo leer la copia', 'Elige un archivo descargado desde esta app');
    return false;
  }
}
