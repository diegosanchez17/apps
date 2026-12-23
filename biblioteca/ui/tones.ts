// The background of a book: its pastel, and the small palette to change it.
import { getItem, touch } from '../data/library';
import { commit, getLibrary } from '../data/store';
import { isTone, TONES, type ToneId } from '../data/tones';
import type { Item } from '../data/types';
import { hashOf } from './cover';
import { iconButton } from './icons';

export const toneOf = (title: string, chosen?: ToneId | null) => TONES.find(({ id }) => id === chosen) ?? TONES[hashOf(title) % TONES.length];

export const toneStyle = ({ book, entry }: Item): string => `--tone:${toneOf(book.title, entry.tone).color}`;
export const toneButton = ({ book }: Item): string => iconButton('palette', 'Cambiar el color de fondo', `data-action="tone" data-id="${book.id}" data-focus="tone-${book.id}"`);

const EDGE = 12;
let closed = { id: '', at: -Infinity };

// Stays open while colours are tried: each one is applied and saved at once.
export function openTones(anchor: HTMLElement): void {
  const id = anchor.dataset.id!;
  const item = getItem(getLibrary(), id);
  // Pressing the button with the palette open has just closed it.
  if (!item || (closed.id === id && performance.now() - closed.at < 400)) return;
  const now = toneOf(item.book.title, item.entry.tone).id;
  const box = document.createElement('div');
  box.className = 'tones';
  box.popover = 'auto';
  box.innerHTML = `<fieldset><legend class="sr">Color de fondo</legend>${TONES.map((tone) => `
    <label title="${tone.name}" style="--tone:${tone.color}"><input type="radio" name="tone" value="${tone.id}" aria-label="${tone.name}" ${tone.id === now ? 'checked' : ''} /><span></span></label>`).join('')}</fieldset>`;
  document.body.append(box);
  box.showPopover();

  const from = anchor.getBoundingClientRect();
  const above = from.bottom + 8 + box.offsetHeight > innerHeight - EDGE;
  const left = Math.max(EDGE, Math.min(from.left + from.width / 2 - box.offsetWidth / 2, document.documentElement.clientWidth - box.offsetWidth - EDGE));
  box.style.left = `${left}px`;
  box.style.top = `${above ? from.top - 8 - box.offsetHeight : from.bottom + 8}px`;
  box.style.transformOrigin = `${from.left + from.width / 2 - left}px ${above ? '100%' : '0'}`;
  box.querySelector<HTMLElement>('input:checked')?.focus({ preventScroll: true });

  const leaving = new AbortController();
  const hide = (): void => box.hidePopover();
  addEventListener('scroll', hide, { signal: leaving.signal, passive: true });
  addEventListener('resize', hide, { signal: leaving.signal });
  addEventListener('hashchange', hide, { signal: leaving.signal });
  box.addEventListener('change', (event) => {
    const { value } = event.target as HTMLInputElement;
    const current = getItem(getLibrary(), id);
    if (current && isTone(value)) commit({ entries: [touch(current.entry, { tone: value })] });
  });
  box.addEventListener('toggle', (event) => {
    if ((event as ToggleEvent).newState !== 'closed') return;
    leaving.abort();
    closed = { id, at: performance.now() };
    // The button was drawn again with each colour, so the browser cannot give the focus back to it.
    if (document.activeElement === document.body || box.contains(document.activeElement)) document.querySelector<HTMLElement>(`[data-focus="tone-${CSS.escape(id)}"]`)?.focus({ preventScroll: true });
    setTimeout(() => box.remove(), 200);
  });
}
