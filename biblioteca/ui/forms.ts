// The forms: a book by hand or edited, its cover, and the preview of a search result.
import { escapeHtml } from '../../shared/html';
import { showToast } from '../../shared/toast';
import { fetchSynopsis, type Found } from '../data/catalog';
import { completeSynopsis } from '../data/synopses';
import { GENRES } from '../data/genres';
import { loadsAsImage, shrinkCover } from '../data/images';
import { addBook, findBook, getItem, thisYear, touch } from '../data/library';
import { safeUrl } from '../data/merge';
import { commit, getLibrary, setCustomCover } from '../data/store';
import type { Status } from '../data/types';
import { coverImage, coverSrc } from './cover';
import { openDialog } from './dialog';
import { icon } from './icons';
import { bookHref, STATUS_LABEL } from './parts';

type CoverChoice = { dataUrl: string } | { url: string } | null | undefined;  // null: the catalogue's; undefined: as it was.

const coverField = (canReset: boolean): string => `
  <div class="cover-field">
    <div class="cover-preview" aria-hidden="true"></div>
    <div class="cover-ways">
      <label class="btn file"><input type="file" accept="image/*" />${icon('upload')}Subir imagen</label>
      <label class="field"><span>O pega un enlace</span><input type="url" name="coverUrl" inputmode="url" placeholder="https://…" autocomplete="off" /></label>
      ${canReset ? '<button type="button" class="link" data-reset>Volver a la portada original</button>' : ''}
      <p class="hint" role="status"></p>
    </div>
  </div>`;

