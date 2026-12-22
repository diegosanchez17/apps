// Generic bottom sheet (day, exercise, bank, shop). The ones that edit something pass `draft`, so leaving asks first.

import { editorExit } from './editor-exit';
import { dragToDismiss } from '../shared/motion';

export interface SheetOptions {
  // Attaches the sheet's own listeners; the body element is new on every open.
  setup?(body: HTMLElement): void;
  // Element to focus on open; by default the first field, else the first button.
  initialFocus?(body: HTMLElement): HTMLElement | null | undefined;
  // Where focus goes on close when the element that opened the sheet was re-rendered away.
  returnFocus?(): HTMLElement | null | undefined;
  onClose?(): void;
  // An editor: nothing is saved until its «Listo», and leaving with changes asks first.
  draft?: { isChanged(): boolean; detail(): string };
}

let sheet: HTMLElement | undefined;
let sheetOptions: SheetOptions = {};
let sheetOpener: HTMLElement | null = null;

// Lives outside #app, like the tab bar, so re-renders behind it never cut its animation.
function ensureSheet(): HTMLElement {
  if (sheet) return sheet;
  sheet = document.createElement('div');
  sheet.className = 'sheet';
  sheet.inert = true;
  sheet.innerHTML = `
    <div class="sheet-backdrop" data-sheet-close></div>
    <div class="sheet-panel" role="dialog" aria-modal="true" aria-labelledby="sheet-title" tabindex="-1"></div>`;
  sheet.addEventListener('click', (event) => {
    if ((event.target as HTMLElement).closest('[data-sheet-close]')) dismissSheet();
  });
  // Pull the sheet down by its grabber or title bar to dismiss it, like an iOS sheet.
  dragToDismiss({
    panel: sheet.querySelector<HTMLElement>('.sheet-panel')!,
    handle: sheet.querySelector<HTMLElement>('.sheet-panel')!,
    backdrop: sheet.querySelector<HTMLElement>('.sheet-backdrop')!,
    axis: 'y',
    direction: 1,
    isOpen: isSheetOpen,
    onDismiss: () => { dismissSheet(); },
    canStart: (event) => {
      const target = event.target as HTMLElement;
      return !!target.closest('.sheet-grab, .sheet-head') && !target.closest('input, textarea, select');
    },
  });
  document.body.appendChild(sheet);
  return sheet;
}

export const isSheetOpen = (): boolean => !!sheet?.classList.contains('open');

// Opens (or refills) the sheet with `html`, which should contain an element with id="sheet-title".
export function openSheet(html: string, options: SheetOptions = {}): HTMLElement {
  const root = ensureSheet();
  if (!isSheetOpen()) {
    const focused = document.activeElement;
    sheetOpener = focused instanceof HTMLElement && focused !== document.body ? focused : null;
  }
  sheetOptions = options;
  const panel = root.querySelector<HTMLElement>('.sheet-panel')!;
  const body = document.createElement('div');
  body.className = 'sheet-body';
  body.innerHTML = html;
  panel.querySelector('.sheet-body')?.dispatchEvent(new Event('sheet:closed'));
  panel.replaceChildren(body);
  // The panel is shared by every sheet: a new one starts at its top, not where the last one was left.
  panel.scrollTop = 0;
  options.setup?.(body);

  const app = document.getElementById('app');
  if (app) app.inert = true;
  root.inert = false;
  root.classList.add('open');
  if (options.draft) exit.opened();
  // The panel itself by default: a text field focused on open would bring up the keyboard unasked.
  const first = options.initialFocus?.(body) ?? panel;
  first.focus({ preventScroll: true });
  return body;
}

let committing = false;

// Text fields save on `change`, which does not fire when a focused field is removed from the DOM (and on iOS a
// tapped button does not take focus, so nothing blurs it). Call before replacing a region's markup: a focused
// input/textarea inside `root` is blurred first so its change handler saves. Re-entrant calls (a save that
// re-renders) are ignored, so this never recurses.
export function commitFocusedField(root: Element | null | undefined): void {
  if (committing || !root) return;
  const active = document.activeElement;
  if (!(active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement) || !root.contains(active)) return;
  committing = true;
  try { active.blur(); } finally { committing = false; }
}

const exit = editorExit('sheet', {
  isOpen: () => isSheetOpen() && !!sheetOptions.draft,
  isChanged() { commitFocusedField(sheet); return !!sheetOptions.draft?.isChanged(); },
  detail: () => sheetOptions.draft?.detail() ?? '',
  hide: hideSheet,
});

// The person leaves it (cross, backdrop, drag, Escape): an editor with changes asks first. Returns whether it was open.
export function dismissSheet(): boolean {
  if (!isSheetOpen()) return false;
  if (sheetOptions.draft) exit.close(); else hideSheet();
  return true;
}

// Closes it without asking, once the work is done.
export function closeSheet(): void {
  if (!isSheetOpen()) return;
  if (sheetOptions.draft) exit.leave(); else hideSheet();
}

function hideSheet(): void {
  if (!sheet || !isSheetOpen()) return;
  // Blurring first commits a field being edited (its change event) before the sheet goes inert.
  if (sheet.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
  sheet.classList.remove('open');
  sheet.inert = true;
  const app = document.getElementById('app');
  if (app) app.inert = false;
  const options = sheetOptions;
  sheetOptions = {};
  // Whatever the content keeps running (the figure's video) stops here: its markup stays until the next sheet.
  sheet.querySelector('.sheet-body')?.dispatchEvent(new Event('sheet:closed'));
  options.onClose?.();
  const target = sheetOpener?.isConnected ? sheetOpener : options.returnFocus?.();
  target?.focus({ preventScroll: true });
  sheetOpener = null;
}

// Saves an edit and refreshes the screen behind (unless told not to).
export function saveEdit(ctx: { persist(): void; rerender(animate?: boolean): void }, rerender = true): void {
  ctx.persist();
  if (rerender) ctx.rerender();
}
