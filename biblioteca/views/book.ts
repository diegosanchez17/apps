// A book's page: the general data on one side, what it was for me on the other.
import { askConfirm } from '../../shared/confirm';
import { escapeHtml } from '../../shared/html';
import { pop } from '../../shared/motion';
import { showToast } from '../../shared/toast';
import { getItem, isFavorite, liveQuotes, newQuote, removeQuote, restore, thisYear, toggleFavorite, touch, withRating, withStatus } from '../data/library';
import { commit, deleteBook, getLibrary } from '../data/store';
import type { Item, Quote, Status } from '../data/types';
import { cover } from '../ui/cover';
import { openBookForm, openCoverDialog } from '../ui/forms';
import { icon, iconButton } from '../ui/icons';
import { numberText, starsText, STATUS_LABEL } from '../ui/parts';
import type { View } from './view';

const SAVE_MS = 500;
const STAR = 'M12 3.2l2.62 5.6 6.13.78-4.5 4.22 1.15 6.07L12 16.95 6.6 19.87l1.15-6.07-4.5-4.22 6.13-.78z';
const row = (name: string): string => `<svg class="${name}" viewBox="0 0 120 24" aria-hidden="true">${[0, 1, 2, 3, 4].map((i) => `<path transform="translate(${i * 24})" d="${STAR}"/>`).join('')}</svg>`;

// The review waiting to be saved. main.ts flushes it before redrawing, leaving or closing.
let flush: (() => void) | null = null;
export const flushReview = (): void => { flush?.(); };

function rating({ entry }: Item): string {
  const value = entry.rating;
  return `<div class="rating">
    <div class="rate" role="slider" tabindex="0" aria-label="Valoración" aria-valuemin="0" aria-valuemax="5" aria-valuenow="${value ?? 0}" aria-valuetext="${value === null ? 'Sin valorar' : starsText(value)}"
      data-focus="rate" style="--fill:${(value ?? 0) * 20}%">${row('rate-off')}${row('rate-on')}</div>
    <span class="rate-text">${value === null ? 'Sin valorar' : numberText(value)}</span>
    ${value === null ? '' : iconButton('close', 'Quitar la valoración', 'data-action="unrate"', 'is-quiet')}
  </div>`;
}

// Quotes typed with their own quotation marks do not get two pairs.
const unquoted = (text: string): string => text.trim().replace(/^[«"“](.*)[»"”]$/s, '$1').trim();

const quoteFields = (quote?: Quote): string => `
  <label class="field"><span>Frase</span><textarea name="text" rows="3" required data-keep="quote-text" data-focus="quote-text">${escapeHtml(quote?.text ?? '')}</textarea></label>
  <div class="pair is-wide-first"><label class="field"><span>Nota personal (opcional)</span><input name="note" value="${escapeHtml(quote?.note ?? '')}" autocomplete="off" data-keep="quote-note" data-focus="quote-note" /></label>
  <label class="field"><span>Página o capítulo</span><input name="place" maxlength="60" value="${escapeHtml(quote?.place ?? '')}" autocomplete="off" data-keep="quote-place" data-focus="quote-place" /></label></div>`;