// Keeps the choice until the form is saved. `busy` lets the form wait for a picture still being checked.
function wireCover(root: HTMLElement, start: { src: string; original: string; title(): string; author(): string }) {
  const preview = root.querySelector<HTMLElement>('.cover-preview')!;
  const hint = root.querySelector<HTMLElement>('.cover-field .hint')!;
  const file = root.querySelector<HTMLInputElement>('.cover-field input[type="file"]')!;
  const link = root.querySelector<HTMLInputElement>('input[name="coverUrl"]')!;
  let choice: CoverChoice;
  let busy: Promise<void> = Promise.resolve();
  let turn = 0;
  let wrong = false;
  const show = (src: string): void => { preview.innerHTML = coverImage(src, start.title() || 'Título', start.author(), true); };
  const say = (text: string, bad = false): void => { hint.textContent = text; hint.classList.toggle('is-bad', bad); wrong = bad; };

  const takeFile = (picked: File | undefined): void => {
    if (!picked) return;
    const mine = turn += 1;
    say('Preparando la imagen…');
    busy = shrinkCover(picked).then((dataUrl) => {
      if (mine !== turn) return;
      choice = { dataUrl };
      link.value = '';
      show(dataUrl);
      say('');
    }, () => { if (mine === turn) say('Ese archivo no se puede abrir como imagen. Prueba con un JPG o un PNG.', true); });
  };
  const takeLink = (): void => {
    const typed = link.value.trim();
    const mine = turn += 1;
    if (!typed) { if (choice && 'url' in choice) { choice = undefined; show(start.src); } say(''); return; }
    // Pages served over https do not load http pictures.
    const url = safeUrl(typed.replace(/^http:\/\//i, 'https://'));
    if (!url) { say('El enlace tiene que empezar por https://', true); return; }
    say('Comprobando el enlace…');
    busy = loadsAsImage(url).then((ok) => {
      if (mine !== turn) return;
      if (!ok) { say('Ese enlace no muestra una imagen. Copia la dirección de la propia imagen.', true); return; }
      choice = { url };
      show(url);
      say('');
    });
  };

  file.addEventListener('change', () => { takeFile(file.files?.[0]); file.value = ''; });
  link.addEventListener('change', takeLink);
  link.addEventListener('paste', () => setTimeout(takeLink));
  root.querySelector('[data-reset]')?.addEventListener('click', () => { turn += 1; choice = null; link.value = ''; show(start.original); say('Se usará la portada original.'); });
  root.addEventListener('dragover', (event) => { if (event.dataTransfer?.types.includes('Files')) { event.preventDefault(); preview.classList.add('is-over'); } });
  root.addEventListener('dragleave', () => preview.classList.remove('is-over'));
  root.addEventListener('drop', (event) => { event.preventDefault(); preview.classList.remove('is-over'); takeFile(event.dataTransfer?.files[0]); });
  show(start.src);

  return {
    refresh: () => { if (choice === undefined && !start.src) show(''); },
    // The link may still be unread when «Guardar» is pressed straight after typing it.
    async result(): Promise<{ ok: boolean; choice: CoverChoice }> {
      if (link.value.trim() && !(choice && 'url' in choice) && !wrong) takeLink();
      await busy;
      return { ok: !wrong, choice };
    },
  };
}

export function openCoverDialog(id: string): void {
  const item = getItem(getLibrary(), id);
  if (!item) return;
  const dialog = openDialog('Cambiar portada', `<form novalidate>${coverField(!!item.entry.cover)}
    <div class="sheet-actions"><button type="button" class="btn" data-close>Cancelar</button><button type="submit" class="btn btn-dark">Guardar portada</button></div></form>`);
  const picker = wireCover(dialog.body, { src: coverSrc(item), original: safeUrl(item.book.coverUrl), title: () => item.book.title, author: () => item.book.author });
  dialog.body.querySelector('form')!.addEventListener('submit', async (event) => {
    event.preventDefault();
    const { ok, choice } = await picker.result();
    if (!ok) return;
    dialog.close();
    if (choice !== undefined) await setCustomCover(id, choice);
  });
}

const statusChoice = (value: Status): string => `
  <fieldset class="choice"><legend>¿Dónde lo guardas?</legend>${(['read', 'reading', 'want', 'none'] as Status[]).map((status) => `
    <label><input type="radio" name="status" value="${status}" ${status === value ? 'checked' : ''} /><span>${status === 'none' ? 'Solo en la biblioteca' : STATUS_LABEL[status]}</span></label>`).join('')}</fieldset>`;

// A new book by hand, or the data of one already there.
export function openBookForm(options: { id?: string; status?: Status; title?: string } = {}): void {
  const item = options.id ? getItem(getLibrary(), options.id) : undefined;
  const book = item?.book;
  const dialog = openDialog(item ? 'Editar libro' : 'Añadir a mano', `
    <form class="book-form" novalidate>
      <label class="field"><span>Título</span><input name="title" required maxlength="300" value="${escapeHtml(book?.title ?? options.title ?? '')}" autocomplete="off" /></label>
      <label class="field"><span>Autor</span><input name="author" required maxlength="200" value="${escapeHtml(book?.author ?? '')}" autocomplete="off" /></label>
      <div class="pair">
        <label class="field"><span>Género</span><input name="genre" list="genres" maxlength="60" value="${escapeHtml(book?.genre ?? '')}" autocomplete="off" /></label>
        <label class="field"><span>Año de publicación</span><input name="year" inputmode="numeric" maxlength="5" value="${book?.year ?? ''}" autocomplete="off" /></label>
      </div>
      <datalist id="genres">${GENRES.map((genre) => `<option value="${genre}"></option>`).join('')}</datalist>
      <label class="field"><span>Sinopsis (opcional)</span><textarea name="synopsis" rows="4">${escapeHtml(book?.synopsis ?? '')}</textarea></label>
      ${item ? '' : coverField(false) + statusChoice(options.status ?? 'read')}
      <p class="form-error" role="alert" hidden></p>
      <div class="sheet-actions"><button type="button" class="btn" data-close>Cancelar</button><button type="submit" class="btn btn-dark">${item ? 'Guardar cambios' : 'Añadir libro'}</button></div>
    </form>`, { wide: true });
  const form = dialog.body.querySelector<HTMLFormElement>('form')!;
  const field = (name: string): HTMLInputElement => form.elements.namedItem(name) as HTMLInputElement;
  const error = form.querySelector<HTMLElement>('.form-error')!;
  const fail = (html: string, name?: string): void => { error.innerHTML = html; error.hidden = false; if (name) field(name).focus(); };
  const picker = item ? null : wireCover(form, { src: '', original: '', title: () => field('title').value.trim(), author: () => field('author').value.trim() });
  if (picker) for (const name of ['title', 'author']) field(name).addEventListener('change', picker.refresh);
  field('title').focus();

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    error.hidden = true;
    const text = (name: string): string => field(name).value.trim().replace(/\s+/g, ' ');
    const title = text('title');
    const author = text('author');
    if (!title) return fail('Escribe el título.', 'title');
    if (!author) return fail('Escribe el autor. Si no lo sabes, pon «Anónimo».', 'author');
    const rawYear = text('year');
    const year = rawYear ? Number(rawYear) : null;
    // Classics may be from before our era.
    if (year !== null && (!Number.isInteger(year) || year === 0 || year < -3000 || year > thisYear() + 2)) return fail('El año de publicación no parece correcto.', 'year');
    const lib = getLibrary();
    const twin = findBook(lib, { title, author });
    if (twin && twin.id !== options.id) return fail(`Ya tienes este libro. <a href="${bookHref(twin.id)}" data-close>Abrir su ficha</a>`, 'title');
    const data = { title, author, genre: text('genre'), year, synopsis: field('synopsis').value.trim() };
    if (item) {
      const now = getLibrary().books[item.book.id];
      if (now && !now.deleted) commit({ books: [touch(now, data)] });
      dialog.close();
      return;
    }
    const { ok, choice } = await picker!.result();
    if (!ok || !dialog.element.open) return;
    const status = (new FormData(form).get('status') ?? 'none') as Status;
    const { id, changes } = addBook(lib, { ...data, coverUrl: '', source: 'manual' }, status);
    commit(changes);
    if (choice) await setCustomCover(id, choice);
    dialog.close();
    location.hash = bookHref(id);
  });
}