export function bookPage(id: string): View {
  let editing: string | null = null;   // A quote's id, or «new».
  const item = (): Item | undefined => getItem(getLibrary(), id);
  const redraw = (): void => { document.dispatchEvent(new Event('biblioteca:redraw')); };
  const focus = (selector: string): void => document.querySelector<HTMLElement>(selector)?.focus();

  const quoteHtml = (quote: Quote): string => (editing === quote.id
    ? `<li><form class="quote-form" data-quote="${quote.id}" novalidate>${quoteFields(quote)}<div class="sheet-actions"><button type="button" class="btn" data-action="cancel-quote">Cancelar</button><button type="submit" class="btn btn-dark">Guardar frase</button></div></form></li>`
    : `<li><figure><blockquote>“${escapeHtml(unquoted(quote.text))}”</blockquote>${quote.place ? `<figcaption>${escapeHtml(quote.place)}</figcaption>` : ''}${quote.note ? `<p class="quote-note">${escapeHtml(quote.note)}</p>` : ''}</figure>
      <div class="quote-tools">${iconButton('edit', 'Editar frase', `data-action="edit-quote" data-id="${quote.id}" data-focus="edit-${quote.id}"`)}${iconButton('trash', 'Eliminar frase', `data-action="delete-quote" data-id="${quote.id}"`)}</div></li>`);

  return {
    get title() { return item()?.book.title ?? 'Libro'; },
    html() {
      const it = item();
      if (!it) return `<div class="empty"><h1 tabindex="-1">Este libro ya no está</h1><p>Puede que se haya eliminado de tu biblioteca.</p><a class="btn" href="#/biblioteca">Ir a la biblioteca</a></div>`;
      const { book, entry } = it;
      const quotes = liveQuotes(getLibrary(), id);
      const favorite = isFavorite(entry);
      const personal = entry.status === 'read' || entry.status === 'reading' || entry.rating !== null || !!entry.review;
      const fact = (label: string, value: string): string => `<div><dt>${label}</dt><dd>${value}</dd></div>`;
      return `<article class="book">
        <div class="book-bar"><button type="button" class="link" data-action="back">${icon('back')}Volver</button>
          <div class="tools">${iconButton('heart', favorite ? 'Quitar de favoritos' : 'Marcar como favorito', `data-action="favorite" data-focus="favorite" aria-pressed="${favorite}"`, favorite ? 'is-on' : '')}
            ${iconButton('edit', 'Editar datos del libro', 'data-action="edit" data-focus="edit"')}${iconButton('trash', 'Eliminar libro', 'data-action="delete"')}</div></div>
        <div class="book-side">
          <div class="niche"><div class="niche-cover">${cover(it, true).replace('decoding="async"', 'decoding="sync"')}</div>
            ${iconButton('edit', 'Cambiar portada', 'data-action="cover" data-focus="cover"')}</div>
          <fieldset class="status"><legend class="sr">Estado</legend>${(['want', 'reading', 'read'] as Status[]).map((status) => `
            <label><input type="radio" name="status" value="${status}" ${entry.status === status ? 'checked' : ''} data-focus="status-${status}" /><span>${STATUS_LABEL[status]}</span></label>`).join('')}</fieldset>
          ${entry.status === 'none' ? '' : '<button type="button" class="link" data-action="unlist">Dejarlo sin leer, solo en la biblioteca</button>'}
        </div>
        <div class="book-main">
          <h1 tabindex="-1">${escapeHtml(book.title)}</h1><p class="book-author">${escapeHtml(book.author)}</p>
          <dl class="facts">${fact('Género', book.genre ? escapeHtml(book.genre) : '<span class="none">Sin indicar</span>')}
            ${fact('Publicado', book.year === null ? '<span class="none">Sin indicar</span>' : book.year < 0 ? `${-book.year} a. C.` : String(book.year))}
            ${entry.status === 'read' ? fact('<label for="year-read">Leído en</label>', `<input id="year-read" class="year-read" inputmode="numeric" maxlength="4" placeholder="Año" value="${entry.yearRead ?? ''}" autocomplete="off" data-focus="year-read" aria-describedby="year-hint" /><span id="year-hint" class="hint is-bad" role="alert"></span>`) : ''}
            ${personal ? fact('Mi valoración', rating(it)) : ''}</dl>
          ${book.synopsis ? `<details class="synopsis" ${personal ? '' : 'open'}><summary>Sinopsis</summary><p>${escapeHtml(book.synopsis)}</p></details>` : ''}
          ${personal ? `<section class="review"><div class="block-head"><h2><label for="review">Mi reseña</label></h2><span class="saved" role="status"></span></div>
            <textarea id="review" rows="4" placeholder="¿Qué te ha parecido? Se guarda mientras escribes." data-focus="review">${escapeHtml(entry.review)}</textarea></section>`
          : '<p class="later">Cuando lo empieces o lo termines, aquí podrás valorarlo y escribir tu reseña.</p>'}
          <section class="quotes"><div class="block-head"><h2>Frases favoritas</h2>${editing ? '' : `<button type="button" class="btn" data-action="new-quote" data-focus="new-quote">${icon('plus')}Añadir frase</button>`}</div>
            ${editing === 'new' ? `<form class="quote-form" data-quote="new" novalidate>${quoteFields()}<div class="sheet-actions"><button type="button" class="btn" data-action="cancel-quote">Cancelar</button><button type="submit" class="btn btn-dark">Guardar frase</button></div></form>` : ''}
            ${quotes.length ? `<ul>${quotes.map(quoteHtml).join('')}</ul>` : editing ? '' : '<p class="later">Copia aquí las frases que no quieras olvidar, cada una con su nota.</p>'}</section>
        </div></article>`;
    },
    mount(root) {
      flush = null;
      const it = item();
      if (!it) return;
      wireReview(root);
      wireRating(root);
      root.querySelector('.status')!.addEventListener('change', (event) => {
        const now = item();
        if (now) commit({ entries: [withStatus(getLibrary(), now.entry, (event.target as HTMLInputElement).value as Status)] });
      });
      const year = root.querySelector<HTMLInputElement>('.year-read');
      year?.addEventListener('change', () => {
        const typed = year.value.trim();
        const value = typed ? Number(typed) : null;
        const hint = root.querySelector('#year-hint')!;
        if (value !== null && (!Number.isInteger(value) || value < 1900 || value > thisYear())) { hint.textContent = `Pon un año entre 1900 y ${thisYear()}`; return; }
        hint.textContent = '';
        const now = item();
        if (now && now.entry.yearRead !== value) commit({ entries: [touch(now.entry, { yearRead: value })] });
      });
      year?.addEventListener('keydown', (event) => { if (event.key === 'Enter') year.blur(); });
      root.querySelector<HTMLFormElement>('.quote-form')?.addEventListener('submit', (event) => {
        event.preventDefault();
        const form = event.currentTarget as HTMLFormElement;
        const value = (name: string): string => (form.elements.namedItem(name) as HTMLInputElement).value.trim();
        const data = { text: value('text'), note: value('note'), place: value('place') };
        if (!data.text) { (form.elements.namedItem('text') as HTMLElement).focus(); return; }
        const old = getLibrary().quotes[form.dataset.quote!];
        form.querySelectorAll<HTMLInputElement>('[data-keep]').forEach((field) => { delete field.dataset.keep; });
        editing = null;
        commit({ quotes: [old ? touch(old, data) : newQuote(id, data)] });
        focus('[data-action="new-quote"]');
      });
    },
    actions: {
      back: () => { if (history.state?.inside) history.back(); else location.hash = '#/biblioteca'; },
      edit: () => openBookForm({ id }),
      cover: () => openCoverDialog(id),
      favorite: () => {
        const now = item();
        if (!now) return;
        const next = toggleFavorite(now.entry);
        commit({ entries: [next] });
        if (isFavorite(next)) pop(document.querySelector('[data-action="favorite"] .icon'));
      },
      unrate: () => { const now = item(); if (now) commit({ entries: [withRating(now.entry, null)] }); focus('.rate'); },
      unlist: () => { const now = item(); if (now) commit({ entries: [withStatus(getLibrary(), now.entry, 'none')] }); },
      delete: async () => {
        const now = item();
        if (!now || !await askConfirm({ title: '¿Eliminar este libro?', detail: `«${now.book.title}» se borrará de tu biblioteca con tu valoración, tu reseña y tus frases.`, action: 'Eliminar' })) return;
        flush = null;
        location.hash = '#/biblioteca';
        await deleteBook(id);
        showToast('Libro eliminado', now.book.title);
      },
      'new-quote': () => { editing = 'new'; redraw(); focus('.quote-form textarea'); },
      'edit-quote': (target) => { editing = target.dataset.id!; redraw(); focus('.quote-form textarea'); },
      'cancel-quote': () => {
        const was = editing;
        document.querySelectorAll<HTMLElement>('.quote-form [data-keep]').forEach((field) => { delete field.dataset.keep; });
        editing = null;
        redraw();
        focus(was === 'new' ? '[data-action="new-quote"]' : `[data-focus="edit-${was}"]`);
      },
      'delete-quote': (target) => {
        const quote = getLibrary().quotes[target.dataset.id!];
        if (!quote) return;
        commit({ quotes: [removeQuote(quote)] });
        showToast('Frase eliminada', '', { action: { label: 'Deshacer', onClick: () => commit(restore(getLibrary(), { quotes: [quote] })) } });
      },
    },
  };

  // Saved while writing, without redrawing under the cursor.
  function wireReview(root: HTMLElement): void {
    const area = root.querySelector<HTMLTextAreaElement>('#review');
    if (!area) return;
    const saved = root.querySelector('.saved')!;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const grow = (): void => { area.style.height = 'auto'; area.style.height = `${area.scrollHeight + 2}px`; };
    const save = (): void => {
      clearTimeout(timer);
      timer = undefined;
      const now = item();
      if (!now || now.entry.review === area.value) return;
      commit({ entries: [touch(now.entry, { review: area.value })] }, { quiet: true });
      saved.textContent = 'Guardado';
    };
    area.addEventListener('input', () => { grow(); saved.textContent = ''; clearTimeout(timer); timer = setTimeout(save, SAVE_MS); });
    area.addEventListener('blur', save);
    // Only what is still waiting: a redraw must not write back an old text.
    flush = () => { if (timer !== undefined) save(); };
    grow();
    void document.fonts?.ready.then(() => { if (area.isConnected) grow(); });
  }

  function wireRating(root: HTMLElement): void {
    const slider = root.querySelector<HTMLElement>('.rate');
    const text = root.querySelector<HTMLElement>('.rate-text');
    if (!slider || !text) return;
    const current = (): number | null => item()?.entry.rating ?? null;
    const show = (value: number | null): void => { slider.style.setProperty('--fill', `${(value ?? 0) * 20}%`); text.textContent = value === null ? 'Sin valorar' : numberText(value); };
    const at = (event: PointerEvent): number => { const box = slider.getBoundingClientRect(); return Math.min(5, Math.max(0.5, Math.ceil(((event.clientX - box.left) / box.width) * 10) / 2)); };
    const set = (value: number): void => {
      const now = item();
      if (!now) return;
      const wasFavorite = isFavorite(now.entry);
      const next = withRating(now.entry, value);
      commit({ entries: [next] });
      if (!wasFavorite && isFavorite(next)) { pop(document.querySelector('[data-action="favorite"] .icon')); showToast('Cinco estrellas', 'Ya está en «Mis favoritos»'); }
    };
    let pressed = false;
    slider.addEventListener('pointerdown', (event) => { if (event.button) return; pressed = true; slider.setPointerCapture(event.pointerId); show(at(event)); });
    slider.addEventListener('pointermove', (event) => { if (pressed || event.pointerType === 'mouse') show(at(event)); });
    slider.addEventListener('pointerleave', () => { if (!pressed) show(current()); });
    slider.addEventListener('pointercancel', () => { pressed = false; show(current()); });
    slider.addEventListener('pointerup', (event) => {
      if (!pressed) return;
      pressed = false;
      const value = at(event);
      // The first half star, pressed again, is a zero.
      set(value === 0.5 && current() === 0.5 ? 0 : value);
    });
    slider.addEventListener('keydown', (event) => {
      const value = current() ?? 0;
      const next = { ArrowRight: value + 0.5, ArrowUp: value + 0.5, ArrowLeft: value - 0.5, ArrowDown: value - 0.5, Home: 0, End: 5 }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      set(Math.min(5, Math.max(0, next)));
    });
  }
}