// ---- A search result ----

export const addedText = (status: Status): string => ({
  read: `Leído en ${thisYear()}`, reading: 'En «Leyendo ahora»', want: 'Añadido a «Quiero leer»', none: 'Guardado en tu biblioteca',
})[status];

// `quiet`: whoever calls already says it on the screen.
export function addFound(found: Found, status: Status, synopsis = '', quiet = false): void {
  const { stars: _, ...book } = found;
  const { id, changes } = addBook(getLibrary(), { ...book, synopsis }, status);
  commit(changes);
  if (!quiet) showToast(found.title, addedText(status), {
    action: { label: status === 'read' ? 'Valorar' : 'Ver ficha', onClick: () => { location.hash = bookHref(id); } },
  });
  // The synopsis comes in its own requests; the book does not wait for it.
  void completeSynopsis(id, found.edition);
}

export function openPreview(found: Found): void {
  const abort = new AbortController();
  let synopsis = '';
  const dialog = openDialog(escapeHtml(found.title), `
    <div class="preview">
      <div class="preview-cover">${coverImage(found.coverUrl, found.title, found.author, true)}</div>
      <div>
        <dl class="facts"><div><dt>Autor</dt><dd>${escapeHtml(found.author)}</dd></div>
          ${found.genre ? `<div><dt>Género</dt><dd>${escapeHtml(found.genre)}</dd></div>` : ''}
          ${found.year ? `<div><dt>Publicado</dt><dd>${found.year}</dd></div>` : ''}</dl>
        <p class="preview-text" aria-live="polite"><span class="wait">Buscando la sinopsis…</span></p>
      </div>
    </div>
    <div class="sheet-actions is-many">
      <button type="button" class="btn btn-dark" data-add="want">Quiero leerlo</button>
      <button type="button" class="btn" data-add="read">Ya lo he leído</button>
      <button type="button" class="btn" data-add="reading">Lo estoy leyendo</button>
      <button type="button" class="btn" data-add="none">Solo guardarlo</button>
    </div>`, { wide: true, onClose: () => abort.abort() });
  void fetchSynopsis(found, abort.signal).then(({ text, sure }) => {
    synopsis = text;
    dialog.body.querySelector('.preview-text')!.textContent = text
      || (sure ? 'No hay sinopsis en español de este libro. Puedes escribirla tú en su ficha.' : 'Ahora no se puede traer la sinopsis. Si guardas el libro, se volverá a intentar.');
  });
  dialog.body.addEventListener('click', (event) => {
    const button = (event.target as Element).closest<HTMLElement>('[data-add]');
    if (!button) return;
    dialog.close();
    addFound(found, button.dataset.add as Status, synopsis);
  });
}
